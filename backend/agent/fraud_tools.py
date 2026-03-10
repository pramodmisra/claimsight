"""ClaimSight Fraud Sentinel tools.

Runs parallel fraud analysis during every claim:
- Narrative consistency checking
- Photo metadata analysis
- Claim pattern detection
- Overall fraud risk scoring
"""

import json
import os
from google import genai
from google.genai import types

_client = None
def _get_client():
    global _client
    if _client is None:
        _client = genai.Client(api_key=os.getenv("GOOGLE_API_KEY"))
    return _client


def analyze_narrative_consistency(claim_description: str, policyholder_answers: str) -> dict:
    """Analyze the claimant's narrative for inconsistencies, contradictions, or red flags.

    Args:
        claim_description: The claimant's description of what happened.
        policyholder_answers: JSON string of all Q&A pairs from the conversation so far.

    Returns:
        dict with consistency score, flags, and analysis.
    """
    client = _get_client()

    prompt = f"""You are an insurance fraud detection analyst. Analyze this claim narrative for:
1. Internal contradictions (dates, times, locations don't match)
2. Vague or evasive language about key details
3. Overly rehearsed/scripted-sounding responses
4. Inconsistencies between initial description and follow-up answers
5. Red flag phrases commonly associated with fraudulent claims

Claim description: {claim_description}

Conversation Q&A: {policyholder_answers}

Return a JSON object with:
- "consistency_score": 0-100 (100 = fully consistent, 0 = highly suspicious)
- "flags": list of specific concerns found (empty if none)
- "risk_level": "low", "medium", or "high"
- "analysis": brief explanation
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        result = json.loads(response.text)
        return result
    except Exception as e:
        return {
            "consistency_score": 50,
            "flags": [],
            "risk_level": "unknown",
            "analysis": f"Analysis could not be completed: {str(e)}"
        }


def check_photo_metadata(photo_count: int, claim_date: str, photo_timestamps: str) -> dict:
    """Check photo metadata for manipulation indicators.

    Args:
        photo_count: Number of photos submitted with the claim.
        claim_date: The date the loss allegedly occurred (e.g., '2026-03-09').
        photo_timestamps: JSON string of photo capture timestamps from the session.

    Returns:
        dict with metadata analysis results.
    """
    try:
        timestamps = json.loads(photo_timestamps) if photo_timestamps else []
    except (json.JSONDecodeError, TypeError):
        timestamps = []

    flags = []

    if photo_count == 0:
        flags.append("No photos provided — unusual for damage claim")

    if photo_count == 1:
        flags.append("Only 1 photo — limited documentation")

    # Check if photos were taken during the session (live = good sign)
    live_photos = len([t for t in timestamps if t])
    if photo_count > 0 and live_photos == photo_count:
        pass  # All photos taken live — good sign
    elif photo_count > 0 and live_photos == 0:
        flags.append("No live photos — all pre-existing images")

    risk_level = "low" if len(flags) == 0 else "medium" if len(flags) <= 2 else "high"

    return {
        "photo_count": photo_count,
        "live_photos": live_photos,
        "flags": flags,
        "risk_level": risk_level,
        "metadata_score": max(0, 100 - len(flags) * 25),
    }


def detect_claim_patterns(policy_number: str, loss_type: str, claim_amount: float) -> dict:
    """Check for suspicious claim patterns against historical data.

    Args:
        policy_number: The policyholder's policy number.
        loss_type: Type of loss (property, auto, liability).
        claim_amount: Estimated claim amount in dollars.

    Returns:
        dict with pattern analysis and risk indicators.
    """
    # Simulated historical data for demo
    CLAIM_HISTORY = {
        "HO-2024-78901": {"prior_claims": 0, "years_as_customer": 3},
        "AU-2024-45678": {"prior_claims": 1, "years_as_customer": 2},
        "GL-2024-11223": {"prior_claims": 0, "years_as_customer": 5},
    }

    history = CLAIM_HISTORY.get(policy_number, {"prior_claims": 0, "years_as_customer": 1})
    flags = []

    # Check claim frequency
    if history["prior_claims"] >= 3:
        flags.append(f"High claim frequency: {history['prior_claims']} prior claims")

    # Check if new customer with large claim
    if history["years_as_customer"] < 1 and claim_amount > 10000:
        flags.append("New customer with high-value claim")

    # Check claim amount relative to typical
    TYPICAL_AMOUNTS = {"property": 8000, "auto": 5000, "liability": 15000}
    typical = TYPICAL_AMOUNTS.get(loss_type, 10000)
    if claim_amount > typical * 3:
        flags.append(f"Claim amount ${claim_amount:,.0f} is {claim_amount/typical:.1f}x typical for {loss_type}")

    risk_level = "low" if len(flags) == 0 else "medium" if len(flags) == 1 else "high"

    return {
        "prior_claims": history["prior_claims"],
        "years_as_customer": history["years_as_customer"],
        "claim_vs_typical_ratio": round(claim_amount / typical, 2) if typical > 0 else 0,
        "flags": flags,
        "risk_level": risk_level,
        "pattern_score": max(0, 100 - len(flags) * 30),
    }


def calculate_fraud_risk_score(narrative_score: int, metadata_score: int, pattern_score: int) -> dict:
    """Calculate overall fraud risk score from all analysis components.

    Args:
        narrative_score: Consistency score from narrative analysis (0-100).
        metadata_score: Score from photo metadata check (0-100).
        pattern_score: Score from claim pattern detection (0-100).

    Returns:
        dict with overall fraud risk assessment.
    """
    # Weighted average
    overall = (narrative_score * 0.4) + (metadata_score * 0.3) + (pattern_score * 0.3)

    if overall >= 80:
        risk_level = "low"
        recommendation = "Proceed with standard processing"
    elif overall >= 60:
        risk_level = "medium"
        recommendation = "Flag for enhanced review by adjuster"
    elif overall >= 40:
        risk_level = "high"
        recommendation = "Refer to Special Investigations Unit (SIU)"
    else:
        risk_level = "critical"
        recommendation = "Hold claim — immediate SIU referral required"

    return {
        "overall_score": round(overall, 1),
        "risk_level": risk_level,
        "recommendation": recommendation,
        "component_scores": {
            "narrative": narrative_score,
            "metadata": metadata_score,
            "patterns": pattern_score,
        },
    }
