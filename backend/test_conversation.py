"""Test a full text-based conversation through the ADK agent pipeline.

Tests: triage → policy lookup → transfer to Maya → damage assessment flow.
"""

import asyncio
import os
from dotenv import load_dotenv
load_dotenv()

from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from agent import root_agent


async def main():
    session_service = InMemorySessionService()
    runner = Runner(
        app_name="claimsight_test",
        agent=root_agent,
        session_service=session_service,
    )

    session = await session_service.create_session(
        app_name="claimsight_test",
        user_id="test_user",
    )

    messages = [
        "Hi, I need to file a claim. My name is John Smith.",
        "Yes that's correct. A tree fell on my roof during the storm last night.",
    ]

    for i, msg in enumerate(messages):
        print(f"\n{'='*60}")
        print(f"USER: {msg}")
        print(f"{'='*60}")

        content = types.Content(
            role="user",
            parts=[types.Part(text=msg)],
        )

        response_parts = []
        async for event in runner.run_async(
            user_id="test_user",
            session_id=session.id,
            new_message=content,
        ):
            if event.content and event.content.parts:
                for part in event.content.parts:
                    if hasattr(part, 'text') and part.text:
                        response_parts.append(part.text)
                    if hasattr(part, 'function_call') and part.function_call:
                        fc = part.function_call
                        print(f"  [TOOL CALL] {fc.name}({dict(fc.args) if fc.args else {}})")
                    if hasattr(part, 'function_response') and part.function_response:
                        fr = part.function_response
                        print(f"  [TOOL RESULT] {fr.name} -> success")

        full_response = " ".join(response_parts)
        if full_response:
            print(f"\nAGENT: {full_response[:500]}")

    print(f"\n{'='*60}")
    print("CONVERSATION TEST COMPLETE")
    print(f"{'='*60}")


asyncio.run(main())
