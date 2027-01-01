import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  send?: (body: Buffer) => void;
  end: (chunk?: unknown) => void;
}

interface TtsBody {
  text?: string;
  language?: string;
  gender?: 'female' | 'male';
  voice?: string;
  rate?: number;
}

const VALID_GEMINI_VOICES = new Set(['Aoede', 'Kore', 'Puck', 'Charon', 'Fenrir']);
// Lite TTS first for faster voice reply start
const GEMINI_TTS_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-2.5-flash-preview-tts',
];

let cachedTtsKey = '';
let cachedTtsClient: GoogleGenAI | null = null;
function getTtsClient(apiKey: string): GoogleGenAI {
  if (!cachedTtsClient || cachedTtsKey !== apiKey) {
    cachedTtsKey = apiKey;
    cachedTtsClient = new GoogleGenAI({ apiKey });
  }
  return cachedTtsClient;
}

const VOICE_MAP: Record<string, { female: string; male: string }> = {
  en: { female: 'en-IN-NeerjaNeural', male: 'en-IN-PrabhatNeural' },
  hi: { female: 'hi-IN-SwaraNeural', male: 'hi-IN-MadhurNeural' },
  mr: { female: 'mr-IN-AarohiNeural', male: 'mr-IN-ManoharNeural' },
  te: { female: 'te-IN-ShrutiNeural', male: 'te-IN-MohanNeural' },
  ta: { female: 'ta-IN-PallaviNeural', male: 'ta-IN-ValluvarNeural' },
  bn: { female: 'bn-IN-TanishaaNeural', male: 'bn-IN-BashkarNeural' },
  gu: { female: 'gu-IN-DhwaniNeural', male: 'gu-IN-NiranjanNeural' },
  kn: { female: 'kn-IN-SapnaNeural', male: 'kn-IN-GaganNeural' },
  pa: { female: 'pa-IN-GurpreetNeural', male: 'pa-IN-OjasNeural' },
  ml: { female: 'ml-IN-SobhanaNeural', male: 'ml-IN-MidhunNeural' },
  or: { female: 'or-IN-SubhasiniNeural', male: 'or-IN-SukantNeural' },
};

function normalizeBody(raw: unknown): TtsBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as TtsBody;
    } catch {
      return {};
    }
  }
  return raw as TtsBody;
}

function cleanSpeechText(raw: string): string {
  return raw
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$]*\$/g, ' ')
    .replace(/```[\s\S]*?```/g, ' code block ')
    .replace(/[*#_`~[\]]/g, ' ')
    .replace(/°C/g, ' degrees Celsius ')
    .replace(/%/g, ' percent ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

/**
 * Wraps raw 16-bit mono PCM audio bytes into a standard browser-playable RIFF/WAVE container.
 */
function pcmToWavBuffer(pcm: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function sendAudioBuffer(res: ServerlessResponse, buf: Buffer, contentType: string): void {
  res.setHeader('Content-Type', contentType);
  res.status(200);
  if (res.send) {
    res.send(buf);
  } else {
    res.end(buf);
  }
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = normalizeBody(req.body);
  const cleaned = cleanSpeechText(body.text || '');
  if (!cleaned) {
    res.status(400).json({ error: 'Text is required for TTS.' });
    return;
  }

  const gender = body.gender === 'male' ? 'male' : 'female';
  const preferredGeminiVoice =
    body.voice && VALID_GEMINI_VOICES.has(body.voice)
      ? body.voice
      : gender === 'male'
      ? 'Puck'
      : 'Aoede';

  // 1. Primary: Use Gemini TTS with the EXACT SAME prebuilt voice as Live Call
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    const ai = getTtsClient(apiKey);
    for (const modelName of GEMINI_TTS_MODELS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [{ role: 'user', parts: [{ text: cleaned }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: preferredGeminiVoice,
                },
              },
            },
            abortSignal: controller.signal,
          },
        });
        clearTimeout(timer);

        const parts = response.candidates?.[0]?.content?.parts || [];
        const audioPart = parts.find(
          (p) => p.inlineData?.data && (!p.inlineData.mimeType || p.inlineData.mimeType.startsWith('audio/'))
        );
        const base64Audio = audioPart?.inlineData?.data;
        if (!base64Audio) continue;

        const rawBuf = Buffer.from(base64Audio, 'base64');
        const mime = (audioPart?.inlineData?.mimeType || '').toLowerCase();
        const isAlreadyWav =
          mime.includes('wav') ||
          (rawBuf.length >= 4 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF');

        res.setHeader('X-Vaani-TTS-Provider', `gemini:${modelName}:${preferredGeminiVoice}`);
        if (isAlreadyWav) {
          sendAudioBuffer(res, rawBuf, 'audio/wav');
          return;
        }
        if (mime.includes('mpeg') || mime.includes('mp3')) {
          sendAudioBuffer(res, rawBuf, 'audio/mpeg');
          return;
        }
        if (mime.includes('ogg')) {
          sendAudioBuffer(res, rawBuf, 'audio/ogg');
          return;
        }

        const rateMatch = mime.match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
        const wavBuf = pcmToWavBuffer(rawBuf, sampleRate);
        sendAudioBuffer(res, wavBuf, 'audio/wav');
        return;
      } catch (err) {
        clearTimeout(timer);
        console.warn(`[api/tts] Gemini TTS model ${modelName} failed:`, err instanceof Error ? err.message : err);
      }
    }
  }

  // 2. Secondary fallback: msedge-tts (kept in case Gemini TTS is unavailable)
  const lang = body.language && VOICE_MAP[body.language] ? body.language : 'en';
  const edgeVoice = VOICE_MAP[lang][gender];

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(cleaned);
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', () => resolve());
      audioStream.on('error', (err: Error) => reject(err));
    });

    const audioBuffer = Buffer.concat(chunks);
    res.setHeader('X-Vaani-TTS-Provider', `edge:${edgeVoice}`);
    sendAudioBuffer(res, audioBuffer, 'audio/mpeg');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'TTS synthesis failed';
    res.status(500).json({ error: message });
  }
}
