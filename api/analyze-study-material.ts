import { GoogleGenAI, Type } from '@google/genai';

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

interface InlineImagePayload {
  mimeType?: string;
  data?: string;
}

interface AnalyzeRequestBody {
  title?: string;
  rawText?: string;
  fileBase64?: string;
  mimeType?: string;
  images?: InlineImagePayload[];
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const MAX_BASE64_LENGTH = 14 * 1024 * 1024;
const MAX_IMAGES = 6;
const FAST_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
const TIMEOUT_MS = 22000;
const PER_MODEL_TIMEOUT_MS = 9000;

function extractQuestionsLocally(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);
  const matched = lines.filter(
    (l) =>
      /^(q\s*\d+|question\s*\d+|\d+[\).])\s+/i.test(l) ||
      (l.endsWith('?') && l.length > 18)
  );
  return matched.slice(0, 60);
}

function normalizeBody(rawBody: unknown): AnalyzeRequestBody {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as AnalyzeRequestBody;
    } catch {
      return {};
    }
  }
  return rawBody as AnalyzeRequestBody;
}

function cleanStringArray(value: unknown, maxItems = 80): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Fast two-step extraction endpoint for ALL study materials (math, physics, coding,
 * theory, PDFs, exam paper photos).
 *
 * Uses a lightweight Flash model with thinking disabled and STRICTLY returns:
 * short title/topic tags, concise bulleted summary, and extracted_questions verbatim.
 * NEVER solves the entire paper in one blocking request.
 */
export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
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
  const title = (body.title || 'Untitled Study Material').toString().trim().slice(0, 140);
  const rawText = typeof body.rawText === 'string' ? body.rawText.trim() : '';
  const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
  const images = Array.isArray(body.images)
    ? body.images
        .filter((img) => img && typeof img.data === 'string' && img.data.trim().length > 0)
        .slice(0, MAX_IMAGES)
    : [];

  if (!rawText && !fileBase64 && images.length === 0) {
    res.status(400).json({ error: 'Provide extracted rawText, a base64 file, or compressed page images.' });
    return;
  }

  if (fileBase64) {
    if (fileBase64.length > MAX_BASE64_LENGTH) {
      res.status(413).json({ error: 'Uploaded file exceeds the 10 MB limit.' });
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported file type. Upload PDF, TXT, PNG, JPG, or WEBP files.' });
      return;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const hasClientText = rawText.length > 0;

    const parts: Array<Record<string, unknown>> = [
      {
        text: [
          'You are a fast exam-paper and study-notes extractor.',
          `Document title: "${title}".`,
          'CRITICAL: DO NOT solve, answer, explain, or calculate ANY question. Extraction ONLY for maximum speed.',
          'Return strict JSON with:',
          '1. "title": Short clean title (3-8 words).',
          '2. "summary": A concise 3-5 bullet overview of topics/sections covered (no solutions).',
          '3. "extracted_questions": Every question copied VERBATIM (numbering, math/physics symbols, code, units intact). Empty array [] if none.',
          '4. "topicTags": 1 to 5 short tags (e.g., "Physics", "Math", "Coding", "Theory", "Optics").',
          hasClientText
            ? '5. Do not repeat rawText.'
            : '5. "rawText": Brief clean text transcription of the image/scanned pages.',
        ].join('\n'),
      },
    ];

    if (hasClientText) {
      parts.push({ text: `--- DOCUMENT TEXT ---\n${rawText.slice(0, 45000)}` });
    }

    if (fileBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: fileBase64,
        },
      });
    }

    for (const img of images) {
      const normalizedMime = (img.mimeType || 'image/jpeg').toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) continue;
      parts.push({
        inlineData: {
          mimeType: normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
          data: img.data!.trim(),
        },
      });
    }

    const requestPayload = {
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            extracted_questions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            topicTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            ...(hasClientText ? {} : { rawText: { type: Type.STRING } }),
          },
          required: ['summary', 'extracted_questions', 'topicTags'],
        },
        temperature: 0.1,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingBudget: 0 },
        abortSignal: controller.signal,
      },
    };

    let response: { text?: string } | null = null;
    let usedModel = FAST_MODELS[0];
    let lastErr: unknown = null;

    for (const modelName of FAST_MODELS) {
      if (controller.signal.aborted) break;
      const attemptController = new AbortController();
      const attemptTimer = setTimeout(() => attemptController.abort(), PER_MODEL_TIMEOUT_MS);
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [{ role: 'user', parts }],
          config: {
            ...requestPayload.config,
            thinkingConfig: undefined,
            abortSignal: attemptController.signal,
          },
        });
        usedModel = modelName;
        clearTimeout(attemptTimer);
        break;
      } catch (err) {
        clearTimeout(attemptTimer);
        lastErr = err;
        console.warn(
          `[api/analyze-study-material] ${modelName} failed:`,
          err instanceof Error ? err.message : err
        );
      }
    }

    if (!response) {
      // Never fail a selectable-text PDF / .txt upload when Gemini is slow!
      if (hasClientText) {
        const localQuestions = extractQuestionsLocally(rawText);
        res.status(200).json({
          title,
          summary: rawText.slice(0, 500).trim() + (rawText.length > 500 ? '...' : ''),
          extracted_questions: localQuestions,
          topicTags: ['Study Material'],
          rawText,
          fallbackUsed: true,
        });
        return;
      }
      throw lastErr || new Error('All Gemini extraction models failed to respond.');
    }

    const responseText = response.text?.trim();
    if (!responseText) {
      throw new Error('Gemini returned an empty extraction response.');
    }

    const parsed = JSON.parse(responseText) as {
      title?: string;
      summary?: string;
      extracted_questions?: unknown;
      extractedQuestions?: unknown;
      topicTags?: unknown;
      rawText?: string;
    };

    const topicTags = cleanStringArray(parsed.topicTags, 6);
    const extractedQuestions = cleanStringArray(
      parsed.extracted_questions ?? parsed.extractedQuestions,
      80
    );
    const finalTitle = (parsed.title || title).trim().slice(0, 140) || title;
    const finalSummary =
      (parsed.summary || '').trim() || 'Uploaded study material ready for per-question solving.';
    const finalRawText = hasClientText
      ? rawText
      : typeof parsed.rawText === 'string'
      ? parsed.rawText.trim()
      : '';

    res.status(200).json({
      title: finalTitle,
      topic: topicTags[0] || 'General Study',
      topicTags,
      summary: finalSummary,
      extracted_questions: extractedQuestions,
      extractedQuestions,
      rawText: finalRawText.slice(0, 60000),
      modelUsed: usedModel,
    });
  } catch (err: unknown) {
    const isAbort =
      controller.signal.aborted ||
      (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted')));
    const message = isAbort
      ? 'Study material extraction timed out after 28s. Try a smaller image or PDF.'
      : err instanceof Error
      ? err.message
      : 'Failed to analyze study material.';
    console.error('[api/analyze-study-material] Error:', message);
    res.status(isAbort ? 504 : 500).json({ error: message });
  } finally {
    clearTimeout(timeout);
  }
}
