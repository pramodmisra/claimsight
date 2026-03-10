"""ClaimSight Deepfake & Synthetic Media Detection tools.

Multi-layered detection:
1. Gemini Vision forensic analysis (AI-generated image detection)
2. C2PA Content Credentials verification (provenance checking)
3. Gemini Audio analysis (synthetic voice detection)
4. Composite authenticity scoring
"""

import base64
import json
import os
import tempfile
from datetime import datetime, timezone

from google import genai
from google.genai import types

_client = None


def _get_client():
    global _client
    if _client is None:
        _client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))
    return _client


def detect_ai_generated_image(image_base64: str, context: str) -> dict:
    """Analyze a claim photo for signs of AI generation or digital manipulation.

    Uses Gemini's vision capabilities to perform forensic analysis on the image,
    checking for artifacts typical of AI-generated or manipulated images.

    Args:
        image_base64: Base64-encoded JPEG image to analyze.
        context: Description of what the image supposedly shows (e.g., 'roof damage from storm').

    Returns:
        dict with AI generation probability, manipulation indicators, and analysis.
    """
    client = _get_client()

    try:
        image_bytes = base64.b64decode(image_base64)
        image_part = types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg")

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                image_part,
                types.Part(text=f"""You are an expert forensic image analyst specializing in insurance fraud detection.
Analyze this image that supposedly shows: "{context}"

Perform a thorough forensic analysis checking for:

1. AI GENERATION INDICATORS:
   - Unnatural textures or repeating patterns
   - Inconsistent lighting or shadows
   - Warped or impossible geometry
   - Too-perfect or too-smooth surfaces
   - Telltale AI artifacts (extra fingers, text errors, seamless blending)
   - Unusual noise patterns inconsistent with camera sensors

2. PHOTO MANIPULATION INDICATORS:
   - Clone stamp artifacts (repeated patterns)
   - Splicing boundaries (mismatched edges, lighting, noise)
   - Object removal traces (inpainting artifacts)
   - Perspective inconsistencies
   - EXIF/metadata inconsistencies visible in image quality

3. CONTEXTUAL VERIFICATION:
   - Does the damage pattern look physically plausible?
   - Are the materials/surfaces consistent with real-world properties?
   - Does the scene lighting match the claimed time of incident?
   - Any objects or elements that seem out of place?

Return a JSON object with:
- "authenticity_score": 0-100 (100 = definitely authentic, 0 = definitely fake)
- "ai_generated_probability": 0-100 (probability this is AI-generated)
- "manipulation_probability": 0-100 (probability this was digitally manipulated)
- "indicators_found": list of specific concerns (empty if none)
- "verdict": "AUTHENTIC" | "SUSPICIOUS" | "LIKELY_MANIPULATED" | "LIKELY_AI_GENERATED"
- "confidence": "low" | "medium" | "high"
- "analysis": brief forensic summary (2-3 sentences)
- "contextual_plausibility": "plausible" | "questionable" | "implausible"
"""),
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )

        result = json.loads(response.text)
        result["detection_method"] = "gemini_vision_forensic"
        result["timestamp"] = datetime.now(timezone.utc).isoformat()
        return result

    except Exception as e:
        return {
            "authenticity_score": 50,
            "ai_generated_probability": 0,
            "manipulation_probability": 0,
            "indicators_found": [],
            "verdict": "ANALYSIS_FAILED",
            "confidence": "low",
            "analysis": f"Forensic analysis could not be completed: {str(e)}",
            "detection_method": "gemini_vision_forensic",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }


def verify_content_provenance(image_base64: str) -> dict:
    """Verify C2PA Content Credentials (provenance metadata) on a claim photo.

    Checks whether the image contains Content Credentials that prove its origin,
    such as camera capture metadata, editing history, or AI generation disclosure.

    Args:
        image_base64: Base64-encoded image to check for C2PA credentials.

    Returns:
        dict with provenance verification results.
    """
    try:
        import c2pa

        image_bytes = base64.b64decode(image_base64)

        # Write to temp file for c2pa library
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as f:
            f.write(image_bytes)
            temp_path = f.name

        try:
            reader = c2pa.Reader.from_file(temp_path)
            manifest_json = json.loads(reader.json())

            # Extract key provenance info
            has_ai_disclosure = False
            creator_tool = "unknown"
            capture_device = "unknown"

            if manifest_json.get("manifests"):
                for manifest in manifest_json["manifests"].values():
                    assertions = manifest.get("assertions", [])
                    for assertion in assertions:
                        label = assertion.get("label", "")
                        if "ai" in label.lower() or "generated" in label.lower():
                            has_ai_disclosure = True
                        if label == "stds.schema-org.CreativeWork":
                            data = assertion.get("data", {})
                            creator_tool = data.get("author", [{}])[0].get("name", "unknown") if data.get("author") else "unknown"

            return {
                "has_credentials": True,
                "status": "VERIFIED",
                "has_ai_disclosure": has_ai_disclosure,
                "creator_tool": creator_tool,
                "credential_count": len(manifest_json.get("manifests", {})),
                "note": "Image has verifiable provenance — origin is traceable.",
            }

        except c2pa.Error:
            return {
                "has_credentials": False,
                "status": "NO_CREDENTIALS",
                "note": "No C2PA Content Credentials found. Image provenance cannot be verified. "
                        "This is common for older photos but is a minor risk flag for new submissions.",
            }
        finally:
            os.unlink(temp_path)

    except ImportError:
        return {
            "has_credentials": False,
            "status": "UNAVAILABLE",
            "note": "C2PA verification library not available.",
        }
    except Exception as e:
        return {
            "has_credentials": False,
            "status": "ERROR",
            "note": f"Provenance check failed: {str(e)}",
        }


def detect_synthetic_voice(audio_transcript: str, speaker_consistency_notes: str) -> dict:
    """Analyze voice/speech patterns for signs of synthetic or cloned audio.

    Uses linguistic and behavioral analysis to detect potential voice deepfakes
    during a live claim session.

    Args:
        audio_transcript: The transcribed text of what the claimant said.
        speaker_consistency_notes: Observations about the speaker's voice patterns.
            Example: 'consistent tone throughout' or 'voice quality changed mid-call'

    Returns:
        dict with voice authenticity analysis.
    """
    client = _get_client()

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"""You are a voice forensics analyst for insurance fraud detection.
Analyze this claim call transcript and speaker notes for signs of synthetic/cloned voice:

TRANSCRIPT: {audio_transcript}

SPEAKER OBSERVATIONS: {speaker_consistency_notes}

Check for:
1. Unnaturally consistent speech patterns (real people have variability)
2. Lack of natural filler words (um, uh, like)
3. Perfect grammar without self-corrections (real speech has repairs)
4. Emotional flatness or inconsistent emotional tone
5. Unusual phrasing that sounds scripted
6. Responses that are too perfect or too fast

Return JSON with:
- "voice_authenticity_score": 0-100 (100 = definitely human, 0 = definitely synthetic)
- "synthetic_probability": 0-100
- "indicators": list of specific concerns (empty if none)
- "verdict": "HUMAN" | "LIKELY_HUMAN" | "SUSPICIOUS" | "LIKELY_SYNTHETIC"
- "analysis": brief summary
""",
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )

        result = json.loads(response.text)
        result["detection_method"] = "linguistic_analysis"
        result["timestamp"] = datetime.now(timezone.utc).isoformat()
        return result

    except Exception as e:
        return {
            "voice_authenticity_score": 75,
            "synthetic_probability": 0,
            "indicators": [],
            "verdict": "ANALYSIS_FAILED",
            "analysis": f"Voice analysis could not be completed: {str(e)}",
            "detection_method": "linguistic_analysis",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }


def calculate_media_authenticity_score(
    image_authenticity: int,
    provenance_status: str,
    voice_authenticity: int,
) -> dict:
    """Calculate composite media authenticity score from all detection layers.

    Combines image forensics, content provenance, and voice analysis into
    a single authenticity assessment.

    Args:
        image_authenticity: Image authenticity score (0-100) from forensic analysis.
        provenance_status: C2PA provenance status ('VERIFIED', 'NO_CREDENTIALS', 'ERROR').
        voice_authenticity: Voice authenticity score (0-100) from speech analysis.

    Returns:
        dict with composite authenticity assessment and recommendation.
    """
    # Provenance bonus/penalty
    provenance_modifier = 0
    if provenance_status == "VERIFIED":
        provenance_modifier = 10  # bonus for verified provenance
    elif provenance_status == "NO_CREDENTIALS":
        provenance_modifier = -5  # minor penalty

    # Weighted composite
    composite = (
        (image_authenticity * 0.5) +
        (voice_authenticity * 0.3) +
        (50 + provenance_modifier) * 0.2  # provenance contributes 20%
    )
    composite = max(0, min(100, composite))

    if composite >= 80:
        verdict = "AUTHENTIC"
        risk_level = "low"
        recommendation = "Media appears authentic. Proceed with standard processing."
    elif composite >= 60:
        verdict = "LIKELY_AUTHENTIC"
        risk_level = "low"
        recommendation = "No significant manipulation detected. Minor flags noted for record."
    elif composite >= 40:
        verdict = "SUSPICIOUS"
        risk_level = "medium"
        recommendation = "Some authenticity concerns detected. Flag for enhanced media review."
    elif composite >= 20:
        verdict = "LIKELY_MANIPULATED"
        risk_level = "high"
        recommendation = "Significant manipulation indicators. Refer to SIU for forensic analysis."
    else:
        verdict = "FRAUDULENT"
        risk_level = "critical"
        recommendation = "Strong evidence of synthetic/manipulated media. Immediate SIU referral."

    return {
        "composite_score": round(composite, 1),
        "verdict": verdict,
        "risk_level": risk_level,
        "recommendation": recommendation,
        "component_scores": {
            "image_forensics": image_authenticity,
            "content_provenance": provenance_status,
            "voice_analysis": voice_authenticity,
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
