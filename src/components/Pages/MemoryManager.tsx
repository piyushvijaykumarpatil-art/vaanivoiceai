import React, { useState } from 'react';
import { Brain, Shield, Trash2, Plus, Edit2, Check, X, AlertTriangle, Sparkles } from 'lucide-react';
import { MemoryItem, MemoryMode } from '../../types';

interface MemoryManagerProps {
  memoryMode: MemoryMode;
  memories: MemoryItem[];
  onSetMemoryMode: (mode: MemoryMode) => void;
  onAddMemory: (content: string) => void;
  onUpdateMemory: (id: string, content: string) => void;
  onDeleteMemory: (id: string) => void;
  onDeleteAllMemories: () => void;
  onForgetEverything: () => void;
  onForgetConversation: () => void;
}

export const MemoryManager: React.FC<MemoryManagerProps> = ({
  memoryMode,
  memories,
  onSetMemoryMode,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onDeleteAllMemories,
  onForgetEverything,
  onForgetConversation,
}) => {
  const [newMemoryText, setNewMemoryText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [showConfirmForgetAll, setShowConfirmForgetAll] = useState(false);

  const handleSaveNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryText.trim()) return;
    onAddMemory(newMemoryText);
    setNewMemoryText('');
    setIsAdding(false);
  };

  const handleStartEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditingText(item.content);
  };

  const handleSaveEdit = (id: string) => {
    if (editingText.trim()) {
      onUpdateMemory(id, editingText);
    }
    setEditingId(null);
    setEditingText('');
  };

  return (
    <div className="min-h-[calc(100vh-65px)] px-4 sm:px-6 py-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-purple-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Memory Manager</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Control what Vaani remembers. Your privacy and data remain 100% in your hands.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={onForgetConversation}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
          >
            Forget This Conversation
          </button>
          <button
            onClick={() => setShowConfirmForgetAll(true)}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Forget Everything</span>
          </button>
        </div>
      </div>

      {/* Memory Mode Selection */}
      <div className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Memory Mode</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* No Memory */}
          <button
            onClick={() => onSetMemoryMode('no-memory')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              memoryMode === 'no-memory'
                ? 'bg-purple-500/15 border-purple-500/50 shadow-lg shadow-purple-500/10'
                : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm text-slate-200">No Memory</span>
              <Shield className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Conversation disappears completely the moment your session ends. Zero retention.
            </p>
          </button>

          {/* Session Memory */}
          <button
            onClick={() => onSetMemoryMode('session')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              memoryMode === 'session'
                ? 'bg-purple-500/15 border-purple-500/50 shadow-lg shadow-purple-500/10'
                : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm text-slate-200">Session Memory</span>
              <Sparkles className="w-4 h-4 text-teal-400" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Maintains context while you are actively talking, then forgets once you leave.
            </p>
          </button>

          {/* Long-Term Memory */}
          <button
            onClick={() => onSetMemoryMode('long-term')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              memoryMode === 'long-term'
                ? 'bg-purple-500/15 border-purple-500/50 shadow-lg shadow-purple-500/10'
                : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm text-slate-200">Long-Term Memory</span>
              <Brain className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Remembers specific preferences and details you approve, across multiple sessions.
            </p>
          </button>
        </div>
      </div>

      {/* Saved Memories Section */}
      <div className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Saved Memories</h2>
            <span className="px-2 py-0.5 text-xs bg-slate-800 text-slate-400 rounded-full border border-slate-700">
              {memories.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {memories.length > 0 && (
              <button
                onClick={onDeleteAllMemories}
                className="text-xs text-slate-400 hover:text-rose-400 transition-colors"
              >
                Delete All
              </button>
            )}
            <button
              onClick={() => setIsAdding(true)}
              className="px-3 py-1.5 rounded-xl bg-teal-500 text-slate-950 text-xs font-semibold hover:bg-teal-400 flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Memory</span>
            </button>
          </div>
        </div>

        {/* Add Memory Form */}
        {isAdding && (
          <form onSubmit={handleSaveNew} className="mb-4 p-4 rounded-2xl bg-slate-900/90 border border-teal-500/40 animate-fade-in">
            <label className="block text-xs font-medium text-slate-300 mb-2">
              What would you like Vaani to remember?
            </label>
            <textarea
              value={newMemoryText}
              onChange={(e) => setNewMemoryText(e.target.value)}
              placeholder="e.g., I love cricket, prefer short morning summaries, work in product design..."
              className="w-full bg-slate-950 text-sm text-slate-100 p-3 rounded-xl border border-slate-800 focus:outline-none focus:border-teal-400 h-20 resize-none"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-3">
              <button
                type="button"
                onClick={() => { setIsAdding(false); setNewMemoryText(''); }}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newMemoryText.trim()}
                className="px-4 py-1.5 rounded-lg bg-teal-500 text-slate-950 text-xs font-semibold hover:bg-teal-400 disabled:opacity-40"
              >
                Save Memory
              </button>
            </div>
          </form>
        )}

        {/* Memories List */}
        {memoryMode === 'no-memory' ? (
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-center">
            <Shield className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-300">Memory is turned off</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Switch to "Long-Term Memory" above if you'd like Vaani to recall your topics, names, and preferences.
            </p>
          </div>
        ) : memories.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-center">
            <Brain className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-300">No memories saved yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Tell Vaani "Remember that I like..." during voice conversation, or click "Add Memory" above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {memories.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex items-start justify-between gap-4 group hover:border-slate-700 transition-colors"
              >
                {editingId === item.id ? (
                  <div className="flex-1">
                    <input
                      type="text"
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="w-full bg-slate-950 text-sm text-slate-100 p-2.5 rounded-lg border border-teal-500 focus:outline-none"
                      autoFocus
                    />
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => handleSaveEdit(item.id)}
                        className="px-3 py-1 rounded bg-teal-500 text-slate-950 text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 rounded bg-slate-800 text-slate-300 text-xs flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex-1">
                      <p className="text-sm text-slate-200 leading-relaxed font-medium">{item.content}</p>
                      <span className="text-[10px] text-slate-500 mt-1 inline-block">
                        Saved on {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleStartEdit(item)}
                        title="Edit Memory"
                        className="p-1.5 text-slate-400 hover:text-teal-300 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteMemory(item.id)}
                        title="Delete Memory"
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Modal for Forget Everything */}
      {showConfirmForgetAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-rose-500/40 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white">Forget Everything?</h2>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              This action will permanently delete all saved memories, conversation history logs, and user preferences. This cannot be undone.
            </p>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowConfirmForgetAll(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onForgetEverything();
                  setShowConfirmForgetAll(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/30"
              >
                Yes, Forget Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
