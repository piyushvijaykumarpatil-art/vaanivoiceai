import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ConversationSession, MemoryItem, UserSettings, UserFeedback, KnowledgeDomain, LanguageCode } from '../src/types/index.js';
import { saveSessionToSupabase, deleteSessionFromSupabase, saveMemoryToSupabase, deleteMemoryFromSupabase, saveFeedbackToSupabase, isSupabaseConfigured } from './supabaseClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '../data');
const DB_FILE = path.join(DATA_DIR, 'vaani.database.json');
const DB_TEMP_FILE = path.join(DATA_DIR, 'vaani.database.tmp.json');
const DB_BACKUP_FILE = path.join(DATA_DIR, 'vaani.database.bak.json');

export interface CustomKnowledgeEntry {
  id: string;
  title: string;
  keywords: string[];
  summary: string;
  category: 'college' | 'company' | 'topic' | 'custom';
  language: string;
  createdAt: string;
}

export interface DatabaseSchema {
  version: number;
  metadata: {
    appName: string;
    edition: string;
    creator: string;
    createdAt: string;
    lastSavedAt: string;
    totalWrites: number;
  };
  sessions: ConversationSession[];
  memories: MemoryItem[];
  settings: Partial<UserSettings>;
  feedbacks: UserFeedback[];
  knowledge: CustomKnowledgeEntry[];
  analytics: {
    totalConversations: number;
    totalTurns: number;
    totalSpeechSeconds: number;
    languageUsage: Record<string, number>;
  };
}

const DEFAULT_DATABASE: DatabaseSchema = {
  version: 1,
  metadata: {
    appName: 'Vaani AI Voice Companion',
    edition: 'Imperial Edition',
    creator: 'Piyush • NIAT 1st Year Student',
    createdAt: new Date().toISOString(),
    lastSavedAt: new Date().toISOString(),
    totalWrites: 0,
  },
  sessions: [],
  memories: [],
  settings: {
    theme: 'gold',
    voiceGender: 'female',
    language: 'auto',
    personality: 'friendly',
    knowledgeDomain: 'general',
    memoryMode: 'session',
    autoMute: false,
    emotionAwareness: true,
  },
  feedbacks: [],
  knowledge: [
    {
      id: 'k_niat',
      title: 'National Institute of Advanced Technology (NIAT)',
      keywords: ['niat', 'niat pune', 'niat institute', 'piyush college'],
      summary: 'NIAT is a premier advanced technology institute where ambitious student innovators like Piyush build cutting-edge systems in AI, data science, and modern engineering.',
      category: 'college',
      language: 'en',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'k_coep',
      title: 'COEP Technological University',
      keywords: ['coep', 'coep pune', 'college of engineering pune'],
      summary: 'COEP is one of the oldest and most prestigious engineering institutions in Asia, established in 1854 in Pune, Maharashtra.',
      category: 'college',
      language: 'en',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'k_tata',
      title: 'Tata Group & TCS',
      keywords: ['tata', 'tcs', 'ratan tata', 'tata consultancy services'],
      summary: 'Founded in 1868 by Jamsetji Tata, Tata Group is India’s most respected conglomerate, with TCS leading India in global software and technology exports.',
      category: 'company',
      language: 'en',
      createdAt: new Date().toISOString(),
    }
  ],
  analytics: {
    totalConversations: 0,
    totalTurns: 0,
    totalSpeechSeconds: 0,
    languageUsage: {},
  },
};

export class VaaniDatabase {
  private data: DatabaseSchema;
  private isWriting: boolean = false;
  private writeQueue: Array<() => void> = [];

  constructor() {
    this.ensureDataDirectory();
    this.data = this.load();
  }

  private ensureDataDirectory(): void {
    if (!fs.existsSync(DATA_DIR)) {
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      } catch (err) {
        console.error('[Database] Failed to create data directory:', err);
      }
    }
  }

  private load(): DatabaseSchema {
    this.ensureDataDirectory();

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        console.log(`[Database] Loaded database from disk (${parsed.sessions?.length || 0} sessions, ${parsed.memories?.length || 0} memories)`);
        return {
          ...DEFAULT_DATABASE,
          ...parsed,
          metadata: {
            ...DEFAULT_DATABASE.metadata,
            ...parsed.metadata,
          },
          analytics: {
            ...DEFAULT_DATABASE.analytics,
            ...(parsed.analytics || {}),
          },
        };
      } catch (err) {
        console.error('[Database] Corrupt database file encountered, attempting backup restore:', err);
        if (fs.existsSync(DB_BACKUP_FILE)) {
          try {
            const rawBak = fs.readFileSync(DB_BACKUP_FILE, 'utf-8');
            return JSON.parse(rawBak);
          } catch (bakErr) {
            console.error('[Database] Backup restore failed:', bakErr);
          }
        }
      }
    }

    console.log('[Database] Initializing fresh database on disk:', DB_FILE);
    const initial = JSON.parse(JSON.stringify(DEFAULT_DATABASE));
    this.saveImmediate(initial);
    return initial;
  }

  private saveImmediate(dataToSave: DatabaseSchema): void {
    try {
      this.ensureDataDirectory();
      dataToSave.metadata.lastSavedAt = new Date().toISOString();
      dataToSave.metadata.totalWrites = (dataToSave.metadata.totalWrites || 0) + 1;

      const payload = JSON.stringify(dataToSave, null, 2);

      // Atomic write: write to temp file then rename to guarantee zero corruption
      fs.writeFileSync(DB_TEMP_FILE, payload, 'utf-8');
      fs.renameSync(DB_TEMP_FILE, DB_FILE);

      // Keep backup copy periodically
      if (dataToSave.metadata.totalWrites % 10 === 0) {
        fs.copyFileSync(DB_FILE, DB_BACKUP_FILE);
      }
    } catch (err) {
      console.error('[Database] Error saving database atomically:', err);
    }
  }

  private persist(): Promise<void> {
    return new Promise((resolve) => {
      this.writeQueue.push(() => {
        this.saveImmediate(this.data);
        resolve();
      });
      this.processQueue();
    });
  }

  private processQueue(): void {
    if (this.isWriting || this.writeQueue.length === 0) return;
    this.isWriting = true;
    const task = this.writeQueue.shift();
    if (task) {
      task();
    }
    this.isWriting = false;
    if (this.writeQueue.length > 0) {
      setImmediate(() => this.processQueue());
    }
  }

  // ==========================================
  // SESSIONS / CONVERSATIONS CRUD
  // ==========================================
  public getSessions(options?: { limit?: number; search?: string }): ConversationSession[] {
    let list = [...this.data.sessions];
    if (options?.search) {
      const q = options.search.toLowerCase();
      list = list.filter(s =>
        s.title.toLowerCase().includes(q) ||
        s.messages.some(m => m.text.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
    if (options?.limit) {
      list = list.slice(0, options.limit);
    }
    return list;
  }

  public getSessionById(id: string): ConversationSession | undefined {
    return this.data.sessions.find(s => s.id === id);
  }

  public async saveSession(session: ConversationSession): Promise<ConversationSession> {
    const existingIndex = this.data.sessions.findIndex(s => s.id === session.id);
    if (existingIndex >= 0) {
      this.data.sessions[existingIndex] = session;
    } else {
      this.data.sessions.unshift(session);
      this.data.analytics.totalConversations = (this.data.analytics.totalConversations || 0) + 1;
    }

    this.data.analytics.totalTurns = (this.data.analytics.totalTurns || 0) + session.messages.length;
    this.data.analytics.totalSpeechSeconds = (this.data.analytics.totalSpeechSeconds || 0) + (session.durationSeconds || 10);

    const lang = session.language || 'auto';
    this.data.analytics.languageUsage[lang] = (this.data.analytics.languageUsage[lang] || 0) + 1;

    await this.persist();

    // Async sync to Supabase if configured
    saveSessionToSupabase(session).catch(err => {
      console.warn('[Database] Async Supabase session sync note:', err);
    });

    return session;
  }

  public async deleteSession(id: string): Promise<boolean> {
    const initialLen = this.data.sessions.length;
    this.data.sessions = this.data.sessions.filter(s => s.id !== id);
    const deleted = this.data.sessions.length < initialLen;
    if (deleted) {
      await this.persist();
      deleteSessionFromSupabase(id).catch(() => {});
    }
    return deleted;
  }

  public async clearAllSessions(): Promise<void> {
    this.data.sessions = [];
    await this.persist();
  }

  // ==========================================
  // MEMORIES CRUD
  // ==========================================
  public getMemories(category?: string): MemoryItem[] {
    let list = [...this.data.memories];
    if (category && category !== 'all') {
      list = list.filter(m => m.category === category);
    }
    return list;
  }

  public async addMemory(content: string, category: MemoryItem['category'] = 'fact'): Promise<MemoryItem> {
    const newMemory: MemoryItem = {
      id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      content: content.trim(),
      category,
      createdAt: new Date().toISOString(),
    };
    this.data.memories.unshift(newMemory);
    await this.persist();
    saveMemoryToSupabase(newMemory).catch(() => {});
    return newMemory;
  }

  public async updateMemory(id: string, content: string, category?: MemoryItem['category']): Promise<MemoryItem | null> {
    const item = this.data.memories.find(m => m.id === id);
    if (!item) return null;
    item.content = content.trim();
    if (category) item.category = category;
    item.updatedAt = new Date().toISOString();
    await this.persist();
    saveMemoryToSupabase(item).catch(() => {});
    return item;
  }

  public async deleteMemory(id: string): Promise<boolean> {
    const initialLen = this.data.memories.length;
    this.data.memories = this.data.memories.filter(m => m.id !== id);
    const deleted = this.data.memories.length < initialLen;
    if (deleted) {
      await this.persist();
      deleteMemoryFromSupabase(id).catch(() => {});
    }
    return deleted;
  }

  public async clearAllMemories(): Promise<void> {
    this.data.memories = [];
    await this.persist();
  }

  // ==========================================
  // SETTINGS
  // ==========================================
  public getSettings(): Partial<UserSettings> {
    return { ...this.data.settings };
  }

  public async saveSettings(newSettings: Partial<UserSettings>): Promise<Partial<UserSettings>> {
    this.data.settings = {
      ...this.data.settings,
      ...newSettings,
    };
    await this.persist();
    return this.data.settings;
  }

  // ==========================================
  // FEEDBACKS
  // ==========================================
  public getFeedbacks(): UserFeedback[] {
    return [...this.data.feedbacks];
  }

  public async addFeedback(feedback: Omit<UserFeedback, 'id' | 'submittedAt'>): Promise<UserFeedback> {
    const newFb: UserFeedback = {
      id: `fb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      rating: feedback.rating || 5,
      category: feedback.category || 'general',
      comments: feedback.comments || '',
      userName: feedback.userName || 'Anonymous Sovereign User',
      submittedAt: new Date().toISOString(),
    };
    this.data.feedbacks.unshift(newFb);
    await this.persist();
    saveFeedbackToSupabase(newFb).catch(() => {});
    return newFb;
  }

  // ==========================================
  // KNOWLEDGE BASE
  // ==========================================
  public getKnowledgeEntries(): CustomKnowledgeEntry[] {
    return [...this.data.knowledge];
  }

  public async addKnowledgeEntry(entry: Omit<CustomKnowledgeEntry, 'id' | 'createdAt'>): Promise<CustomKnowledgeEntry> {
    const newEntry: CustomKnowledgeEntry = {
      id: `k_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: entry.title,
      keywords: entry.keywords,
      summary: entry.summary,
      category: entry.category,
      language: entry.language || 'en',
      createdAt: new Date().toISOString(),
    };
    this.data.knowledge.unshift(newEntry);
    await this.persist();
    return newEntry;
  }

  // ==========================================
  // STATS & BACKUP
  // ==========================================
  public getStats() {
    let fileSize = 0;
    try {
      if (fs.existsSync(DB_FILE)) {
        fileSize = fs.statSync(DB_FILE).size;
      }
    } catch {}

    return {
      status: 'online',
      filePath: DB_FILE,
      fileSizeBytes: fileSize,
      fileSizeFormatted: `${(fileSize / 1024).toFixed(1)} KB`,
      supabase: {
        isConfigured: isSupabaseConfigured(),
      },
      counts: {
        sessions: this.data.sessions.length,
        memories: this.data.memories.length,
        feedbacks: this.data.feedbacks.length,
        knowledge: this.data.knowledge.length,
      },
      analytics: this.data.analytics,
      metadata: this.data.metadata,
    };
  }

  public exportDatabase(): string {
    return JSON.stringify(this.data, null, 2);
  }

  public async importDatabase(jsonString: string): Promise<boolean> {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed.sessions || !parsed.memories) {
        throw new Error('Invalid database backup format');
      }
      this.data = {
        ...DEFAULT_DATABASE,
        ...parsed,
        metadata: {
          ...parsed.metadata,
          lastSavedAt: new Date().toISOString(),
        }
      };
      await this.persist();
      return true;
    } catch (err) {
      console.error('[Database] Import failed:', err);
      return false;
    }
  }
}

export const db = new VaaniDatabase();
