# ClaimSight — Demo Video Script (< 4 minutes)

## Recording Tips
- Use screen recording (OBS or built-in) at 1920x1080
- Have the app open at https://claimsight-94568440131.us-central1.run.app
- Use Chrome for best SpeechRecognition + Cloud TTS support
- Have camera pointing at something visible (desk, room, etc.) to show vision capability
- Speak clearly — your voice + the agent's Cloud TTS voice will both be in the recording
- Use **Scenario #1 (Hurricane + Tornado)** or **#3 (Kitchen Fire)** for maximum wow factor

---

## PART 1 — The Problem (30 seconds)

**[SCREEN: Welcome page of ClaimSight]**

**YOU SAY:**
> "Filing an insurance claim is one of the most painful customer experiences in America. The average property claim takes 25 minutes on the phone, costs insurers $40 to process, and the industry loses $80 billion a year to fraud — now supercharged by AI-generated deepfakes.
>
> ClaimSight fixes this. It's a multi-agent AI system that handles claims from first contact to submission — in a single live conversation."

---

## PART 2 — Architecture Overview (30 seconds)

**[SCREEN: Show the architecture diagram — open architecture-diagram.html in browser or use screenshot]**

**YOU SAY:**
> "Under the hood, ClaimSight runs 6 specialized AI agents built with Google ADK and powered by Gemini 2.5 Flash.
>
> A Triage Agent greets you and routes to the right specialist — Maya for property, Alex for auto, Jordan for liability. In the background, a Fraud Sentinel runs 11 tools in parallel — including 3-layer deepfake detection and Plaid financial verification. A Weather Verifier cross-references storm claims.
>
> That's 24 tools across 6 agents, all orchestrated by Google ADK on Cloud Run. Let me show you it working live."

---

## PART 3 — Live Demo (2 minutes 30 seconds)

### 3a. Start the Scenario (~15 seconds)

**[SCREEN: Welcome page showing the 13 demo scenarios]**

**YOU SAY:**
> "We've built 13 test scenarios — from the most common US claims to extreme edge cases. Let me pick the hardest one — a hurricane that spawned a tornado, with mixed damage causes."

**[ACTION: Scroll down, click Scenario #1 "Hurricane + Tornado Combo Damage", expand it, click "Start This Scenario"]**

### 3b. Triage + Policy Lookup (~20 seconds)

**[SCREEN: Session starts. Initial greeting appears. Then the scenario text auto-sends.]**

**YOU SAY (narrating while it works):**
> "The Triage Agent connects, greets me, and now receives my claim. Watch the Agent Brain on the right — you can see every tool call in real time."

**[POINT OUT: Agent Brain showing `policy_lookup` tool call, progress bar updating "Identity Verified"]**

> "It found Karen Williams' homeowner policy — $480K coverage. Now it's determining the claim type..."

**[POINT OUT: `agent_transfer` from triage to `maya_property` — the agent transfer animation]**

> "And transfers me to Maya, the property damage specialist. Each agent has a distinct natural voice — that's Google Cloud Text-to-Speech with Journey and Neural2 voices."

### 3c. Damage Assessment + Vision (~30 seconds)

**[SCREEN: Maya is now active. She asks about the damage.]**

**YOU SAY (via voice or type):**
> "The roof is completely torn off on the south side. There's water pouring in through the ceiling, the garage door was blown in, and I can see debris everywhere in the yard."

**[POINT OUT as tools fire:]**
- `damage_assessment` tool — records roof damage, severity: severe
- `photo_capture` — grabs a frame from your camera feed **(watch for the camera shutter flash + "Photo Captured" overlay on the video!)**
- `annotate_damage` — sends to Gemini 3.1 Flash for AI annotation

> "Notice the camera shutter effect — that flash means the agent just captured a frame from my live camera feed. Now watch the Image Gallery — Maya sent that photo to Gemini's image generation model, which is annotating the damage with severity-coded markers — red for severe, yellow for moderate."

**[POINT OUT: Annotated image appearing in the Image Gallery panel]**

### 3d. Weather Verification + Fraud Detection (~20 seconds)

**[SCREEN: More tools firing in Agent Brain]**

**YOU SAY:**
> "In the background, the Weather Verifier is cross-referencing the storm claim against historical data — confirming there was indeed a hurricane with tornado activity in Sarasota.
>
> Meanwhile, the Fraud Sentinel is running its 11-tool analysis in parallel — checking narrative consistency, analyzing my photos for AI manipulation, running C2PA provenance checks, and even verifying financial records through Plaid."

**[POINT OUT: `verify_weather_conditions`, `analyze_narrative_consistency`, `detect_ai_generated_image`, `verify_content_provenance` tool calls appearing]**

### 3e. Cost Estimate + Repair Viz (~20 seconds)

**[SCREEN: Estimate and visualization tools fire]**

> "Now Maya generates a repair cost estimate and a visual infographic showing the itemized breakdown — deductible, materials, labor, expected payout."

**[POINT OUT: `estimate_repair`, `generate_cost_infographic` tools, and the cost infographic appearing in the Image Gallery]**

> "She also generates a repair visualization — showing what the property will look like after restoration. All of this is Gemini 3.1 Flash image generation, happening in real-time."

**[POINT OUT: Repair visualization image in gallery]**

### 3f. Triage Decision + FNOL (~15 seconds)

> "Finally, the system makes a triage decision — this is a high-value weather-verified claim, so it routes to a human adjuster with a comprehensive brief."

**[POINT OUT: `triage_claim_decision`, `generate_adjuster_brief`, `submit_fnol` tools, and the 9-step progress tracker completing]**

> "And the FNOL is filed. What would normally take days of phone calls, adjuster visits, and paperwork — done in one live conversation."

### 3g. Voice Interaction Demo (~10 seconds)

**[ACTION: Speak naturally to the agent via your microphone]**

**YOU SAY (to the agent):**
> "What's the estimated timeline for the adjuster visit?"

**[POINT OUT: Your speech appearing as transcript, agent responding with Cloud TTS voice]**

> "Notice the voice — that's Google Cloud Text-to-Speech, not a robotic browser voice. Each agent has their own natural-sounding voice."

---

## PART 4 — Closing (30 seconds)

**[SCREEN: Back to the welcome page or show the architecture diagram again]**

**YOU SAY:**
> "To recap — ClaimSight is 6 AI agents, 24 tools, running on Google ADK with Gemini 2.5 Flash on Cloud Run. It features:
>
> - Voice-first interaction with natural Cloud TTS voices and barge-in support
> - Real-time vision — the agent sees through your camera and annotates damage
> - 3-layer deepfake detection with C2PA content provenance
> - Plaid financial verification for fraud prevention
> - AI-generated damage annotations, repair visualizations, and cost infographics
> - All deployed on Google Cloud with Terraform infrastructure-as-code
>
> We built 13 demo scenarios covering the most complex claim disputes in US insurance — from hurricane-tornado combos to deepfake fraud attempts. ClaimSight handles them all.
>
> This is the future of insurance claims. Thank you."

---

## Total Time Breakdown
| Section | Duration |
|---------|----------|
| Problem statement | ~30s |
| Architecture | ~30s |
| Live demo | ~2m 30s |
| Closing | ~30s |
| **Total** | **~4:00** |

## Key Points to Hit for Judges
- [x] **"See, Hear, Speak"** — Camera vision, voice input, voice output
- [x] **Distinct persona/voice** — Each agent has a different Cloud TTS voice
- [x] **"Live" and context-aware** — Real-time tool calls visible in Agent Brain
- [x] **Barge-in** — Can interrupt the agent mid-speech
- [x] **Google ADK** — Multi-agent orchestration with sub_agents
- [x] **Google Cloud** — Cloud Run, Cloud TTS
- [x] **Gemini models** — 2.5 Flash (LLM) + 3.1 Flash Image Preview (image gen)
- [x] **Innovation** — Deepfake detection, C2PA, Plaid financial verification
- [x] **Problem + Solution clearly stated**
- [x] **Architecture diagram shown**
- [x] **Actual software working** (no mockups)
