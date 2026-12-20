import React, { useState } from 'react';
import { History, Trash2, Calendar, Clock, MessageSquare, Globe, ArrowRight, X, Edit3, Check } from 'lucide-react';
import { ConversationSession } from '../../types';

interface HistoryViewProps {
  sessions: ConversationSession[];
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  onClearAllHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  onDeleteSession,
  onRenameSession,
  onClearAllHistory,
}) => {
  const [selectedSession, setSelectedSession] = useState<ConversationSession | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const handleStartRename = (session: ConversationSession) => {
    setEditingId(session.id);
    setEditTitle(session.title);
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      onRenameSession(id, editTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="min-h-[calc(100vh-65px)] px-4 sm:px-6 py-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <History className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Conversation History</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Review past voice dialogues and transcripts.
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            onClick={onClearAllHistory}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* List */}
      <div className="mt-8 space-y-3">
        {sessions.length === 0 ? (
          <div className="p-12 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-center">
            <History className="w-8 h-8 text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-300">No conversations recorded yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Start talking with Vaani. Completed conversations will appear here.
            </p>
          </div>
        ) : (
          sessions.map((sess) => (
            <div
              key={sess.id}
              className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
            >
              <div className="flex-1">
                {editingId === sess.id ? (
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="bg-slate-950 text-sm text-slate-100 px-3 py-1.5 rounded-lg border border-teal-500 focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveRename(sess.id)}
                      className="p-1.5 bg-teal-500 text-slate-950 rounded-lg hover:bg-teal-400"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-slate-200 text-base">{sess.title}</h2>
                    <button
                      onClick={() => handleStartRename(sess)}
                      className="p-1 text-slate-500 hover:text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    {new Date(sess.startedAt).toLocaleDateString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    {Math.max(1, Math.round(sess.durationSeconds / 60))} min
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                    {sess.messageCount} messages
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-teal-300 text-[10px] uppercase font-semibold">
                    {sess.language}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedSession(sess)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <span>View Transcript</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDeleteSession(sess.id)}
                  className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-xl transition-colors"
                  title="Delete Session"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Transcript Detail Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base text-white">{selectedSession.title}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {new Date(selectedSession.startedAt).toLocaleString()} • {selectedSession.messages.length} turns
                </p>
              </div>
              <button
                onClick={() => setSelectedSession(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {selectedSession.messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-slate-500 mb-1 px-1 font-medium">
                    {m.sender === 'user' ? 'You' : 'Vaani'}
                  </span>
                  <div
                    className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-teal-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-200 border border-slate-700/80 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
