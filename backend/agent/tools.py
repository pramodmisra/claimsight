"""ClaimSight agent tools.

All tools are plain functions — ADK auto-wraps them as FunctionTool.
Return type must be dict. No default parameter values. Docstrings required.
"""

import uuid
from datetime import datetime, timezone


# --- Demo policyholder data (replaces Firestore in dev) ---
DEMO_POLICYHOLDERS = {
    "HO-2024-78901": {
        "name": "John Smith",
        "policy_number": "HO-2024-78901",
        "type": "homeowners",
        "coverage": "$350,000",
        "deductible": "$1,000",
        "deductible_amount": 1000.0,
        "email": "john.smith@example.com",
        "address": "1234 Oak Lane, Atlanta, GA 30301",
    },
    "AU-2024-45678": {
        "name": "Sarah Johnson",
        "policy_number": "AU-2024-45678",
        "type": "auto",
        "coverage": "$100,000",
        "deductible": "$500",
        "deductible_amount": 500.0,
        "email": "sarah.j@example.com",
        "vehicle": "2023 Toyota Camry, Silver, VIN: 4T1BF1FK5CU123456",
    },
    "GL-2024-11223": {
        "name": "Mike Davis",
        "policy_number": "GL-2024-11223",
        "type": "general_liability",
        "coverage": "$1,000,000",
        "deductible": "$2,500",
        "deductible_amount": 2500.0,
        "email": "mike.davis@example.com",
        "business": "Davis Construction LLC",
    },
}

# Name lookup index
_NAME_INDEX = {p["name"].lower(): p for p in DEMO_POLICYHOLDERS.values()}

# In-memory claims store
CLAIMS_STORE: dict = {}


def policy_lookup(query: str) -> dict:
    """Look up a policyholder by name or policy number.

    Args:
        query: The policyholder's name or policy number to search for.

    Returns:
        dict with policyholder details or error message.
    """
    # Try policy number first
    if query.upper() in DEMO_POLICYHOLDERS:
        return DEMO_POLICYHOLDERS[query.upper()]

    # Try name (case-insensitive)
    query_lower = query.lower()
    for name, data in _NAME_INDEX.items():
        if query_lower in name or name in query_lower:
            return data

    return {"error": f"No policy found for '{query}'. Please verify and try again."}


def damage_assessment(damage_type: str, description: str, severity: str, location: str) -> dict:
    """Record a damage assessment based on visual observation.

    Args:
        damage_type: Type of damage observed (e.g., roof, water, structural, vehicle).
        description: Detailed description of the damage seen.
        severity: Severity level - must be one of: minor, moderate, severe.
        location: Where the damage is located on the property or vehicle.

    Returns:
        dict with structured damage assessment.
    """
    return {
        "damage_type": damage_type,
        "description": description,
        "severity": severity,
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "recommended_next_steps": _get_next_steps(severity),
    }


def _get_next_steps(severity: str) -> list:
    if severity == "severe":
        return ["emergency_tarp", "adjuster_inspection_priority", "contractor_estimate"]
    elif severity == "moderate":
        return ["adjuster_inspection", "contractor_estimate"]
    return ["photo_documentation", "monitor"]


def photo_capture(description: str, claim_id: str, damage_area: str) -> dict:
    """Capture and save a photo from the current video stream for documentation.

    Args:
        description: What the photo shows (e.g., 'cracked shingles on northeast roof section').
        claim_id: The claim ID this photo belongs to.
        damage_area: Which damage area this photo documents.

    Returns:
        dict with photo reference, metadata, and base64 image if available.
    """
    photo_id = f"photo_{uuid.uuid4().hex[:8]}"

    # Try to grab latest video frame from session buffer
    image_base64 = ""
    try:
        from main import SESSION_FRAMES
        # Get any active session's frame (single-user demo)
        for sid, frame in SESSION_FRAMES.items():
            if frame:
                image_base64 = frame
                break
    except ImportError:
        pass

    result = {
        "photo_id": photo_id,
        "description": description,
        "damage_area": damage_area,
        "claim_id": claim_id,
        "captured_at": datetime.now(timezone.utc).isoformat(),
        "storage_path": f"claims/{claim_id}/{photo_id}.jpg",
        "status": "captured",
    }

    if image_base64:
        result["image"] = image_base64
        result["status"] = "captured_with_image"
    else:
        result["status"] = "captured_metadata_only"
        result["note"] = "No live video frame available. Photo metadata recorded."

    return result


def estimate_repair(damage_items: str, deductible: float) -> dict:
    """Generate a repair cost estimate based on assessed damage items.

    Args:
        damage_items: JSON string of damage items, each with 'item' and 'estimated_cost' keys.
            Example: '[{"item": "Roof shingles", "estimated_cost": 3200}, {"item": "Water damage", "estimated_cost": 1500}]'
        deductible: The policyholder's deductible amount in dollars.

    Returns:
        dict with itemized cost breakdown and expected payout.
    """
    import json
    try:
        items = json.loads(damage_items)
    except (json.JSONDecodeError, TypeError):
        return {"error": "Invalid damage_items format. Must be valid JSON array."}

    total = sum(item.get("estimated_cost", 0) for item in items)
    payout = max(0, total - deductible)

    return {
        "items": items,
        "total_estimate": total,
        "deductible": deductible,
        "expected_payout": payout,
        "currency": "USD",
        "disclaimer": "This is a preliminary AI-generated estimate. Final amounts determined by adjuster.",
    }


def submit_fnol(
    policyholder_name: str,
    policy_number: str,
    loss_type: str,
    loss_date: str,
    loss_description: str,
    damage_description: str,
    estimated_total: float,
    photos_captured: int,
) -> dict:
    """Submit the First Notice of Loss (FNOL) claim form.

    Args:
        policyholder_name: Full name of the policyholder.
        policy_number: The policy number.
        loss_type: Type of loss (property, auto, liability).
        loss_date: Date the loss occurred (YYYY-MM-DD or description like 'last night').
        loss_description: Description of what happened.
        damage_description: Summary of all damage observed.
        estimated_total: Total estimated repair cost in dollars.
        photos_captured: Number of photos captured during assessment.

    Returns:
        dict with claim confirmation details.
    """
    claim_id = f"CLM-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

    claim = {
        "claim_id": claim_id,
        "policyholder_name": policyholder_name,
        "policy_number": policy_number,
        "loss_type": loss_type,
        "loss_date": loss_date,
        "loss_description": loss_description,
        "damage_description": damage_description,
        "estimated_total": estimated_total,
        "photos_captured": photos_captured,
        "status": "submitted",
        "submitted_at": datetime.now(timezone.utc).isoformat(),
    }

    CLAIMS_STORE[claim_id] = claim

    return {
        "claim_id": claim_id,
        "status": "submitted",
        "message": f"Claim {claim_id} has been successfully submitted. "
                   f"The policyholder will receive a confirmation email shortly.",
    }


def send_summary(claim_id: str, email: str) -> dict:
    """Send the claim summary to the policyholder via email.

    Args:
        claim_id: The claim ID to send summary for.
        email: Email address to send the summary to.

    Returns:
        dict with send confirmation.
    """
    claim = CLAIMS_STORE.get(claim_id)
    if not claim:
        return {"error": f"Claim {claim_id} not found."}

    return {
        "status": "sent",
        "email": email,
        "claim_id": claim_id,
        "message": f"Claim summary for {claim_id} sent to {email}.",
    }
