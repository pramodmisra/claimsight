# ClaimSight — Demo Video Script (~3:30)

**Demo Video**: https://youtu.be/YRtJNRrI7II

## Before You Record
- **Screen**: 1920x1080, Chrome, OBS or built-in recorder
- **App**: https://claimsight-94568440131.us-central1.run.app
- **Camera**: Point at something (desk, room) to show vision capability
- **Voice off for recording**: Toggle voice OFF before recording to avoid agent voice talking over your narration. You can turn it on briefly at the end for the voice demo.
- **Scenario**: Use **#1 (Hurricane + Tornado)** or **#3 (Kitchen Fire)**
- **Tip**: Practice the flow once without recording. The agent takes ~5-10s per turn.

---

## PART 1 — Problem + Solution (25 seconds)

**[SCREEN: Welcome page of ClaimSight]**

> "Filing an insurance claim takes 25 minutes on the phone, costs $40 to process, and the industry loses $80 billion a year to fraud — now supercharged by AI deepfakes.
>
> ClaimSight fixes this — a multi-agent AI system that handles claims from first contact to submission in one live conversation."

---

## PART 2 — Architecture (25 seconds)

**[SCREEN: Open architecture-diagram.html in a new tab]**

> "Under the hood — 6 specialized agents built with Google ADK, powered by Gemini 2.5 Flash.
>
> A Triage Agent routes to the right specialist — Maya for property, Alex for auto, Jordan for liability. A Fraud Sentinel runs deepfake detection and Plaid financial verification in the background. A Weather Verifier cross-references storm claims. That's 24 tools across 6 agents on Cloud Run. Let me show you it live."

---

## PART 3 — Live Demo (2 minutes 15 seconds)

### 3a. Start Scenario (~10 seconds)

**[ACTION: Scroll to scenarios, click #1 "Hurricane + Tornado Combo Damage", click "Start This Scenario"]**

> "13 test scenarios — let me pick the hardest. A hurricane that spawned a tornado with mixed damage."

### 3b. Triage + Transfer (~20 seconds)

**[SCREEN: Session starts, greeting appears, scenario auto-sends]**

> "Triage Agent greets me, receives the claim. Watch Agent Brain on the right — every tool call in real time."

*Wait for policy_lookup to fire*

> "Found Karen Williams' policy — $480K coverage. Now watch — it transfers to Maya, the property specialist."

*Wait for agent_transfer animation*

### 3c. Damage Assessment + Camera Vision (~25 seconds)

**[SCREEN: Maya asks about damage. TYPE your response (don't speak, so your narration stays clean):]**

Type: `The roof is completely torn off on the south side. Water is pouring in through the ceiling, the garage door was blown in, and there's debris everywhere.`

> "Maya runs damage assessment, then captures a frame from my live camera — watch the shutter flash."

*Wait for photo_capture + annotate_damage*

> "She sent that photo to Gemini's image generation for AI annotation — red markers for severe damage, yellow for moderate. Check the Image Gallery."

### 3d. Background Intelligence (~15 seconds)

> "In the background — Weather Verifier confirms there was a hurricane with tornado activity in Sarasota. Fraud Sentinel runs 11 tools — narrative consistency, deepfake detection, C2PA provenance checks, Plaid financial verification."

*Point at Agent Brain showing these tool calls*

### 3e. Cost Estimate + Visualization (~15 seconds)

> "Now she generates a repair cost estimate with an itemized infographic — and a visualization of what the property looks like after restoration. All Gemini image generation in real-time."

*Point at Image Gallery as images appear*

### 3f. FNOL Submission (~10 seconds)

> "Triage decision made — routes to a human adjuster. FNOL filed. What normally takes days — done in one conversation."

*Point at the completed 9-step progress tracker*

### 3g. Voice Demo (~10 seconds)

**[ACTION: Toggle Voice ON, then speak to agent:]**

Say to agent: "What's the estimated timeline for the adjuster visit?"

> "That's Google Cloud Text-to-Speech — each agent has their own natural voice. You can barge in anytime."

---

## PART 4 — Closing (25 seconds)

**[SCREEN: Welcome page or architecture diagram]**

> "To recap — 6 agents, 24 tools, Google ADK with Gemini 2.5 Flash on Cloud Run.
>
> Voice-first interaction with natural Cloud TTS. Real-time camera vision with AI damage annotation. 3-layer deepfake detection with C2PA provenance. Plaid financial verification. AI-generated repair visualizations and cost infographics.
>
> 13 demo scenarios covering the hardest claims in US insurance. This is the future of claims processing. Thank you."

---

## Time Breakdown
| Section | Duration |
|---------|----------|
| Problem + Solution | ~25s |
| Architecture | ~25s |
| Live demo | ~2m 15s |
| Closing | ~25s |
| **Total** | **~3:30** |

## Key Points for Judges
- [x] **See, Hear, Speak** — Camera vision, voice input, voice output
- [x] **Distinct agent voices** — Google Cloud TTS Journey + Neural2
- [x] **Real-time observability** — Tool calls visible in Agent Brain
- [x] **Barge-in** — Interrupt agent mid-speech
- [x] **Google ADK** — Multi-agent orchestration
- [x] **Google Cloud** — Cloud Run, Cloud TTS, Gemini
- [x] **Gemini models** — 2.5 Flash (LLM) + 3.1 Flash (image gen)
- [x] **Innovation** — Deepfake detection, C2PA, Plaid verification
- [x] **Problem + Solution clearly stated**
- [x] **Architecture diagram shown**
- [x] **Actual software working** (no mockups)

## Recording Pro Tips
1. **Turn voice OFF during most of the demo** so agent voice doesn't talk over your narration. Turn it ON only for section 3g.
2. **Type messages instead of speaking** — cleaner audio, no mic echo issues.
3. **Pause narration while agent processes** — let the UI do the talking (tool calls appearing, progress bar updating).
4. **If something fails** — just keep narrating and move on. The system recovers.
5. **Record in one take** — don't try to edit. It's a hackathon, imperfections are fine.
