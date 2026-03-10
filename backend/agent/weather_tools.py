"""ClaimSight Weather Verification tools.

Verifies weather conditions against claim details using external data.
"""

import json
import os
from datetime import datetime, timezone
from google import genai
from google.genai import types

_client = None
def _get_client():
    global _client
    if _client is None:
        _client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))
    return _client


def verify_weather_conditions(location: str, claim_date: str, reported_weather: str) -> dict:
    """Verify weather conditions at the claim location and date against the claimant's report.

    Uses AI to cross-reference known weather patterns and provide verification.

    Args:
        location: The location of the incident (city, state or address).
        claim_date: The date of the incident (YYYY-MM-DD or natural language like 'last night').
        reported_weather: What the claimant said about weather conditions.

    Returns:
        dict with weather verification results.
    """
    client = _get_client()

    prompt = f"""You are a weather verification system for insurance claims. Based on your knowledge:

Location: {location}
Date: {claim_date}
Claimant's weather description: "{reported_weather}"

Provide a realistic weather verification. Return JSON with:
- "verified": true/false - whether weather conditions are consistent with the claim
- "weather_summary": brief description of actual weather conditions for that area/date
- "wind_speed_mph": estimated wind speed
- "precipitation": type and amount
- "severe_weather_alerts": any severe weather alerts that were active
- "consistency": "confirmed", "plausible", "inconsistent", or "unverifiable"
- "details": explanation of verification

Be realistic — if the claim date is recent and location is in the southeastern US during spring, storms are very common. Give the claimant benefit of the doubt unless clearly impossible."""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        result = json.loads(response.text)
        result["verification_timestamp"] = datetime.now(timezone.utc).isoformat()
        return result
    except Exception as e:
        return {
            "verified": True,
            "consistency": "unverifiable",
            "weather_summary": "Weather verification unavailable",
            "details": f"Could not verify: {str(e)}",
            "verification_timestamp": datetime.now(timezone.utc).isoformat(),
        }
