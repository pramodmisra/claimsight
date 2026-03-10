"""ClaimSight Instant Triage Decision tools.

After damage assessment, classifies claim for routing:
- Auto-approve for fast-track payment
- Route to adjuster with pre-filled summary
- Flag for investigation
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


def triage_claim_decision(
    loss_type: str,
    estimated_amount: float,
    deductible: float,
    damage_severity: str,
    fraud_risk_level: str,
    weather_verified: str,
    photo_count: int,
) -> dict:
    """Make an instant triage decision on how to process this claim.

    Args:
        loss_type: Type of loss (property, auto, liability).
        estimated_amount: Total estimated repair/claim amount in dollars.
        deductible: Policyholder's deductible amount.
        damage_severity: Overall damage severity (minor, moderate, severe).
        fraud_risk_level: Fraud risk level from analysis (low, medium, high, critical).
        weather_verified: Weather verification status (confirmed, plausible, inconsistent, unverifiable).
        photo_count: Number of photos documenting the damage.

    Returns:
        dict with triage decision and routing.
    """
    payout = max(0, estimated_amount - deductible)

    # Decision logic
    if fraud_risk_level in ("high", "critical"):
        decision = "investigate"
        reason = f"Fraud risk level is {fraud_risk_level} — requires investigation"
        priority = "high"
        estimated_resolution = "7-14 business days"
    elif weather_verified == "inconsistent":
        decision = "investigate"
        reason = "Weather conditions inconsistent with claim — needs verification"
        priority = "medium"
        estimated_resolution = "5-10 business days"
    elif payout <= 5000 and fraud_risk_level == "low" and photo_count >= 2:
        decision = "auto_approve"
        reason = f"Low-value claim (${payout:,.0f}), low fraud risk, well-documented"
        priority = "low"
        estimated_resolution = "1-2 business days"
    elif damage_severity == "minor" and fraud_risk_level == "low":
        decision = "auto_approve"
        reason = "Minor damage with low fraud risk — fast-track eligible"
        priority = "low"
        estimated_resolution = "1-2 business days"
    elif payout <= 15000 and fraud_risk_level in ("low", "medium"):
        decision = "route_to_adjuster"
        reason = f"Moderate claim (${payout:,.0f}) — standard adjuster review"
        priority = "medium"
        estimated_resolution = "3-5 business days"
    else:
        decision = "route_to_adjuster"
        reason = f"High-value claim (${payout:,.0f}) — senior adjuster review required"
        priority = "high"
        estimated_resolution = "5-7 business days"

    return {
        "decision": decision,
        "reason": reason,
        "priority": priority,
        "estimated_resolution": estimated_resolution,
        "payout_amount": payout,
        "requires_human_review": decision != "auto_approve",
        "next_steps": _get_next_steps(decision),
    }


def _get_next_steps(decision: str) -> list:
    if decision == "auto_approve":
        return [
            "Payment authorization initiated",
            "Policyholder will receive payment details via email",
            "Claim closed — no adjuster visit required",
        ]
    elif decision == "route_to_adjuster":
        return [
            "Claim assigned to available adjuster",
            "Adjuster will review AI assessment and photos",
            "Policyholder contacted within 24 hours to schedule inspection if needed",
        ]
    else:  # investigate
        return [
            "Claim held for Special Investigations Unit review",
            "Additional documentation may be requested",
            "Policyholder will be contacted by investigator",
        ]


def generate_adjuster_brief(
    policyholder_name: str,
    policy_number: str,
    loss_type: str,
    loss_description: str,
    damage_summary: str,
    estimated_amount: float,
    fraud_risk_summary: str,
    weather_summary: str,
    triage_decision: str,
) -> dict:
    """Generate a pre-filled brief for the assigned adjuster.

    Args:
        policyholder_name: Name of the policyholder.
        policy_number: Policy number.
        loss_type: Type of loss.
        loss_description: Description of the incident.
        damage_summary: Summary of all damage documented.
        estimated_amount: AI-estimated repair amount.
        fraud_risk_summary: Summary of fraud analysis results.
        weather_summary: Weather verification summary.
        triage_decision: The triage decision made (auto_approve, route_to_adjuster, investigate).

    Returns:
        dict with the structured adjuster brief.
    """
    client = _get_client()

    prompt = f"""Generate a concise adjuster brief for this insurance claim. Format as a professional summary.

Policyholder: {policyholder_name}
Policy: {policy_number}
Loss Type: {loss_type}
Incident: {loss_description}
Damage: {damage_summary}
AI Estimate: ${estimated_amount:,.0f}
Fraud Risk: {fraud_risk_summary}
Weather: {weather_summary}
Triage: {triage_decision}

Write a 3-paragraph brief: (1) Incident summary, (2) Damage assessment findings, (3) Recommendations and flags.
Keep it factual and professional."""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        return {
            "brief": response.text,
            "policyholder": policyholder_name,
            "policy_number": policy_number,
            "triage_decision": triage_decision,
            "estimated_amount": estimated_amount,
        }
    except Exception as e:
        return {
            "brief": f"Brief generation failed: {str(e)}",
            "policyholder": policyholder_name,
            "policy_number": policy_number,
            "triage_decision": triage_decision,
            "estimated_amount": estimated_amount,
        }
