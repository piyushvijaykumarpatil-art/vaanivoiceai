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

interface AnalyzeRequestBody {
  title?: string;
  rawText?: string;
  fileBase64?: string;
  mimeType?: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

// ~10 MB binary limit expressed as base64 character length (~13.4 MB)
const MAX_BASE64_LENGTH = 14 * 1024 * 1024;
const ANALYSIS_MODEL = 'gemini-2.5-flash';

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

function cleanStringArray(value: unknown, maxItems = 50): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Vercel serverless endpoint that analyzes uploaded PDFs, notes, or exam paper images
 * using Gemini and returns a structured summary, verbatim extracted questions, and topic tags.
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
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      code: 'MISSING_API_KEY',
    });
    return;
  }

  const body = normalizeBody(req.body);
  const title = (body.title || 'Untitled Study Material').toString().trim().slice(0, 140);
  const rawText = typeof body.rawText === 'string' ? body.rawText.trim() : '';
  const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';

  if (!rawText && !fileBase64) {
    res.status(400).json({ error: 'Provide either extracted rawText or a base64 file payload.' });
    return;
  }

  if (fileBase64) {
    if (fileBase64.length > MAX_BASE64_LENGTH) {
      res.status(413).json({ error: 'Uploaded file exceeds the 10 MB limit.' });
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({
        error: 'Unsupported file type. Upload PDF, PNG, JPG, or WEBP files.',
      });
      return;
    }
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const parts: Array<Record<string, unknown>> = [
      {
        text: [
          'You are an expert academic study-material analyzer for students preparing for exams.',
          `Document title: "${title}".`,
          'Analyze the provided study notes, PDF text, or exam paper image and return strict JSON with:',
          '1. "summary": A clean, structured, exam-ready bullet-point summary covering all core concepts, formulas, definitions, and takeaways.',
          '2. "extractedQuestions": Every question found in the material copied VERBATIM (preserving numbering/wording). If no explicit questions exist in the notes, generate an empty array [].',
          '3. "topicTags": 1 to 6 concise subject/topic tags (e.g., "Python", "Physics", "Calculus", "Web Dev", "DSA").',
          '4. "rawText": Clean readable transcription of the material (only needed if the input is an image without rawText).',
        ].join('\n'),
      },
    ];

    if (rawText) {
      parts.push({
        text: `--- EXTRACTED DOCUMENT TEXT ---\n${rawText.slice(0, 60000)}`,
      });
    }

    if (fileBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: fileBase64,
        },
      });
    }

    const response = await ai.models.generateContent({
      model: ANALYSIS_MODEL,
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            extractedQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            topicTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            rawText: { type: Type.STRING },
          },
          required: ['summary', 'extractedQuestions', 'topicTags'],
        },
        temperature: 0.2,
      },
    });

    const responseText = response.text?.trim();
    if (!responseText) {
      throw new Error('Gemini returned an empty analysis response.');
    }

    const parsed = JSON.parse(responseText) as {
      summary?: string;
      extractedQuestions?: unknown;
      topicTags?: unknown;
      rawText?: string;
    };

    const topicTags = cleanStringArray(parsed.topicTags, 8);
    const extractedQuestions = cleanStringArray(parsed.extractedQuestions, 80);
    const finalSummary = (parsed.summary || '').trim() || 'No summary could be generated.';
    const finalRawText = rawText || (typeof parsed.rawText === 'string' ? parsed.rawText.trim() : '');

    res.status(200).json({
      title,
      topic: topicTags[0] || 'General Study',
      topicTags,
      summary: finalSummary,
      extractedQuestions,
      rawText: finalRawText.slice(0, 80000),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to analyze study material.';
    console.error('[api/analyze-study-material] Error:', message);
    res.status(500).json({ error: message });
  }
}
