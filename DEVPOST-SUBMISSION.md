# Devpost Submission Draft — ClaimSight

## Project Name
ClaimSight — AI-Powered Insurance Claims Agent

## Tagline
File an insurance claim in one live conversation — with AI agents that see, assess, detect fraud, and submit.

## Category
Live Agents

---

## Inspiration

Filing an insurance claim is one of the most stressful customer experiences. The average property claim takes 30+ days to resolve, involves 3-5 phone calls, and costs carriers $40+ per claim in processing. Meanwhile, insurance fraud costs the industry $80B+ per year, with deepfake technology making it even harder to detect.

We asked: what if a single live conversation could replace the entire claims intake process — while simultaneously running fraud detection that humans can't?

## What it does

ClaimSight is a multi-agent AI system that handles insurance claims from first contact to FNOL submission in a single live session:

1. **Triage Agent** greets the policyholder, verifies their identity, and routes to the right specialist
2. **Specialist Agents** (property, auto, liability) conduct live damage assessments via the policyholder's camera
3. **Fraud Sentinel** runs in parallel — analyzing narrative consistency, detecting AI-generated images, verifying content provenance via C2PA, checking for synthetic voice, and cross-referencing financial records through Plaid
4. **Weather Verifier** confirms weather conditions matched the claim date
5. **Sentiment Analyzer** adapts agent tone based on the policyholder's emotional state
6. **Auto-Triage** fast-tracks simple claims and generates comprehensive handoff briefs for complex ones

The system includes 24 specialized tools across 5 agents, with AI-generated annotated damage photos, repair visualizations, and cost estimate infographics.

## How we built it

**Multi-Agent Orchestration**: Google ADK (Agent Development Kit) with automatic agent transfer. The triage agent uses `sub_agents` to seamlessly hand off to specialists, each with their own persona, voice, and tool set.

**Real-Time Communication**: FastAPI WebSocket server handles bidirectional text and video. The frontend captures 1 FPS JPEG frames from the camera and sends them to the backend, where tools like `photo_capture` grab the latest frame for analysis.

**Fraud Detection Stack**:
- Gemini Vision forensic analysis for AI-generated image detection
- C2PA Content Credentials (open standard) for provenance verification
- Linguistic analysis for synthetic voice detection
- Plaid API for financial transaction verification
- Composite scoring across all layers

**Frontend**: React 19 + TailwindCSS v4 with a split-panel layout — live video and conversation on the left, Agent Brain monitoring dashboard on the right. The Agent Brain shows real-time tool calls, agent transfers, and a 9-step progress tracker.

**Image Generation**: Gemini 3.1 Flash generates annotated damage photos (with severity-coded circles and labels), repair visualizations (showing expected post-repair state), and cost estimate infographics.

## Challenges we ran into

1. **ADK streaming modes**: The text mode (`run_async`) and live mode (`run_live`) have very different APIs. We started with BIDI streaming but switched to text mode for reliability, with live mode reserved for the audio endpoint.

2. **Tool execution understanding**: ADK handles tool execution automatically — the framework calls tool functions, gets results, and feeds them back to the LLM. Understanding this event loop was key.

3. **Video frame pipeline**: Getting camera frames from the browser to backend tools required a per-session frame buffer that tools can access at capture time.

4. **C2PA integration**: The c2pa-python library requires writing to temp files for analysis, adding complexity to the verification pipeline.

## Accomplishments we're proud of

- **24 working tools** across 5 specialized agents — one of the most comprehensive multi-agent systems at the hackathon
- **3-layer deepfake detection** that combines AI vision forensics, content provenance (C2PA), and linguistic analysis
- **Plaid financial verification** — a novel approach to claims validation that cross-references bank transactions
- **End-to-end flow** working from greeting to FNOL submission, including agent transfers, tool calls, and progress tracking
- **Real-time Agent Brain** dashboard that makes the multi-agent orchestration visible and impressive

## What we learned

- Google ADK makes multi-agent systems surprisingly elegant — `sub_agents` with automatic `transfer_to_agent` is powerful
- Insurance fraud detection is a perfect use case for multi-modal AI (vision + text + financial data)
- C2PA content credentials are the future of media authenticity, but adoption is still early
- Keeping tools as plain Python functions (no decorators) is cleaner than expected

## What's next for ClaimSight

1. **Live audio streaming** — Enable real-time voice conversation using Gemini Live API's BIDI mode
2. **Cloud deployment** — Google Cloud Run with Firestore for persistent claims storage
3. **Real weather API** — Replace LLM-simulated weather with NOAA/OpenWeatherMap integration
4. **Carrier integration** — Connect to actual claims management systems (Guidewire, Duck Creek)
5. **Mobile app** — React Native version for field adjusters
6. **Parametric triggers** — Automatic claim initiation from IoT sensors and weather alerts

## Built With

- google-adk
- gemini-2.5-flash
- gemini-3.1-flash-image-preview
- fastapi
- react
- tailwindcss
- plaid-api
- c2pa
- python
- typescript
- websockets
- vite
