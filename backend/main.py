"""ClaimSight — FastAPI backend with ADK agents.

Supports two modes:
1. Text mode: WebSocket JSON text messages → runner.run_async() → text responses
2. Live mode: Audio/video binary streams → runner.run_live() → audio responses
"""

import asyncio
import base64
import json
import os
import traceback
import uuid

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel

from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.adk.agents.run_config import RunConfig, StreamingMode
from google.adk.agents.live_request_queue import LiveRequestQueue
from google.genai import types

from agent import root_agent
from agent.tools import CLAIMS_STORE
from models.schemas import HealthResponse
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

# ADK session service
session_service = InMemorySessionService()

# ADK Runner
runner = Runner(
    app_name="claimsight",
    agent=root_agent,
    session_service=session_service,
)

# Per-session video frame buffer (session_id -> base64 JPEG)
SESSION_FRAMES: dict[str, str] = {}

# Per-session uploaded image queue (session_id -> list of base64 images)
SESSION_UPLOADS: dict[str, list[str]] = {}


@app.get("/health", response_model=HealthResponse)
async def health():
    return {"status": "healthy", "version": "0.1.0"}


@app.get("/api/claims/{claim_id}")
async def get_claim(claim_id: str):
    claim = CLAIMS_STORE.get(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    return claim


@app.get("/api/claims")
async def list_claims():
    return list(CLAIMS_STORE.values())


# --- Google Cloud Text-to-Speech for natural agent voices ---
_tts_client = None

# Agent → Google Cloud TTS voice mapping (Neural2 = most natural)
AGENT_TTS_VOICES: dict[str, dict] = {
    "claimsight_triage": {"name": "en-US-Journey-F", "ssml_gender": "FEMALE"},
    "maya_property":     {"name": "en-US-Journey-O", "ssml_gender": "FEMALE"},
    "alex_auto":         {"name": "en-US-Journey-D", "ssml_gender": "MALE"},
    "jordan_liability":  {"name": "en-US-Neural2-J", "ssml_gender": "MALE"},
    "fraud_sentinel":    {"name": "en-US-Neural2-C", "ssml_gender": "FEMALE"},
    "weather_verifier":  {"name": "en-US-Neural2-A", "ssml_gender": "MALE"},
}


def _get_tts_client():
    global _tts_client
    if _tts_client is None:
        try:
            from google.cloud import texttospeech
            _tts_client = texttospeech.TextToSpeechClient()
        except Exception as e:
            print(f"[TTS] Failed to init client: {e}")
    return _tts_client


class TTSRequest(BaseModel):
    text: str
    agent: str = "claimsight_triage"


@app.post("/api/tts")
async def text_to_speech(req: TTSRequest):
    """Convert text to natural speech using Google Cloud TTS."""
    client = _get_tts_client()
    if not client:
        return Response(status_code=503, content="TTS service unavailable")

    from google.cloud import texttospeech

    voice_config = AGENT_TTS_VOICES.get(req.agent, AGENT_TTS_VOICES["claimsight_triage"])

    # Truncate very long text to avoid TTS limits (5000 bytes)
    text = req.text[:4500]

    synthesis_input = texttospeech.SynthesisInput(text=text)
    voice = texttospeech.VoiceSelectionParams(
        language_code="en-US",
        name=voice_config["name"],
    )
    audio_config = texttospeech.AudioConfig(
        audio_encoding=texttospeech.AudioEncoding.MP3,
        speaking_rate=1.05,
        pitch=0.0,
    )

    try:
        response = client.synthesize_speech(
            input=synthesis_input,
            voice=voice,
            audio_config=audio_config,
        )
        return Response(
            content=response.audio_content,
            media_type="audio/mpeg",
            headers={"Cache-Control": "public, max-age=3600"},
        )
    except Exception as e:
        print(f"[TTS] Synthesis error: {e}")
        return Response(status_code=500, content=f"TTS error: {e}")


def _extract_images_from_result(result_data: dict) -> list[dict]:
    """Extract any base64 images from a tool result for the frontend gallery."""
    images = []
    # Check various image keys used by different tools
    for key in ("annotated_image_base64", "repair_image_base64", "infographic_base64", "image"):
        val = result_data.get(key)
        if val and isinstance(val, str) and len(val) > 100:
            images.append({"key": key, "data": val})
    return images


async def process_text_turn(ws: WebSocket, user_id: str, session_id: str, text: str, current_agent: str):
    """Process a single text turn through the ADK agent and send results back."""
    print(f"[TURN] Processing: user={user_id}, session={session_id}, text={text[:80]!r}, agent={current_agent}")
    content = types.Content(
        role="user",
        parts=[types.Part(text=text)],
    )

    # Echo user message
    await ws.send_json({
        "type": "transcript",
        "role": "user",
        "text": text,
    })

    # Send thinking indicator
    await ws.send_text(json.dumps({"type": "thinking", "status": True}))

    # Only collect text from user-facing agents, not background sub-agents
    PRIMARY_AGENTS = {"claimsight_triage", "maya_property", "alex_auto", "jordan_liability"}
    agent_texts = []
    seen_texts = set()  # Deduplicate identical text fragments
    last_text_author = None  # Track which agent produced text

    try:
        print(f"[TURN] Calling runner.run_async...")
        async for event in runner.run_async(
            user_id=user_id,
            session_id=session_id,
            new_message=content,
        ):
            author = getattr(event, 'author', '')
            print(f"[TURN] Event: author={author}, role={getattr(event.content, 'role', '?') if event.content else '?'}")
            if not event.content or not event.content.parts:
                continue

            for part in event.content.parts:
                # Agent text response — only from primary agents, skip duplicates
                if hasattr(part, 'text') and part.text:
                    text_stripped = part.text.strip()
                    if author in PRIMARY_AGENTS and text_stripped and text_stripped not in seen_texts:
                        # If a different primary agent is now speaking (transfer happened),
                        # clear previous agent's text so we only keep the new agent's response
                        if last_text_author and author != last_text_author:
                            agent_texts.clear()
                            seen_texts.clear()
                        last_text_author = author
                        seen_texts.add(text_stripped)
                        agent_texts.append(text_stripped)

                # Function call
                if hasattr(part, 'function_call') and part.function_call:
                    fc = part.function_call
                    tool_name = fc.name if hasattr(fc, 'name') else str(fc)
                    tool_args = dict(fc.args) if hasattr(fc, 'args') and fc.args else {}

                    if tool_name == "transfer_to_agent":
                        new_agent = tool_args.get("agent_name", "")
                        # Send any accumulated text from the current agent before the transfer
                        pre_transfer_text = " ".join(agent_texts).strip()
                        if pre_transfer_text:
                            await ws.send_json({
                                "type": "transcript",
                                "role": "agent",
                                "text": pre_transfer_text,
                            })
                            agent_texts.clear()
                            seen_texts.clear()
                        await ws.send_json({
                            "type": "agent_transfer",
                            "from": current_agent,
                            "to": new_agent,
                        })
                        current_agent = new_agent
                    else:
                        await ws.send_json({
                            "type": "tool_call",
                            "tool": tool_name,
                            "args": tool_args,
                        })

                # Function response (tool results)
                if hasattr(part, 'function_response') and part.function_response:
                    fr = part.function_response
                    result_data = {}
                    if hasattr(fr, 'response') and fr.response:
                        try:
                            result_data = dict(fr.response)
                        except (TypeError, ValueError):
                            result_data = {"raw": str(fr.response)}

                    tool_name_result = fr.name if hasattr(fr, 'name') else ""

                    # Extract images for the gallery
                    images = _extract_images_from_result(result_data)
                    for img in images:
                        await ws.send_json({
                            "type": "image",
                            "tool": tool_name_result,
                            "key": img["key"],
                            "data": img["data"],
                        })

                    await ws.send_json({
                        "type": "tool_result",
                        "tool": tool_name_result,
                        "result": result_data,
                    })

    except Exception as e:
        print(f"Error processing turn: {e}")
        traceback.print_exc()
        agent_texts.append("I encountered an error processing that. Could you try again?")

    # Stop thinking indicator
    await ws.send_text(json.dumps({"type": "thinking", "status": False}))

    # Send the combined agent response
    full_response = " ".join(agent_texts).strip()
    if full_response:
        await ws.send_json({
            "type": "transcript",
            "role": "agent",
            "text": full_response,
        })

    await ws.send_json({"type": "turn_complete"})
    return current_agent


@app.websocket("/ws/claim-session")
async def claim_session(websocket: WebSocket):
    """WebSocket for claim sessions — text mode with video frame capture.

    Client sends:
        - JSON: {"type": "text", "text": "..."} for text messages
        - JSON: {"type": "video", "data": "<base64 jpeg>"} for video frames
        - JSON: {"type": "end"} to close

    Server sends:
        - JSON: {"type": "session_start", "session_id": "...", "agent": "..."}
        - JSON: {"type": "transcript", "role": "user"|"agent", "text": "..."}
        - JSON: {"type": "tool_call", "tool": "...", "args": {...}}
        - JSON: {"type": "tool_result", "tool": "...", "result": {...}}
        - JSON: {"type": "image", "tool": "...", "key": "...", "data": "<base64>"}
        - JSON: {"type": "agent_transfer", "from": "...", "to": "..."}
        - JSON: {"type": "thinking", "status": true|false}
        - JSON: {"type": "turn_complete"}
    """
    await websocket.accept()

    user_id = f"user_{uuid.uuid4().hex[:8]}"

    # Create ADK session
    session = await session_service.create_session(
        app_name="claimsight",
        user_id=user_id,
    )
    session_id = session.id
    current_agent = "claimsight_triage"

    # Initialize frame and upload buffers for this session
    SESSION_FRAMES[session_id] = ""
    SESSION_UPLOADS[session_id] = []

    # Send session info
    await websocket.send_json({
        "type": "session_start",
        "session_id": session_id,
        "user_id": user_id,
        "agent": current_agent,
    })

    # Send initial greeting
    print(f"[WS] Sending initial greeting for session {session_id}")
    current_agent = await process_text_turn(
        websocket, user_id, session_id,
        "Hello, I need to file an insurance claim.",
        current_agent,
    )
    print(f"[WS] Initial greeting complete for session {session_id}")

    try:
        while True:
            message = await websocket.receive()

            if message.get("type") == "websocket.disconnect":
                print(f"[WS] Client disconnected: {session_id}")
                break

            # Skip binary audio for now (live mode)
            if "bytes" in message and message["bytes"]:
                continue

            # Handle JSON messages
            if "text" in message and message["text"]:
                try:
                    data = json.loads(message["text"])
                except json.JSONDecodeError:
                    continue

                msg_type = data.get("type", "")

                if msg_type == "text":
                    user_text = data.get("text", "").strip()
                    if user_text:
                        print(f"[WS] Received text from client: {user_text[:80]!r}")
                        current_agent = await process_text_turn(
                            websocket, user_id, session_id,
                            user_text, current_agent,
                        )

                elif msg_type == "end":
                    break

                # Store latest video frame for tools to use
                elif msg_type == "video":
                    frame_data = data.get("data", "")
                    if frame_data:
                        SESSION_FRAMES[session_id] = frame_data

                # Handle uploaded damage photos
                elif msg_type == "upload_image":
                    img_data = data.get("data", "")
                    if img_data:
                        if session_id not in SESSION_UPLOADS:
                            SESSION_UPLOADS[session_id] = []
                        SESSION_UPLOADS[session_id].append(img_data)
                        # Also set as latest frame so tools can use it
                        SESSION_FRAMES[session_id] = img_data
                        print(f"[WS] Image uploaded for session {session_id}, queue size: {len(SESSION_UPLOADS[session_id])}")

    except WebSocketDisconnect:
        print(f"[WS] WebSocketDisconnect for session {session_id}")
    except Exception as e:
        print(f"[WS] WebSocket error for session {session_id}: {e}")
        traceback.print_exc()
    finally:
        # Cleanup frame and upload buffers
        SESSION_FRAMES.pop(session_id, None)
        SESSION_UPLOADS.pop(session_id, None)
        try:
            await websocket.close()
        except Exception:
            pass


@app.websocket("/ws/claim-session-live")
async def claim_session_live(websocket: WebSocket):
    """Bidirectional audio/video streaming via Gemini Live API.
    Reserved for when live streaming model is configured."""
    await websocket.accept()

    user_id = f"user_{uuid.uuid4().hex[:8]}"
    session = await session_service.create_session(
        app_name="claimsight",
        user_id=user_id,
    )
    session_id = session.id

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

    await websocket.send_json({
        "type": "session_start",
        "session_id": session_id,
        "user_id": user_id,
        "agent": current_agent,
    })

    async def receive_from_client():
        try:
            while True:
                message = await websocket.receive()
                if message.get("type") == "websocket.disconnect":
                    break
                if "bytes" in message and message["bytes"]:
                    live_queue.send_realtime(types.Blob(
                        mime_type="audio/pcm;rate=16000",
                        data=message["bytes"],
                    ))
                elif "text" in message and message["text"]:
                    data = json.loads(message["text"])
                    if data.get("type") == "video":
                        live_queue.send_realtime(types.Blob(
                            mime_type="image/jpeg",
                            data=base64.b64decode(data["data"]),
                        ))
                    elif data.get("type") == "text":
                        live_queue.send_content(types.Content(
                            parts=[types.Part(text=data.get("text", ""))]
                        ))
                    elif data.get("type") == "end":
                        live_queue.close()
                        break
        except WebSocketDisconnect:
            live_queue.close()

    async def send_to_client():
        nonlocal current_agent
        try:
            async for event in runner.run_live(
                user_id=user_id,
                session_id=session_id,
                live_request_queue=live_queue,
                run_config=run_config,
            ):
                if event.content and event.content.parts:
                    for part in event.content.parts:
                        if part.inline_data and part.inline_data.mime_type and \
                           part.inline_data.mime_type.startswith("audio/pcm"):
                            await websocket.send_bytes(part.inline_data.data)
                        if hasattr(part, 'function_call') and part.function_call:
                            fc = part.function_call
                            name = fc.name if hasattr(fc, 'name') else str(fc)
                            if name == "transfer_to_agent":
                                new_agent = fc.args.get("agent_name", "") if hasattr(fc, 'args') else ""
                                await websocket.send_json({"type": "agent_transfer", "from": current_agent, "to": new_agent})
                                current_agent = new_agent
                            else:
                                await websocket.send_json({"type": "tool_call", "tool": name, "args": dict(fc.args) if hasattr(fc, 'args') else {}})
                if hasattr(event, 'input_transcription') and event.input_transcription and event.input_transcription.text:
                    await websocket.send_json({"type": "transcript", "role": "user", "text": event.input_transcription.text})
                if hasattr(event, 'output_transcription') and event.output_transcription and event.output_transcription.text:
                    await websocket.send_json({"type": "transcript", "role": "agent", "text": event.output_transcription.text})
                if hasattr(event, 'turn_complete') and event.turn_complete:
                    await websocket.send_json({"type": "turn_complete"})
        except WebSocketDisconnect:
            pass
        except Exception as e:
            print(f"Live send error: {e}")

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


# Serve frontend static files in production (built by Dockerfile)
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
if os.path.isdir(STATIC_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(STATIC_DIR, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve the React SPA for all non-API/WS routes."""
        file_path = os.path.join(STATIC_DIR, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8003, reload=True)
