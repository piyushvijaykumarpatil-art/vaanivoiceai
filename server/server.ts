import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GeminiLiveProxySession } from './geminiLiveProxy.js';
import { generateCompanionResponse, estimateEmotion } from './geminiClient.js';
import liveTokenHandler from '../api/live-token.js';
import analyzeStudyMaterialHandler from '../api/analyze-study-material.js';
import solveQuestionHandler from '../api/solve-question.js';
import chatStreamHandler from '../api/chat.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Handle Malformed JSON safely without crashing
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400) {
    console.warn('[Server] Malformed JSON payload safely intercepted:', err.message);
    return res.status(400).json({ error: 'Malformed JSON payload' });
  }
  next(err);
});

// Process-level crash prevention
process.on('uncaughtException', (err) => {
  console.error('[Server] Uncaught Exception safely handled:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Rejection safely handled:', reason);
});

// API Health & Config status
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Vaani AI Voice Companion',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    geminiLiveSupported: true,
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// REST / Streaming Chat Endpoint (forwards images & stream requests directly to api/chat.ts)
app.post('/api/chat', async (req, res) => {
  if (req.body?.stream || req.body?.inlineData?.data) {
    await chatStreamHandler(req as any, res as any);
    return;
  }
  try {
    const { message, text, history, personality, language, voiceGender, knowledgeDomain, memories, memoryMode, customApiKey } = req.body;
    const userMessage = message || text;

    if (!userMessage) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const result = await generateCompanionResponse({
      message: userMessage,
      history,
      personality,
      language,
      voiceGender,
      knowledgeDomain,
      memories,
      memoryMode,
      apiKey: customApiKey || process.env.GEMINI_API_KEY
    });

    res.json(result);
  } catch (err: any) {
    console.error('[Server] Chat API Error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate response' });
  }
});

import { db } from './database.js';

// ==========================================
// PERSISTENT DATABASE REST APIS
// ==========================================

// 1. Database Health & Statistics
app.get('/api/db/stats', (req, res) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Conversation Sessions CRUD
app.get('/api/db/sessions', (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    const search = req.query.search as string;
    const sessions = db.getSessions({ limit, search });
    res.json({ count: sessions.length, sessions });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/db/sessions', async (req, res) => {
  try {
    const session = req.body;
    if (!session || !session.id || !session.messages) {
      return res.status(400).json({ error: 'Valid session payload required' });
    }
    const saved = await db.saveSession(session);
    res.json({ success: true, session: saved });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/db/sessions/:id', async (req, res) => {
  try {
    const deleted = await db.deleteSession(req.params.id);
    res.json({ success: deleted });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/db/sessions', async (req, res) => {
  try {
    await db.clearAllSessions();
    res.json({ success: true, message: 'All sessions cleared' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Long-Term Memories CRUD
app.get('/api/db/memories', (req, res) => {
  try {
    const category = req.query.category as string;
    const memories = db.getMemories(category);
    res.json({ count: memories.length, memories });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/db/memories', async (req, res) => {
  try {
    const { content, category } = req.body;
    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }
    const newMemory = await db.addMemory(content, category);
    res.json({ success: true, memory: newMemory });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/db/memories/:id', async (req, res) => {
  try {
    const { content, category } = req.body;
    const updated = await db.updateMemory(req.params.id, content, category);
    if (!updated) {
      return res.status(404).json({ error: 'Memory item not found' });
    }
    res.json({ success: true, memory: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/db/memories/:id', async (req, res) => {
  try {
    const deleted = await db.deleteMemory(req.params.id);
    res.json({ success: deleted });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/db/memories', async (req, res) => {
  try {
    await db.clearAllMemories();
    res.json({ success: true, message: 'All memories cleared' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. User Settings Persistence
app.get('/api/db/settings', (req, res) => {
  try {
    const settings = db.getSettings();
    res.json(settings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/db/settings', async (req, res) => {
  try {
    const saved = await db.saveSettings(req.body);
    res.json({ success: true, settings: saved });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Custom Knowledge Base Entries
app.get('/api/db/knowledge', (req, res) => {
  try {
    const entries = db.getKnowledgeEntries();
    res.json({ count: entries.length, knowledge: entries });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/db/knowledge', async (req, res) => {
  try {
    const { title, keywords, summary, category, language } = req.body;
    if (!title || !summary) {
      return res.status(400).json({ error: 'Title and summary are required' });
    }
    const created = await db.addKnowledgeEntry({
      title,
      keywords: Array.isArray(keywords) ? keywords : [title.toLowerCase()],
      summary,
      category: category || 'custom',
      language: language || 'en',
    });
    res.json({ success: true, entry: created });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Database Backup Export & Import
app.get('/api/db/export', (req, res) => {
  try {
    const jsonBackup = db.exportDatabase();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=vaani_db_backup_${Date.now()}.json`);
    res.send(jsonBackup);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/db/import', async (req, res) => {
  try {
    const { data } = req.body;
    const success = await db.importDatabase(typeof data === 'string' ? data : JSON.stringify(data));
    if (!success) {
      return res.status(400).json({ error: 'Failed to parse and import database' });
    }
    res.json({ success: true, message: 'Database successfully restored from backup' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Persistent Feedback Ingestion API
app.post('/api/feedback', async (req, res) => {
  try {
    const { rating, category, comments, userName } = req.body;
    const newFeedback = await db.addFeedback({
      rating: rating || 5,
      category: category || 'general',
      comments: comments || '',
      userName: userName || 'Anonymous Sovereign User',
    });
    console.log('[Server] New user feedback persisted to DB:', newFeedback);
    res.json({ success: true, feedback: newFeedback });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/feedback', (req, res) => {
  const feedbacks = db.getFeedbacks();
  res.json({ count: feedbacks.length, feedbacks });
});

// ==========================================
// 8. SUPABASE CLOUD DATABASE APIS
// ==========================================
import { initSupabase, getSupabaseClient, getSupabaseConfig, testSupabaseConnection, syncAllToSupabase, isSupabaseConfigured } from './supabaseClient.js';

// ==========================================
// 9. GEMINI LIVE EPHEMERAL TOKEN & STUDY APIS
// ==========================================
app.all('/api/live-token', async (req, res) => {
  await liveTokenHandler(req as any, res as any);
});

app.all('/api/analyze-study-material', async (req, res) => {
  await analyzeStudyMaterialHandler(req as any, res as any);
});

app.all('/api/solve-question', async (req, res) => {
  await solveQuestionHandler(req as any, res as any);
});

app.all('/api/chat-stream', async (req, res) => {
  await chatStreamHandler(req as any, res as any);
});

const localStudyMaterialsPath = path.join(__dirname, '../data/study_materials.json');
const localStudySessionsPath = path.join(__dirname, '../data/study_sessions.json');

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
    }
  } catch {}
  return fallback;
}

function writeJsonFile(filePath: string, data: unknown) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Server] Failed to write local study JSON:', err);
  }
}

app.get('/api/study/materials', async (req, res) => {
  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from('study_materials')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error && data) {
      return res.json({ materials: data, source: 'supabase' });
    }
  }
  const materials = readJsonFile<any[]>(localStudyMaterialsPath, []);
  return res.json({ materials, source: 'local' });
});

app.post('/api/study/materials', async (req, res) => {
  const payload = req.body || {};
  const record = {
    id: payload.id || `mat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: String(payload.title || 'Untitled Note').trim(),
    topic: String(payload.topic || 'General').trim(),
    topic_tags: Array.isArray(payload.topic_tags) ? payload.topic_tags : [],
    summary: String(payload.summary || ''),
    extracted_questions: Array.isArray(payload.extracted_questions) ? payload.extracted_questions : [],
    raw_text: String(payload.raw_text || ''),
    file_type: payload.file_type === 'image' ? 'image' : 'pdf',
    created_at: payload.created_at || new Date().toISOString(),
  };

  const sb = getSupabaseClient();
  if (sb) {
    const supabaseRecord = {
      id: record.id,
      title: record.title,
      topic: record.topic,
      summary: record.summary,
      extracted_questions: record.extracted_questions,
      raw_text: record.raw_text,
      created_at: record.created_at,
    };
    const { error } = await sb.from('study_materials').upsert(supabaseRecord);
    if (error) {
      console.warn('[Supabase] study_materials upsert warning:', error.message);
    }
  }

  const localList = readJsonFile<any[]>(localStudyMaterialsPath, []);
  const next = [record, ...localList.filter((m) => m.id !== record.id)].slice(0, 50);
  writeJsonFile(localStudyMaterialsPath, next);
  return res.status(201).json({ material: record });
});

app.delete('/api/study/materials/:id', async (req, res) => {
  const id = req.params.id;
  const sb = getSupabaseClient();
  if (sb) {
    await sb.from('study_materials').delete().eq('id', id);
  }
  const localList = readJsonFile<any[]>(localStudyMaterialsPath, []);
  writeJsonFile(localStudyMaterialsPath, localList.filter((m) => m.id !== id));
  return res.json({ success: true });
});

app.get('/api/study/sessions', async (req, res) => {
  const materialId = req.query.material_id as string | undefined;
  const sb = getSupabaseClient();
  if (sb) {
    let query = sb.from('study_sessions').select('*').order('updated_at', { ascending: false }).limit(50);
    if (materialId) query = query.eq('material_id', materialId);
    const { data, error } = await query;
    if (!error && data) {
      return res.json({ sessions: data, source: 'supabase' });
    }
  }
  const all = readJsonFile<any[]>(localStudySessionsPath, []);
  const sessions = materialId ? all.filter((s) => s.material_id === materialId) : all;
  return res.json({ sessions, source: 'local' });
});

app.post('/api/study/sessions', async (req, res) => {
  const payload = req.body || {};
  const validMode = ['explain', 'quiz', 'audio_qa'].includes(payload.mode) ? payload.mode : 'quiz';
  const record = {
    id: payload.id || `study_${Date.now()}`,
    material_id: payload.material_id || null,
    mode: validMode,
    weak_topics: Array.isArray(payload.weak_topics) ? payload.weak_topics : [],
    score: typeof payload.score === 'number' ? payload.score : 0,
    updated_at: new Date().toISOString(),
  };

  const sb = getSupabaseClient();
  if (sb) {
    const { error } = await sb.from('study_sessions').upsert(record);
    if (error) {
      console.warn('[Supabase] study_sessions upsert warning:', error.message);
    }
  }

  const localList = readJsonFile<any[]>(localStudySessionsPath, []);
  const next = [record, ...localList.filter((s) => s.id !== record.id)].slice(0, 100);
  writeJsonFile(localStudySessionsPath, next);
  return res.status(201).json({ session: record });
});

app.get('/api/supabase/config', (req, res) => {
  res.json(getSupabaseConfig());
});

app.post('/api/supabase/config', (req, res) => {
  try {
    const { url, key } = req.body;
    if (!url || !key) {
      return res.status(400).json({ error: 'Supabase Project URL and Anon/Service Key are required' });
    }
    const client = initSupabase(url, key);
    if (!client) {
      return res.status(400).json({ error: 'Failed to initialize Supabase client with given credentials' });
    }
    res.json({ success: true, message: 'Supabase configured successfully', config: getSupabaseConfig() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/supabase/test', async (req, res) => {
  try {
    const { url, key } = req.body || {};
    const result = await testSupabaseConnection(url, key);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/supabase/sync', async (req, res) => {
  try {
    const sessions = db.getSessions();
    const memories = db.getMemories();
    const feedbacks = db.getFeedbacks();
    const settings = db.getSettings();

    const result = await syncAllToSupabase({
      sessions,
      memories,
      feedbacks,
      settings,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/supabase/schema', (req, res) => {
  try {
    const schemaPath = path.join(__dirname, '../supabase_schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sql = fs.readFileSync(schemaPath, 'utf-8');
      res.json({ sql });
    } else {
      res.status(404).json({ error: 'Schema file not found' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Emotion estimation helper endpoint
app.post('/api/estimate-emotion', (req, res) => {
  const { text } = req.body;
  const emotion = estimateEmotion(text || '');
  res.json({ emotion });
});

import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

// Phonetic Speech Normalizer for Flawless Natural Pronunciation
function normalizeTextForSpeech(text: string, lang: string): string {
  let clean = text
    // Strip emojis
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F018}-\u{1F270}]/gu, ' ')
    // Strip markdown formatting & special punctuation
    .replace(/[*_#`~[\]()<>\\|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Unit and symbol phonetic conversions
  if (lang === 'mr') {
    clean = clean
      .replace(/°C|°c|deg C/gi, ' अंश सेल्सिअस ')
      .replace(/%/g, ' टक्के ')
      .replace(/km\/h|kmph/gi, ' किलोमीटर प्रति तास ')
      .replace(/₹|Rs\.|INR/gi, ' रुपये ');
  } else if (lang === 'hi') {
    clean = clean
      .replace(/°C|°c|deg C/gi, ' डिग्री सेल्सियस ')
      .replace(/%/g, ' प्रतिशत ')
      .replace(/km\/h|kmph/gi, ' किलोमीटर प्रति घंटा ')
      .replace(/₹|Rs\.|INR/gi, ' रुपये ');
  } else {
    clean = clean
      .replace(/°C|°c|deg C/gi, ' degrees Celsius ')
      .replace(/%/g, ' percent ')
      .replace(/₹|Rs\.|INR/gi, ' Rupees ');
  }

  return clean.substring(0, 320).trim();
}

// Studio-Grade Neural Human Spoken Audio TTS Endpoint
app.get('/api/tts', async (req, res) => {
  try {
    const text = (req.query.text as string || '').trim();
    let lang = (req.query.lang as string || 'en').toLowerCase();
    const gender = (req.query.gender as string || 'female').toLowerCase();

    if (!text) {
      return res.status(400).send('Text parameter is required');
    }

    // Map language
    if (lang === 'mr' || lang.startsWith('mr')) lang = 'mr';
    else if (lang === 'hi' || lang.startsWith('hi')) lang = 'hi';
    else if (lang === 'te' || lang.startsWith('te')) lang = 'te';
    else if (lang === 'kn' || lang.startsWith('kn')) lang = 'kn';
    else if (lang === 'pa' || lang.startsWith('pa')) lang = 'pa';
    else if (lang === 'ta' || lang.startsWith('ta')) lang = 'ta';
    else if (lang === 'bn' || lang.startsWith('bn')) lang = 'bn';
    else if (lang === 'gu' || lang.startsWith('gu')) lang = 'gu';
    else lang = 'en';

    const cleanText = normalizeTextForSpeech(text, lang);

    // Select Studio Neural Voice for every Indian language
    let voiceName = 'en-IN-NeerjaNeural';
    if (lang === 'mr') {
      voiceName = gender === 'male' ? 'mr-IN-ManoharNeural' : 'mr-IN-AarohiNeural';
    } else if (lang === 'hi') {
      voiceName = gender === 'male' ? 'hi-IN-MadhurNeural' : 'hi-IN-SwaraNeural';
    } else if (lang === 'te') {
      voiceName = gender === 'male' ? 'te-IN-MohanNeural' : 'te-IN-ShrutiNeural';
    } else if (lang === 'kn') {
      voiceName = gender === 'male' ? 'kn-IN-GaganNeural' : 'kn-IN-SapnaNeural';
    } else if (lang === 'pa') {
      voiceName = gender === 'male' ? 'pa-IN-OjasNeural' : 'pa-IN-GurpreetNeural';
    } else if (lang === 'ta') {
      voiceName = gender === 'male' ? 'ta-IN-ValluvarNeural' : 'ta-IN-PallaviNeural';
    } else if (lang === 'bn') {
      voiceName = gender === 'male' ? 'bn-IN-BashkarNeural' : 'bn-IN-TanishaaNeural';
    } else if (lang === 'gu') {
      voiceName = gender === 'male' ? 'gu-IN-NiranjanNeural' : 'gu-IN-DhwaniNeural';
    } else {
      voiceName = gender === 'male' ? 'en-IN-PrabhatNeural' : 'en-IN-NeerjaNeural';
    }

    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(cleanText);

      res.set({
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=3600',
      });

      audioStream.pipe(res);
    } catch (edgeErr) {
      console.warn('[Server] MsEdgeTTS stream fallback to standard TTS:', edgeErr);
      const encodedText = encodeURIComponent(cleanText.substring(0, 180));
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodedText}&tl=${lang}&client=tw-ob`;
      const ttsResponse = await fetch(ttsUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Referer': 'https://translate.google.com/'
        }
      });
      const audioBuffer = await ttsResponse.arrayBuffer();
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
        'Cache-Control': 'public, max-age=3600',
      });
      res.send(Buffer.from(audioBuffer));
    }
  } catch (err: any) {
    console.error('[Server] TTS error:', err);
    res.status(500).send('Failed to synthesize speech audio');
  }
});

// Serve frontend static files in production if dist exists
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// SPA catch-all handler
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// WebSocket Server for Gemini Multimodal Live Voice
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url || '', `http://${request.headers.host}`);
  
  if (url.pathname === '/ws/live') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (ws: WebSocket, req) => {
  console.log('[Server] New client WebSocket connected to /ws/live');

  // Parse query params for initial config if provided
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const voice = (url.searchParams.get('voice') || 'Puck') as any;
  const personality = (url.searchParams.get('personality') || 'friendly') as any;
  const language = (url.searchParams.get('language') || 'auto') as any;

  const session = new GeminiLiveProxySession(ws, {
    voice,
    personality,
    language
  });

  session.connect();

  ws.on('message', (message: Buffer | string) => {
    session.handleClientMessage(message.toString());
  });

  ws.on('close', () => {
    console.log('[Server] Client disconnected from /ws/live');
    session.cleanup();
  });

  ws.on('error', (err) => {
    console.error('[Server] Client WebSocket error:', err);
    session.cleanup();
  });
});

server.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`🎙️  Vaani Real-Time AI Voice Companion Server`);
  console.log(`📡  Listening on http://localhost:${PORT}`);
  console.log(`⚡  Live Voice WebSocket: ws://localhost:${PORT}/ws/live`);
  console.log(`🔑  Gemini API Key: ${process.env.GEMINI_API_KEY ? 'Configured ✅' : 'Not set (Fallback Companion Mode Active) ⚠️'}`);
  console.log(`==================================================\n`);
});
