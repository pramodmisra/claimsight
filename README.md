# ClaimSight — AI-Powered Insurance Claims Agent

> A multi-agent real-time voice + vision insurance claims system built with Google ADK, Gemini Live API, and Google Cloud.

**Built for the [Gemini Live Agent Challenge](https://geminiliveagentchallenge.devpost.com)**

## What It Does

ClaimSight transforms the 25-minute insurance claims phone call into a 5-minute self-service experience. A team of AI specialists sees, hears, speaks, analyzes, annotates, estimates, and files — all in one real-time conversation.

### Key Features

- **Multi-Agent Handoff**: Triage agent identifies claim type and live-transfers to a specialist (Maya for property, Alex for auto, Jordan for liability) — with distinct voices and personas
- **Live Video Damage Assessment**: Specialists see damage through the policyholder's camera and provide real-time analysis
- **AI-Annotated Photos**: Damage photos annotated with circles, arrows, and severity labels using Gemini image generation
- **Projected Repair Visualization**: AI generates before/after images showing expected repair outcome
- **Cost Estimate Infographic**: Visual cost breakdown with itemized repair costs and expected payout
- **Proactive Detection**: Agent identifies damage the user didn't mention ("Hold on — I notice water staining below the roofline...")
- **Automated FNOL Filing**: Complete First Notice of Loss generated and submitted from the conversation

## Architecture

```
User (Camera + Mic)
    │ WebSocket (audio + video)
    ▼
Cloud Run (FastAPI)
    │
    ▼
ADK Root Agent — "ClaimSight Triage" (Voice: Aoede)
    │ transfer_to_agent
    ├── Maya — Property Specialist (Voice: Charon)
    ├── Alex — Auto Specialist (Voice: Fenrir)
    └── Jordan — Liability Specialist (Voice: Kore)
         │
         ▼
    Shared Tool Layer
    ├── policy_lookup      → Firestore
    ├── photo_capture      → Cloud Storage
    ├── annotate_damage    → Gemini Image Gen
    ├── estimate_repair    → Cost Engine
    ├── generate_repair_viz → Gemini Image Gen
    ├── generate_cost_infographic → Gemini Image Gen
    ├── submit_fnol        → Firestore
    └── send_summary       → Email
```

## Tech Stack

- **Google ADK** 1.26.0 — Multi-agent orchestration with automatic transfer
- **Gemini Live API** — Bidirectional audio/video streaming
- **Gemini Image Generation** (gemini-3.1-flash-image-preview) — Annotated photos, repair viz, infographics
- **FastAPI** — WebSocket gateway for real-time streaming
- **Google Cloud Run** — Serverless deployment
- **Cloud Firestore** — Claims data storage
- **Cloud Storage** — Photo/media storage
- **React** — Frontend with WebRTC camera + live transcript

## Quick Start

### Prerequisites
- Python 3.11+
- Google API key with Gemini access

### Backend Setup
```bash
cd backend
pip install -r requirements.txt

# Create .env file
cp ../.env.example .env
# Edit .env and add your GOOGLE_API_KEY

# Run tests
python test_agent.py

# Start server
uvicorn main:app --host 0.0.0.0 --port 8003 --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Verify
```bash
curl http://localhost:8003/health
# {"status":"healthy","version":"0.1.0"}
```

## Demo

[YouTube Demo Video](TODO) | [Live App](TODO)

## Category

**Live Agents** — Real-time bidirectional voice + video agent with multi-agent handoff

---

Created for the Gemini Live Agent Challenge hackathon.
\#GeminiLiveAgentChallenge
