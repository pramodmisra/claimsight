import { useState } from 'react';

interface DemoScenario {
  id: number;
  title: string;
  category: 'property' | 'auto' | 'liability';
  difficulty: 'Common' | 'Complex' | 'Very Complex' | 'Extreme';
  policyholder: string;
  policyNumber: string;
  scenario: string;
  whatToSay: string;
  whatToExpect: string[];
}

const SCENARIOS: DemoScenario[] = [
  {
    id: 1,
    title: 'Hurricane + Tornado Combo Damage',
    category: 'property',
    difficulty: 'Extreme',
    policyholder: 'Karen Williams',
    policyNumber: 'HO-2024-77564',
    scenario: 'Hurricane made landfall and spawned a tornado that hit your home separately. Roof torn off by tornado winds, but insurer may argue it was storm surge (excluded). Multiple damage causes from a single weather event.',
    whatToSay: "My name is Karen Williams. During the hurricane last night, a tornado hit my neighborhood. My roof is completely torn off and there's water damage everywhere inside. The garage door was blown in by wind and my car inside got flooded. I'm not sure what caused what — the wind, the tornado, or the flooding.",
    whatToExpect: [
      'Routes to Maya (Property)',
      'Weather verification cross-references tornado + hurricane data',
      'Fraud Sentinel checks for pre-existing damage patterns',
      'Damage assessment separates wind vs. water damage',
      'Cost infographic with multi-cause breakdown',
    ],
  },
  {
    id: 2,
    title: 'Multi-Vehicle Chain Reaction Crash',
    category: 'auto',
    difficulty: 'Very Complex',
    policyholder: 'Marcus Brown',
    policyNumber: 'AU-2024-91034',
    scenario: 'A 4-car pileup on the highway. You were rear-ended, pushed into the car ahead, and a hit-and-run vehicle fled the scene. Multiple at-fault parties, one uninsured driver, and a phantom vehicle.',
    whatToSay: "I'm Marcus Brown. I was in a 4-car pileup on I-85. Someone rear-ended me at high speed, which pushed my truck into the SUV ahead of me. Then a fourth car sideswiped me and fled — a hit and run. The driver behind me says he has no insurance. My truck has damage on all four sides. I also have neck pain and my passenger hit her head on the dashboard.",
    whatToExpect: [
      'Routes to Alex (Auto)',
      'Systematic 4-side vehicle documentation',
      'Fraud Sentinel analyzes narrative for consistency across multiple impacts',
      'Complex damage assessment — front, rear, and side damage from different causes',
      'Injury documentation triggers liability considerations',
    ],
  },
  {
    id: 3,
    title: 'Kitchen Fire with Suspected Arson Indicators',
    category: 'property',
    difficulty: 'Extreme',
    policyholder: 'John Smith',
    policyNumber: 'HO-2024-78901',
    scenario: 'Major kitchen fire destroyed half the home. Fire department report notes unusual burn patterns. Claimant recently increased coverage. Fraud Sentinel will flag multiple risk indicators.',
    whatToSay: "I'm John Smith, policy HO-2024-78901. There was a terrible fire in my kitchen last night that spread to the living room and second floor. Half my house is destroyed. The fire department said it started near the stove but they're still investigating. I just had my coverage increased two months ago because we did renovations. I need to file this claim urgently — we have nowhere to stay.",
    whatToExpect: [
      'Routes to Maya (Property)',
      'Fraud Sentinel flags: recent coverage increase + urgency + fire claim',
      'Narrative consistency analysis looks for rehearsed language',
      'Photo forensics checks submitted images for manipulation',
      'Triage decision likely routes to adjuster due to fraud indicators',
    ],
  },
  {
    id: 4,
    title: 'Burst Pipe — Pre-Existing vs. Sudden Damage Dispute',
    category: 'property',
    difficulty: 'Very Complex',
    policyholder: 'Emily Chen',
    policyNumber: 'HO-2024-55432',
    scenario: 'Pipe burst while on vacation, causing extensive water damage. Insurer may argue gradual leak (excluded) vs. sudden burst (covered). Mold discovered behind walls suggests long-term issue.',
    whatToSay: "I'm Emily Chen. I was on vacation for two weeks and came home to find my entire first floor flooded. A pipe burst in the upstairs bathroom and water has been running the whole time I was gone. The hardwood floors are completely warped, the drywall is soaked, and there's mold growing behind the walls in the hallway. The plumber said the pipe was corroded but the actual break was sudden.",
    whatToExpect: [
      'Routes to Maya (Property)',
      'Damage assessment captures water damage + mold separately',
      'Weather verification confirms no external water source',
      'Fraud Sentinel checks: was home actually vacant? Mold suggests pre-existing',
      'Cost estimate separates covered (sudden burst) vs. excluded (gradual/mold)',
    ],
  },
  {
    id: 5,
    title: 'Contractor Injury at Job Site — Third-Party Liability',
    category: 'liability',
    difficulty: 'Extreme',
    policyholder: 'Mike Davis',
    policyNumber: 'GL-2024-11223',
    scenario: 'A subcontractor fell from scaffolding at your construction site. They claim your crew didn\'t install safety railings. Their medical bills exceed $200K and they\'re threatening a lawsuit. Multiple liability questions.',
    whatToSay: "I'm Mike Davis from Davis Construction. One of our subcontractors fell from scaffolding on a job site yesterday and broke his back. He's in the hospital and his family is already talking to a lawyer. They say our crew didn't put up proper safety railings. The thing is, the scaffolding was provided by another subcontractor, not us. I have a $1 million liability policy but his medical bills alone could be $200,000 plus lost wages. I need to file this immediately.",
    whatToExpect: [
      'Routes to Jordan (Liability)',
      'Careful documentation of incident facts',
      'Multiple liable parties identified (your crew vs. scaffolding sub)',
      'Fraud Sentinel checks narrative consistency of liability claims',
      'Triage routes to adjuster — high-value claim with legal implications',
    ],
  },
  {
    id: 6,
    title: 'AI-Generated Damage Photos (Deepfake Fraud Attempt)',
    category: 'property',
    difficulty: 'Extreme',
    policyholder: 'Robert Martinez',
    policyNumber: 'HO-2024-99210',
    scenario: 'Claimant submits photos of severe roof damage, but the photos were AI-generated or manipulated. ClaimSight\'s 3-layer deepfake detection should catch inconsistencies.',
    whatToSay: "I'm Robert Martinez. A huge tree fell on my roof during the storm. The damage is catastrophic — the entire south side of the roof is caved in. I can't get up there to show you with the camera, but I took photos earlier on my phone. The repair estimate from a contractor is $45,000. I need this processed fast because rain is coming tomorrow and I need an emergency tarp.",
    whatToExpect: [
      'Routes to Maya (Property)',
      'Deepfake detection: Gemini vision forensics analyzes photo authenticity',
      'C2PA provenance check — no content credentials likely',
      'Synthetic voice analysis checks for AI-generated speech patterns',
      'Composite media authenticity score determines fraud risk',
      'Fraud Sentinel flags: no live camera feed + urgency + high estimate',
    ],
  },
  {
    id: 7,
    title: 'Stolen Vehicle with Disputed Circumstances',
    category: 'auto',
    difficulty: 'Very Complex',
    policyholder: 'Priya Patel',
    policyNumber: 'AU-2024-22156',
    scenario: 'Tesla reported stolen from driveway. No signs of forced entry. Insurer suspects owner involvement. Financial verification may reveal recent large payments. Keys were "in the car."',
    whatToSay: "I'm Priya Patel. My Tesla Model 3 was stolen from my driveway sometime last night. I filed a police report this morning. There's no sign of forced entry — I think I may have left it unlocked with the key card inside by accident. The car is only 2 years old and worth about $38,000. I checked the Tesla app and it shows the car's location is offline. I really need this resolved quickly because it's my only car and I need to get to work.",
    whatToExpect: [
      'Routes to Alex (Auto)',
      'Fraud Sentinel flags: no forced entry + keys left in car + high-value vehicle',
      'Plaid financial verification checks for unusual recent transactions',
      'Narrative analysis checks for rehearsed or evasive language',
      'Pattern detection: new customer + high-value claim?',
    ],
  },
  {
    id: 8,
    title: 'Slip-and-Fall at Catering Event — Alcohol Involved',
    category: 'liability',
    difficulty: 'Very Complex',
    policyholder: 'Angela Brooks',
    policyNumber: 'GL-2024-44789',
    scenario: 'A guest slipped on a wet floor at a catered corporate event and broke their hip. They were intoxicated. Questions about premises liability, alcohol service responsibility, and contributory negligence.',
    whatToSay: "I'm Angela Brooks from Brooks Catering. We were catering a corporate holiday party last Saturday and one of the guests slipped on a wet floor near the buffet area and broke their hip. They're 67 years old and needed surgery. The thing is, the guest had been drinking quite a bit — several of our staff noticed. But the floor was wet because one of my servers spilled something and hadn't cleaned it up yet. The guest's family is demanding we pay all medical bills — over $80,000 so far. The venue is saying it's our fault since we were serving.",
    whatToExpect: [
      'Routes to Jordan (Liability)',
      'Complex liability: multiple potentially responsible parties',
      'Documents alcohol involvement and contributory negligence',
      'Witness information captured',
      'Fraud Sentinel analyzes narrative for inconsistencies',
      'Triage routes to adjuster — multi-party liability dispute',
    ],
  },
  {
    id: 9,
    title: 'Hail Damage vs. Pre-Existing Wear — Roof Age Dispute',
    category: 'property',
    difficulty: 'Complex',
    policyholder: 'Lisa Thompson',
    policyNumber: 'HO-2024-33087',
    scenario: 'Roof has hail damage after a storm, but the roof is 18 years old. Insurer will likely argue much of the damage is normal wear. Distinguishing hail impact marks from aging deterioration is a classic adjuster dispute.',
    whatToSay: "My name is Lisa Thompson. We had a major hailstorm in Denver two days ago — golf ball sized hail. My roof has damage everywhere — cracked and missing shingles, dented gutters, and my skylights are cracked. I know my roof is older, it's about 18 years old, but it was in good shape before the storm. My neighbor's roof is the same age and they got approved for a full replacement. The roofer I had come out says there are clear hail impact marks that are different from normal aging.",
    whatToExpect: [
      'Routes to Maya (Property)',
      'Weather verification confirms hailstorm with size data',
      'Damage assessment distinguishes impact marks vs. wear patterns',
      'Photo annotation highlights hail-specific damage patterns',
      'Cost estimate considers depreciation and roof age',
      'Repair visualization shows before/after',
    ],
  },
  {
    id: 10,
    title: 'Gym Member Injury — Equipment Failure + Waiver Question',
    category: 'liability',
    difficulty: 'Complex',
    policyholder: 'David Kim',
    policyNumber: 'GL-2024-88341',
    scenario: 'A gym member was injured when a cable machine snapped during use. They signed a liability waiver but are claiming equipment negligence. Questions about waiver enforceability, maintenance records, and manufacturer liability.',
    whatToSay: "I'm David Kim, I own Kim's Fitness Studio. One of our members was using the cable machine yesterday and the cable snapped mid-exercise. It hit them in the face — they needed 12 stitches and might have a broken cheekbone. They signed our liability waiver when they joined, but their lawyer is saying the waiver doesn't cover negligence in equipment maintenance. We do maintain our equipment quarterly, but I'll admit we were a month overdue on that machine. The member is threatening a $150,000 lawsuit.",
    whatToExpect: [
      'Routes to Jordan (Liability)',
      'Documents equipment failure details and maintenance history',
      'Captures waiver status and legal implications',
      'Identifies potential manufacturer liability (defective cable)',
      'Fraud Sentinel analyzes narrative consistency',
      'Triage decision considers overdue maintenance admission',
    ],
  },
  // --- 3 Most Common High-Volume Scenarios ---
  {
    id: 11,
    title: 'Fender Bender — Rear-End Collision',
    category: 'auto',
    difficulty: 'Common',
    policyholder: 'Sarah Johnson',
    policyNumber: 'AU-2024-45678',
    scenario: 'The #1 most common auto claim in the US. Rear-ended at a red light. Clear fault, moderate bumper/trunk damage, minor whiplash. Straightforward but represents millions of claims annually.',
    whatToSay: "Hi, I'm Sarah Johnson. I was rear-ended at a red light on Peachtree Street about an hour ago. The other driver hit me going maybe 20 mph. My rear bumper is cracked and the trunk won't close properly. I have some neck stiffness starting. The other driver admitted fault and we exchanged info. I have photos of both cars.",
    whatToExpect: [
      'Routes to Alex (Auto)',
      'Standard damage documentation — rear impact',
      'Photo capture of bumper and trunk damage',
      'Straightforward damage assessment and cost estimate',
      'Low fraud risk — clear fault, consistent narrative',
      'Auto-approve likely — low-value, straightforward claim',
    ],
  },
  {
    id: 12,
    title: 'Wind & Hail — Roof Shingle Damage',
    category: 'property',
    difficulty: 'Common',
    policyholder: 'John Smith',
    policyNumber: 'HO-2024-78901',
    scenario: 'The most common homeowners claim in the US. A thunderstorm with high winds and hail damaged roof shingles and gutters. Clear weather event, standard property damage assessment.',
    whatToSay: "I'm John Smith. We had a bad thunderstorm last night with high winds and hail. This morning I can see several shingles are missing or cracked on my roof, and my gutters are dented on the north side. There's also a small leak in the spare bedroom ceiling. My neighbor had similar damage so it definitely was the storm.",
    whatToExpect: [
      'Routes to Maya (Property)',
      'Weather verification confirms storm with wind/hail',
      'Photo annotation marks missing shingles and gutter dents',
      'Repair visualization shows restored roof',
      'Cost infographic with itemized roof repair estimate',
      'Auto-approve likely — weather-verified, moderate damage',
    ],
  },
  {
    id: 13,
    title: 'Customer Slip-and-Fall in Store',
    category: 'liability',
    difficulty: 'Common',
    policyholder: 'Angela Brooks',
    policyNumber: 'GL-2024-44789',
    scenario: 'The most common general liability claim. A customer slipped on a wet floor at your catering prep kitchen during a pickup. Sprained ankle, requesting medical coverage. Standard premises liability.',
    whatToSay: "I'm Angela Brooks with Brooks Catering. A customer came to pick up a catering order this morning and slipped on our recently mopped kitchen floor. We had a wet floor sign up but she says she didn't see it. She fell and sprained her ankle pretty badly — she went to urgent care and they said it might be a minor fracture. She's asking us to cover her medical bills which are about $3,000 so far. She's been a loyal customer and I want to handle this right.",
    whatToExpect: [
      'Routes to Jordan (Liability)',
      'Documents incident: wet floor, signage present, injury details',
      'Captures witness information and safety measures in place',
      'Lower fraud risk — reasonable amount, consistent story',
      'Straightforward liability assessment',
      'Triage likely auto-approves — low-value with clear circumstances',
    ],
  },
];

const CATEGORY_COLORS = {
  property: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-700' },
  auto: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-700' },
  liability: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700' },
};

const DIFFICULTY_COLORS: Record<string, string> = {
  'Common': 'bg-green-100 text-green-800',
  'Complex': 'bg-yellow-100 text-yellow-800',
  'Very Complex': 'bg-orange-100 text-orange-800',
  'Extreme': 'bg-red-100 text-red-800',
};

interface DemoScenariosProps {
  onSelectScenario: (text: string) => void;
}

export default function DemoScenarios({ onSelectScenario }: DemoScenariosProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'property' | 'auto' | 'liability'>('all');

  const filtered = filter === 'all' ? SCENARIOS : SCENARIOS.filter((s) => s.category === filter);

  return (
    <div className="w-full max-w-4xl mx-auto mt-8">
      <h2 className="text-lg font-bold text-text mb-1 text-center">
        Try These Real-World Scenarios
      </h2>
      <p className="text-xs text-text-muted text-center mb-4">
        13 scenarios — from the most common US claims to the most complex disputes. Click any to start.
      </p>

      {/* Filter tabs */}
      <div className="flex justify-center gap-2 mb-4">
        {(['all', 'property', 'auto', 'liability'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              filter === cat
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-text-muted hover:bg-gray-200'
            }`}
          >
            {cat === 'all' ? 'All (13)' : cat === 'property' ? 'Property (6)' : cat === 'auto' ? 'Auto (4)' : 'Liability (3)'}
          </button>
        ))}
      </div>

      {/* Scenario cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map((s) => {
          const colors = CATEGORY_COLORS[s.category];
          const isExpanded = expandedId === s.id;

          return (
            <div
              key={s.id}
              className={`rounded-xl border ${colors.border} ${colors.bg} p-4 cursor-pointer transition-all hover:shadow-md ${
                isExpanded ? 'sm:col-span-2' : ''
              }`}
              onClick={() => setExpandedId(isExpanded ? null : s.id)}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className={`text-sm font-semibold ${colors.text}`}>
                  <span className="text-text-muted font-normal mr-1">#{s.id}</span>
                  {s.title}
                </h3>
                <div className="flex gap-1.5 shrink-0">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${colors.badge}`}>
                    {s.category}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${DIFFICULTY_COLORS[s.difficulty]}`}>
                    {s.difficulty}
                  </span>
                </div>
              </div>

              <p className="text-xs text-text-muted mb-2 leading-relaxed">{s.scenario}</p>

              <div className="text-[11px] text-text-muted">
                <span className="font-medium text-text">Policyholder:</span> {s.policyholder} ({s.policyNumber})
              </div>

              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-gray-200/60 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold text-text mb-1">What to say (or copy-paste):</p>
                    <p className="text-xs text-text-muted bg-white/70 rounded-lg p-3 leading-relaxed italic">
                      "{s.whatToSay}"
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-text mb-1">What to expect:</p>
                    <ul className="text-xs text-text-muted space-y-0.5">
                      {s.whatToExpect.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-primary mt-0.5">&#10003;</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectScenario(s.whatToSay);
                    }}
                    className="w-full bg-primary hover:bg-primary-dark text-white text-xs font-semibold py-2.5 rounded-xl transition-colors shadow-sm"
                  >
                    Start This Scenario
                  </button>
                </div>
              )}

              {!isExpanded && (
                <p className="text-[10px] text-text-muted/60 mt-2">Click to expand details</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
