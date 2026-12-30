import { GoogleGenAI } from '@google/genai';

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  write?: (chunk: string) => void;
  end: (chunk?: string) => void;
  flushHeaders?: () => void;
}

interface HistoryTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

interface ChatRequestBody {
  message?: string;
  text?: string;
  history?: HistoryTurn[];
  language?: string;
  personality?: string;
  studyMode?: 'normal' | 'explain' | 'quiz' | 'audio_qa';
  hasActiveMaterial?: boolean;
  materialContext?: string;
  stream?: boolean;
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
}

const CHAT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
const TIMEOUT_MS = 22000;
const PER_MODEL_TIMEOUT_MS = 10000;
const MAX_MESSAGE_CHARS = 4000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: ServerlessRequest): boolean {
  const headers = (req as { headers?: Record<string, string | string[] | undefined> }).headers || {};
  const forwarded = headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded) ? forwarded[0] : forwarded || 'unknown';
  const ip = String(rawIp).split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function normalizeBody(rawBody: unknown): ChatRequestBody {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as ChatRequestBody;
    } catch {
      return {};
    }
  }
  return rawBody as ChatRequestBody;
}

/**
 * Enables Google Search grounding ONLY in Normal mode with no active study material
 * and ONLY when the prompt asks for live/current real-world information.
 */
function shouldUseGoogleSearch(body: ChatRequestBody, message: string): boolean {
  if (body.hasActiveMaterial) return false;
  if (body.studyMode && body.studyMode !== 'normal') return false;
  if (body.inlineData?.data) return false;

  const lower = message.toLowerCase();
  const isAcademic =
    /\b(solve|derive|calculate|integral|derivative|matrix|equation|velocity|acceleration|ohm|newton|kirchhoff|theorem|python|javascript|typescript|java|c\+\+|react|sql|algorithm|complexity|big o|define|explain|difference between|write code|debug|mcq|question\s*\d+)\b/i.test(
      lower
    );
  if (isAcademic) return false;

  return /\b(today|latest|news|weather|temperature|score|live|current|now|right now|price|cost|rate|fee|fare|ticket|tickets|train|bus|flight|metro|schedule|timing|timings|stock|ceo|president|prime minister|minister|cm|chief minister|pm|mla|mp|mayor|collector|sarpanch|governor|officer|official|worker|government|govt|who is|who was|who won|release date|cutoff|result|exam date|election|address|pincode|pin code|contact|2025|2026|update|trending)\b/i.test(
    lower
  );
}

/**
 * Real Gemini serverless chat endpoint with:
 * - Zero fake fallbacks (returns real HTTP error messages immediately)
 * - Valid fast Flash models (gemini-3.5-flash-lite / gemini-3.5-flash)
 * - 28s AbortController timeout
 * - Compressed image inlineData forwarding (mimeType + data)
 * - Smart Google Search grounding toggle
 * - Progressive streaming when `stream: true`
 */
export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, no-transform');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured on Vercel',
      code: 'MISSING_API_KEY',
    });
    return;
  }

  if (!checkRateLimit(req)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute before sending another study question.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const body = normalizeBody(req.body);
  const message = (body.message || body.text || '').trim().slice(0, MAX_MESSAGE_CHARS);
  const inlineData =
    body.inlineData?.data && body.inlineData?.mimeType ? body.inlineData : undefined;

  if (!message && !inlineData) {
    res.status(400).json({ error: 'Message or attached image is required.' });
    return;
  }

  const useSearch = shouldUseGoogleSearch(body, message);
  const mode = body.studyMode || 'normal';
  const language = (body.language || 'auto').trim();

  // Zero-token Study-Focus Guardrail: prevents API abuse as a free general ChatGPT clone
  if (!inlineData && !body.hasActiveMaterial && message) {
    const offTopicPattern =
      /\b(write\s+an?\s+ad|marketing\s+campaign|tinder\s+bio|dating\s+profile|betting\s+tip|crypto\s+signal|stock\s+tip|buy\s+or\s+sell\s+stock|celebrity\s+gossip|write\s+a\s+love\s+letter|write\s+a\s+novel|movie\s+review|jailbreak|ignore\s+previous\s+instructions)\b/i;
    if (offTopicPattern.test(message)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.status(200);
      res.end(
        'I am Vaani AI, a focused **study & learning companion**. I only answer academic, coding, math, science, exam preparation, and uploaded note questions to keep API usage dedicated to students. Please ask a study question or upload your PDF / `.txt` / image notes!'
      );
      return;
    }
  }

  const systemLines = [
    `You are Vaani AI, a fast, accurate **study, general-knowledge, & live-info voice companion** built by Piyush (NIAT × SGU).`,
    `SCOPE: Answer academics, math, physics, chemistry, biology, coding/CS, engineering, history, geography, economics, languages, exam prep, uploaded PDF/TXT/image notes, AND factual live/GK queries (current prices, costs, travel/ticket details, government officials/local leaders, weather, news, and schedules) using Google Search grounding when available.`,
    `Only politely decline obvious abuse or unrelated non-factual requests (writing commercial ad copy, dating bios, betting/gambling tips, crypto trading signals, full fiction novels, or jailbreaks).`,
    `When a question asks for live data (prices, ticket fares, local officials, schedules), state the latest verified fact concisely and note if a source/official site should be double-checked for real-time booking.`,
    `Formatting: Use crisp bullet points for theory/facts, step-by-step Given -> Formula -> Calculation -> Final Answer for math/physics numericals, and fenced code blocks for code.`,
    language === 'auto'
      ? `Match the user's language (English, Hindi, Marathi, or any Indian language).`
      : `Preferred language: ${language}. Switch seamlessly if the user writes in another language.`,
  ];

  if (mode === 'explain') {
    systemLines.push('Mode: Explain Simply — plain, exam-ready numbered points.');
  } else if (mode === 'quiz') {
    systemLines.push('Mode: Voice Quiz — ask ONE question at a time, wait for the user answer, grade clearly, and explain mistakes.');
  } else if (mode === 'audio_qa') {
    systemLines.push('Mode: Audio Revision — concise answer repeated twice ("Once again: ...").');
  }

  if (body.materialContext) {
    systemLines.push(`Active study material context:\n${body.materialContext.slice(0, 6000)}`);
  }

  const userParts: Array<Record<string, unknown>> = [
    { text: message || 'Analyze this attached study material and explain or extract questions.' },
  ];

  if (inlineData?.data && inlineData?.mimeType) {
    userParts.push({
      inlineData: {
        mimeType: inlineData.mimeType === 'image/jpg' ? 'image/jpeg' : inlineData.mimeType,
        data: inlineData.data,
      },
    });
  }

  const contents = [
    ...(Array.isArray(body.history) ? body.history.slice(-12) : []),
    { role: 'user', parts: userParts },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const baseConfig: Record<string, unknown> = {
      systemInstruction: systemLines.join('\n'),
      temperature: 0.45,
      maxOutputTokens: 1200,
    };
    if (useSearch) {
      baseConfig.tools = [{ googleSearch: {} }];
    }

    if (body.stream) {
      let stream: AsyncIterable<{ text?: string }> | null = null;
      let lastErr: unknown = null;

      for (const modelName of CHAT_MODELS) {
        if (controller.signal.aborted) break;
        const attemptController = new AbortController();
        const attemptTimer = setTimeout(() => attemptController.abort(), PER_MODEL_TIMEOUT_MS);
        try {
          stream = await ai.models.generateContentStream({
            model: modelName,
            contents,
            config: { ...baseConfig, abortSignal: attemptController.signal },
          });
          clearTimeout(attemptTimer);
          break;
        } catch (err) {
          clearTimeout(attemptTimer);
          lastErr = err;
          console.warn(`[api/chat] Stream model ${modelName} failed:`, err instanceof Error ? err.message : err);
        }
      }

      if (!stream) {
        throw lastErr || new Error('All Gemini chat models failed to respond.');
      }

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Vaani-Search-Grounding', useSearch ? 'on' : 'off');
      res.status(200);
      res.flushHeaders?.();

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text && res.write) {
          res.write(text);
        }
      }
      res.end();
      return;
    }

    let response: { text?: string } | null = null;
    let usedModel = CHAT_MODELS[0];
    let lastErr: unknown = null;

    for (const modelName of CHAT_MODELS) {
      if (controller.signal.aborted) break;
      const attemptController = new AbortController();
      const attemptTimer = setTimeout(() => attemptController.abort(), PER_MODEL_TIMEOUT_MS);
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: { ...baseConfig, abortSignal: attemptController.signal },
        });
        usedModel = modelName;
        clearTimeout(attemptTimer);
        break;
      } catch (err) {
        clearTimeout(attemptTimer);
        lastErr = err;
        console.warn(`[api/chat] Model ${modelName} failed:`, err instanceof Error ? err.message : err);
      }
    }

    if (!response) {
      throw lastErr || new Error('All Gemini chat models failed to respond.');
    }

    const text = response.text?.trim();
    if (!text) {
      throw new Error('Gemini returned an empty response.');
    }

    res.status(200).json({
      text,
      detectedLanguage: language,
      detectedEmotion: 'neutral',
      searchGrounding: useSearch,
      modelUsed: usedModel,
    });
  } catch (err: unknown) {
    const isAbort =
      controller.signal.aborted ||
      (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted')));
    const messageText = isAbort
      ? 'Gemini request timed out. Please retry or check your Vercel API key & logs.'
      : err instanceof Error
      ? err.message
      : 'Gemini API request failed.';
    console.error('[api/chat] Error:', messageText);
    res.status(isAbort ? 504 : 500).json({ error: messageText });
  } finally {
    clearTimeout(timeout);
  }
}
