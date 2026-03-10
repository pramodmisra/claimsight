"""ClaimSight Sentiment Detection tools.

Real-time sentiment and emotion detection during conversation.
Adapts agent behavior based on policyholder's emotional state.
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


def analyze_sentiment(recent_messages: str) -> dict:
    """Analyze the policyholder's emotional state from recent conversation messages.

    Args:
        recent_messages: JSON string of the last 3-5 messages from the policyholder.
            Example: '["A tree fell on my house", "Im really worried about the cost", "This is so stressful"]'

    Returns:
        dict with sentiment analysis and recommended agent behavior adjustments.
    """
    client = _get_client()

    try:
        messages = json.loads(recent_messages)
    except (json.JSONDecodeError, TypeError):
        messages = [recent_messages]

    messages_text = "\n".join(f"- {m}" for m in messages)

    prompt = f"""Analyze the emotional state of this insurance claimant based on their recent messages:

{messages_text}

Return JSON with:
- "primary_emotion": one of ["calm", "worried", "frustrated", "distressed", "angry", "confused", "relieved"]
- "intensity": 1-10 (1=barely detectable, 10=extreme)
- "sentiment_score": -1.0 to 1.0 (-1=very negative, 0=neutral, 1=very positive)
- "needs_empathy": true/false
- "needs_clarification": true/false
- "recommended_tone": brief instruction for how the agent should adjust its communication
- "suggested_response_prefix": an empathetic opening phrase the agent should use (or empty string if not needed)
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        return json.loads(response.text)
    except Exception as e:
        return {
            "primary_emotion": "unknown",
            "intensity": 5,
            "sentiment_score": 0.0,
            "needs_empathy": True,
            "needs_clarification": False,
            "recommended_tone": "Maintain warm, professional tone",
            "suggested_response_prefix": "",
        }
