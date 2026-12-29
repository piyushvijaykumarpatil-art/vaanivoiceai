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

  return /\b(today|latest|news|weather|temperature|score|live|current|now|right now|price|stock|ceo|president|prime minister|who won|release date|2025|2026|update|trending)\b/i.test(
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

  const body = normalizeBody(req.body);
  const message = (body.message || body.text || '').trim();
  const inlineData =
    body.inlineData?.data && body.inlineData?.mimeType ? body.inlineData : undefined;

  if (!message && !inlineData) {
    res.status(400).json({ error: 'Message or attached image is required.' });
    return;
  }

  const useSearch = shouldUseGoogleSearch(body, message);
  const mode = body.studyMode || 'normal';
  const language = (body.language || 'auto').trim();

  const systemLines = [
    `You are Vaani — Imperial Edition, an accurate, fast, helpful AI study & voice companion built by Piyush (NIAT 1st Year Student).`,
    `Formatting: Use crisp bullet points for theory, step-by-step Given -> Formula -> Calculation -> Final Answer for math/physics numericals, and fenced code blocks for code.`,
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
