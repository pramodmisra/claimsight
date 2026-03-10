"""Test image generation tools and model availability."""

import os
from dotenv import load_dotenv
load_dotenv()

from google import genai
from google.genai import types

client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))

# Test 1: Check which image gen models are available
print("=" * 50)
print("TEST 1: Image generation model availability")
print("=" * 50)

models_to_try = [
    "gemini-3.1-flash-image-preview",
    "gemini-3-pro-image-preview",
    "gemini-2.5-flash-preview-image-generation",
    "gemini-2.5-flash-image",
]

working_model = None
for model_id in models_to_try:
    try:
        response = client.models.generate_content(
            model=model_id,
            contents="Generate a simple blue square with the text 'TEST' in white.",
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            ),
        )
        has_image = any(p.inline_data for p in response.parts if hasattr(p, 'inline_data') and p.inline_data)
        if has_image:
            print(f"  {model_id}: WORKS (image generated)")
            working_model = model_id
            break
        else:
            print(f"  {model_id}: responded but no image")
    except Exception as e:
        err = str(e)[:80]
        print(f"  {model_id}: FAILED — {err}")

if working_model:
    print(f"\n  Best available model: {working_model}")
else:
    print("\n  WARNING: No image gen model available. Will use text-only fallback.")

# Test 2: Image tools load
print("\n" + "=" * 50)
print("TEST 2: Image tools import")
print("=" * 50)
from agent.image_tools import annotate_damage, generate_repair_viz, generate_cost_infographic
print("  annotate_damage: loaded")
print("  generate_repair_viz: loaded")
print("  generate_cost_infographic: loaded")
print("  PASS")

# Test 3: Updated agent loads with image tools
print("\n" + "=" * 50)
print("TEST 3: Maya agent loads with image tools")
print("=" * 50)
from agent.property_agent import maya_property
tool_names = [t.__name__ if hasattr(t, '__name__') else str(t) for t in maya_property.tools]
print(f"  Maya tools ({len(tool_names)}): {tool_names}")
assert "annotate_damage" in tool_names
assert "generate_repair_viz" in tool_names
assert "generate_cost_infographic" in tool_names
print("  PASS")

print("\n" + "=" * 50)
print("ALL IMAGE TESTS PASSED")
print("=" * 50)
