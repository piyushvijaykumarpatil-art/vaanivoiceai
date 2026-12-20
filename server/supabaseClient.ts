import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ConversationSession, MemoryItem, UserFeedback, UserSettings } from '../src/types/index.js';

let supabaseInstance: SupabaseClient | null = null;
let currentSupabaseUrl: string | null = process.env.SUPABASE_URL || 'https://zjqkcyrsqkzkvztgrcnx.supabase.co';
let currentSupabaseKey: string | null = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || null;

export function initSupabase(url?: string, key?: string): SupabaseClient | null {
  const targetUrl = url || currentSupabaseUrl;
  const targetKey = key || currentSupabaseKey;

  if (!targetUrl || !targetKey) {
    supabaseInstance = null;
    return null;
  }

  try {
    supabaseInstance = createClient(targetUrl, targetKey, {
      auth: { persistSession: false },
    });
    currentSupabaseUrl = targetUrl;
    currentSupabaseKey = targetKey;
    console.log('[Supabase] Initialized client for:', targetUrl);
    return supabaseInstance;
  } catch (err) {
    console.error('[Supabase] Initialization error:', err);
    supabaseInstance = null;
    return null;
  }
}

// Auto-initialize if env vars are present
if (currentSupabaseUrl && currentSupabaseKey) {
  initSupabase(currentSupabaseUrl, currentSupabaseKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  return supabaseInstance;
}

export function isSupabaseConfigured(): boolean {
  return supabaseInstance !== null;
}

export function getSupabaseConfig(): { url: string | null; isConnected: boolean } {
  return {
    url: currentSupabaseUrl,
    isConnected: supabaseInstance !== null,
  };
}

// Test Connection
export async function testSupabaseConnection(url?: string, key?: string): Promise<{ success: boolean; message: string; tablesFound?: string[] }> {
  const client = (url && key) ? createClient(url, key, { auth: { persistSession: false } }) : supabaseInstance;

  if (!client) {
    return { success: false, message: 'Supabase credentials not configured' };
  }

  try {
    // Try to query sessions or settings
    const { data, error } = await client.from('sessions').select('id').limit(1);

    if (error) {
      // If table does not exist, let user know schema is needed
      if (error.code === '42P01' || error.message.includes('does not exist') || error.message.includes('relation "public.sessions"')) {
        return {
          success: true,
          message: 'Supabase connected! Note: Tables need to be created using the provided SQL script.',
          tablesFound: [],
        };
      }
      return { success: false, message: `Supabase error: ${error.message} (${error.code})` };
    }

    return {
      success: true,
      message: 'Supabase connected successfully! Database tables are ready.',
      tablesFound: ['sessions'],
    };
  } catch (err: any) {
    return { success: false, message: `Connection failed: ${err.message}` };
  }
}

// Save Session to Supabase
export async function saveSessionToSupabase(session: ConversationSession): Promise<boolean> {
  if (!supabaseInstance) return false;

  try {
    const { error } = await supabaseInstance.from('sessions').upsert({
      id: session.id,
      title: session.title,
      started_at: session.startedAt,
      ended_at: session.endedAt || null,
      duration_seconds: session.durationSeconds || 0,
      language: session.language || 'en',
      personality: session.personality || 'friendly',
      messages: session.messages || [],
      message_count: session.messageCount || session.messages?.length || 0,
    });

    if (error) {
      console.warn('[Supabase] Failed to save session:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[Supabase] Save session error:', err);
    return false;
  }
}

// Fetch Sessions from Supabase
export async function getSessionsFromSupabase(limit = 100): Promise<ConversationSession[] | null> {
  if (!supabaseInstance) return null;

  try {
    const { data, error } = await supabaseInstance
      .from('sessions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) return null;

    return data.map((row: any) => ({
      id: row.id,
      title: row.title,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      durationSeconds: row.duration_seconds,
      language: row.language,
      personality: row.personality,
      messages: Array.isArray(row.messages) ? row.messages : [],
      messageCount: row.message_count,
    }));
  } catch (err) {
    console.warn('[Supabase] Get sessions error:', err);
    return null;
  }
}

// Delete Session
export async function deleteSessionFromSupabase(id: string): Promise<boolean> {
  if (!supabaseInstance) return false;
  try {
    const { error } = await supabaseInstance.from('sessions').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

// Save Memory to Supabase
export async function saveMemoryToSupabase(memory: MemoryItem): Promise<boolean> {
  if (!supabaseInstance) return false;
  try {
    const { error } = await supabaseInstance.from('memories').upsert({
      id: memory.id,
      content: memory.content,
      category: memory.category || 'preference',
      created_at: memory.createdAt,
      updated_at: memory.updatedAt || memory.createdAt,
    });
    return !error;
  } catch {
    return false;
  }
}

// Fetch Memories from Supabase
export async function getMemoriesFromSupabase(): Promise<MemoryItem[] | null> {
  if (!supabaseInstance) return null;
  try {
    const { data, error } = await supabaseInstance.from('memories').select('*').order('created_at', { ascending: false });
    if (error || !data) return null;
    return data.map((row: any) => ({
      id: row.id,
      content: row.content,
      category: row.category,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  } catch {
    return null;
  }
}

// Delete Memory
export async function deleteMemoryFromSupabase(id: string): Promise<boolean> {
  if (!supabaseInstance) return false;
  try {
    const { error } = await supabaseInstance.from('memories').delete().eq('id', id);
    return !error;
  } catch {
    return false;
  }
}

// Save Feedback
export async function saveFeedbackToSupabase(feedback: UserFeedback): Promise<boolean> {
  if (!supabaseInstance) return false;
  try {
    const { error } = await supabaseInstance.from('feedbacks').upsert({
      id: feedback.id,
      rating: feedback.rating,
      category: feedback.category,
      comments: feedback.comments,
      user_name: feedback.userName,
      created_at: feedback.submittedAt,
    });
    return !error;
  } catch {
    return false;
  }
}

// Full Sync Local Data to Supabase
export async function syncAllToSupabase(data: {
  sessions?: ConversationSession[];
  memories?: MemoryItem[];
  feedbacks?: UserFeedback[];
  settings?: Partial<UserSettings>;
}): Promise<{ success: boolean; message: string; syncedCounts: Record<string, number> }> {
  if (!supabaseInstance) {
    return { success: false, message: 'Supabase client not connected', syncedCounts: {} };
  }

  const counts: Record<string, number> = { sessions: 0, memories: 0, feedbacks: 0, settings: 0 };

  try {
    // 1. Sync Sessions
    if (data.sessions && data.sessions.length > 0) {
      const payload = data.sessions.map(s => ({
        id: s.id,
        title: s.title,
        started_at: s.startedAt,
        ended_at: s.endedAt || null,
        duration_seconds: s.durationSeconds || 0,
        language: s.language || 'en',
        personality: s.personality || 'friendly',
        messages: s.messages || [],
        message_count: s.messageCount || s.messages?.length || 0,
      }));
      const { error } = await supabaseInstance.from('sessions').upsert(payload);
      if (!error) counts.sessions = payload.length;
    }

    // 2. Sync Memories
    if (data.memories && data.memories.length > 0) {
      const payload = data.memories.map(m => ({
        id: m.id,
        content: m.content,
        category: m.category || 'preference',
        created_at: m.createdAt,
        updated_at: m.updatedAt || m.createdAt,
      }));
      const { error } = await supabaseInstance.from('memories').upsert(payload);
      if (!error) counts.memories = payload.length;
    }

    // 3. Sync Feedbacks
    if (data.feedbacks && data.feedbacks.length > 0) {
      const payload = data.feedbacks.map(f => ({
        id: f.id,
        rating: f.rating,
        category: f.category,
        comments: f.comments,
        user_name: f.userName,
        created_at: f.submittedAt,
      }));
      const { error } = await supabaseInstance.from('feedbacks').upsert(payload);
      if (!error) counts.feedbacks = payload.length;
    }

    // 4. Sync Settings
    if (data.settings) {
      const { error } = await supabaseInstance.from('settings').upsert({
        id: 'default_user',
        config: data.settings,
        updated_at: new Date().toISOString(),
      });
      if (!error) counts.settings = 1;
    }

    return {
      success: true,
      message: `Successfully synchronized data with Supabase! (${counts.sessions} sessions, ${counts.memories} memories, ${counts.feedbacks} feedbacks)`,
      syncedCounts: counts,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Sync failed: ${err.message}`,
      syncedCounts: counts,
    };
  }
}
