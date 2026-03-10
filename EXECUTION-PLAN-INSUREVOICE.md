# InsureVoice - Full Execution Plan

## Project Structure
```
gemini-hackathon/
├── README.md                    # Spin-up instructions (required)
├── HACKATHON-ANALYSIS.md        # This analysis
├── TOP-3-IDEAS.md               # Top 3 ideas
├── EXECUTION-PLAN-INSUREVOICE.md # This file
├── architecture-diagram.png     # Required submission
├── terraform/                   # IaC for bonus points
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── backend/                     # FastAPI + ADK Agent
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                  # FastAPI app
│   ├── agent/
│   │   ├── __init__.py
│   │   ├── claims_agent.py      # ADK agent definition
│   │   ├── tools.py             # Agent tools
│   │   └── prompts.py           # System prompts
│   ├── models/
│   │   ├── __init__.py
│   │   └── schemas.py           # Pydantic models
│   ├── services/
│   │   ├── __init__.py
│   │   ├── firestore_service.py
│   │   └── storage_service.py
│   └── config.py
├── frontend/                    # React + WebRTC
│   ├── package.json
│   ├── Dockerfile
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── VideoStream.tsx
│   │   │   ├── ClaimSummary.tsx
│   │   │   ├── AgentStatus.tsx
│   │   │   └── TranscriptPanel.tsx
│   │   ├── hooks/
│   │   │   ├── useWebRTC.ts
│   │   │   └── useAgent.ts
│   │   └── services/
│   │       └── api.ts
│   └── public/
└── blog/
    └── building-insurevoice.md  # Blog post for bonus points
```

## Step-by-Step Implementation

### Phase 1: Backend Foundation (Day 1-2)

#### 1.1 Setup GCP Project
```bash
# Create GCP project
gcloud projects create insurevoice-hackathon --name="InsureVoice"
gcloud config set project insurevoice-hackathon

# Enable required APIs
gcloud services enable \
  run.googleapis.com \
  aiplatform.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com

# Create Firestore database
gcloud firestore databases create --location=us-central1

# Create Cloud Storage bucket
gsutil mb -l us-central1 gs://insurevoice-claims-media
```

#### 1.2 Backend - requirements.txt
```
fastapi==0.115.0
uvicorn==0.34.0
google-genai==1.10.0
google-adk==0.5.0
google-cloud-firestore==2.19.0
google-cloud-storage==2.19.0
websockets==13.1
pydantic==2.10.0
python-multipart==0.0.18
```

#### 1.3 ADK Agent - claims_agent.py
```python
from google.adk import Agent, Tool
from google.genai import Client
from google.genai.types import LiveConnectConfig, Modality

# The core agent using ADK with Gemini Live API
agent = Agent(
    model="gemini-2.5-pro",
    name="InsureVoice Claims Agent",
    description="Real-time insurance claims intake agent with voice + vision",
    system_instruction="""You are InsureVoice, a professional and empathetic
    insurance claims intake agent. You guide policyholders through filing
    a first notice of loss (FNOL) claim via voice conversation and live
    video of their damage.

    Your persona:
    - Warm, calm, and reassuring
    - Professional but not robotic
    - You acknowledge the stress of filing a claim
    - You ask one question at a time
    - You confirm details before moving on

    Your workflow:
    1. Greet the policyholder, verify identity (name + policy number)
    2. Ask what happened (type of loss: auto, property, liability)
    3. Ask them to show the damage via camera
    4. Describe what you see and ask clarifying questions
    5. Capture key photos at your direction
    6. Summarize the claim and confirm accuracy
    7. Generate the FNOL form

    IMPORTANT:
    - Handle interruptions naturally (barge-in support)
    - If you can't see clearly, ask them to adjust camera angle/lighting
    - Always confirm critical details (dates, amounts, descriptions)
    - Be grounded - only describe what you actually see in the video
    """,
    tools=[
        policy_lookup_tool,
        damage_assessment_tool,
        photo_capture_tool,
        claim_form_tool,
        send_summary_tool,
    ],
    live_config=LiveConnectConfig(
        modalities=[Modality.AUDIO, Modality.VIDEO],
        enable_barge_in=True,
        voice="Aoede",  # Warm, professional voice
    ),
)
```

#### 1.4 Agent Tools - tools.py
```python
from google.adk import Tool

@Tool(description="Look up policyholder details by name or policy number")
def policy_lookup(query: str) -> dict:
    """Searches Firestore for policyholder by name or policy number."""
    # Query Firestore
    db = firestore.Client()
    # Search by policy number or name
    results = db.collection("policyholders").where("policy_number", "==", query).get()
    if not results:
        results = db.collection("policyholders").where("name", "==", query).get()
    if results:
        return results[0].to_dict()
    return {"error": "Policy not found"}

@Tool(description="Analyze visible damage from the current video frame")
def damage_assessment(frame_description: str, damage_type: str) -> dict:
    """Produces a structured damage assessment from visual observation."""
    return {
        "damage_type": damage_type,
        "description": frame_description,
        "severity_estimate": "moderate",  # Agent determines from vision
        "recommended_next_steps": ["adjuster_inspection", "contractor_estimate"],
    }

@Tool(description="Capture and save a photo from the current video stream")
def photo_capture(description: str, claim_id: str) -> dict:
    """Saves the current video frame as a claim photo in Cloud Storage."""
    # Save frame to Cloud Storage
    bucket = storage_client.bucket("insurevoice-claims-media")
    blob = bucket.blob(f"claims/{claim_id}/{timestamp}.jpg")
    blob.upload_from_string(frame_data, content_type="image/jpeg")
    return {"photo_url": blob.public_url, "description": description}

@Tool(description="Generate the FNOL claim form from collected information")
def claim_form(
    policyholder_name: str,
    policy_number: str,
    loss_type: str,
    loss_date: str,
    loss_description: str,
    damage_description: str,
    photos: list[str],
) -> dict:
    """Creates a structured FNOL form and saves to Firestore."""
    claim = {
        "claim_id": generate_claim_id(),
        "policyholder_name": policyholder_name,
        "policy_number": policy_number,
        "loss_type": loss_type,
        "loss_date": loss_date,
        "loss_description": loss_description,
        "damage_assessment": damage_description,
        "photo_urls": photos,
        "status": "submitted",
        "created_at": datetime.utcnow(),
    }
    db.collection("claims").document(claim["claim_id"]).set(claim)
    return claim

@Tool(description="Send claim summary to policyholder via email")
def send_summary(claim_id: str, email: str) -> dict:
    """Sends the claim summary to the policyholder."""
    # Fetch claim from Firestore and format email
    return {"status": "sent", "email": email}
```

#### 1.5 FastAPI Main - main.py
```python
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from agent.claims_agent import agent

app = FastAPI(title="InsureVoice API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.websocket("/ws/claim-session")
async def claim_session(websocket: WebSocket):
    """Bidirectional WebSocket for real-time voice+video claim session."""
    await websocket.accept()

    # Start ADK agent session with Live API
    session = await agent.start_live_session()

    try:
        while True:
            # Receive audio/video frames from client
            data = await websocket.receive_bytes()

            # Send to Gemini Live API
            response = await session.send(data)

            # Stream agent audio response back
            async for chunk in response:
                await websocket.send_bytes(chunk.audio)
                if chunk.text:
                    await websocket.send_json({"type": "transcript", "text": chunk.text})
                if chunk.tool_call:
                    await websocket.send_json({"type": "tool_use", "tool": chunk.tool_call})
    except Exception as e:
        await session.close()

@app.get("/api/claims/{claim_id}")
async def get_claim(claim_id: str):
    """Retrieve claim details."""
    doc = db.collection("claims").document(claim_id).get()
    return doc.to_dict()

@app.get("/health")
async def health():
    return {"status": "healthy"}
```

### Phase 2: Frontend (Day 3)

#### 2.1 React App - Core Components
```typescript
// App.tsx - Main claim session interface
// VideoStream.tsx - WebRTC camera feed with overlay
// TranscriptPanel.tsx - Live conversation transcript
// ClaimSummary.tsx - Generated FNOL form display
// AgentStatus.tsx - Shows agent thinking/tools being used
```

#### 2.2 WebRTC Hook
```typescript
// useWebRTC.ts
// - Access camera + microphone
// - Stream video frames to backend WebSocket
// - Receive agent audio responses
// - Handle barge-in (stop agent audio when user speaks)
```

### Phase 3: Integration & Polish (Day 4-5)

#### 3.1 Seed Demo Data in Firestore
```python
# Sample policyholders
policyholders = [
    {
        "name": "John Smith",
        "policy_number": "HO-2024-78901",
        "type": "homeowners",
        "coverage": "$350,000",
        "deductible": "$1,000",
        "email": "john.smith@example.com",
    },
    {
        "name": "Sarah Johnson",
        "policy_number": "AU-2024-45678",
        "type": "auto",
        "coverage": "$100,000",
        "deductible": "$500",
        "email": "sarah.j@example.com",
    },
]
```

#### 3.2 Edge Cases to Handle
- Poor lighting → agent asks to turn on a light or use flash
- Unclear damage → agent asks to move closer / change angle
- User interrupts → barge-in stops agent mid-sentence, agent adapts
- Network issues → graceful reconnection
- No policy found → agent guides manual entry
- Multiple damage areas → agent systematically covers each

### Phase 4: Deploy & Submit (Day 6-7)

#### 4.1 Terraform Deployment
```hcl
# terraform/main.tf
provider "google" {
  project = "insurevoice-hackathon"
  region  = "us-central1"
}

resource "google_cloud_run_v2_service" "backend" {
  name     = "insurevoice-api"
  location = "us-central1"
  template {
    containers {
      image = "gcr.io/insurevoice-hackathon/backend:latest"
      resources {
        limits = { memory = "2Gi", cpu = "2" }
      }
    }
  }
}

resource "google_cloud_run_v2_service" "frontend" {
  name     = "insurevoice-web"
  location = "us-central1"
  template {
    containers {
      image = "gcr.io/insurevoice-hackathon/frontend:latest"
    }
  }
}

resource "google_firestore_database" "claims_db" {
  name        = "(default)"
  location_id = "us-central1"
  type        = "FIRESTORE_NATIVE"
}

resource "google_storage_bucket" "claims_media" {
  name     = "insurevoice-claims-media"
  location = "US"
}
```

#### 4.2 Demo Video Script (4 minutes)
```
[0:00-0:30] HOOK
"Insurance claims are broken. The average claim call takes 25 minutes,
adjusters can't see damage remotely, and policyholders are frustrated.
What if AI could see, hear, and speak — making claims instant?"

[0:30-1:00] INTRO
"Meet InsureVoice — a real-time AI claims agent built with Gemini Live API.
It handles the entire first notice of loss through natural conversation
and live video."

[1:00-3:00] LIVE DEMO
- Open the app, click "Start Claim"
- Agent greets: "Hi, I'm InsureVoice. Can I have your name or policy number?"
- User speaks: "John Smith, policy HO-2024-78901"
- Agent confirms policy details (tool: policy_lookup)
- User explains: "A tree fell on my roof during the storm last night"
- Agent: "I'm sorry to hear that. Can you show me the damage?"
- User points camera at roof → Agent: "I can see significant damage to the
  shingles in the northeast section. Let me capture a photo."
- User interrupts: "There's also water damage inside" → Agent handles barge-in
- Agent asks to go inside → describes water damage on ceiling
- Agent generates FNOL form → reads summary back
- User confirms → claim submitted

[3:00-3:30] ARCHITECTURE
Show architecture diagram. Highlight:
- Gemini Live API bidirectional streaming
- ADK agent with 5 tools
- Cloud Run + Firestore + Cloud Storage

[3:30-4:00] IMPACT
"InsureVoice turns a 25-minute frustrating phone call into a 5-minute
self-service experience. Built with Gemini Live API, ADK, and Google Cloud."
```

#### 4.3 Architecture Diagram Elements
```
Create using draw.io or Excalidraw:
- User (phone icon) → Camera + Mic
- WebRTC arrows → Cloud Run (backend)
- Cloud Run → ADK Agent → Gemini Live API (Vertex AI)
- Agent Tools branching: Policy Lookup → Firestore
                         Photo Capture → Cloud Storage
                         Damage Assessment → Gemini Vision
                         FNOL Form → Firestore
- Output arrows: Audio response → User, Claim Summary → Email
```

#### 4.4 Blog Post Outline
Title: "Building a Real-Time Insurance Claims Agent with Gemini Live API and Google Cloud"
Platform: dev.to or Medium
Sections:
1. The Problem with Insurance Claims
2. Why Gemini Live API Changes Everything
3. Architecture Deep Dive
4. Building the ADK Agent
5. Handling Real-Time Video + Voice
6. Deploying to Google Cloud with Terraform
7. Lessons Learned
Include: #GeminiLiveAgentChallenge + "Created for the Gemini Live Agent Challenge hackathon"

#### 4.5 Devpost Submission Checklist
- [ ] Text description (features, tech, learnings)
- [ ] Public GitHub repo URL
- [ ] README with spin-up instructions
- [ ] Proof of GCP deployment (screen recording of Cloud Run console)
- [ ] Architecture diagram
- [ ] Demo video (<4 min) on YouTube
- [ ] Category: Live Agents
- [ ] Blog post URL (bonus)
- [ ] Terraform code in repo (bonus)
- [ ] GDG profile link (bonus)

## Cost Estimate (staying within $100 credits)
- Cloud Run: ~$5 (minimal traffic during dev)
- Vertex AI (Gemini): ~$30-50 (dev + demo sessions)
- Firestore: ~$1 (small dataset)
- Cloud Storage: ~$1 (photos/video)
- **Total: ~$40-60** — well within $100 credits

## Risk Mitigation
| Risk | Mitigation |
|------|-----------|
| Live API latency | Test early, use us-central1, optimize frame rate |
| WebRTC complexity | Use simple-peer library, fallback to HTTP polling |
| ADK learning curve | Start with Google's sample apps (linked in hackathon resources) |
| Video quality | Reduce resolution to 720p, compress frames |
| Demo day bugs | Pre-record backup demo, but show live first |
