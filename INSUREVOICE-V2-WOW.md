# InsureVoice V2 — "ClaimSight"
## The Version That Wins

### The Problem With V1
Every intermediate developer will build "talk to AI + show camera = get a form." That's a tutorial project, not a $25K winner. We need moments that make judges pause and rewatch.

---

## The 5 WOW Moments That Win

### WOW #1: Multi-Agent Live Handoff — The User HEARS It
**What**: A triage agent takes the initial call. When it determines the claim type, it LIVE TRANSFERS to a specialist agent — and the user hears a different voice, different persona, and sees a visual transition.

```
User: "A tree fell on my roof during the storm."
Triage Agent (Voice: Aoede, calm/generic): "I understand, that sounds stressful.
  I'm going to connect you with Maya, our property damage specialist, who can
  walk through the damage assessment with you. One moment..."
[UI shows: "Transferring to Maya — Property Damage Specialist 🏠"]
[Voice changes]
Maya (Voice: Charon, warm/expert): "Hi John, I'm Maya. I've reviewed your
  homeowner's policy — you have $350K in coverage with a $1K deductible.
  Let's take a look at the damage. Can you point your camera at the roof?"
```

**Why it's WOW**: Nobody else will have visible, audible multi-agent handoff in a live voice session. Judges will immediately see sophisticated ADK multi-agent architecture in action. It mirrors how real claims work (triage → specialist) but is AI-to-AI.

**Tech**: ADK `transfer_to_agent` with sub_agents, each agent has distinct `voice` config and `system_instruction`.

---

### WOW #2: AI-Annotated Damage Photos — Generated In Real-Time
**What**: When the user shows damage, the agent captures a frame, then uses Gemini's native image generation (Nano Banana) to produce an ANNOTATED version — circles around damage, arrows pointing to problem areas, text labels ("cracked shingles", "water ingress point", "structural exposure") — and shows it to the user in real-time.

```
Maya: "I can see the damage. Let me capture and analyze this..."
[UI shows: original photo → annotated photo side by side]
[Annotated photo has: red circles on broken shingles, arrows pointing to
 exposed underlayment, labels for each damage type, severity color coding]
Maya: "I've identified three areas of concern. First, the shingles in the
  northeast section are cracked and displaced — I've marked those in red..."
```

**Why it's WOW**: The agent doesn't just SAY what it sees — it SHOWS you what it sees with generated visual annotations. This is native image generation used brilliantly. Judges will be blown away because it proves deep Gemini multimodal integration.

**Tech**: Capture video frame → send to Gemini with prompt "Annotate this damage photo with circles, arrows, and labels for all visible damage. Use red for severe, yellow for moderate, green for minor." → `response_modalities=["TEXT", "IMAGE"]` → display annotated image in UI.

---

### WOW #3: "Projected Repair" Visualization — AI Shows the Future
**What**: After documenting damage, the agent GENERATES an image of what the repair should look like — showing the user their property restored. A before/after that doesn't exist yet.

```
Maya: "Based on the damage pattern, here's what your roof should look
  like after professional repair..."
[UI shows: BEFORE (actual damage photo) → AFTER (AI-generated repair image)]
[Generated image shows: same roof angle, new shingles matching existing color,
 tree removed, clean gutters]
Maya: "The contractor would replace approximately 40 square feet of shingles
  and repair the underlying decking. I'm estimating 2-3 days of work."
```

**Why it's WOW**: Nobody expects an insurance claims agent to SHOW YOU THE FUTURE. This is Gemini's image generation used for something genuinely useful — not just art. The before/after is viscerally satisfying and makes the demo unforgettable.

**Tech**: Take the damage photo + prompt Gemini image gen: "Edit this image to show the roof fully repaired — replace damaged shingles with matching new ones, remove debris, restore to pre-damage condition." → Nano Banana image editing.

---

### WOW #4: Real-Time Cost Estimate Infographic — Generated, Not Templated
**What**: The agent generates a VISUAL cost breakdown infographic using native image generation — not a boring table, but an actual designed graphic with cost bars, category icons, and total.

```
Maya: "Let me put together your repair cost estimate..."
[UI shows: Generated infographic appearing]
┌─────────────────────────────────────┐
│     🏠 Claim Estimate #HO-78901    │
│                                      │
│  Roofing Repair      ████████ $3,200│
│  Water Damage        █████    $1,500│
│  Mold Remediation    ███      $800  │
│  Debris Removal      ██       $400  │
│  Emergency Tarp      █        $200  │
│                                      │
│  TOTAL ESTIMATE:          $6,100    │
│  Your Deductible:         -$1,000   │
│  Expected Payout:         $5,100    │
│                                      │
│  ⏱ Estimated Timeline: 2-3 weeks   │
└─────────────────────────────────────┘
```

**Why it's WOW**: The cost estimate isn't a text list — it's a generated visual asset the policyholder can screenshot and share with contractors. It's the kind of detail that shows polish and real-world utility.

**Tech**: Gemini interleaved text+image: "Generate a professional cost estimate infographic for this claim..." with structured data from the assessment.

---

### WOW #5: Proactive Detection — Agent Finds What You Missed
**What**: The agent proactively identifies damage or issues the user DIDN'T mention, demonstrating genuine visual intelligence.

```
[User is showing roof damage, pans camera down to show the exterior wall]
Maya: "Hold on — I notice something on the wall below the roof line.
  Can you hold the camera there for a moment?"
[User holds camera]
Maya: "I can see water staining on the fascia board that extends about
  2 feet below the damage. This suggests water may have been penetrating
  for longer than just last night's storm. I'm going to flag this for
  the adjuster as potential pre-existing water intrusion. This is actually
  important because it could affect your coverage. Let me document it..."
[Photo captured + annotated automatically]
```

**Why it's WOW**: The agent isn't just a passive listener — it's ACTIVELY INVESTIGATING. It finds things the human missed. This demonstrates that the AI is genuinely understanding the visual context, not just transcribing speech. This is the moment in the demo where judges lean forward.

**Tech**: Gemini Live API proactive mode + system instructions that tell the agent to always scan for secondary damage, pre-existing conditions, safety hazards, and related issues.

---

## The "Agent Brain" UI Panel — Technical Depth Made Visible

The right side of the UI shows a real-time "Agent Brain" panel that makes the technical architecture VISIBLE to judges:

```
┌─────────────────────────────────────┐
│  🧠 ClaimSight Agent Brain          │
│                                      │
│  Active Agent: Maya (Property)       │
│  Session: 2m 34s                    │
│                                      │
│  ⚡ Recent Actions:                 │
│  [2:31] 🔍 policy_lookup("HO-78901")│
│  [2:28] 📸 photo_capture(damage_1)  │
│  [2:25] 🎨 annotate_damage(frame_7) │
│  [2:20] 💰 estimate_repair(roof)    │
│  [2:15] 🖼️ generate_repair_viz()    │
│                                      │
│  📊 Claim Progress:                 │
│  ✅ Identity verified               │
│  ✅ Loss type identified            │
│  ✅ Damage documented (3 photos)    │
│  ✅ Repair estimate generated       │
│  🔄 Secondary damage check...       │
│  ⬜ Summary confirmation            │
│  ⬜ FNOL submission                 │
│                                      │
│  🔧 Tools Available:               │
│  policy_lookup | photo_capture      │
│  annotate_damage | estimate_repair  │
│  generate_repair_viz | submit_fnol  │
│  proactive_scan | send_summary      │
└─────────────────────────────────────┘
```

**Why it matters**: Judges evaluate "Technical Implementation & Agent Architecture" at 30%. This panel SHOWS them the architecture in real-time without needing to read code. They see tool calls firing, agents transferring, progress advancing. It's like giving judges X-ray vision into your system.

---

## Complete Architecture — Multi-Agent

```
                        ┌─────────────────┐
                        │   User Device    │
                        │  Camera + Mic    │
                        └────────┬────────┘
                                 │ WebRTC / WebSocket
                                 ▼
                     ┌───────────────────────┐
                     │    Cloud Run (FastAPI) │
                     │    WebSocket Gateway   │
                     └───────────┬───────────┘
                                 │
                    ┌────────────▼────────────┐
                    │   ADK Root Agent        │
                    │   "ClaimSight Triage"   │
                    │   Voice: Aoede          │
                    └────────────┬────────────┘
                                 │ transfer_to_agent
               ┌─────────────┬──┴──────────────┐
               ▼             ▼                  ▼
    ┌──────────────┐ ┌──────────────┐  ┌──────────────┐
    │ Maya         │ │ Alex         │  │ Jordan       │
    │ Property     │ │ Auto         │  │ Liability    │
    │ Specialist   │ │ Specialist   │  │ Specialist   │
    │ Voice: Charon│ │ Voice: Fenrir│  │ Voice: Kore  │
    └──────┬───────┘ └──────┬───────┘  └──────┬───────┘
           │                │                  │
           ▼                ▼                  ▼
    ┌─────────────────────────────────────────────┐
    │              Shared Tool Layer               │
    ├──────────┬──────────┬──────────┬────────────┤
    │ policy   │ photo    │ annotate │ estimate   │
    │ _lookup  │ _capture │ _damage  │ _repair    │
    ├──────────┼──────────┼──────────┼────────────┤
    │ generate │ proactive│ submit   │ send       │
    │ _repair  │ _scan    │ _fnol    │ _summary   │
    │ _viz     │          │          │            │
    └─────┬────┴────┬─────┴────┬─────┴────┬───────┘
          │         │          │          │
          ▼         ▼          ▼          ▼
    ┌──────────┐ ┌────────┐ ┌──────────┐ ┌──────────┐
    │ Gemini   │ │ Cloud  │ │Firestore │ │ Gemini   │
    │ 2.5 Flash│ │Storage │ │          │ │ Image Gen│
    │ Image    │ │(photos)│ │ (claims) │ │(NanoBan) │
    │(annotate)│ │        │ │          │ │          │
    └──────────┘ └────────┘ └──────────┘ └──────────┘
```

---

## The Demo Script That Wins (4 minutes)

### [0:00-0:20] HOOK — The Problem
*Screen: split screen — left shows frustrated person on hold, right shows stats*
"Americans spend 900 million hours per year on insurance claim calls. The average
 call takes 25 minutes. Adjusters schedule in-person inspections that cost $300
 each and take 2 weeks to happen. What if an AI agent could see the damage,
 assess it in real-time, and file the claim in 5 minutes?"

### [0:20-0:40] INTRO — Meet ClaimSight
*Screen: app landing page*
"Meet ClaimSight — not just a chatbot with a camera. It's a team of AI
 specialists that see, hear, speak, analyze, annotate, estimate, and file —
 all in one real-time conversation. Built with Google ADK, Gemini Live API,
 and deployed on Google Cloud."

### [0:40-1:10] DEMO PART 1 — Triage + Handoff (WOW #1)
*Screen: app opens, user clicks "File a Claim"*
- Triage agent greets, verifies identity via voice
- User explains: "A tree fell on my roof"
- **WOW MOMENT**: Visible transfer to Maya, voice changes, UI transition
- Maya confirms she has the policy details

### [1:10-2:00] DEMO PART 2 — Damage Assessment (WOW #2 + #5)
*Screen: user points camera at roof damage*
- Maya: "I can see the damage. Let me capture and analyze..."
- **WOW MOMENT**: Annotated photo appears with circles, arrows, labels
- Maya describes each damage area referencing her annotations
- User pans camera to wall
- **WOW MOMENT**: Maya interrupts: "Hold on — I notice water staining below
  the roofline that you may not have seen..."
- Maya proactively documents secondary damage

### [2:00-2:40] DEMO PART 3 — Repair Visualization + Estimate (WOW #3 + #4)
*Screen: UI shows generated assets*
- **WOW MOMENT**: Before/after — actual damage photo → AI-generated repair image
- **WOW MOMENT**: Cost estimate infographic generated in real-time
- Maya walks through: "Your estimated repair is $6,100. After your $1,000
  deductible, your expected payout is $5,100."

### [2:40-3:10] DEMO PART 4 — Submission + Agent Brain
*Screen: split view — conversation left, Agent Brain right*
- Maya reads back summary, user confirms
- FNOL auto-submitted to Firestore
- Summary email sent
- **Show Agent Brain panel**: all tools that fired, agent transfers, progress
- "What took 25 minutes and a $300 inspection now takes 5 minutes from your phone."

### [3:10-3:40] ARCHITECTURE
*Screen: architecture diagram*
- Walk through: ADK root agent → specialist agents → tool layer → GCP services
- Highlight: Gemini Live API (bidi streaming), Gemini Image Gen (Nano Banana),
  Cloud Run, Firestore, Cloud Storage
- Mention: Terraform automated deployment, all in public repo

### [3:40-4:00] CLOSE — Impact
"ClaimSight doesn't just understand what you say — it sees what you show,
 finds what you missed, and shows you what's next. Built entirely on Google
 Cloud with ADK and Gemini. This is what insurance should feel like."

---

## Full Agent Definitions

### Root Agent — Triage
```python
from google.adk import Agent

triage_agent = Agent(
    model="gemini-2.5-pro",
    name="claimsight_triage",
    description="Initial claims triage - identifies claim type and transfers to specialist",
    system_instruction="""You are ClaimSight's triage agent. Your job:
    1. Greet the caller warmly
    2. Verify identity (ask for name + policy number, use policy_lookup tool)
    3. Determine claim type from their description:
       - Property damage → transfer to maya_property
       - Auto accident → transfer to alex_auto
       - Liability → transfer to jordan_liability
    4. Brief the specialist: "I'm connecting you with [name], our [type] specialist."

    Be warm but efficient. One question at a time. Handle interruptions naturally.
    You are NOT the specialist — do NOT attempt damage assessment.""",
    sub_agents=[maya_property, alex_auto, jordan_liability],
    tools=[policy_lookup],
    live_config=LiveConnectConfig(
        modalities=[Modality.AUDIO],
        enable_barge_in=True,
        voice="Aoede",
    ),
)
```

### Specialist Agent — Maya (Property)
```python
maya_property = Agent(
    model="gemini-2.5-pro",
    name="maya_property",
    description="Property damage claims specialist with vision + image generation",
    system_instruction="""You are Maya, ClaimSight's property damage specialist.
    You have expert knowledge of homeowner's insurance claims.

    Your persona: Warm, knowledgeable, detail-oriented. You notice things
    others miss. You explain complex insurance concepts simply.

    Your workflow:
    1. Introduce yourself, confirm you have their policy details
    2. Ask them to show damage via camera
    3. ACTIVELY ANALYZE what you see — describe specific damage
    4. Use annotate_damage to create marked-up photos
    5. PROACTIVELY look for secondary damage (water stains, mold,
       structural issues, safety hazards) — flag anything the user
       didn't mention
    6. Use estimate_repair to generate cost estimates
    7. Use generate_repair_viz to show projected repair outcome
    8. Summarize findings and get confirmation
    9. Use submit_fnol to file the claim
    10. Use send_summary to email the claim packet

    CRITICAL BEHAVIORS:
    - When you see damage, be SPECIFIC: "I can see 3 cracked shingles
      in the northeast section, approximately 2 feet from the ridge"
    - ALWAYS capture and annotate — don't just describe, SHOW
    - PROACTIVELY flag issues: "I also notice..."
    - Ground your estimates in what you actually see
    - If lighting is poor or angle is bad, ask them to adjust""",
    tools=[
        policy_lookup, photo_capture, annotate_damage,
        estimate_repair, generate_repair_viz, submit_fnol,
        send_summary, proactive_scan
    ],
    live_config=LiveConnectConfig(
        modalities=[Modality.AUDIO, Modality.VIDEO],
        enable_barge_in=True,
        voice="Charon",  # Different voice = audible handoff
    ),
)
```

### Key Tools — The Differentiators

```python
@Tool(description="Annotate a damage photo with visual markers")
async def annotate_damage(
    image_bytes: bytes,
    damage_descriptions: list[str],
) -> dict:
    """Takes a photo and generates an annotated version using Gemini
    image generation, marking damage areas with circles, arrows, labels,
    and severity color coding."""

    client = genai.Client()
    response = await client.models.generate_content(
        model="gemini-2.5-flash-preview-image-generation",
        contents=[
            Part.from_image(image_bytes),
            Part.from_text(
                f"""Annotate this property damage photo for an insurance claim.
                Mark ALL visible damage with:
                - RED circles/outlines for severe damage
                - YELLOW for moderate damage
                - GREEN for minor damage
                - Add arrows pointing to each damage area
                - Label each area with a brief description
                Known damage: {damage_descriptions}
                Also mark any ADDITIONAL damage you can identify.
                Keep the original photo clearly visible underneath."""
            ),
        ],
        config=GenerateContentConfig(
            response_modalities=["TEXT", "IMAGE"],
        ),
    )
    # Extract annotated image + text descriptions
    return {
        "annotated_image": response.image_bytes,
        "annotations": response.text,
        "additional_damage_found": [...],
    }


@Tool(description="Generate a visualization of the projected repair")
async def generate_repair_viz(
    damage_image_bytes: bytes,
    repair_description: str,
) -> dict:
    """Takes the damage photo and generates an image showing
    the property after repair — a visual 'before/after'."""

    client = genai.Client()
    response = await client.models.generate_content(
        model="gemini-2.5-flash-preview-image-generation",
        contents=[
            Part.from_image(damage_image_bytes),
            Part.from_text(
                f"""Edit this image to show the property AFTER professional repair.
                Repair needed: {repair_description}
                - Replace damaged areas with matching materials
                - Remove all debris
                - Restore to pre-damage condition
                - Keep the same camera angle and lighting
                - Make it look realistic, not idealized
                The goal is to show the policyholder what to expect after repair."""
            ),
        ],
        config=GenerateContentConfig(
            response_modalities=["IMAGE"],
        ),
    )
    return {"repair_image": response.image_bytes}


@Tool(description="Generate a visual cost estimate infographic")
async def estimate_repair(
    damage_items: list[dict],
    deductible: float,
) -> dict:
    """Generates both structured cost data AND a visual infographic
    showing the repair cost breakdown."""

    # Calculate costs based on damage assessment
    total = sum(item["estimated_cost"] for item in damage_items)
    payout = max(0, total - deductible)

    # Generate visual infographic using Gemini
    client = genai.Client()
    response = await client.models.generate_content(
        model="gemini-2.5-flash-preview-image-generation",
        contents=[
            Part.from_text(
                f"""Create a clean, professional insurance claim cost estimate
                infographic with these details:

                Title: "ClaimSight Repair Estimate"
                Items: {json.dumps(damage_items)}
                Total Estimate: ${total:,.2f}
                Deductible: ${deductible:,.2f}
                Expected Payout: ${payout:,.2f}

                Style: Modern, clean, use a blue/white color scheme.
                Include horizontal bar charts for each line item.
                Add a timeline estimate at the bottom."""
            ),
        ],
        config=GenerateContentConfig(
            response_modalities=["IMAGE"],
        ),
    )
    return {
        "infographic": response.image_bytes,
        "cost_data": {
            "items": damage_items,
            "total": total,
            "deductible": deductible,
            "expected_payout": payout,
        },
    }
```

---

## What Makes This UNBEATABLE vs. Competitors

| Feature | Typical Competitor | ClaimSight |
|---------|-------------------|------------|
| Voice interaction | Single AI voice | Multi-agent with audible handoff |
| Camera usage | "Describe what you see" | Annotated photos with damage markup |
| Output | Text summary | Annotated photos + repair viz + infographic + FNOL |
| Agent behavior | Reactive (answers questions) | Proactive (finds damage you missed) |
| Architecture | Single agent | Multi-agent triage → specialist pipeline |
| Visual assets | None | 3 types of AI-generated images per claim |
| Demo impact | "It talks and sees" | "It has a TEAM of specialists that annotate, predict, and investigate" |

---

## Risk Assessment & Mitigations

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Image gen quality varies | Medium | Pre-test with real damage photos, have fallback to text-only annotations |
| Bidi streaming + image gen latency | High | Generate images ASYNC — agent continues talking while images load |
| Multi-agent transfer bugs in bidi | High | Test extensively, have single-agent fallback mode |
| Nano Banana refuses damage photos | Medium | Test early with property damage images, adjust prompts |
| Live API rate limits on $100 credits | Medium | Develop locally with API key, deploy only for final demo |
| WebRTC complexity | Medium | Use Daily.co or simple-peer library |

---

## Cost-Optimized Dev Strategy

1. **Days 1-3**: Build everything with `gemini-2.5-flash` (cheapest) via API key
2. **Days 4-5**: Switch to `gemini-2.5-pro` only for the live agent, keep flash for image gen
3. **Day 6**: Deploy to Cloud Run, test end-to-end
4. **Day 7**: Record demo, write blog, submit
5. **Keep Cloud Run scaled to 0** when not demoing — costs $0 at idle

Estimated total GCP spend: $40-70 (well within $100 credit)
