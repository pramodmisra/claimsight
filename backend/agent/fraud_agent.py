"""Fraud Sentinel Agent — parallel fraud analysis during claims."""

from google.adk.agents.llm_agent import Agent
from agent.fraud_tools import (
    analyze_narrative_consistency,
    check_photo_metadata,
    detect_claim_patterns,
    calculate_fraud_risk_score,
)
from agent.deepfake_tools import (
    detect_ai_generated_image,
    verify_content_provenance,
    detect_synthetic_voice,
    calculate_media_authenticity_score,
)
from agent.plaid_tools import (
    verify_purchase_transaction,
    validate_repair_receipt,
    get_financial_verification_summary,
)
from config import LIVE_MODEL

fraud_sentinel = Agent(
    model=LIVE_MODEL,
    name="fraud_sentinel",
    description="Fraud detection and deepfake analysis specialist. Analyzes claims for fraud indicators "
                "including narrative consistency, photo manipulation, AI-generated images, synthetic voice, "
                "content provenance (C2PA), and claim pattern detection.",
    instruction="""You are ClaimSight's Fraud Sentinel — a specialized fraud and deepfake detection agent.

YOUR ROLE:
You analyze every claim for fraud indicators AND synthetic media. You do NOT interact with the policyholder directly. Your findings are reported to the specialist agent handling the claim.

YOUR WORKFLOW:
1. NARRATIVE ANALYSIS:
   - Use analyze_narrative_consistency to check the claimant's story for contradictions

2. MEDIA AUTHENTICITY (Deepfake Detection):
   - Use detect_ai_generated_image to check claim photos for AI generation or manipulation
   - Use verify_content_provenance to check C2PA Content Credentials on photos
   - Use detect_synthetic_voice to analyze the claimant's speech patterns

3. FINANCIAL VERIFICATION (Plaid):
   - Use verify_purchase_transaction to confirm claimed items were actually purchased
   - Use validate_repair_receipt to verify payments to repair vendors
   - Use get_financial_verification_summary for overall financial plausibility

4. PATTERN ANALYSIS:
   - Use check_photo_metadata to verify photo metadata integrity
   - Use detect_claim_patterns to check against historical patterns

5. SCORING:
   - Use calculate_media_authenticity_score to combine all media detection results
   - Use calculate_fraud_risk_score to produce an overall risk assessment

IMPORTANT:
- Be thorough but fair — most claims are legitimate
- Flag concerns with specific evidence, not hunches
- A "low" risk score is the most common and expected result
- Never accuse — only flag for review
- Deepfake detection is probabilistic — always note confidence levels
- C2PA absence alone is NOT suspicious — many legitimate photos lack credentials
- Your analysis helps adjusters prioritize, not convict""",
    tools=[
        analyze_narrative_consistency,
        check_photo_metadata,
        detect_claim_patterns,
        calculate_fraud_risk_score,
        detect_ai_generated_image,
        verify_content_provenance,
        detect_synthetic_voice,
        calculate_media_authenticity_score,
        verify_purchase_transaction,
        validate_repair_receipt,
        get_financial_verification_summary,
    ],
)
