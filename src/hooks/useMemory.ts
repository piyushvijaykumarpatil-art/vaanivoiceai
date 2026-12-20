import { useState, useEffect } from 'react';
import { MemoryItem, MemoryMode } from '../types';
import { fetchMemoriesFromDB, addMemoryToDB, updateMemoryInDB, deleteMemoryFromDB, clearAllMemoriesFromDB } from '../services/apiService';

const MEMORIES_STORAGE_KEY = 'vaani_long_term_memories';
const MEMORY_MODE_KEY = 'vaani_memory_mode';

export function useMemory() {
  const [memoryMode, setMemoryMode] = useState<MemoryMode>(() => {
    return (localStorage.getItem(MEMORY_MODE_KEY) as MemoryMode) || 'session';
  });

  const [memories, setMemories] = useState<MemoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(MEMORIES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Load from database on startup
  useEffect(() => {
    fetchMemoriesFromDB().then((dbMemories) => {
      if (dbMemories && dbMemories.length > 0) {
        setMemories(dbMemories);
        localStorage.setItem(MEMORIES_STORAGE_KEY, JSON.stringify(dbMemories));
      }
    });
  }, []);

  useEffect(() => {
    localStorage.setItem(MEMORY_MODE_KEY, memoryMode);
  }, [memoryMode]);

  useEffect(() => {
    if (memoryMode === 'long-term') {
      localStorage.setItem(MEMORIES_STORAGE_KEY, JSON.stringify(memories));
    }
  }, [memories, memoryMode]);

  const addMemory = async (content: string, category: MemoryItem['category'] = 'fact') => {
    if (memoryMode === 'no-memory') return;

    const tempMemory: MemoryItem = {
      id: `mem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      content: content.trim(),
      category,
      createdAt: new Date().toISOString(),
    };

    setMemories(prev => [tempMemory, ...prev]);

    // Persist to backend DB
    const saved = await addMemoryToDB(content, category);
    if (saved) {
      setMemories(prev => prev.map(m => m.id === tempMemory.id ? saved : m));
      return saved;
    }
    return tempMemory;
  };

  const updateMemory = async (id: string, content: string, category?: MemoryItem['category']) => {
    setMemories(prev =>
      prev.map(m =>
        m.id === id
          ? { ...m, content: content.trim(), category: category || m.category, updatedAt: new Date().toISOString() }
          : m
      )
    );
    await updateMemoryInDB(id, content, category);
  };

  const deleteMemory = async (id: string) => {
    setMemories(prev => prev.filter(m => m.id !== id));
    await deleteMemoryFromDB(id);
  };

  const deleteAllMemories = async () => {
    setMemories([]);
    localStorage.removeItem(MEMORIES_STORAGE_KEY);
    await clearAllMemoriesFromDB();
  };

  const forgetEverything = async () => {
    setMemories([]);
    localStorage.removeItem(MEMORIES_STORAGE_KEY);
    localStorage.removeItem('vaani_conversations');
    localStorage.removeItem('vaani_settings');
    await clearAllMemoriesFromDB();
  };

  return {
    memoryMode,
    setMemoryMode,
    memories: memoryMode === 'no-memory' ? [] : memories,
    addMemory,
    updateMemory,
    deleteMemory,
    deleteAllMemories,
    forgetEverything,
  };
}
