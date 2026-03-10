"""ClaimSight — FastAPI backend with ADK Live Streaming."""

import asyncio
import base64
import json
import uuid

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.adk.agents.run_config import RunConfig, StreamingMode
from google.adk.agents.live_request_queue import LiveRequestQueue
from google.genai import types

from agent import root_agent
from agent.tools import CLAIMS_STORE
from models.schemas import HealthResponse, SessionResponse
from config import TRIAGE_VOICE

app = FastAPI(
    title="ClaimSight API",
    description="AI-powered insurance claims agent with real-time voice + vision",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ADK session service (in-memory for dev, Firestore for prod)
session_service = InMemorySessionService()

# ADK Runner
runner = Runner(
    app_name="claimsight",
    agent=root_agent,
    session_service=session_service,
)


@app.get("/health", response_model=HealthResponse)
async def health():
    return {"status": "healthy", "version": "0.1.0"}


@app.get("/api/claims/{claim_id}")
async def get_claim(claim_id: str):
    """Retrieve claim details."""
    claim = CLAIMS_STORE.get(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    return claim


@app.get("/api/claims")
async def list_claims():
    """List all claims."""
    return list(CLAIMS_STORE.values())


@app.websocket("/ws/claim-session")
async def claim_session(websocket: WebSocket):
    """Bidirectional WebSocket for real-time voice+video claim session.

    Client sends:
        - Binary frames: raw audio PCM 16kHz 16-bit mono, or JPEG video frames
        - JSON messages: {"type": "audio", "data": "<base64>"} or {"type": "video", "data": "<base64>"}
        - JSON control: {"type": "text", "text": "..."} for text input
        - JSON control: {"type": "end"} to close session

    Server sends:
        - Binary frames: audio PCM 24kHz response
        - JSON: {"type": "transcript", "role": "user"|"agent", "text": "..."}
        - JSON: {"type": "tool_call", "tool": "...", "args": {...}}
        - JSON: {"type": "tool_result", "tool": "...", "result": {...}}
        - JSON: {"type": "agent_transfer", "from": "...", "to": "..."}
        - JSON: {"type": "turn_complete"}
    """
    await websocket.accept()

    user_id = f"user_{uuid.uuid4().hex[:8]}"
    session_id = f"session_{uuid.uuid4().hex[:8]}"

    # Create ADK session
    session = await session_service.create_session(
        app_name="claimsight",
        user_id=user_id,
    )
    session_id = session.id

    # Configure for bidi streaming with audio + video
    run_config = RunConfig(
        streaming_mode=StreamingMode.BIDI,
        response_modalities=["AUDIO"],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(
                    voice_name=TRIAGE_VOICE
                )
            ),
        ),
        input_audio_transcription=types.AudioTranscriptionConfig(),
        output_audio_transcription=types.AudioTranscriptionConfig(),
    )

    live_queue = LiveRequestQueue()
    current_agent = "claimsight_triage"

    # Send session info to client
    await websocket.send_json({
        "type": "session_start",
        "session_id": session_id,
        "user_id": user_id,
        "agent": current_agent,
    })

    async def receive_from_client():
        """Receive audio/video/text from WebSocket and feed to ADK."""
        try:
            while True:
                message = await websocket.receive()

                if message.get("type") == "websocket.disconnect":
                    break

                # Binary data = raw audio PCM
                if "bytes" in message and message["bytes"]:
                    audio_blob = types.Blob(
                        mime_type="audio/pcm;rate=16000",
                        data=message["bytes"],
                    )
                    live_queue.send_realtime(audio_blob)

                # JSON messages
                elif "text" in message and message["text"]:
                    try:
                        data = json.loads(message["text"])
                    except json.JSONDecodeError:
                        continue

                    msg_type = data.get("type", "")

                    if msg_type == "audio":
                        audio_bytes = base64.b64decode(data["data"])
                        audio_blob = types.Blob(
                            mime_type="audio/pcm;rate=16000",
                            data=audio_bytes,
                        )
                        live_queue.send_realtime(audio_blob)

                    elif msg_type == "video":
                        jpeg_bytes = base64.b64decode(data["data"])
                        video_blob = types.Blob(
                            mime_type="image/jpeg",
                            data=jpeg_bytes,
                        )
                        live_queue.send_realtime(video_blob)

                    elif msg_type == "text":
                        content = types.Content(
                            parts=[types.Part(text=data.get("text", ""))]
                        )
                        live_queue.send_content(content)

                    elif msg_type == "end":
                        live_queue.close()
                        break

        except WebSocketDisconnect:
            live_queue.close()
        except Exception as e:
            print(f"Client receive error: {e}")
            live_queue.close()

    async def send_to_client():
        """Receive events from ADK runner and send to WebSocket client."""
        nonlocal current_agent
        try:
            async for event in runner.run_live(
                user_id=user_id,
                session_id=session_id,
                live_request_queue=live_queue,
                run_config=run_config,
            ):
                # Audio output
                if event.content and event.content.parts:
                    for part in event.content.parts:
                        if part.inline_data and part.inline_data.mime_type and \
                           part.inline_data.mime_type.startswith("audio/pcm"):
                            await websocket.send_bytes(part.inline_data.data)

                # Input transcription (what user said)
                if hasattr(event, 'input_transcription') and event.input_transcription:
                    if event.input_transcription.text:
                        await websocket.send_json({
                            "type": "transcript",
                            "role": "user",
                            "text": event.input_transcription.text,
                        })

                # Output transcription (what agent said)
                if hasattr(event, 'output_transcription') and event.output_transcription:
                    if event.output_transcription.text:
                        await websocket.send_json({
                            "type": "transcript",
                            "role": "agent",
                            "text": event.output_transcription.text,
                        })

                # Tool calls
                if hasattr(event, 'actions') and event.actions:
                    if hasattr(event.actions, 'tool_code_execution'):
                        pass  # Ignore code execution events
                    # Check for function calls
                    if event.content and event.content.parts:
                        for part in event.content.parts:
                            if hasattr(part, 'function_call') and part.function_call:
                                fc = part.function_call
                                tool_name = fc.name if hasattr(fc, 'name') else str(fc)

                                # Detect agent transfer
                                if tool_name == "transfer_to_agent":
                                    new_agent = fc.args.get("agent_name", "") if hasattr(fc, 'args') else ""
                                    await websocket.send_json({
                                        "type": "agent_transfer",
                                        "from": current_agent,
                                        "to": new_agent,
                                    })
                                    current_agent = new_agent
                                else:
                                    await websocket.send_json({
                                        "type": "tool_call",
                                        "tool": tool_name,
                                        "args": dict(fc.args) if hasattr(fc, 'args') else {},
                                    })

                            if hasattr(part, 'function_response') and part.function_response:
                                fr = part.function_response
                                await websocket.send_json({
                                    "type": "tool_result",
                                    "tool": fr.name if hasattr(fr, 'name') else "",
                                    "result": dict(fr.response) if hasattr(fr, 'response') else {},
                                })

                # Turn complete
                if hasattr(event, 'turn_complete') and event.turn_complete:
                    await websocket.send_json({"type": "turn_complete"})

        except WebSocketDisconnect:
            pass
        except Exception as e:
            print(f"Send to client error: {e}")

    # Run both tasks concurrently
    receive_task = asyncio.create_task(receive_from_client())
    send_task = asyncio.create_task(send_to_client())

    try:
        await asyncio.gather(receive_task, send_task)
    except Exception:
        pass
    finally:
        receive_task.cancel()
        send_task.cancel()
        await websocket.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8003, reload=True)
