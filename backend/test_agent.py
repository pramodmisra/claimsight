"""Quick test: verify agent loads, tools work, and Gemini API key is valid."""

import asyncio
import os
import sys

# Load env
from dotenv import load_dotenv
load_dotenv()

# Test 1: Agent structure loads
print("=" * 50)
print("TEST 1: Agent structure loads")
print("=" * 50)
from agent import root_agent
print(f"  Root agent: {root_agent.name}")
print(f"  Sub-agents: {[a.name for a in root_agent.sub_agents]}")
print(f"  Tools: {[t.__name__ if hasattr(t, '__name__') else str(t) for t in root_agent.tools]}")
for sub in root_agent.sub_agents:
    print(f"  {sub.name}: {len(sub.tools)} tools")
print("  PASS\n")

# Test 2: Tools work
print("=" * 50)
print("TEST 2: Tool functions work")
print("=" * 50)
from agent.tools import policy_lookup, damage_assessment, estimate_repair

result = policy_lookup("John Smith")
print(f"  policy_lookup('John Smith'): {result.get('policy_number', 'FAIL')}")
assert result["policy_number"] == "HO-2024-78901"

result = policy_lookup("HO-2024-78901")
print(f"  policy_lookup('HO-2024-78901'): {result.get('name', 'FAIL')}")
assert result["name"] == "John Smith"

result = policy_lookup("nobody")
print(f"  policy_lookup('nobody'): {result.get('error', 'FAIL')[:40]}...")
assert "error" in result

result = damage_assessment("roof", "cracked shingles", "moderate", "northeast section")
print(f"  damage_assessment(): severity={result['severity']}")

result = estimate_repair('[{"item": "Roof", "estimated_cost": 3200}]', 1000.0)
print(f"  estimate_repair(): payout=${result['expected_payout']}")
assert result["expected_payout"] == 2200.0

print("  ALL PASS\n")

# Test 3: Gemini API key
print("=" * 50)
print("TEST 3: Gemini API connection")
print("=" * 50)

async def test_gemini():
    from google import genai
    client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents="Say 'ClaimSight API test successful' in exactly those words.",
    )
    print(f"  Response: {response.text.strip()[:60]}")
    print("  PASS\n")

asyncio.run(test_gemini())

# Test 4: ADK Runner initializes
print("=" * 50)
print("TEST 4: ADK Runner initializes")
print("=" * 50)
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService

session_service = InMemorySessionService()
runner = Runner(
    app_name="claimsight_test",
    agent=root_agent,
    session_service=session_service,
)
print(f"  Runner app: {runner.app_name}")
print(f"  Agent: {runner.agent.name}")
print("  PASS\n")

print("=" * 50)
print("ALL TESTS PASSED — Backend ready!")
print("=" * 50)
