# ClaimSight — Complete Project Document

> AI-Powered Insurance Claims Agent with Multi-Agent Orchestration, Real-Time Vision, Deepfake Detection, and Financial Verification

**Hackathon**: Gemini Live Agent Challenge (Devpost)
**Deadline**: March 16, 2026, 5:00 PM PT
**Prizes**: $80,000 total ($25K grand prize, $10K per category)
**Category**: Live Agents
**Team**: Pramod Misra (solo)

---

## Table of Contents

1. [Deployment & URLs](#deployment--urls)
2. [Architecture Overview](#architecture-overview)
3. [File Structure](#file-structure)
4. [Agent System](#agent-system)
5. [Complete Tool Inventory (24 Tools)](#complete-tool-inventory-24-tools)
6. [Frontend Components](#frontend-components)
7. [API Endpoints](#api-endpoints)
8. [WebSocket Protocol](#websocket-protocol)
9. [Tech Stack](#tech-stack)
10. [Environment Variables](#environment-variables)
11. [Local Development](#local-development)
12. [Deployment](#deployment)
13. [Key Design Decisions](#key-design-decisions)
14. [Known Issues & Future Work](#known-issues--future-work)
15. [Session Learnings](#session-learnings)

---

## Deployment & URLs

| Resource | URL |
|----------|-----|
| **Live App** | https://claimsight-94568440131.us-central1.run.app |
| **GitHub Repo** | https://github.com/pramodmisra/claimsight |
| **GCP Project** | data-lake-412218 |
| **Cloud Run Region** | us-central1 |
| **Devpost Draft** | `DEVPOST-SUBMISSION.md` in repo |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                   React Frontend                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐ │
│  │ Video    │ │Transcript│ │ Agent    │ │ Image  │ │
│  │ Stream   │ │ Panel    │ │ Brain    │ │Gallery │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └───┬────┘ │
│       └─────────────┴────────────┴───────────┘      │
│                     WebSocket                        │
└─────────────────────┬───────────────────────────────┘
                      │ JSON (text, video frames, tool events)
┌─────────────────────▼───────────────────────────────┐
│              FastAPI Backend (main.py)                │
│  ┌────────────────────────────────────────────────┐  │
│  │         Google ADK Runner (run_async)           │  │
│  │  ┌─────────────────────────────────────────┐   │  │
│  │  │         claimsight_triage (ROOT)         │   │  │
│  │  │  ┌───────┐ ┌──────┐ ┌─────────┐        │   │  │
│  │  │  │ Maya  │ │ Alex │ │ Jordan  │        │   │  │
│  │  │  │Prop.  │ │Auto  │ │Liab.   │        │   │  │
│  │  │  └───────┘ └──────┘ └─────────┘        │   │  │
│  │  │  ┌──────────────┐ ┌──────────────┐     │   │  │
│  │  │  │Fraud Sentinel│ │Weather Verif.│     │   │  │
│  │  │  └──────────────┘ └──────────────┘     │   │  │
│  │  └─────────────────────────────────────────┘   │  │
│  └────────────────────────────────────────────────┘  │
│  ┌─────────┐ ┌────────┐ ┌───────┐ ┌──────────────┐  │
│  │ Gemini  │ │ Gemini │ │ Plaid │ │    C2PA      │  │
│  │2.5 Flash│ │3.1 Img │ │Sandbox│ │  Provenance  │  │
│  └─────────┘ └────────┘ └───────┘ └──────────────┘  │
└──────────────────────────────────────────────────────┘
```

**Data Flow:**
1. User connects → WebSocket → ADK session created (InMemorySessionService)
2. User types/speaks → Text message → Triage agent receives
3. Agent analyzes → Tools auto-executed by ADK framework → Results fed back to LLM
4. Camera frames → Base64 JPEG at 1 FPS → Stored in per-session `SESSION_FRAMES` buffer
5. Photo tools grab latest frame from buffer at capture time
6. Image generation tools (annotate, repair viz, infographic) → Base64 sent to gallery
7. Agent determines claim type → `transfer_to_agent` → Specialist takes over
8. Fraud Sentinel runs in parallel (narrative, deepfake, financial checks)
9. Final decision → Auto-approve, route to adjuster, or flag for investigation

---

## File Structure

```
gemini-hackathon/
├── backend/
│   ├── agent/
│   │   ├── __init__.py              # Root agent export (triage_agent)
│   │   ├── triage_agent.py          # Triage Agent — intake, routing
│   │   ├── property_agent.py        # Maya — Property Damage (17 tools)
│   │   ├── auto_agent.py            # Alex — Auto Claims (6 tools)
│   │   ├── liability_agent.py       # Jordan — Liability (5 tools)
│   │   ├── fraud_agent.py           # Fraud Sentinel (11 tools)
│   │   ├── weather_agent.py         # Weather Verifier (1 tool)
│   │   ├── tools.py                 # Core: policy_lookup, damage, photo, FNOL
│   │   ├── image_tools.py           # Gemini image gen: annotate, repair, infographic
│   │   ├── deepfake_tools.py        # AI image detect, C2PA, synthetic voice
│   │   ├── fraud_tools.py           # Narrative, metadata, pattern analysis
│   │   ├── plaid_tools.py           # Plaid financial verification
│   │   ├── sentiment_tools.py       # Emotional state analysis
│   │   ├── triage_tools.py          # Auto-triage decision + adjuster brief
│   │   └── weather_tools.py         # Weather condition verification
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py               # Pydantic response models
│   ├── services/
│   │   └── __init__.py
│   ├── config.py                    # Model IDs, voices, API keys
│   ├── main.py                      # FastAPI app, WebSocket handlers
│   ├── requirements.txt             # Python dependencies
│   ├── .env                         # Secrets (gitignored)
│   └── test_*.py                    # Test scripts
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AgentBrain.tsx       # Agent state dashboard + progress tracker
│   │   │   ├── Controls.tsx         # Session controls + text input
│   │   │   ├── ImageGallery.tsx     # Image grid with lightbox
│   │   │   ├── TranscriptPanel.tsx  # Chat messages + thinking indicator
│   │   │   ├── VideoStream.tsx      # Camera feed display
│   │   │   └── WelcomeScreen.tsx    # Landing page
│   │   ├── hooks/
│   │   │   └── useClaimSession.ts   # WebSocket + audio/video + state mgmt
│   │   ├── types/
│   │   │   └── index.ts             # TypeScript interfaces
│   │   ├── App.tsx                  # Main layout orchestrator
│   │   └── main.tsx                 # Entry point
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── tsconfig*.json
├── Dockerfile                       # Multi-stage: Node build → Python serve
├── .gitignore
├── README.md
├── DEVPOST-SUBMISSION.md            # Devpost submission draft
├── PROJECT-DOC.md                   # This file
└── [planning docs]                  # HACKATHON-ANALYSIS.md, BUILD-SCHEDULE.md, etc.
```

---

## Agent System

### Agent Hierarchy

| Agent | Variable | Model | Tools | Sub-agents | Role |
|-------|----------|-------|-------|------------|------|
| **claimsight_triage** | `triage_agent` | gemini-2.5-flash | 1 | maya_property, alex_auto, jordan_liability, fraud_sentinel, weather_verifier | Root — greets, verifies identity, classifies claim type, routes to specialist |
| **maya_property** | `property_agent` | gemini-2.5-flash | 17 | — | Property damage specialist — roof, water, fire, structural assessment |
| **alex_auto** | `auto_agent` | gemini-2.5-flash | 6 | — | Auto claims specialist — collision, theft, vandalism |
| **jordan_liability** | `jordan_liability` | gemini-2.5-flash | 5 | — | Liability specialist — bodily injury, slip-and-fall |
| **fraud_sentinel** | `fraud_agent` | gemini-2.5-flash | 11 | — | Fraud detection — deepfakes, narrative analysis, financial verification |
| **weather_verifier** | `weather_agent` | gemini-2.5-flash | 1 | — | Weather condition cross-reference for storm claims |

### Agent Transfer Flow
```
User connects → Triage Agent greets
  → "I have a property claim" → transfer_to_agent("maya_property")
  → Maya runs damage assessment, photo capture, image generation
  → Maya can invoke fraud tools or request weather verification
  → Triage decides: auto-approve / route to adjuster / investigate
```

Transfer is automatic — ADK's LLM generates `transfer_to_agent` calls based on `description` fields on sub-agents. No manual routing code needed.

---

## Complete Tool Inventory (24 Tools)

### Core Claim Tools (`tools.py`) — 6 tools
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 1 | `policy_lookup` | Triage | Search policyholder by name or policy number |
| 2 | `damage_assessment` | Property, Auto, Liability | Record structured damage with severity (minor/moderate/severe/catastrophic) |
| 3 | `photo_capture` | Property, Auto, Liability | Capture photo from live video stream (grabs from SESSION_FRAMES buffer) |
| 4 | `estimate_repair` | Property, Auto, Liability | Generate itemized repair cost estimate with deductible calculation |
| 5 | `submit_fnol` | Property, Auto, Liability | File First Notice of Loss claim form |
| 6 | `send_summary` | Property, Auto, Liability | Email claim summary to policyholder |

### Image Generation Tools (`image_tools.py`) — 3 tools
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 7 | `annotate_damage` | Property, Auto | AI-generated annotated photo with severity-coded circles and labels |
| 8 | `generate_repair_viz` | Property | Before/after repair visualization |
| 9 | `generate_cost_infographic` | Property | Professional cost estimate infographic |

### Triage Tools (`triage_tools.py`) — 2 tools
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 10 | `triage_claim_decision` | Property, Auto, Liability | Auto-approve / route to adjuster / flag for investigation |
| 11 | `generate_adjuster_brief` | Property, Auto, Liability | Pre-filled handoff document for human adjuster |

### Fraud Detection Tools (`fraud_tools.py`) — 4 tools
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 12 | `analyze_narrative_consistency` | Fraud | Check narrative for contradictions and red flags |
| 13 | `check_photo_metadata` | Fraud | Analyze photo metadata for manipulation indicators |
| 14 | `detect_claim_patterns` | Fraud | Cross-reference against historical claim patterns |
| 15 | `calculate_fraud_risk_score` | Fraud | Composite fraud risk assessment (0-100 score) |

### Deepfake Detection Tools (`deepfake_tools.py`) — 4 tools
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 16 | `detect_ai_generated_image` | Fraud | Forensic analysis for AI-generated/manipulated photos |
| 17 | `verify_content_provenance` | Fraud | C2PA Content Credentials verification |
| 18 | `detect_synthetic_voice` | Fraud | Analyze speech patterns for voice deepfakes |
| 19 | `calculate_media_authenticity_score` | Fraud | Composite media authenticity score |

### Weather Verification Tools (`weather_tools.py`) — 1 tool
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 20 | `verify_weather_conditions` | Weather | Cross-reference weather with claim date/location |

### Sentiment Tools (`sentiment_tools.py`) — 1 tool
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 21 | `analyze_sentiment` | Property, Auto, Liability | Detect emotional state, suggest tone adjustments |

### Plaid Financial Tools (`plaid_tools.py`) — 3 tools
| # | Tool | Used By | Description |
|---|------|---------|-------------|
| 22 | `verify_purchase_transaction` | Fraud, Property | Confirm claimed purchases via bank transactions (Plaid) |
| 23 | `validate_repair_receipt` | Fraud, Property | Verify repair vendor payments in bank records |
| 24 | `get_financial_verification_summary` | Fraud | 90-day spending analysis vs claim amount |

---

## Frontend Components

### App Layout
```
┌──────────────────────────────────────────────────────┐
│                    ClaimSight Header                  │
├────────────────────────┬─────────────────────────────┤
│   VideoStream          │        AgentBrain           │
│   (camera feed)        │  ┌─────────────────────┐   │
│                        │  │ Active Agent + Timer │   │
├────────────────────────┤  ├─────────────────────┤   │
│   TranscriptPanel      │  │ Recent Tool Calls   │   │
│   (chat messages)      │  ├─────────────────────┤   │
│   + thinking dots      │  │ 9-Step Progress     │   │
│                        │  ├─────────────────────┤   │
├────────────────────────┤  │ Available Tools     │   │
│   ImageGallery         │  └─────────────────────┘   │
│   (annotated photos)   │                             │
├────────────────────────┴─────────────────────────────┤
│                     Controls                          │
│   [Start] [Mic] [Camera] [Text Input...] [Send]     │
└──────────────────────────────────────────────────────┘
```

### Component Details

| Component | Key Props | Features |
|-----------|-----------|----------|
| **WelcomeScreen** | `onStart` | Branding, 4 feature cards, CTA button |
| **VideoStream** | `stream, isRecording, currentAgent` | 640x480 camera, agent label overlay, recording indicator |
| **TranscriptPanel** | `transcripts, currentAgent, thinking` | User/agent bubbles, agent transfer badges, bouncing dots |
| **AgentBrain** | `currentAgent, tools, progress, elapsedTime` | Active agent display, tool history with icons, 9-step tracker, available tools grid |
| **ImageGallery** | `images` | Thumbnail grid, lightbox modal, type badges (damage/repair/infographic) |
| **Controls** | `connected, thinking, onStart, onEnd, onSend` | Start/end session, mic/camera toggles, text input, disabled during thinking |

### 9-Step Progress Tracker (AgentBrain)
1. Identity Verification
2. Policy Lookup
3. Claim Classification
4. Agent Assignment
5. Damage Assessment
6. Photo Documentation
7. Cost Estimation
8. Fraud Analysis
9. FNOL Submission

---

## API Endpoints

### REST
| Method | Path | Response |
|--------|------|----------|
| `GET` | `/health` | `{"status": "healthy", "version": "0.1.0"}` |
| `GET` | `/api/claims/{claim_id}` | Single claim object or `{"error": "Claim not found"}` |
| `GET` | `/api/claims` | Array of all submitted claims |

### WebSocket
| Path | Mode | Purpose |
|------|------|---------|
| `/ws/claim-session` | Text | Primary — JSON text messages + video frame capture |
| `/ws/claim-session-live` | BIDI | Reserved — Bidirectional audio/video via Gemini Live API |

---

## WebSocket Protocol

### Client → Server

```json
{"type": "text", "text": "I need to file a property claim"}
{"type": "video", "data": "<base64 JPEG frame>"}
{"type": "end"}
```

### Server → Client

```json
{"type": "session_start", "session_id": "...", "user_id": "...", "agent": "claimsight_triage"}
{"type": "transcript", "role": "user", "text": "I need to file a property claim"}
{"type": "transcript", "role": "agent", "text": "I'd be happy to help you..."}
{"type": "thinking", "status": true}
{"type": "thinking", "status": false}
{"type": "tool_call", "tool": "policy_lookup", "args": {"name": "John Smith"}}
{"type": "tool_result", "tool": "policy_lookup", "result": {"policy_number": "POL-2024-7891", ...}}
{"type": "image", "tool": "annotate_damage", "key": "annotated_image_base64", "data": "<base64>"}
{"type": "agent_transfer", "from": "claimsight_triage", "to": "maya_property"}
{"type": "turn_complete"}
```

---

## Tech Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.11 | Runtime |
| FastAPI | 0.124+ | Web framework + WebSocket |
| Uvicorn | 0.34+ | ASGI server |
| Google ADK | 1.26+ | Multi-agent orchestration |
| Google GenAI | 1.66+ | Gemini API client |
| Gemini 2.5 Flash | — | LLM for all agents |
| Gemini 3.1 Flash Image Preview | — | AI image generation |
| Plaid Python | 29.0+ | Financial verification (Sandbox) |
| c2pa-python | 0.28+ | Content provenance verification |
| Pillow | 11.1+ | Image processing |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.2 | UI framework |
| TypeScript | 5.9 | Type safety |
| Vite | 7.3 | Build tool + dev server |
| Tailwind CSS | 4.2 | Styling (v4 with @tailwindcss/vite) |

### Infrastructure
| Service | Purpose |
|---------|---------|
| Google Cloud Run | Container hosting |
| Google Cloud Build | Docker build from source |
| GitHub | Source control |

---

## Environment Variables

```bash
# Required
GOOGLE_API_KEY=your_gemini_api_key          # Gemini API key
GOOGLE_GENAI_USE_VERTEXAI=FALSE             # Use direct API (not Vertex)

# Optional
GOOGLE_CLOUD_PROJECT=claimsight-hackathon   # GCP project
APP_ENV=development                          # development | production
PLAID_CLIENT_ID=your_plaid_client_id        # Plaid API (sandbox)
PLAID_SECRET=your_plaid_sandbox_secret      # Plaid API (sandbox)
```

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+
- Google API key (Gemini)

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env  # Add your API keys
python main.py        # Starts on port 8003
```

### Frontend
```bash
cd frontend
npm install
npm run dev           # Starts on port 3002, proxies to backend 8003
```

### Ports
- Backend: **8003** (port 8000 blocked by svchost on Windows)
- Frontend: **3002** (Vite dev server)

---

## Deployment

### Cloud Run (Production)

Multi-stage Dockerfile builds frontend with Node, serves everything from Python:

```bash
# Authenticate
gcloud auth login
gcloud config set project data-lake-412218

# Deploy from source
gcloud run deploy claimsight \
  --source=. \
  --region=us-central1 \
  --allow-unauthenticated \
  --memory=1Gi \
  --cpu=1 \
  --timeout=300 \
  --set-env-vars="GOOGLE_API_KEY=...,GOOGLE_GENAI_USE_VERTEXAI=FALSE,APP_ENV=production,PLAID_CLIENT_ID=...,PLAID_SECRET=..."
```

### Dockerfile (Multi-Stage)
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

### SPA Serving (main.py)
In production, FastAPI serves the built React app:
- `/assets/*` → Static files (JS, CSS)
- `/*` (non-API/WS) → `index.html` (SPA fallback)

---

## Key Design Decisions

### 1. Text Mode Over Live Mode
- `runner.run_async()` (text) is reliable and works with any Gemini model
- `runner.run_live()` (BIDI audio) requires specific audio-native model
- Text mode used for primary demo; live endpoint reserved for future

### 2. Per-Session Video Frame Buffer
- `SESSION_FRAMES: dict[str, str]` in main.py stores latest camera frame per session
- Tools import from main.py: `from main import SESSION_FRAMES`
- Decouples video capture (continuous 1 FPS) from tool execution (on-demand)

### 3. ADK Auto-Transfer (No Manual Routing)
- Declaring `sub_agents=[...]` on triage agent enables automatic routing
- LLM generates `transfer_to_agent` function calls based on agent `description` fields
- No custom routing logic needed — ADK handles it

### 4. Demo Data Over External DB
- 3 hardcoded policyholders in `tools.py` CLAIMS_STORE
- No Firestore dependency for hackathon demo — keeps deployment simple

### 5. Plaid Sandbox with Demo Fallback
- Real Plaid Sandbox calls when API keys configured (17 test transactions available)
- Graceful demo fallback functions when Plaid not configured
- Test institution: "ins_109508" (First Platypus Bank)

### 6. Thinking Indicator via send_text
- `send_json` had delivery issues for thinking messages
- Switched to `send_text(json.dumps({...}))` for reliable WebSocket delivery

---

## Known Issues & Future Work

### Current Limitations
- Audio streaming (BIDI mode) not fully wired — text mode only
- Weather verification uses LLM simulation, not real weather API
- InMemorySessionService — sessions lost on restart
- No persistent claims storage (in-memory dict)
- Single Cloud Run instance — no horizontal scaling config

### Planned Improvements
1. **Live audio streaming** via Gemini Live API BIDI mode
2. **Real weather API** (NOAA/OpenWeatherMap) instead of LLM simulation
3. **Firestore** for persistent claims storage
4. **Cloud Storage** for uploaded photos
5. **Real carrier integration** (Guidewire, Duck Creek)
6. **Mobile app** (React Native) for field adjusters

---

## Session Learnings

### Google ADK Patterns
- Tools are **plain Python functions** — no decorators, return `dict`, docstrings become schema
- ADK handles tool execution automatically — framework calls function, feeds result back to LLM
- `runner.run_async()` is an async generator — iterate with `async for event in runner.run_async(...)`
- Events have `event.content.parts` — check for `text`, `function_call`, `function_response`
- Agent `description` is critical — it's what the LLM uses for transfer decisions

### Deployment Gotchas
- Cloud Run "continuous deploy from GitHub" requires DeveloperConnect permissions — use `--source=.` instead
- TypeScript strict mode catches unused imports/vars — prefix with `_` or remove
- gcloud zip install may fail with missing `six` module — use GUI installer
- Zombie uvicorn `--reload` processes on Windows require `taskkill //F //IM python.exe`
- Windows port 8000 is blocked by svchost.exe — use 8001+

### WebSocket Patterns
- `send_text(json.dumps({...}))` more reliable than `send_json({...})` for some message types
- Always send `thinking: true` before processing, `thinking: false` after
- Extract images from tool results into dedicated `image` messages for the gallery
- Cap audio queue (50 items) to prevent memory issues

### Plaid Sandbox
- Test institution: `ins_109508` (First Platypus Bank)
- `SandboxPublicTokenCreateRequest` → `ItemPublicTokenExchangeRequest` → `TransactionsGetRequest`
- 15% amount tolerance for purchase matching, 10% for receipt validation
- 30-day search window for transaction matching
- Always include demo fallback for when API keys aren't configured

---

## Git History

Repository: https://github.com/pramodmisra/claimsight
Branch: master
Deployed: Cloud Run (us-central1)

### Key Commits
1. Initial project scaffolding + 5 agents + 14 tools
2. Frontend components (AgentBrain, TranscriptPanel, Controls, etc.)
3. Deepfake detection tools (AI image detect, C2PA, synthetic voice)
4. Plaid financial verification tools (purchase, receipt, spending analysis)
5. Thinking indicator + image gallery integration
6. Dockerfile + Cloud Run deployment config
7. TypeScript build fixes for production deployment
8. Fix unused TranscriptMessage import (final deploy fix)

---

*Last updated: March 10, 2026*
*Live at: https://claimsight-94568440131.us-central1.run.app*
