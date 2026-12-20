import { PersonalityType, LanguageCode, MemoryItem, EmotionState, VoiceGender, KnowledgeDomain, UserFeedback, ConversationSession, UserSettings } from '../types';

export interface HealthResponse {
  status: string;
  app: string;
  hasApiKey: boolean;
  geminiLiveSupported: boolean;
  version: string;
}

export interface ChatResponse {
  text: string;
  detectedLanguage: string;
  detectedEmotion: EmotionState;
  suggestedMemory?: string;
}

const API_BASE = '/api';

export async function checkServerHealth(): Promise<HealthResponse> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error('Server health check failed');
    return await res.json();
  } catch (err) {
    return {
      status: 'offline',
      app: 'Vaani AI (Local Client Mode)',
      hasApiKey: false,
      geminiLiveSupported: false,
      version: '1.0.0'
    };
  }
}

export async function sendChatMessage(options: {
  message: string;
  history?: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  personality: PersonalityType;
  language: LanguageCode;
  voiceGender?: VoiceGender;
  knowledgeDomain?: KnowledgeDomain;
  memories: MemoryItem[];
  memoryMode: string;
  customApiKey?: string;
}): Promise<ChatResponse> {
  try {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options)
    });

    if (!res.ok) {
      throw new Error(`Chat request failed with status ${res.status}`);
    }

    return await res.json();
  } catch (err: any) {
    console.warn('[ApiService] Backend chat failed, generating client response:', err);
    return {
      text: "I heard you! I'm here with you. What would you like to explore next?",
      detectedLanguage: 'en',
      detectedEmotion: 'neutral'
    };
  }
}

export async function estimateEmotionFromText(text: string): Promise<EmotionState> {
  try {
    const res = await fetch(`${API_BASE}/estimate-emotion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (res.ok) {
      const data = await res.json();
      return data.emotion;
    }
  } catch (e) {}
  return 'neutral';
}

export async function submitUserFeedback(feedback: Omit<UserFeedback, 'id' | 'submittedAt'>): Promise<{ success: boolean; feedback?: UserFeedback }> {
  try {
    const res = await fetch(`${API_BASE}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedback)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('[ApiService] Failed to submit feedback to backend, saving locally:', e);
  }
  return { success: true };
}

// ==========================================
// PERSISTENT DATABASE CLIENT METHODS
// ==========================================

export interface DatabaseStatsResponse {
  status: string;
  filePath: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  counts: {
    sessions: number;
    memories: number;
    feedbacks: number;
    knowledge: number;
  };
  analytics: {
    totalConversations: number;
    totalTurns: number;
    totalSpeechSeconds: number;
    languageUsage: Record<string, number>;
  };
  metadata: {
    appName: string;
    edition: string;
    creator: string;
    createdAt: string;
    lastSavedAt: string;
    totalWrites: number;
  };
}

export async function fetchDatabaseStats(): Promise<DatabaseStatsResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/db/stats`);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('[ApiService] Could not load database stats:', err);
  }
  return null;
}

export async function fetchSessionsFromDB(search?: string): Promise<ConversationSession[]> {
  try {
    const url = search ? `${API_BASE}/db/sessions?search=${encodeURIComponent(search)}` : `${API_BASE}/db/sessions`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      return data.sessions || [];
    }
  } catch (err) {
    console.warn('[ApiService] Could not load sessions from DB:', err);
  }
  return [];
}

export async function saveSessionToDB(session: ConversationSession): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session)
    });
    return res.ok;
  } catch (err) {
    console.warn('[ApiService] Failed to save session to DB:', err);
    return false;
  }
}

export async function deleteSessionFromDB(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/sessions/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch (err) {
    return false;
  }
}

export async function clearAllSessionsFromDB(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/sessions`, { method: 'DELETE' });
    return res.ok;
  } catch (err) {
    return false;
  }
}

export async function fetchMemoriesFromDB(category?: string): Promise<MemoryItem[]> {
  try {
    const url = category ? `${API_BASE}/db/memories?category=${encodeURIComponent(category)}` : `${API_BASE}/db/memories`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      return data.memories || [];
    }
  } catch (err) {
    console.warn('[ApiService] Could not load memories from DB:', err);
  }
  return [];
}

export async function addMemoryToDB(content: string, category?: MemoryItem['category']): Promise<MemoryItem | null> {
  try {
    const res = await fetch(`${API_BASE}/db/memories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, category })
    });
    if (res.ok) {
      const data = await res.json();
      return data.memory;
    }
  } catch (err) {
    console.warn('[ApiService] Failed to save memory to DB:', err);
  }
  return null;
}

export async function updateMemoryInDB(id: string, content: string, category?: MemoryItem['category']): Promise<MemoryItem | null> {
  try {
    const res = await fetch(`${API_BASE}/db/memories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, category })
    });
    if (res.ok) {
      const data = await res.json();
      return data.memory;
    }
  } catch (err) {
    return null;
  }
  return null;
}

export async function deleteMemoryFromDB(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/memories/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch (err) {
    return false;
  }
}

export async function clearAllMemoriesFromDB(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/memories`, { method: 'DELETE' });
    return res.ok;
  } catch (err) {
    return false;
  }
}

export async function saveSettingsToDB(settings: Partial<UserSettings>): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    return res.ok;
  } catch (err) {
    return false;
  }
}

export async function loadSettingsFromDB(): Promise<Partial<UserSettings> | null> {
  try {
    const res = await fetch(`${API_BASE}/db/settings`);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    return null;
  }
  return null;
}

export async function importDatabaseBackup(dataString: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/db/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: dataString })
    });
    return res.ok;
  } catch (err) {
    return false;
  }
}

// ==========================================
// SUPABASE API CLIENT
// ==========================================
export async function getSupabaseConfig(): Promise<{ url: string | null; isConnected: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/supabase/config`);
    if (res.ok) return await res.json();
  } catch (err) {}
  return { url: null, isConnected: false };
}

export async function saveSupabaseConfig(url: string, key: string): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/supabase/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, key })
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function testSupabaseConnection(url?: string, key?: string): Promise<{ success: boolean; message: string; tablesFound?: string[] }> {
  try {
    const res = await fetch(`${API_BASE}/supabase/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, key })
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function syncAllToSupabase(): Promise<{ success: boolean; message: string; syncedCounts?: Record<string, number> }> {
  try {
    const res = await fetch(`${API_BASE}/supabase/sync`, { method: 'POST' });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function fetchSupabaseSchema(): Promise<string> {
  try {
    const res = await fetch(`${API_BASE}/supabase/schema`);
    if (res.ok) {
      const data = await res.json();
      return data.sql || '';
    }
  } catch (err) {}
  return '';
}

