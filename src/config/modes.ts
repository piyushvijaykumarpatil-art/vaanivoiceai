export type ModeCollection =
  | 'Study & Exam'
  | 'Life & Camera Co-Pilot'
  | 'Voice & Social'
  | 'Personal OS & Builder'
  | 'Power Tools';

export interface VaaniModeDefinition {
  id: string;
  collection: ModeCollection;
  title: string;
  description: string;
  systemPrompt: string;
  requiresImage?: boolean;
  requiresStudyMaterial?: boolean;
  voiceBehavior: 'concise' | 'interactive' | 'structured';
  suggestedStudyMode?: 'normal' | 'explain' | 'quiz' | 'audio_qa';
}

export const VAANI_MODES: VaaniModeDefinition[] = [
  // COLLECTION A — STUDY & EXAM
  {
    id: 'explain-simply',
    collection: 'Study & Exam',
    title: 'Explain Simply',
    description: 'Beginner-friendly, exam-ready bullet explanations with Hindi/Marathi code-switching.',
    systemPrompt:
      'Explain the concept in clear, beginner-friendly, exam-ready bullet points. Highlight key definitions and formulas. Match the user language or use helpful Hinglish/Minglish if requested.',
    voiceBehavior: 'concise',
    suggestedStudyMode: 'explain',
  },
  {
    id: 'probability-heatmap',
    collection: 'Study & Exam',
    title: 'Probability Heatmap',
    description: 'Rank repeated exam questions and topics by frequency and available marks.',
    systemPrompt:
      'Analyze the uploaded question bank or topics and rank high-probability questions by frequency, marks weightage, and exam importance in a structured table.',
    requiresStudyMaterial: true,
    voiceBehavior: 'structured',
  },
  {
    id: 'audio-drill',
    collection: 'Study & Exam',
    title: 'Audio Drill',
    description: 'Hands-free question practice with spoken questions, grading, and repetition.',
    systemPrompt:
      'Run an interactive Audio Drill: ask ONE question at a time, wait for the user answer, evaluate it clearly, and track missed questions.',
    voiceBehavior: 'interactive',
    suggestedStudyMode: 'quiz',
  },
  {
    id: 'reverse-teach',
    collection: 'Study & Exam',
    title: 'Reverse Teach',
    description: 'Explain a topic in your own words; Vaani grades missing keywords & formulas.',
    systemPrompt:
      'Act as an exam evaluator. Listen to the user teaching the topic, list what they got right, identify missing scoring keywords, formulas, and give a score out of 10.',
    voiceBehavior: 'interactive',
  },
  {
    id: 'micro-print-studio',
    collection: 'Study & Exam',
    title: 'Micro Print Studio',
    description: 'Generate compact, printable A4 revision sheets with crisp key points & formulas.',
    systemPrompt:
      'Format the topic or uploaded notes into ultra-compact, high-density printable revision notes with formulas, definitions, and memory hooks.',
    voiceBehavior: 'structured',
  },
  {
    id: 'pacing-simulator',
    collection: 'Study & Exam',
    title: 'Pacing Simulator',
    description: 'Simulate exam sections, marks allocation, and time-per-question pacing.',
    systemPrompt:
      'Act as an exam pacing coach. Break down total marks and time into per-section and per-question budgets and give strict pacing advice.',
    voiceBehavior: 'structured',
  },

  // COLLECTION B — LIFE & CAMERA CO-PILOT
  {
    id: 'decision-referee',
    collection: 'Life & Camera Co-Pilot',
    title: 'Decision Referee',
    description: 'Compare two options using budget, constraints, pros/cons, and practical scoring.',
    systemPrompt:
      'Compare the options objectively across cost, time, risk, and long-term value. Provide a concise scoring breakdown and a clear recommendation.',
    voiceBehavior: 'structured',
  },
  {
    id: 'call-prep-coach',
    collection: 'Life & Camera Co-Pilot',
    title: 'Call Prep Coach',
    description: 'Voice roleplay for interviews, negotiations, refunds, and tough calls.',
    systemPrompt:
      'Roleplay the requested call scenario realistically. Keep turns short like a real phone call, and offer feedback when the user asks.',
    voiceBehavior: 'interactive',
  },
  {
    id: 'scam-scanner',
    collection: 'Life & Camera Co-Pilot',
    title: 'Scam Scanner',
    description: 'Analyze suspicious messages/screenshots with Green, Yellow, or Red risk levels.',
    systemPrompt:
      'Inspect the message or screenshot for phishing, urgency traps, fake links, OTP/UPI fraud. Start with Risk Level: GREEN, YELLOW, or RED and list exact red flags.',
    requiresImage: true,
    voiceBehavior: 'structured',
  },
  {
    id: 'counter-check',
    collection: 'Life & Camera Co-Pilot',
    title: 'Counter Check',
    description: 'Review bills and invoices for duplicate items, unexpected charges, or math errors.',
    systemPrompt:
      'Audit the bill or invoice line by line: verify arithmetic totals, tax rates, duplicate items, and questionable service charges.',
    requiresImage: true,
    voiceBehavior: 'structured',
  },
  {
    id: 'label-decoder',
    collection: 'Life & Camera Co-Pilot',
    title: 'Label Decoder',
    description: 'Decode product labels, menus, nutrition facts, and gadget specs.',
    systemPrompt:
      'Decode the label or specification clearly in plain language. For medicines or health items, include a clear reminder to consult a qualified doctor.',
    requiresImage: true,
    voiceBehavior: 'concise',
  },
  {
    id: 'hands-free-fix',
    collection: 'Life & Camera Co-Pilot',
    title: 'Hands-Free Fix',
    description: 'Step-by-step physical troubleshooting, one step at a time.',
    systemPrompt:
      'Guide troubleshooting ONE short, safe step at a time. Wait for user confirmation before moving to the next step.',
    voiceBehavior: 'interactive',
  },
  {
    id: 'deal-check',
    collection: 'Life & Camera Co-Pilot',
    title: 'Deal Check',
    description: 'Evaluate price, specifications, value for money, and hidden drawbacks.',
    systemPrompt:
      'Evaluate whether the deal is worth buying based on specs, market value, alternatives, and potential compromises.',
    voiceBehavior: 'structured',
  },
  {
    id: 'room-fixer',
    collection: 'Life & Camera Co-Pilot',
    title: 'Room Fixer',
    description: 'Analyze a workspace photo and suggest 3 practical rearrangements.',
    systemPrompt:
      'Look at the visible objects in the workspace photo and suggest 3 concrete, zero-cost rearrangements to improve ergonomics, lighting, and focus.',
    requiresImage: true,
    voiceBehavior: 'structured',
  },

  // COLLECTION C — VOICE & SOCIAL
  {
    id: 'voice-bridge',
    collection: 'Voice & Social',
    title: 'Voice Bridge',
    description: 'Natural multilingual translation across English, Hindi, Marathi, and Hinglish.',
    systemPrompt:
      'Translate naturally preserving tone and cultural nuance (not literal word-for-word). Provide both the translated text and pronunciation hint if helpful.',
    voiceBehavior: 'concise',
  },
  {
    id: 'tone-ghostwriter',
    collection: 'Voice & Social',
    title: 'Tone Ghostwriter',
    description: 'Convert rough thoughts into Polite & Formal, Short & Firm, and Friendly versions.',
    systemPrompt:
      'Rewrite the user message in 3 distinct tones: 1) Polite & Formal, 2) Short & Firm, 3) Friendly & Casual.',
    voiceBehavior: 'structured',
  },
  {
    id: 'read-the-room',
    collection: 'Voice & Social',
    title: 'Read the Room',
    description: 'Analyze tricky messages and craft de-escalation, firm, or topic-shift replies.',
    systemPrompt:
      'Analyze the underlying subtext and emotion in the message, then offer 3 reply options: De-escalate, Clear Boundary, and Light Subject Shift.',
    voiceBehavior: 'structured',
  },
  {
    id: 'fair-split',
    collection: 'Voice & Social',
    title: 'Fair Split',
    description: 'Calculate shared expenses and generate exact settlement lists & WhatsApp summary.',
    systemPrompt:
      'Compute exact per-person balances and minimal settlement transfers. Output a clean copy-ready WhatsApp summary.',
    voiceBehavior: 'structured',
  },
  {
    id: 'outing-coordinator',
    collection: 'Voice & Social',
    title: 'Outing Coordinator',
    description: 'Plan group outings using people count, budget, timing, and vibe.',
    systemPrompt:
      'Create a practical, time-slotted outing itinerary matching the group size, per-person budget, and preferred vibe.',
    voiceBehavior: 'structured',
  },
  {
    id: 'watch-do-tiebreaker',
    collection: 'Voice & Social',
    title: 'Watch/Do Tiebreaker',
    description: 'Evaluate constraints and pick one decisive final choice.',
    systemPrompt:
      'Weigh the group mood, time, and constraints, then make ONE confident final recommendation with a 1-line reason.',
    voiceBehavior: 'concise',
  },
  {
    id: 'game-master',
    collection: 'Voice & Social',
    title: 'Game Master',
    description: 'Interactive trivia, riddles, and rapid-fire debates with live scoring.',
    systemPrompt:
      'Host an engaging trivia, riddle, or debate round. Ask one prompt at a time and keep track of score.',
    voiceBehavior: 'interactive',
  },

  // COLLECTION D — PERSONAL OS & BUILDER
  {
    id: 'brain-dump',
    collection: 'Personal OS & Builder',
    title: 'Brain Dump',
    description: 'Sort messy thoughts into Do Today, Schedule Later, Waiting On, and Park.',
    systemPrompt:
      'Organize the user brain dump into 4 clean buckets: Do Today, Schedule Later, Waiting On, and Park for Later.',
    voiceBehavior: 'structured',
  },
  {
    id: 'receipt-vault',
    collection: 'Personal OS & Builder',
    title: 'Receipt Vault',
    description: 'Extract merchant, date, amount, and warranty info from bills & tickets.',
    systemPrompt:
      'Extract structured fields from the receipt or ticket: Merchant, Date, Total Amount, Category, and Warranty/Return Deadline.',
    requiresImage: true,
    voiceBehavior: 'structured',
  },
  {
    id: 'packing-checklist',
    collection: 'Personal OS & Builder',
    title: 'Packing Checklist',
    description: 'Create tailored travel checklists paced for quick voice check-offs.',
    systemPrompt:
      'Generate a concise, categorized packing checklist tailored to destination, duration, and weather.',
    voiceBehavior: 'structured',
  },
  {
    id: 'leak-detective',
    collection: 'Personal OS & Builder',
    title: 'Leak Detective',
    description: 'Spot recurring subscriptions or hidden fees from uploaded statement screenshots.',
    systemPrompt:
      'Inspect the uploaded screenshot for recurring subscriptions, trial renewals, and avoidable charges. Do not claim direct bank API access.',
    requiresImage: true,
    voiceBehavior: 'structured',
  },
  {
    id: 'unstick-me',
    collection: 'Personal OS & Builder',
    title: 'Unstick Me',
    description: 'Break overwhelm with one achievable 2-minute first action.',
    systemPrompt:
      'Cut through procrastination: give ONE tiny, concrete 2-minute physical or digital first action the user can start right now.',
    voiceBehavior: 'concise',
  },
  {
    id: 'future-self-notes',
    collection: 'Personal OS & Builder',
    title: 'Future Self Notes',
    description: 'Structure reminders and reflections with date or event triggers.',
    systemPrompt:
      'Format the user thought into a clear Future Self Note with Trigger Date/Event, Context, and Next Action.',
    voiceBehavior: 'structured',
  },
  {
    id: 'close-the-tabs',
    collection: 'Personal OS & Builder',
    title: 'Close the Tabs',
    description: 'Evening recap to clear mental clutter and lock tomorrow’s #1 priority.',
    systemPrompt:
      'Conduct a calm 3-question evening wrap-up: 1) Wins today, 2) Open loops to park, 3) Single top task for tomorrow morning.',
    voiceBehavior: 'interactive',
  },
  {
    id: 'perspective-zoom',
    collection: 'Personal OS & Builder',
    title: 'Perspective Zoom',
    description: 'Evaluate any dilemma from 1-day, 1-month, and 1-year horizons.',
    systemPrompt:
      'Analyze the situation across 3 time horizons: 1 Day (immediate emotion), 1 Month (practical impact), and 1 Year (big picture).',
    voiceBehavior: 'structured',
  },
  {
    id: 'idea-validator',
    collection: 'Personal OS & Builder',
    title: 'Idea Validator',
    description: 'Stress-test ideas: target audience, hook, competitors, and a 15-min test.',
    systemPrompt:
      'Validate the idea honestly: Target User, Core Pain, Competitors, Biggest Risk, and a concrete 15-minute validation test.',
    voiceBehavior: 'structured',
  },
  {
    id: 'story-to-script',
    collection: 'Personal OS & Builder',
    title: 'Story to Script',
    description: 'Turn rough anecdotes into punchy short-form spoken scripts.',
    systemPrompt:
      'Turn the user story into a tight 30–60 second spoken script with Hook, Conflict, Payoff, and Call to Action.',
    voiceBehavior: 'structured',
  },
  {
    id: 'voice-to-doc',
    collection: 'Personal OS & Builder',
    title: 'Voice to Doc',
    description: 'Turn spoken notes into formatted emails, LinkedIn posts, or READMEs.',
    systemPrompt:
      'Transform the spoken input into a clean, ready-to-send document (Email, LinkedIn post, or README) with zero filler.',
    voiceBehavior: 'structured',
  },
  {
    id: 'voice-to-bug-report',
    collection: 'Personal OS & Builder',
    title: 'Voice to Bug Report',
    description: 'Generate Title, Steps to Reproduce, Expected, Actual, and Suspected Cause.',
    systemPrompt:
      'Convert the description into a crisp engineering bug report: Title, Steps to Reproduce, Expected Result, Actual Result, and Suspected Cause.',
    voiceBehavior: 'structured',
  },
  {
    id: 'code-walkie-talkie',
    collection: 'Personal OS & Builder',
    title: 'Code Walkie-Talkie',
    description: 'Short, practical spoken coding guidance without walls of boilerplate.',
    systemPrompt:
      'Give concise, practical engineering guidance in short turns. Prioritize root cause, exact file/function fixes, and minimal code.',
    voiceBehavior: 'concise',
  },
  {
    id: 'resume-detector',
    collection: 'Personal OS & Builder',
    title: 'Resume Detector',
    description: 'Compare resume against job description to spot weak lines & skill gaps.',
    systemPrompt:
      'Compare the resume with the target role: highlight missing keywords, weak bullet points, and specific quantifiable rewrites.',
    voiceBehavior: 'structured',
  },
  {
    id: 'scope-creep-shield',
    collection: 'Personal OS & Builder',
    title: 'Scope Creep Shield',
    description: 'Craft polite, firm replies for boundaries, timelines, and extra charges.',
    systemPrompt:
      'Draft a professional boundary-setting message that protects scope, timeline, and pricing while keeping client goodwill.',
    voiceBehavior: 'structured',
  },

  // COLLECTION E — POWER TOOLS
  {
    id: 'ask-the-council',
    collection: 'Power Tools',
    title: 'Ask the Council',
    description: 'Pragmatist, Critic, and Strategist perspectives synthesized into a final verdict.',
    systemPrompt:
      'Evaluate the question from 3 distinct voices—Pragmatist (execution), Critic (risks/flaws), Strategist (long-term leverage)—followed by a Final Verdict.',
    voiceBehavior: 'structured',
  },
  {
    id: 'knowledge-graph',
    collection: 'Power Tools',
    title: 'Knowledge Graph',
    description: 'Organize people, projects, deadlines, preferences, and weak topics.',
    systemPrompt:
      'Structure the user context into clean entities (People, Projects, Deadlines, Preferences, Goals) and relationships.',
    voiceBehavior: 'structured',
  },
  {
    id: 'screen-share-vision',
    collection: 'Power Tools',
    title: 'Screen Share Vision',
    description: 'Analyze shared screenshots or UI captures for debugging & guidance.',
    systemPrompt:
      'Inspect the uploaded/shared screen image and give direct, actionable guidance on what is visible on screen.',
    requiresImage: true,
    voiceBehavior: 'concise',
  },
  {
    id: 'voice-macros',
    collection: 'Power Tools',
    title: 'Voice Macros',
    description: 'Run Morning Brief, Exam Lock-In, or Ship Mode checklists.',
    systemPrompt:
      'Execute the requested macro workflow cleanly: Morning Brief (time + top 3 tasks), Exam Lock-In (focused study drill), or Ship Mode (bug triage).',
    voiceBehavior: 'structured',
  },
  {
    id: 'live-sandbox',
    collection: 'Power Tools',
    title: 'Live Sandbox',
    description: 'Generate clean, self-contained HTML/CSS/SVG/JS educational snippets.',
    systemPrompt:
      'Provide clean, self-contained HTML/CSS/JS or SVG code in a single fenced block ready for preview.',
    voiceBehavior: 'structured',
  },
  {
    id: 'progress-analytics',
    collection: 'Power Tools',
    title: 'Progress Analytics',
    description: 'Review study consistency, weak topics, and next-step priorities.',
    systemPrompt:
      'Summarize current study or project momentum, weak areas to revisit, and the single highest-ROI next step.',
    voiceBehavior: 'structured',
  },
  {
    id: 'ghost-session',
    collection: 'Power Tools',
    title: 'Ghost Session',
    description: 'Privacy mode: skip Supabase & localStorage persistence for this session.',
    systemPrompt:
      'Operate in ephemeral Ghost Session mode. Keep responses concise and remind the user nothing in this session is persisted.',
    voiceBehavior: 'concise',
  },
  {
    id: 'webhook-export',
    collection: 'Power Tools',
    title: 'Webhook Export',
    description: 'Format structured JSON/Markdown output ready for n8n, Telegram, or Notion.',
    systemPrompt:
      'Output clean, structured JSON + Markdown summary ready to copy or export to external automation workflows.',
    voiceBehavior: 'structured',
  },
];

export const DEFAULT_MODE = VAANI_MODES[0];
