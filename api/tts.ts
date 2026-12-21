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
  rate?: number;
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

  const lang = (body.language && VOICE_MAP[body.language]) ? body.language : 'en';
  const gender = body.gender === 'male' ? 'male' : 'female';
  const voiceName = VOICE_MAP[lang][gender];

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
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
    res.setHeader('Content-Type', 'audio/mpeg');
    res.status(200);
    if (res.send) {
      res.send(audioBuffer);
    } else {
      res.end(audioBuffer);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'TTS synthesis failed';
    res.status(500).json({ error: message });
  }
}
