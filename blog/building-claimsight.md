---
title: "Building ClaimSight: A Multi-Agent AI Claims System with Google ADK and Gemini"
published: false
description: "How we built a 6-agent insurance claims system using Google's Agent Development Kit, Gemini 2.5 Flash, deepfake detection, and Plaid financial verification — for the Gemini Live Agent Challenge."
tags: googlecloud, ai, agents, hackathon
cover_image: ""
canonical_url: ""
series: ""
---

*This article was created for the purposes of entering the Gemini Live Agent Challenge hackathon.*

**#GeminiLiveAgentChallenge**

---

## The Problem: Insurance Claims Are Broken

Filing an insurance claim should not feel like a second disaster. Yet the average property claim call takes **25 minutes**, costs insurers **$40 per claim** to process, and the industry hemorrhages **$80 billion per year** to fraud. Policyholders spend hours on hold, repeat their story to multiple agents, and wait weeks for resolution. Adjusters drown in paperwork, and fraud investigators are perpetually understaffed.

The core problem is that claims intake is a sequential, human-bottleneck process: triage, specialist assessment, documentation, fraud screening, and filing all happen one at a time. What if they could happen in parallel, driven by specialized AI agents that collaborate in real time?

That is what we built.

## The Solution: ClaimSight

**ClaimSight** is a multi-agent AI system that handles insurance claims from first contact to FNOL (First Notice of Loss) submission. A policyholder opens the web app, describes what happened, and a team of six AI agents collaborates to:

1. Verify their identity and policy
2. Route them to the right specialist (property, auto, or liability)
3. Assess damage through photos and conversation
4. Generate annotated damage photos, repair visualizations, and cost infographics
5. Run parallel fraud detection (narrative analysis, deepfake detection, financial verification)
6. Cross-reference weather data for storm claims
7. File the claim and email a summary

The entire flow takes minutes instead of days.

**Live demo:** [https://claimsight-94568440131.us-central1.run.app](https://claimsight-94568440131.us-central1.run.app)
**Source code:** [https://github.com/pramodmisra/claimsight](https://github.com/pramodmisra/claimsight)

## Architecture Deep Dive: 6 Agents, 24 Tools

ClaimSight's architecture follows a triage-and-delegate pattern. One root agent handles intake, then transfers to domain specialists while background agents run fraud and weather verification in parallel.

```
                         +---------------------+
                         |   POLICYHOLDER      |
                         |   (React 19 UI)     |
                         +----------+----------+
                                    |
                              WebSocket /ws/claim-session
                                    |
                         +----------v----------+
                         |  FastAPI + ADK       |
                         |  Runner              |
                         +----------+----------+
                                    |
                    +---------------+---------------+
                    |                               |
          +---------v---------+           +---------v---------+
          | TRIAGE AGENT      |           | FRAUD SENTINEL    |
          | (claimsight_      |           | (11 tools)        |
          |  triage)          |           | - Narrative       |
          | 1 tool:           |           | - Photo metadata  |
          |  policy_lookup    |           | - Deepfake (3)    |
          +---+-----+-----+--+           | - Plaid (3)       |
              |     |     |               | - Pattern detect  |
              v     v     v               | - Risk scoring    |
          +---+-+ +-+-+ +-+---+          +---------+---------+
          |MAYA | |ALEX| |JORDAN|                   |
          |Prop.| |Auto| |Liab. |         +---------v---------+
          |18   | |6   | |5     |         | WEATHER VERIFIER  |
          |tools| |tools| |tools|         | 1 tool:           |
          +-----+ +----+ +-----+         | verify_weather    |
                                          +-------------------+
```

Here is how the agents break down:

- **Triage Agent** (`claimsight_triage`): The front door. Greets the caller, looks up their policy, determines claim type, and transfers to the right specialist.
- **Maya** (`maya_property`): Property damage specialist with 18 tools. Handles roof, water, fire, and storm damage. Can annotate photos, generate repair visualizations, verify weather, and run financial checks.
- **Alex** (`alex_auto`): Auto claims specialist. Handles collisions, theft, and vehicle damage with systematic four-side documentation.
- **Jordan** (`jordan_liability`): Liability specialist. Handles bodily injury and third-party claims with legally careful language.
- **Fraud Sentinel** (`fraud_sentinel`): Background fraud analysis with 11 tools covering narrative consistency, photo forensics, deepfake detection, C2PA provenance verification, and Plaid financial verification.
- **Weather Verifier** (`weather_verifier`): Cross-references claimed weather events against historical data for storm claims.

## How Google ADK Works

Google's Agent Development Kit (ADK) is the backbone of ClaimSight. The mental model is simple: you define agents as Python objects with a model, instructions, tools, and sub-agents. ADK handles the orchestration, including automatic agent transfers.

Here is the actual triage agent definition from our codebase:

```python
from google.adk.agents.llm_agent import Agent

triage_agent = Agent(
    model="gemini-2.5-flash",
    name="claimsight_triage",
    description="ClaimSight triage agent -- initial claims intake and routing.",
    instruction="""You are ClaimSight's triage agent. You're the first voice
    a policyholder hears.

    YOUR JOB:
    1. Greet the caller warmly
    2. Ask for their name or policy number
    3. Use policy_lookup to verify their identity
    4. Determine the claim type and transfer to the right specialist:
       - Property damage -> transfer to maya_property
       - Auto accident -> transfer to alex_auto
       - Liability -> transfer to jordan_liability
    ...""",
    tools=[policy_lookup],
    sub_agents=[maya_property, alex_auto, jordan_liability,
                fraud_sentinel, weather_verifier],
)
```

Three ADK patterns made this project work:

**1. Plain function tools.** Every tool is just a Python function with type hints and a docstring. ADK wraps it as a `FunctionTool` automatically. No decorators, no registration -- just write a function and pass it to the agent.

```python
def policy_lookup(query: str) -> dict:
    """Look up a policyholder by name or policy number.

    Args:
        query: The policyholder's name or policy number to search for.

    Returns:
        dict with policyholder details or error message.
    """
    if query.upper() in DEMO_POLICYHOLDERS:
        return DEMO_POLICYHOLDERS[query.upper()]
    # ... name search fallback
    return {"error": f"No policy found for '{query}'."}
```

**2. Sub-agent auto-transfer.** When you list agents in `sub_agents`, ADK automatically generates a `transfer_to_agent` tool. The LLM decides when to call it based on the conversation context. No explicit routing logic needed -- the instruction text is enough.

**3. Runner.run_async() streaming.** The runner yields events as the agent processes a turn. Each event can contain text, function calls, or function responses. This is what powers the real-time tool call visibility in our frontend:

```python
runner = Runner(
    app_name="claimsight",
    agent=root_agent,
    session_service=InMemorySessionService(),
)

async for event in runner.run_async(
    user_id=user_id,
    session_id=session_id,
    new_message=content,
):
    for part in event.content.parts:
        if hasattr(part, 'function_call') and part.function_call:
            # Send tool call to frontend in real time
            await ws.send_json({
                "type": "tool_call",
                "tool": part.function_call.name,
                "args": dict(part.function_call.args),
            })
```

## The WOW Moments

### AI-Annotated Damage Photos

When a policyholder uploads a photo of damage, Maya does not just describe it. She sends the photo to **Gemini 3.1 Flash Image Preview** (the image generation model) with a prompt to annotate it: red circles for severe damage, yellow for moderate, green for minor, with arrows and text labels. The annotated image is sent back to the frontend gallery in real time.

### Repair Visualization

Using the same image generation model, ClaimSight takes the damage photo and generates a "post-repair" visualization -- showing the policyholder what their property will look like after professional restoration. This is done by prompting Gemini to edit the damage photo to show the repaired state while maintaining the same camera angle and lighting.

### Cost Infographic

Instead of a plain text cost breakdown, ClaimSight generates a visual infographic with bar charts, itemized costs, deductible calculations, and expected payout -- all rendered as an image by Gemini.

### 3-Layer Deepfake Detection

The Fraud Sentinel runs a three-layer media authenticity check:

1. **Gemini Vision Forensic Analysis**: The image is sent to Gemini 2.5 Flash with a detailed forensic prompt that checks for AI generation artifacts (unnatural textures, impossible geometry, too-smooth surfaces), manipulation indicators (clone stamp artifacts, splicing boundaries), and contextual plausibility. Returns a structured JSON verdict.

2. **C2PA Content Credentials**: Using the `c2pa-python` library, ClaimSight checks whether the uploaded photo contains Content Credentials -- cryptographic provenance metadata that traces the image back to its capture device and editing history. A verified C2PA credential adds credibility; absence is noted but not penalized heavily.

3. **Linguistic Voice Analysis**: The claimant's speech patterns are analyzed for signs of synthetic voice -- checking for unnatural consistency, lack of filler words, perfect grammar without self-corrections, and emotional flatness.

All three layers feed into a composite `calculate_media_authenticity_score` that weights image forensics (50%), voice analysis (30%), and provenance (20%).

### Plaid Financial Verification

ClaimSight integrates Plaid to cross-reference the policyholder's bank transactions against their claim. If someone claims a $2,000 TV was destroyed, the system can verify a matching purchase transaction in their financial history. It also validates repair receipts by confirming payment to the claimed vendor. In production, the policyholder would link their bank via Plaid Link; for the hackathon demo, we use Plaid Sandbox with test credentials.

## Real-Time Frontend: React 19 + WebSocket

The frontend is a React 19 application with TailwindCSS 4 that communicates with the backend over a single WebSocket connection. The protocol uses typed JSON messages:

```
Client -> Server:
  {"type": "text", "text": "I need to file a claim"}
  {"type": "video", "data": "<base64 jpeg>"}
  {"type": "end"}

Server -> Client:
  {"type": "session_start", "session_id": "...", "agent": "..."}
  {"type": "transcript", "role": "agent", "text": "..."}
  {"type": "tool_call", "tool": "policy_lookup", "args": {...}}
  {"type": "tool_result", "tool": "policy_lookup", "result": {...}}
  {"type": "image", "tool": "annotate_damage", "data": "<base64>"}
  {"type": "agent_transfer", "from": "claimsight_triage", "to": "maya_property"}
  {"type": "thinking", "status": true}
  {"type": "turn_complete"}
```

The most compelling UI element is the **Agent Brain** dashboard -- a side panel that shows every tool call the agent makes in real time, with expandable arguments and results. A 9-step progress indicator tracks the claim from intake through filing. When an `agent_transfer` message arrives, the UI animates the handoff between agents, showing which specialist has taken over.

Images generated by tools (annotated damage photos, repair visualizations, cost infographics) appear in a gallery panel as they stream in, each tagged with the tool that created it.

## Deployment: Multi-Stage Docker + Cloud Run + Terraform

The deployment pipeline uses a multi-stage Dockerfile that builds the React frontend and serves it as static files from the FastAPI backend:

```dockerfile
# Stage 1: Build frontend
FROM node:20-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Python backend + serve frontend static files
FROM python:3.11-slim
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
COPY --from=frontend-build /app/frontend/dist ./static/
EXPOSE 8080
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
```

This single container is deployed to **Google Cloud Run** in `us-central1`. Infrastructure is managed with **Terraform**, defining the Cloud Run service, IAM policies, and environment variable injection for API keys.

The single-container approach keeps things simple for a hackathon: one build, one deploy, one URL. The FastAPI app serves both the API/WebSocket endpoints and the React SPA, with a catch-all route that falls back to `index.html` for client-side routing.

## Lessons Learned

**ADK patterns that worked well:**
- Plain function tools with descriptive docstrings are all you need. The LLM reads the docstring to understand when and how to call the tool. Invest in clear `Args` documentation.
- Agent instructions should be persona-driven. "You are Maya, ClaimSight's property damage specialist" works better than "This agent handles property claims." The persona gives the LLM consistent behavior across turns.
- The `sub_agents` auto-transfer mechanism is remarkably reliable. The LLM correctly routes property claims to Maya, auto claims to Alex, and liability claims to Jordan based purely on the conversation context and agent descriptions.

**WebSocket gotchas:**
- Always send a `turn_complete` message after processing. The frontend needs a clear signal to re-enable the input field and stop the thinking indicator.
- Video frames from the browser camera need to be sent as base64 JSON, not raw binary, because the same WebSocket handles both text commands and video. We store the latest frame in a per-session buffer that tools can grab when they need to "capture" a photo.
- Handle `WebSocketDisconnect` everywhere. Cloud Run can drop connections, browsers close tabs, and mobile networks are unreliable.

**Plaid Sandbox tips:**
- Use `ins_109508` (First Platypus Bank) as your sandbox institution -- it has the most realistic transaction data.
- The sandbox `public_token_create` endpoint lets you skip the Link flow entirely for demos. Create the token server-side and exchange it immediately for an access token.
- Always build demo fallback responses for when Plaid keys are not configured. Reviewers and judges may not have Plaid credentials.

## What's Next

ClaimSight is a hackathon prototype, but the architecture is designed for production extension:

- **Live audio streaming**: The `/ws/claim-session-live` endpoint is already wired up for bidirectional audio via ADK's `run_live()` with Gemini's streaming mode. Each agent has a configured voice (Aoede, Charon, Fenrir, Kore). This would turn ClaimSight into a true voice-first experience.
- **Real weather API integration**: Replace the simulated weather verification with NOAA or Weather.gov historical data for real-time storm claim validation.
- **Carrier integration**: Connect to actual insurance carrier systems (Guidewire, Duck Creek) for policy lookup and FNOL submission instead of in-memory stores.
- **Persistent sessions**: Replace `InMemorySessionService` with a database-backed session store for claim continuity across browser sessions.
- **Human-in-the-loop**: The `triage_claim_decision` and `generate_adjuster_brief` tools already generate handoff packages. Adding a real adjuster queue with notifications would complete the loop.

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Agent Framework | Google ADK 1.26 |
| Language Model | Gemini 2.5 Flash |
| Image Generation | Gemini 3.1 Flash Image Preview |
| Backend | FastAPI + Uvicorn |
| Frontend | React 19 + TailwindCSS 4 |
| Financial Verification | Plaid API (Sandbox) |
| Content Provenance | c2pa-python |
| Containerization | Multi-stage Dockerfile |
| Deployment | Google Cloud Run |
| Infrastructure | Terraform |

---

ClaimSight demonstrates that multi-agent AI systems are not a theoretical exercise -- they are buildable today with Google ADK and Gemini. The combination of specialized agents, real-time tool visibility, and multimodal capabilities (vision, image generation, financial data) creates a claims experience that is faster, more transparent, and more thorough than anything a single agent or a phone tree could deliver.

The full source is at [github.com/pramodmisra/claimsight](https://github.com/pramodmisra/claimsight). Feedback and PRs welcome.

-- Pramod Misra
