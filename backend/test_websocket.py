"""
WebSocket streaming test for ClaimSight backend.

Tests the bidirectional WebSocket endpoint at ws://localhost:8003/ws/claim-session.
Run the backend first, then: python test_websocket.py
"""

import asyncio
import json
import struct
import sys
import time

import httpx
import websockets


SERVER_HOST = "localhost"
SERVER_PORT = 8003
WS_URL = f"ws://{SERVER_HOST}:{SERVER_PORT}/ws/claim-session"
HEALTH_URL = f"http://{SERVER_HOST}:{SERVER_PORT}/health"
COLLECT_TIMEOUT = 30  # seconds to wait for responses per turn


def print_header(text: str) -> None:
    print(f"\n{'='*60}")
    print(f"  {text}")
    print(f"{'='*60}\n")


def print_message(direction: str, msg_type: str, detail: str = "") -> None:
    arrow = "-->" if direction == "send" else "<--"
    ts = time.strftime("%H:%M:%S")
    line = f"  [{ts}] {arrow} [{msg_type}]"
    if detail:
        line += f"  {detail}"
    print(line)


def format_json(data: dict) -> str:
    """Pretty-format a JSON message for display."""
    msg_type = data.get("type", "unknown")
    lines = [f"type: {msg_type}"]

    if msg_type == "session_start":
        sid = data.get("session_id", "?")
        agent = data.get("agent", "?")
        lines.append(f"session_id: {sid}")
        lines.append(f"agent: {agent}")

    elif msg_type == "transcript":
        role = data.get("role", "?")
        text = data.get("text", "")
        lines.append(f"role: {role}")
        lines.append(f"text: {text}")

    elif msg_type == "tool_call":
        name = data.get("name", data.get("tool", "?"))
        args = data.get("args", data.get("arguments", {}))
        lines.append(f"tool: {name}")
        lines.append(f"args: {json.dumps(args, indent=2)}")

    elif msg_type == "tool_result":
        name = data.get("name", data.get("tool", "?"))
        result = data.get("result", data.get("output", ""))
        lines.append(f"tool: {name}")
        result_str = json.dumps(result, indent=2) if isinstance(result, (dict, list)) else str(result)
        lines.append(f"result: {result_str}")

    elif msg_type == "agent_transfer":
        target = data.get("target_agent", data.get("agent", "?"))
        reason = data.get("reason", "")
        lines.append(f"target_agent: {target}")
        if reason:
            lines.append(f"reason: {reason}")

    elif msg_type == "turn_complete":
        lines.append("(server finished responding)")

    else:
        # Dump everything for unknown types
        for k, v in data.items():
            if k != "type":
                lines.append(f"{k}: {v}")

    return "\n        ".join(lines)


async def check_health() -> bool:
    """Check if the backend is reachable via /health."""
    print(f"Checking server health at {HEALTH_URL} ...")
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            resp = await client.get(HEALTH_URL)
            if resp.status_code == 200:
                print(f"  Server is up: {resp.json()}")
                return True
            else:
                print(f"  Server returned status {resp.status_code}: {resp.text}")
                return False
    except httpx.ConnectError:
        print(f"  ERROR: Cannot connect to {HEALTH_URL}")
        print(f"  Make sure the backend is running on port {SERVER_PORT}.")
        return False
    except Exception as e:
        print(f"  ERROR: {e}")
        return False


async def collect_responses(ws, timeout: float = COLLECT_TIMEOUT) -> list[dict]:
    """
    Collect server responses until turn_complete or timeout.
    Returns list of parsed JSON messages. Binary audio frames are counted but not stored.
    """
    messages = []
    audio_bytes_received = 0
    audio_chunks = 0
    deadline = time.monotonic() + timeout

    while True:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            print("  (timeout reached)")
            break

        try:
            raw = await asyncio.wait_for(ws.recv(), timeout=min(remaining, 5.0))
        except asyncio.TimeoutError:
            # No message for 5s — check if we already got turn_complete
            if messages and messages[-1].get("type") == "turn_complete":
                break
            continue
        except websockets.exceptions.ConnectionClosed as e:
            print(f"  Connection closed: {e}")
            break

        if isinstance(raw, bytes):
            audio_bytes_received += len(raw)
            audio_chunks += 1
            if audio_chunks == 1 or audio_chunks % 20 == 0:
                print_message("recv", "binary_audio", f"chunk #{audio_chunks} ({len(raw)} bytes)")
            continue

        # JSON text message
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            print_message("recv", "raw_text", raw[:200])
            continue

        msg_type = data.get("type", "unknown")
        print_message("recv", msg_type, "")
        print(f"        {format_json(data)}")
        messages.append(data)

        if msg_type == "turn_complete":
            break

    if audio_chunks > 0:
        print(f"\n  [Audio summary: {audio_chunks} chunks, {audio_bytes_received:,} bytes total]")

    return messages


async def send_text(ws, text: str) -> None:
    """Send a text message to the WebSocket."""
    payload = json.dumps({"type": "text", "text": text})
    print_message("send", "text", text)
    await ws.send(payload)


async def run_test() -> None:
    # Step 0: Health check
    if not await check_health():
        sys.exit(1)

    print_header("Connecting to WebSocket")
    print(f"  URL: {WS_URL}")

    async with websockets.connect(WS_URL, max_size=10 * 1024 * 1024) as ws:
        # Step 1: Wait for session_start
        print_header("Step 1: Waiting for session_start")
        initial = await collect_responses(ws, timeout=15)

        session_started = any(m.get("type") == "session_start" for m in initial)
        if session_started:
            print("\n  [OK] Session started successfully.")
        else:
            print("\n  [WARN] Did not receive session_start message.")

        # Step 2: Send first message — introduction
        print_header("Step 2: Filing a claim (introduction)")
        await send_text(ws, "Hi, my name is John Smith and I need to file a claim")
        print()
        responses_1 = await collect_responses(ws)

        print(f"\n  Received {len(responses_1)} JSON message(s) in turn 1.")
        types_1 = [m.get("type") for m in responses_1]
        print(f"  Message types: {types_1}")

        # Small pause between turns
        await asyncio.sleep(1)

        # Step 3: Send second message — property damage description
        print_header("Step 3: Describing property damage (expect agent_transfer)")
        await send_text(ws, "A tree fell on my roof during last night's storm")
        print()
        responses_2 = await collect_responses(ws)

        print(f"\n  Received {len(responses_2)} JSON message(s) in turn 2.")
        types_2 = [m.get("type") for m in responses_2]
        print(f"  Message types: {types_2}")

        # Check for agent transfer
        transfers = [m for m in responses_2 if m.get("type") == "agent_transfer"]
        if transfers:
            for t in transfers:
                target = t.get("target_agent", t.get("agent", "?"))
                print(f"\n  [OK] Agent transfer detected -> {target}")
        else:
            print("\n  [INFO] No agent_transfer message in this turn.")
            # Check across all responses
            all_transfers = [m for m in (initial + responses_1 + responses_2) if m.get("type") == "agent_transfer"]
            if all_transfers:
                print(f"  (Transfer was seen earlier in the session.)")

        # Close gracefully
        print_header("Closing connection")
        await ws.close()
        print("  Connection closed gracefully.")

    # Summary
    print_header("Test Summary")
    all_msgs = initial + responses_1 + responses_2
    type_counts: dict[str, int] = {}
    for m in all_msgs:
        t = m.get("type", "unknown")
        type_counts[t] = type_counts.get(t, 0) + 1

    print("  Message type counts:")
    for t, c in sorted(type_counts.items()):
        print(f"    {t}: {c}")
    print(f"  Total JSON messages: {len(all_msgs)}")
    print()


if __name__ == "__main__":
    print_header("ClaimSight WebSocket Test")
    print(f"  Target: {WS_URL}")
    print(f"  Timeout per turn: {COLLECT_TIMEOUT}s")
    asyncio.run(run_test())
