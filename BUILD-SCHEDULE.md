# ClaimSight — Day-by-Day Build Schedule
## March 9 → March 16 (Deadline: 5 PM PT)

---

## TODAY — Day 0 (March 9): Setup & Foundations
### Morning
- [ ] Sign up on Devpost: geminiliveagentchallenge.devpost.com
- [ ] Apply for $100 GCP credits: https://forms.gle/rKNPXA1o6XADvQGb7
- [ ] Join a Google Developer Group: https://developers.google.com/community/gdg (+0.2 bonus)
- [ ] Create GCP project: `claimsight-hackathon`
- [ ] Enable APIs: Vertex AI, Cloud Run, Firestore, Cloud Storage, Secret Manager
- [ ] Create GitHub repo: `claimsight` (public)
- [ ] Set up Python project structure

### Afternoon
- [ ] Install ADK: `pip install google-adk`
- [ ] Run ADK bidi-streaming demo from adk-samples repo to understand the pattern
- [ ] Test Gemini Live API connection (audio in/out)
- [ ] Test Gemini image generation (Nano Banana) with a sample damage photo
- [ ] Verify image gen works with property damage photos (no refusals)

### Deliverable: Working "hello world" — voice in, voice out + one generated image

---

## Day 1 (March 10): Core Agent Architecture
### Morning — Triage Agent
- [ ] Define triage agent with ADK (system prompt, voice config)
- [ ] Implement `policy_lookup` tool (hardcoded demo data first)
- [ ] Test: user says name → agent looks up policy → confirms details
- [ ] Test barge-in: interrupt agent mid-sentence

### Afternoon — Specialist Agent + Transfer
- [ ] Define Maya (property specialist) agent
- [ ] Configure different voice for Maya
- [ ] Implement `transfer_to_agent` from triage → Maya
- [ ] Test the handoff: hear voice change, context preserved
- [ ] Define Alex (auto) and Jordan (liability) as stubs (for architecture depth)

### Deliverable: Voice call → triage identifies claim type → transfers to Maya with new voice

---

## Day 2 (March 11): Vision + Annotation Pipeline
### Morning — Camera + Photo Capture
- [ ] Set up WebSocket endpoint in FastAPI
- [ ] Implement video frame ingestion from client
- [ ] Configure Maya's live session with VIDEO modality
- [ ] Test: point camera → Maya describes what she sees
- [ ] Implement `photo_capture` tool (save frame to Cloud Storage)

### Afternoon — WOW #2: Annotated Damage Photos
- [ ] Implement `annotate_damage` tool using Gemini image gen
- [ ] Test with 3-4 real property damage photos from stock images
- [ ] Tune the annotation prompt (circles, arrows, labels, severity colors)
- [ ] Display annotated image in UI alongside original
- [ ] Handle edge cases: blurry photos, poor lighting

### Deliverable: Camera feed → agent describes damage → generates annotated photo

---

## Day 3 (March 12): Image Gen WOW Moments
### Morning — WOW #3: Repair Visualization
- [ ] Implement `generate_repair_viz` tool
- [ ] Test before/after generation with damage photos
- [ ] Tune prompt for realistic repair (not idealized)
- [ ] Display before/after side-by-side in UI

### Afternoon — WOW #4: Cost Estimate Infographic
- [ ] Implement `estimate_repair` tool with cost logic
- [ ] Implement infographic generation via Gemini
- [ ] Test infographic quality and readability
- [ ] If infographic gen is unreliable → fallback to HTML/CSS rendered graphic

### Deliverable: Full pipeline — annotated photo + repair viz + cost infographic

---

## Day 4 (March 13): Frontend + Proactive Detection
### Morning — React Frontend
- [ ] Create React app with WebSocket connection
- [ ] Video stream component (camera feed display)
- [ ] Conversation transcript panel (scrolling text)
- [ ] Agent Brain panel (tool calls, progress, active agent)
- [ ] Image gallery (annotated photos, repair viz, infographic)

### Afternoon — WOW #5: Proactive Detection
- [ ] Add proactive scanning instructions to Maya's system prompt
- [ ] Test with scenarios: show roof damage → pan to wall with water stains
- [ ] Agent should interrupt: "Hold on — I notice something..."
- [ ] Auto-capture and annotate proactively detected damage
- [ ] Implement claim progress tracker in Agent Brain panel

### Deliverable: Full UI with all panels + proactive detection working

---

## Day 5 (March 14): Integration + Firestore + Polish
### Morning — Backend Integration
- [ ] Firestore: claim records, policy data, photo references
- [ ] Cloud Storage: damage photos, annotated images, repair viz, infographics
- [ ] `submit_fnol` tool: create complete claim record in Firestore
- [ ] `send_summary` tool: generate claim packet (could be email or PDF view)
- [ ] End-to-end test: full claim flow start to finish

### Afternoon — Polish
- [ ] Error handling: network drops, API timeouts, bad frames
- [ ] Loading states: "Maya is analyzing..." with spinner
- [ ] Smooth transitions: agent transfer animation
- [ ] Mobile responsive (since demo may use phone camera)
- [ ] Test with 3 different claim scenarios end-to-end

### Deliverable: Complete, polished app working end-to-end

---

## Day 6 (March 15): Deploy + Demo Assets
### Morning — GCP Deployment
- [ ] Dockerize backend (FastAPI + ADK)
- [ ] Dockerize frontend (React, serve with nginx)
- [ ] Deploy backend to Cloud Run
- [ ] Deploy frontend to Cloud Run (or Firebase Hosting)
- [ ] Test deployed version end-to-end
- [ ] Write Terraform files for automated deployment (bonus points)

### Afternoon — Demo Video
- [ ] Write final demo script (refine from INSUREVOICE-V2-WOW.md)
- [ ] Do 2-3 practice runs
- [ ] Record demo video (OBS Studio, <4 minutes)
- [ ] Upload to YouTube (public)
- [ ] Create architecture diagram (draw.io or Excalidraw)
- [ ] Record GCP deployment proof (screen recording of Cloud Run console)

### Deliverable: Deployed app + demo video + architecture diagram

---

## Day 7 (March 16): Submit — DEADLINE 5 PM PT
### Morning — Blog Post + Submission
- [ ] Write blog post on dev.to: "Building ClaimSight: A Multi-Agent Insurance Claims System with Gemini Live API"
- [ ] Include #GeminiLiveAgentChallenge and hackathon attribution
- [ ] Write Devpost text description
- [ ] Finalize README with spin-up instructions

### Afternoon — Submit on Devpost (before 5 PM PT = 8 PM ET)
- [ ] Submit on geminiliveagentchallenge.devpost.com
  - Text description
  - GitHub repo URL
  - Demo video (YouTube link)
  - Architecture diagram
  - GCP deployment proof
  - Blog post URL
  - GDG profile link
  - Select category: Live Agents
- [ ] Double-check all links work
- [ ] Verify GitHub repo is public
- [ ] Verify demo video is public on YouTube
- [ ] SUBMIT!

---

## Fallback Plan (If Things Go Wrong)

### If image generation doesn't work well with damage photos:
→ Skip repair viz (WOW #3), focus on annotation (WOW #2) using bounding box coordinates + HTML canvas overlay instead of generated images

### If multi-agent transfer is buggy in bidi streaming:
→ Use single agent with persona switching (change system prompt mid-session, same voice but announce "Let me switch to my property assessment mode")

### If WebRTC is too complex:
→ Use simple HTTP polling: capture photo on button click → send to backend → get analysis back. Less "live" but still works

### If time runs out:
Priority order:
1. Voice conversation works (must have)
2. Camera + damage description (must have)
3. Multi-agent handoff (high wow)
4. Annotated photos (high wow)
5. Proactive detection (medium wow)
6. Repair visualization (medium wow)
7. Cost infographic (nice to have)
8. Agent Brain panel (nice to have)
