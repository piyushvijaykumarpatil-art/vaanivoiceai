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

interface SolveRequestBody {
  question?: string;
  mode?: 'normal' | 'explain' | 'quiz' | 'audio_qa';
  language?: string;
  materialTitle?: string;
  context?: string;
  inlineData?: { mimeType?: string; data?: string };
}

const STREAM_MODEL = 'gemini-3.5-flash-lite';
const STREAM_FALLBACK_MODEL = 'gemini-3.5-flash';
const TIMEOUT_MS = 28000;

function normalizeBody(rawBody: unknown): SolveRequestBody {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as SolveRequestBody;
    } catch {
      return {};
    }
  }
  return rawBody as SolveRequestBody;
}

/**
 * Streaming per-question solver endpoint for math, physics, coding, and theory.
 * Returns progressive UTF-8 text chunks so the first line appears immediately.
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
  const question = (body.question || '').trim();
  const inlineData =
    body.inlineData?.data && body.inlineData?.mimeType ? body.inlineData : undefined;

  if (!question && !inlineData) {
    res.status(400).json({ error: 'Question text or attached image is required.' });
    return;
  }

  const mode = body.mode || 'explain';
  const language = (body.language || 'en').trim();
  const materialTitle = (body.materialTitle || '').trim();
  const context = (body.context || '').trim().slice(0, 3000);

  const modeInstruction =
    mode === 'audio_qa'
      ? 'Give a crisp, exam-ready spoken answer in 2-4 sentences, then repeat the key final answer once again prefixed with "Once again:".'
      : mode === 'quiz'
      ? 'Provide a short hint first, then the concise final answer prefixed with "Answer:" so the student can self-check.'
      : [
          'Format cleanly for fast reading and exam prep:',
          '- For numericals/math/physics: Given -> Formula -> Step-by-step calculation -> Final Answer with units.',
          '- For theory: Crisp numbered bullet points with key definitions.',
          '- For coding: Clean fenced code block with brief complexity/logic bullets.',
        ].join('\n');

  const langRule =
    language === 'mr'
      ? 'Reply in clear Marathi (keep formulas, code, and SI units standard).'
      : language === 'hi'
      ? 'Reply in clear Hindi (keep formulas, code, and SI units standard).'
      : 'Reply in clear, simple English (match the language if the user asks in another language).';

  const textParts = [
    'You are Vaani, a fast, accurate Math, Physics, Coding, and Theory tutor.',
    modeInstruction,
    langRule,
  ];
  if (materialTitle) textParts.push(`Source material: ${materialTitle}`);
  if (context) textParts.push(`Material overview:\n${context}`);
  if (question) textParts.push(`Question to solve:\n${question}`);

  const parts: Array<Record<string, unknown>> = [{ text: textParts.join('\n\n') }];
  if (inlineData?.data && inlineData?.mimeType) {
    parts.push({
      inlineData: {
        mimeType: inlineData.mimeType === 'image/jpg' ? 'image/jpeg' : inlineData.mimeType,
        data: inlineData.data,
      },
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });

    let stream;
    try {
      stream = await ai.models.generateContentStream({
        model: STREAM_MODEL,
        contents: [{ role: 'user', parts }],
        config: {
          temperature: 0.2,
          maxOutputTokens: 1024,
          thinkingConfig: { thinkingBudget: 0 },
          abortSignal: controller.signal,
        },
      });
    } catch (primaryErr) {
      if (controller.signal.aborted) throw primaryErr;
      stream = await ai.models.generateContentStream({
        model: STREAM_FALLBACK_MODEL,
        contents: [{ role: 'user', parts }],
        config: {
          temperature: 0.2,
          maxOutputTokens: 1024,
          abortSignal: controller.signal,
        },
      });
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200);
    res.flushHeaders?.();

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text && res.write) {
        res.write(text);
      }
    }

    res.end();
  } catch (err: unknown) {
    const isAbort =
      controller.signal.aborted ||
      (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted')));
    const message = isAbort
      ? 'Question solving timed out after 28s. Try asking one simpler sub-part.'
      : err instanceof Error
      ? err.message
      : 'Failed to solve question.';
    console.error('[api/solve-question] Error:', message);
    res.status(isAbort ? 504 : 500).json({ error: message });
  } finally {
    clearTimeout(timeout);
  }
}
