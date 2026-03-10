"""Test full claim flow with all new features:
fraud detection, weather verification, sentiment, triage decision."""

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
    runner = Runner(app_name="claimsight_test", agent=root_agent, session_service=session_service)
    session = await session_service.create_session(app_name="claimsight_test", user_id="test_user")

    messages = [
        "Hi, I need to file a claim. My name is John Smith.",
        "Yes that's correct. A tree fell on my roof during the storm last night. I'm really stressed about this.",
        "The damage looks pretty bad. There are broken shingles everywhere and I can see water stains on the ceiling inside.",
    ]

    for msg in messages:
        print(f"\n{'='*60}")
        print(f"USER: {msg}")
        print(f"{'='*60}")

        content = types.Content(role="user", parts=[types.Part(text=msg)])
        agent_texts = []

        async for event in runner.run_async(
            user_id="test_user", session_id=session.id, new_message=content
        ):
            if not event.content or not event.content.parts:
                continue
            for part in event.content.parts:
                if hasattr(part, 'text') and part.text:
                    agent_texts.append(part.text)
                if hasattr(part, 'function_call') and part.function_call:
                    fc = part.function_call
                    name = fc.name if hasattr(fc, 'name') else str(fc)
                    args = dict(fc.args) if hasattr(fc, 'args') and fc.args else {}
                    args_short = {k: str(v)[:50] for k, v in args.items()}
                    print(f"  [TOOL] {name}({args_short})")
                if hasattr(part, 'function_response') and part.function_response:
                    fr = part.function_response
                    name = fr.name if hasattr(fr, 'name') else ''
                    print(f"  [RESULT] {name} -> ok")

        full = " ".join(agent_texts).strip()
        if full:
            # Truncate for readability
            display = full[:400] + "..." if len(full) > 400 else full
            print(f"\nAGENT: {display}")

    print(f"\n{'='*60}")
    print("FULL FLOW TEST COMPLETE")
    print(f"{'='*60}")

asyncio.run(main())
