import { GoogleGenAI } from '@google/genai';

interface ServerlessRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

const LIVE_MODEL = 'gemini-live-1';
const API_VERSION = 'v1beta';

/**
 * Vercel serverless endpoint that mints a short-lived ephemeral auth token
 * for the Gemini Live API BidiGenerateContent WebSocket.
 *
 * Security: `process.env.GEMINI_API_KEY` stays strictly server-side and is
 * never exposed to the browser or any `VITE_` environment variable.
 */
export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST' && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed. Use POST or GET.' });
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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const now = Date.now();
    const newSessionExpireTime = new Date(now + 60 * 1000).toISOString(); // ~1 minute to open session
    const expireTime = new Date(now + 30 * 60 * 1000).toISOString(); // ~30 minutes max session lifetime

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: API_VERSION },
    });

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        newSessionExpireTime,
        expireTime,
        abortSignal: controller.signal,
      },
    });

    if (!token?.name) {
      throw new Error('Token endpoint returned an empty ephemeral token.');
    }

    res.status(200).json({
      token: token.name,
      model: LIVE_MODEL,
      apiVersion: API_VERSION,
      newSessionExpireTime,
      expireTime,
    });
  } catch (err: unknown) {
    const isAbort = err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted'));
    const message = isAbort
      ? 'Token request timed out after 25s. Please try again.'
      : err instanceof Error
      ? err.message
      : 'Failed to mint ephemeral Gemini Live token.';
    console.error('[api/live-token] Error:', message);
    res.status(isAbort ? 504 : 500).json({
      error: message,
      code: isAbort ? 'TIMEOUT' : 'TOKEN_MINT_FAILED',
    });
  } finally {
    clearTimeout(timeout);
  }
}
