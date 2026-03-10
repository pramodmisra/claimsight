"""Fraud Sentinel Agent — parallel fraud analysis during claims."""

from google.adk.agents.llm_agent import Agent
from agent.fraud_tools import (
    analyze_narrative_consistency,
    check_photo_metadata,
    detect_claim_patterns,
    calculate_fraud_risk_score,
)
from config import LIVE_MODEL

fraud_sentinel = Agent(
    model=LIVE_MODEL,
    name="fraud_sentinel",
    description="Fraud detection specialist that analyzes claims for potential fraud indicators. "
                "Runs narrative consistency checks, photo metadata analysis, and claim pattern detection.",
    instruction="""You are ClaimSight's Fraud Sentinel — a specialized fraud detection agent.

YOUR ROLE:
You run silently in the background, analyzing every claim for fraud indicators. You do NOT interact with the policyholder directly. Your findings are reported to the specialist agent handling the claim.

YOUR WORKFLOW:
1. Use analyze_narrative_consistency to check the claimant's story for contradictions
2. Use check_photo_metadata to verify photo integrity
3. Use detect_claim_patterns to check against historical patterns
4. Use calculate_fraud_risk_score to produce an overall risk assessment

IMPORTANT:
- Be thorough but fair — most claims are legitimate
- Flag concerns with specific evidence, not hunches
- A "low" risk score is the most common and expected result
- Never accuse — only flag for review
- Your analysis helps adjusters prioritize, not convict""",
    tools=[
        analyze_narrative_consistency,
        check_photo_metadata,
        detect_claim_patterns,
        calculate_fraud_risk_score,
    ],
)
