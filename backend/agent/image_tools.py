"""ClaimSight image generation tools — the WOW moments.

Uses Gemini's native image generation (Nano Banana) for:
- WOW #2: Annotated damage photos
- WOW #3: Projected repair visualization
- WOW #4: Cost estimate infographic
"""

import base64
import json
import os
from io import BytesIO

from google import genai
from google.genai import types

_client = None


def _get_client():
    global _client
    if _client is None:
        _client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))
    return _client


IMAGE_GEN_MODEL = "gemini-3.1-flash-image-preview"  # Nano Banana 2 — confirmed working


def annotate_damage(damage_descriptions: str, damage_photo_base64: str) -> dict:
    """Annotate a damage photo with visual markers highlighting all damage areas.

    Takes the current damage photo and generates an annotated version with
    circles, arrows, and labels marking each damage area with severity colors.

    Args:
        damage_descriptions: JSON string listing damage areas found.
            Example: '["cracked shingles on northeast roof", "water stain on fascia board"]'
        damage_photo_base64: Base64-encoded JPEG of the damage photo to annotate.

    Returns:
        dict with annotation text description and base64 annotated image (if generated).
    """
    client = _get_client()

    try:
        descriptions = json.loads(damage_descriptions)
    except (json.JSONDecodeError, TypeError):
        descriptions = [damage_descriptions]

    damage_list = "\n".join(f"- {d}" for d in descriptions)

    # Try image generation model first
    try:
        photo_bytes = base64.b64decode(damage_photo_base64)
        image_part = types.Part.from_bytes(data=photo_bytes, mime_type="image/jpeg")

        response = client.models.generate_content(
            model=IMAGE_GEN_MODEL,
            contents=[
                image_part,
                types.Part.from_text(
                    f"""Annotate this property damage photo for an insurance claim.
Mark ALL visible damage with:
- RED circles/outlines for severe damage
- YELLOW outlines for moderate damage
- GREEN outlines for minor damage
- Add arrows pointing to each damage area
- Add text labels for each area

Known damage areas:
{damage_list}

Also mark any ADDITIONAL damage you can identify that wasn't listed.
Keep the original photo clearly visible underneath the annotations."""
                ),
            ],
            config=types.GenerateContentConfig(
                response_modalities=["TEXT", "IMAGE"],
            ),
        )

        result = {"annotations": [], "additional_damage_found": []}

        for part in response.parts:
            if part.text:
                result["annotations"].append(part.text)
            elif part.inline_data:
                img_bytes = part.inline_data.data
                result["annotated_image_base64"] = base64.b64encode(img_bytes).decode()

        if not result.get("annotated_image_base64"):
            result["note"] = "Image annotation generated as text description only."

        return result

    except Exception as e:
        # Fallback: use vision model for text-only analysis
        try:
            photo_bytes = base64.b64decode(damage_photo_base64)
            image_part = types.Part.from_bytes(data=photo_bytes, mime_type="image/jpeg")

            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=[
                    image_part,
                    types.Part.from_text(
                        f"""Analyze this damage photo for an insurance claim.
For each damage area, describe:
1. Location in the image (top-left, center, etc.)
2. Type of damage
3. Severity (minor/moderate/severe)
4. Description

Known damage: {damage_list}
Also identify any additional damage not listed."""
                    ),
                ],
            )
            return {
                "annotations": [response.text],
                "fallback": True,
                "note": "Text-only analysis (image gen unavailable).",
            }
        except Exception as e2:
            return {"error": f"Analysis failed: {str(e2)}"}


def generate_repair_viz(repair_description: str, damage_photo_base64: str) -> dict:
    """Generate a visualization showing the property AFTER professional repair.

    Creates a before/after comparison by editing the damage photo to show
    the repaired state.

    Args:
        repair_description: Description of the repair needed.
            Example: 'Replace 40 sq ft of roof shingles, repair fascia board, repaint exterior'
        damage_photo_base64: Base64-encoded JPEG of the current damage photo.

    Returns:
        dict with repair visualization image (base64) and description.
    """
    client = _get_client()

    try:
        photo_bytes = base64.b64decode(damage_photo_base64)
        image_part = types.Part.from_bytes(data=photo_bytes, mime_type="image/jpeg")

        response = client.models.generate_content(
            model=IMAGE_GEN_MODEL,
            contents=[
                image_part,
                types.Part.from_text(
                    f"""Edit this image to show the property AFTER professional repair.

Repair needed: {repair_description}

Instructions:
- Replace damaged areas with matching materials
- Remove all debris
- Restore to pre-damage condition
- Keep the same camera angle and lighting
- Make it look realistic, not idealized

The goal is to show the policyholder what to expect after repair."""
                ),
            ],
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            ),
        )

        for part in response.parts:
            if part.inline_data:
                img_bytes = part.inline_data.data
                return {
                    "repair_image_base64": base64.b64encode(img_bytes).decode(),
                    "repair_description": repair_description,
                }

        return {"note": "Repair visualization could not be generated.", "repair_description": repair_description}

    except Exception as e:
        return {
            "error": f"Repair visualization failed: {str(e)}",
            "repair_description": repair_description,
            "note": "The agent will describe the expected repair outcome verbally instead.",
        }


def generate_cost_infographic(cost_data: str, claim_id: str) -> dict:
    """Generate a visual cost estimate infographic for the claim.

    Creates a professional infographic showing itemized repair costs,
    deductible, and expected payout.

    Args:
        cost_data: JSON string with cost breakdown.
            Example: '{"items": [{"item": "Roof repair", "cost": 3200}], "total": 3200, "deductible": 1000, "payout": 2200}'
        claim_id: The claim ID for the infographic header.

    Returns:
        dict with infographic image (base64) or text description.
    """
    client = _get_client()

    try:
        data = json.loads(cost_data)
    except (json.JSONDecodeError, TypeError):
        return {"error": "Invalid cost_data JSON."}

    items_text = "\n".join(
        f"  {item.get('item', 'Item')}: ${item.get('cost', item.get('estimated_cost', 0)):,.0f}"
        for item in data.get("items", [])
    )

    total = data.get("total", 0)
    deductible = data.get("deductible", 0)
    payout = data.get("payout", max(0, total - deductible))

    try:
        response = client.models.generate_content(
            model=IMAGE_GEN_MODEL,
            contents=[
                types.Part.from_text(
                    f"""Create a clean, professional insurance claim cost estimate infographic.

Title: "ClaimSight Repair Estimate — {claim_id}"

Cost Breakdown:
{items_text}

Total Estimate: ${total:,.0f}
Deductible: -${deductible:,.0f}
Expected Payout: ${payout:,.0f}

Style:
- Modern, clean design
- Blue and white color scheme
- Horizontal bar chart for each line item
- Bold total and payout amounts
- Add a small timeline estimate at bottom: "Estimated timeline: 2-3 weeks"
- Professional insurance document look"""
                ),
            ],
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
                image_config=types.ImageConfig(aspect_ratio="4:3"),
            ),
        )

        for part in response.parts:
            if part.inline_data:
                img_bytes = part.inline_data.data
                return {
                    "infographic_base64": base64.b64encode(img_bytes).decode(),
                    "cost_summary": {
                        "items": data.get("items", []),
                        "total": total,
                        "deductible": deductible,
                        "payout": payout,
                    },
                }

        return {
            "note": "Infographic could not be generated as image.",
            "cost_summary": {"items": data.get("items", []), "total": total, "deductible": deductible, "payout": payout},
        }

    except Exception as e:
        return {
            "cost_summary": {"items": data.get("items", []), "total": total, "deductible": deductible, "payout": payout},
            "note": f"Infographic generation failed: {str(e)}. Cost data available as structured JSON.",
        }
