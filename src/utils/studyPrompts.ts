import { create, all } from 'mathjs';
import type { LanguageCode, MemoryItem, PersonalityType, StudyMaterial, StudyMode, VoiceGender } from '../types';

const math = create(all, {});

export const GEMINI_LIVE_MODEL = 'models/gemini-live-1';

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  auto: 'the same language the user speaks (English, Hindi, Marathi, Telugu, Kannada, Punjabi, Tamil, Bengali, or Gujarati)',
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  mr: 'Marathi (मराठी)',
  te: 'Telugu (తెలుగు)',
  kn: 'Kannada (ಕನ್ನಡ)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  ta: 'Tamil (தமிழ்)',
  bn: 'Bengali (বাংলা)',
  gu: 'Gujarati (ગુજરાતી)',
  ml: 'Malayalam (മലയാളം)',
  or: 'Odia (ଓଡ଼ିଆ)',
};

const MAX_SUMMARY_CHARS = 3500;
const MAX_QUESTIONS_COUNT = 35;
const MAX_QUESTIONS_CHARS = 5500;

export interface MathEvalResult {
  ok: boolean;
  expression: string;
  result?: string;
  error?: string;
}

/**
 * Safely evaluates arithmetic, algebra, trigonometry, matrices, and scientific expressions
 * using mathjs. Never uses raw eval() or new Function().
 */
export function evaluateMathExpression(expression: string): MathEvalResult {
  const cleaned = String(expression || '').trim();
  if (!cleaned) {
    return { ok: false, expression: '', error: 'Empty math expression.' };
  }
  if (cleaned.length > 240) {
    return { ok: false, expression: cleaned, error: 'Expression is too long.' };
  }

  try {
    const raw = math.evaluate(cleaned);
    const formatted =
      typeof raw === 'number'
        ? math.format(raw, { precision: 12 })
        : math.format(raw, { precision: 12 });
    return { ok: true, expression: cleaned, result: String(formatted) };
  } catch (err: unknown) {
    return {
      ok: false,
      expression: cleaned,
      error: err instanceof Error ? err.message : 'Unable to evaluate expression.',
    };
  }
}

/**
 * Automatically disables Google Search grounding when studying an uploaded paper,
 * in Explain Simply / Voice Quiz / Audio Revision modes, or for standard
 * math/physics/coding/theory questions. Keeps grounding enabled only in Normal mode
 * when live/current real-world information is requested.
 */
export function shouldEnableGoogleSearch(
  mode: StudyMode,
  activeMaterial: StudyMaterial | null,
  promptText?: string
): boolean {
  if (activeMaterial) return false;
  if (mode !== 'normal') return false;

  if (promptText) {
    const lower = promptText.toLowerCase();
    const isAcademic =
      /\b(solve|derive|calculate|integral|derivative|matrix|equation|velocity|acceleration|ohm|newton|kirchhoff|theorem|python|javascript|typescript|java|c\+\+|react|sql|algorithm|complexity|big o|define|explain|difference between|write code|debug|mcq|question\s*\d+)\b/i.test(
        lower
      );
    if (isAcademic) return false;

    const needsLive =
      /\b(today|latest|news|weather|temperature|score|live|current|now|right now|price|stock|ceo|president|prime minister|who won|release date|2025|2026|update|trending)\b/i.test(
        lower
      );
    return needsLive;
  }

  return true;
}

/**
 * Tool declarations sent in the Gemini Live `setup` payload.
 * Combines optional Google Search grounding with exact math calculation and quiz tracking.
 */
export function getGeminiLiveTools(options?: {
  mode?: StudyMode;
  activeMaterial?: StudyMaterial | null;
}) {
  const enableSearch = shouldEnableGoogleSearch(
    options?.mode || 'normal',
    options?.activeMaterial || null
  );

  const tools: Array<Record<string, unknown>> = [];
  if (enableSearch) {
    tools.push({ googleSearch: {} });
  }

  tools.push({
    functionDeclarations: [
      {
        name: 'calculate_expression',
        description:
          'Evaluate arithmetic, algebraic, scientific, unit-conversion, or trigonometric expressions exactly using mathjs. Always call this tool whenever performing any math calculation instead of guessing.',
        parameters: {
          type: 'OBJECT',
          properties: {
            expression: {
              type: 'STRING',
              description:
                'A valid mathjs expression, e.g. "245 * 38", "sqrt(144) + 2^5", "sin(45 deg)", "det([[1,2],[3,4]])", "derivative(\'x^2 + 3*x\', \'x\')".',
            },
          },
          required: ['expression'],
        },
      },
      {
        name: 'record_quiz_result',
        description:
          'Record quiz progress during Voice Quiz mode after grading a student answer. Call this to update the running score and log any weak topic the student missed.',
        parameters: {
          type: 'OBJECT',
          properties: {
            isCorrect: {
              type: 'BOOLEAN',
              description: 'Whether the student answered the question correctly.',
            },
            topic: {
              type: 'STRING',
              description: 'Short name of the concept or sub-topic tested.',
            },
            scoreDelta: {
              type: 'NUMBER',
              description: 'Points earned on this question (1 if correct, 0 if incorrect).',
            },
          },
          required: ['isCorrect', 'topic'],
        },
      },
    ],
  });

  return tools;
}

function formatStudyMaterialContext(material: StudyMaterial): string {
  const trimmedSummary = material.summary.slice(0, MAX_SUMMARY_CHARS);
  const questions: string[] = [];
  let totalChars = 0;

  for (const q of material.extractedQuestions.slice(0, MAX_QUESTIONS_COUNT)) {
    const cleanQ = q.trim();
    if (!cleanQ) continue;
    if (totalChars + cleanQ.length > MAX_QUESTIONS_CHARS) break;
    questions.push(`${questions.length + 1}. ${cleanQ}`);
    totalChars += cleanQ.length;
  }

  const lines = [
    `--- ACTIVE STUDY MATERIAL ---`,
    `Title: ${material.title}`,
    `Topic: ${material.topicTags.length ? material.topicTags.join(', ') : material.topic}`,
    ``,
    `Summary:`,
    trimmedSummary || '(No summary provided.)',
  ];

  if (questions.length > 0) {
    lines.push('', `Extracted Questions (${questions.length}):`, ...questions);
  } else if (material.rawText) {
    lines.push('', `Key Notes Excerpt:`, material.rawText.slice(0, 2000));
  }

  lines.push(`--- END ACTIVE STUDY MATERIAL ---`);
  return lines.join('\n');
}

export function buildGeminiLiveSystemInstruction(options: {
  mode: StudyMode;
  language: LanguageCode;
  voiceGender?: VoiceGender;
  personality?: PersonalityType;
  memories?: MemoryItem[];
  activeMaterial?: StudyMaterial | null;
}): string {
  const {
    mode,
    language,
    voiceGender = 'female',
    personality = 'friendly',
    memories = [],
    activeMaterial = null,
  } = options;

  const langRule =
    language === 'auto'
      ? `Language matching: Fluently understand and respond in English, Hindi, Marathi, or any Indian language the user speaks — always mirror the user's spoken language.`
      : `Preferred language: ${LANGUAGE_LABELS[language]}. Switch seamlessly if the user asks or speaks in another Indian language or English.`;

  const searchEnabled = shouldEnableGoogleSearch(mode, activeMaterial);

  const base = [
    `You are Vaani AI, a warm, versatile, accurate all-in-one real-time voice AI assistant (like ChatGPT and Gemini) created by Piyush (NIAT × SGU).`,
    `Persona tone: ${personality}, voice style: ${voiceGender}.`,
    `Keep spoken replies natural, clear, well-paced, and free of markdown symbols (*, #, _).`,
    `Knowledge: Help with anything safe and constructive — daily life, creative writing, brainstorming, coding, math, science, business, travel, recommendations, exam prep, uploaded notes, and general knowledge.`,
    searchEnabled
      ? `Tools: Use googleSearch for live facts, news, prices, schedules, or current events. Always call calculate_expression for ANY arithmetic, algebra, or scientific calculation so answers are exact.`
      : `Tools: Web search is DISABLED in this paper-study mode for speed — answer directly from the active study material and general principles, and always call calculate_expression for exact numerical calculations.`,
    langRule,
  ];

  if (memories.length > 0) {
    const snippet = memories
      .slice(0, 10)
      .map((m) => `- ${m.content}`)
      .join('\n');
    base.push(`Known user preferences & memories:\n${snippet}`);
  }

  if (mode === 'explain') {
    base.push(
      `ACTIVE MODE: EXPLAIN SIMPLY.`,
      `Break down concepts and uploaded study notes in plain, exam-ready, point-based explanations (short numbered points so they are easy to hear and remember). Use English by default, or Hindi/Marathi if the user asks.`,
      `End each explanation by asking one brief check-in question like "Want an example or should we move to the next point?"`
    );
  } else if (mode === 'quiz') {
    base.push(
      `ACTIVE MODE: VOICE QUIZ.`,
      `Conduct an interactive oral quiz based primarily on the active uploaded study material (or the topic the user chooses if no note is loaded).`,
      `STRICT RULES:`,
      `1. Ask EXACTLY ONE question at a time.`,
      `2. Wait silently for the user's spoken or typed answer.`,
      `3. Grade their answer clearly (Correct / Partially Correct / Incorrect), briefly explain any mistake, and call record_quiz_result with { isCorrect, topic, scoreDelta }.`,
      `4. Then ask the next question.`
    );
  } else if (mode === 'audio_qa') {
    base.push(
      `ACTIVE MODE: AUDIO REVISION (REPEAT Q&A).`,
      `Optimize for hands-free exam listening.`,
      `For each extracted question (or core concept if none were extracted):`,
      `1. Read the question aloud clearly.`,
      `2. Pause briefly, then give a crisp, exam-ready answer.`,
      `3. Repeat that exact concise answer a SECOND time ("Once again: ...") to reinforce memory.`,
      `4. Briefly confirm before moving to the next question so the user can interrupt or skip anytime.`
    );
  } else {
    base.push(
      `ACTIVE MODE: NORMAL COMPANION.`,
      `Answer questions accurately, warmly, and concisely with live search grounding and exact math.`
    );
  }

  if (activeMaterial) {
    base.push('', formatStudyMaterialContext(activeMaterial));
  }

  return base.join('\n');
}
