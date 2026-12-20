import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { StudyMaterial, StudySessionRecord } from '../types';

const LOCAL_MATERIALS_KEY = 'vaani_study_materials_v1';
const LOCAL_SESSIONS_KEY = 'vaani_study_sessions_v1';
const LOCAL_FILE_CACHE_KEY = 'vaani_study_file_cache_v1';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function getFileCacheKey(file: File): string {
  return `${file.name.trim().toLowerCase()}::${file.size}`;
}

async function findCachedStudyMaterial(file: File): Promise<StudyMaterial | null> {
  const cacheKey = getFileCacheKey(file);
  const cacheMap = readLocal<Record<string, string>>(LOCAL_FILE_CACHE_KEY, {});
  const cachedId = cacheMap[cacheKey];

  if (cachedId) {
    const localList = readLocal<StudyMaterial[]>(LOCAL_MATERIALS_KEY, []);
    const localHit = localList.find((m) => m.id === cachedId);
    if (localHit) return localHit;
  }

  // Also check Supabase study_materials by clean title match so returning users skip re-analysis
  const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const sb = getBrowserSupabase();
  if (sb && cleanTitle) {
    const { data, error } = await sb
      .from('study_materials')
      .select('*')
      .ilike('title', cleanTitle)
      .order('created_at', { ascending: false })
      .limit(1);
    if (!error && data && data.length > 0) {
      const hit = mapMaterialRow(data[0] as Record<string, unknown>);
      writeLocal(LOCAL_FILE_CACHE_KEY, { ...cacheMap, [cacheKey]: hit.id });
      return hit;
    }
  }

  return null;
}

function rememberFileCache(file: File, materialId: string): void {
  const cacheKey = getFileCacheKey(file);
  const cacheMap = readLocal<Record<string, string>>(LOCAL_FILE_CACHE_KEY, {});
  cacheMap[cacheKey] = materialId;
  writeLocal(LOCAL_FILE_CACHE_KEY, cacheMap);
}

/**
 * Fallback for scanned/image-only PDFs: renders up to `maxPages` pages to compressed
 * JPEG images (max width 1280px, quality 0.75) instead of uploading huge raw PDF binaries.
 */
async function renderPdfPagesToCompressedImages(
  file: File,
  maxPages = 3,
  maxWidth = 1280,
  quality = 0.75
): Promise<Array<{ mimeType: string; data: string }>> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const images: Array<{ mimeType: string; data: string }> = [];

  for (let i = 1; i <= pageCount; i++) {
    const page = await pdf.getPage(i);
    const unscaled = page.getViewport({ scale: 1 });
    const scale = unscaled.width > maxWidth ? maxWidth / unscaled.width : Math.min(1.5, maxWidth / Math.max(1, unscaled.width));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    images.push({ mimeType: 'image/jpeg', data });
  }

  return images;
}

let cachedBrowserSupabase: SupabaseClient | null | undefined;

/**
 * Reuses browser-side Supabase anon client if VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
 * are configured. Otherwise returns null and falls back cleanly to /api/study/* + localStorage.
 */
function getBrowserSupabase(): SupabaseClient | null {
  if (cachedBrowserSupabase !== undefined) return cachedBrowserSupabase;

  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (url && anonKey) {
    try {
      cachedBrowserSupabase = createClient(url, anonKey, {
        auth: { persistSession: false },
      });
      return cachedBrowserSupabase;
    } catch {
      cachedBrowserSupabase = null;
      return null;
    }
  }

  cachedBrowserSupabase = null;
  return null;
}

function mapMaterialRow(row: Record<string, unknown>): StudyMaterial {
  const topicStr = String(row.topic || 'General Study');
  const rawTags = Array.isArray(row.topic_tags)
    ? row.topic_tags
    : topicStr
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  return {
    id: String(row.id),
    title: String(row.title || 'Untitled Note'),
    topic: topicStr,
    topicTags: rawTags.map(String),
    summary: String(row.summary || ''),
    extractedQuestions: Array.isArray(row.extracted_questions)
      ? row.extracted_questions.map(String)
      : [],
    rawText: String(row.raw_text || ''),
    fileType: row.file_type === 'image' ? 'image' : 'pdf',
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapSessionRow(row: Record<string, unknown>): StudySessionRecord {
  const mode =
    row.mode === 'explain' || row.mode === 'audio_qa' || row.mode === 'quiz'
      ? row.mode
      : 'quiz';
  return {
    id: String(row.id),
    materialId: row.material_id ? String(row.material_id) : null,
    mode,
    weakTopics: Array.isArray(row.weak_topics) ? row.weak_topics.map(String) : [],
    score: typeof row.score === 'number' ? row.score : 0,
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Validates file type & max 10 MB size limit.
 */
export function validateStudyFile(file: File): { valid: boolean; type?: 'pdf' | 'image'; error?: string } {
  if (file.size > MAX_UPLOAD_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB limit. Please upload a smaller PDF or image.' };
  }

  const mime = file.type.toLowerCase();
  const ext = file.name.toLowerCase().split('.').pop() || '';

  if (mime === 'application/pdf' || ext === 'pdf') {
    return { valid: true, type: 'pdf' };
  }
  if (
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/webp' ||
    ['png', 'jpg', 'jpeg', 'webp'].includes(ext)
  ) {
    return { valid: true, type: 'image' };
  }

  return { valid: false, error: 'Unsupported format. Please upload a PDF, PNG, JPG, or WEBP file.' };
}

/**
 * Extracts text from a PDF file client-side using pdfjs-dist.
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const maxPages = Math.min(pdf.numPages, 25);
  const chunks: string[] = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (pageText) {
      chunks.push(`[Page ${pageNum}]\n${pageText}`);
    }
  }

  return chunks.join('\n\n');
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an uploaded image client-side before base64 encoding
 * (max width 1280px, JPEG quality 0.75) to dramatically speed up exam-paper uploads.
 */
export async function compressImageToJpegBase64(
  file: File,
  maxWidth = 1280,
  quality = 0.75
): Promise<{ base64: string; mimeType: string; width: number; height: number; approxKB: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode uploaded image.'));
      el.src = objectUrl;
    });

    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const raw = await fileToBase64(file);
      return {
        base64: raw,
        mimeType: file.type || 'image/jpeg',
        width: img.naturalWidth,
        height: img.naturalHeight,
        approxKB: Math.round((raw.length * 0.75) / 1024),
      };
    }

    // White background so transparent PNG diagrams/equations stay crisp in JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

    return {
      base64,
      mimeType: 'image/jpeg',
      width,
      height,
      approxKB: Math.round((base64.length * 0.75) / 1024),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Streams the solution for ONE question from /api/solve-question.
 */
export async function streamSolveQuestion(options: {
  question: string;
  mode?: 'normal' | 'explain' | 'quiz' | 'audio_qa';
  language?: string;
  materialTitle?: string;
  context?: string;
  signal?: AbortSignal;
  onChunk: (fullText: string) => void;
}): Promise<string> {
  const response = await fetch('/api/solve-question', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal,
    body: JSON.stringify({
      question: options.question,
      mode: options.mode || 'explain',
      language: options.language || 'en',
      materialTitle: options.materialTitle,
      context: options.context,
    }),
  });

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || `Solve failed (HTTP ${response.status}).`);
  }

  if (!response.body) {
    const text = await response.text();
    options.onChunk(text);
    return text;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    accumulated += decoder.decode(value, { stream: true });
    options.onChunk(accumulated);
  }

  accumulated += decoder.decode();
  options.onChunk(accumulated);
  return accumulated;
}

/**
 * Analyzes a PDF or image via the secure /api/analyze-study-material endpoint
 * and persists the result to study_materials (Supabase / server / localStorage).
 */
export async function analyzeAndSaveStudyFile(
  file: File,
  onStatus?: (status: string) => void
): Promise<{ material: StudyMaterial; fromCache: boolean; compressedImage?: { mimeType: string; data: string; filename: string } }> {
  const validation = validateStudyFile(file);
  if (!validation.valid || !validation.type) {
    throw new Error(validation.error || 'Invalid file.');
  }

  const title = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || file.name;
  let compressedImage: { mimeType: string; data: string; filename: string } | undefined;

  // Compress images immediately so both chat attachment forwarding AND caching work fast
  if (validation.type === 'image') {
    onStatus?.('Compressing image (1280px)...');
    const compressed = await compressImageToJpegBase64(file, 1280, 0.75);
    compressedImage = {
      mimeType: compressed.mimeType,
      data: compressed.base64,
      filename: file.name,
    };
  }

  // Check Supabase / local cache by filename + size before calling Gemini again
  onStatus?.('Checking study cache...');
  const cached = await findCachedStudyMaterial(file);
  if (cached) {
    onStatus?.('Loaded from cache');
    return { material: cached, fromCache: true, compressedImage };
  }

  let rawText = '';
  let fileBase64 = '';
  let images: Array<{ mimeType: string; data: string }> | undefined;
  let mimeType = file.type || (validation.type === 'pdf' ? 'application/pdf' : 'image/jpeg');

  if (validation.type === 'pdf') {
    onStatus?.('Extracting PDF text...');
    try {
      rawText = await extractTextFromPdf(file);
    } catch (err) {
      console.warn('[studyService] PDF text extraction failed:', err);
    }
    // Prefer client-side text extraction; fall back to compressed page images for scanned PDFs
    if (rawText.trim().length < 25) {
      onStatus?.('Scanned PDF — compressing pages...');
      const rendered = await renderPdfPagesToCompressedImages(file, 3, 1280, 0.75);
      if (rendered.length > 0) {
        images = rendered;
      } else {
        fileBase64 = await fileToBase64(file);
        mimeType = 'application/pdf';
      }
    } else {
      onStatus?.(`Text extracted (${Math.round(rawText.length / 1000)}k chars)...`);
    }
  } else if (compressedImage) {
    fileBase64 = compressedImage.data;
    mimeType = compressedImage.mimeType;
    onStatus?.(`Extracting Qs (${Math.round((fileBase64.length * 0.75) / 1024)} KB)...`);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 30000);
  let response: Response;
  try {
    response = await fetch('/api/analyze-study-material', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        title,
        rawText: rawText || undefined,
        fileBase64: fileBase64 || undefined,
        images,
        mimeType,
      }),
    });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Extraction timed out after 30s. Try a clearer photo or fewer pages.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeout);
  }

  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(String(payload.error || `HTTP ${response.status}: Analysis failed.`));
  }

  const topicTags = Array.isArray(payload.topicTags) ? payload.topicTags.map(String) : [];
  const extractedList = Array.isArray(payload.extracted_questions)
    ? payload.extracted_questions.map(String)
    : Array.isArray(payload.extractedQuestions)
    ? payload.extractedQuestions.map(String)
    : [];

  const material: StudyMaterial = {
    id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: String(payload.title || title),
    topic: topicTags.length ? topicTags.join(', ') : String(payload.topic || 'General Study'),
    topicTags: topicTags.length ? topicTags : [String(payload.topic || 'General Study')],
    summary: String(payload.summary || ''),
    extractedQuestions: extractedList,
    rawText: String(payload.rawText || rawText || ''),
    fileType: validation.type,
    createdAt: new Date().toISOString(),
  };

  onStatus?.('Saving to study memory...');
  await saveStudyMaterial(material);
  rememberFileCache(file, material.id);
  return { material, fromCache: false, compressedImage };
}

export async function listStudyMaterials(): Promise<StudyMaterial[]> {
  const sb = getBrowserSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('study_materials')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error && data) {
      const mapped = data.map((row) => mapMaterialRow(row as Record<string, unknown>));
      writeLocal(LOCAL_MATERIALS_KEY, mapped);
      return mapped;
    }
  }

  try {
    const res = await fetch('/api/study/materials');
    if (res.ok) {
      const data = (await res.json()) as { materials?: Array<Record<string, unknown>> };
      const mapped = (data.materials || []).map(mapMaterialRow);
      writeLocal(LOCAL_MATERIALS_KEY, mapped);
      return mapped;
    }
  } catch {
    // Fall back to localStorage
  }

  return readLocal<StudyMaterial[]>(LOCAL_MATERIALS_KEY, []);
}

export async function saveStudyMaterial(material: StudyMaterial): Promise<StudyMaterial> {
  const current = readLocal<StudyMaterial[]>(LOCAL_MATERIALS_KEY, []);
  const next = [material, ...current.filter((m) => m.id !== material.id)].slice(0, 50);
  writeLocal(LOCAL_MATERIALS_KEY, next);

  const dbRow = {
    id: material.id,
    title: material.title,
    topic: material.topicTags.length ? material.topicTags.join(', ') : material.topic,
    summary: material.summary,
    extracted_questions: material.extractedQuestions,
    raw_text: material.rawText,
    created_at: material.createdAt,
  };

  const sb = getBrowserSupabase();
  if (sb) {
    const { error } = await sb.from('study_materials').upsert(dbRow);
    if (error) {
      console.warn('[studyService] Supabase study_materials upsert warning:', error.message);
    }
  }

  try {
    await fetch('/api/study/materials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...dbRow,
        topic_tags: material.topicTags,
        file_type: material.fileType || 'pdf',
      }),
    });
  } catch {
    // Local cache already saved
  }

  return material;
}

export async function deleteStudyMaterial(id: string): Promise<void> {
  const current = readLocal<StudyMaterial[]>(LOCAL_MATERIALS_KEY, []);
  writeLocal(
    LOCAL_MATERIALS_KEY,
    current.filter((m) => m.id !== id)
  );

  const sb = getBrowserSupabase();
  if (sb) {
    await sb.from('study_materials').delete().eq('id', id);
  }

  try {
    await fetch(`/api/study/materials/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // Ignore network error
  }
}

export async function saveStudySession(session: StudySessionRecord): Promise<StudySessionRecord> {
  const current = readLocal<StudySessionRecord[]>(LOCAL_SESSIONS_KEY, []);
  const next = [session, ...current.filter((s) => s.id !== session.id)].slice(0, 100);
  writeLocal(LOCAL_SESSIONS_KEY, next);

  const dbRow = {
    id: session.id,
    material_id: session.materialId,
    mode: session.mode,
    weak_topics: session.weakTopics,
    score: session.score,
    updated_at: session.updatedAt,
  };

  const sb = getBrowserSupabase();
  if (sb) {
    const { error } = await sb.from('study_sessions').upsert(dbRow);
    if (error) {
      console.warn('[studyService] Supabase study_sessions upsert warning:', error.message);
    }
  }

  try {
    await fetch('/api/study/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dbRow),
    });
  } catch {
    // Local cache already saved
  }

  return session;
}

export async function listStudySessions(materialId?: string): Promise<StudySessionRecord[]> {
  const sb = getBrowserSupabase();
  if (sb) {
    let query = sb
      .from('study_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(50);
    if (materialId) query = query.eq('material_id', materialId);
    const { data, error } = await query;
    if (!error && data) {
      return data.map((row) => mapSessionRow(row as Record<string, unknown>));
    }
  }

  try {
    const url = materialId
      ? `/api/study/sessions?material_id=${encodeURIComponent(materialId)}`
      : '/api/study/sessions';
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as { sessions?: Array<Record<string, unknown>> };
      return (data.sessions || []).map(mapSessionRow);
    }
  } catch {
    // Fall back to localStorage
  }

  const all = readLocal<StudySessionRecord[]>(LOCAL_SESSIONS_KEY, []);
  return materialId ? all.filter((s) => s.materialId === materialId) : all;
}
