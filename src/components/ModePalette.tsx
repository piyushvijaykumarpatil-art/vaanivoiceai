import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Command,
  Database,
  EyeOff,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  VAANI_MODES,
  type ModeCollection,
  type VaaniModeDefinition,
} from '../config/modes';
import type { TranscriptMessage } from '../types';

interface ModePaletteProps {
  isOpen: boolean;
  onClose: () => void;
  activeModeId: string | null;
  onSelectMode: (mode: VaaniModeDefinition | null) => void;
  ghostMode: boolean;
  onToggleGhostMode: () => void;
  messages: TranscriptMessage[];
  onClearMemory?: () => void;
}

const COLLECTIONS: Array<ModeCollection | 'All'> = [
  'All',
  'Study & Exam',
  'Life & Camera Co-Pilot',
  'Voice & Social',
  'Personal OS & Builder',
  'Power Tools',
];

export const ModePalette: React.FC<ModePaletteProps> = ({
  isOpen,
  onClose,
  activeModeId,
  onSelectMode,
  ghostMode,
  onToggleGhostMode,
  messages,
  onClearMemory,
}) => {
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState<ModeCollection | 'All'>('All');
  const [tab, setTab] = useState<'modes' | 'memory'>('modes');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const filteredModes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VAANI_MODES.filter((m) => {
      if (collection !== 'All' && m.collection !== collection) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.collection.toLowerCase().includes(q)
      );
    });
  }, [query, collection]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
        style={{
          background: 'var(--surface-solid)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between gap-2 px-4 py-3 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <Command className="w-4 h-4" style={{ color: 'var(--text-accent)' }} />
            <span className="text-sm font-semibold">Command Palette</span>
            <div className="flex items-center gap-1 ml-2">
              <button
                type="button"
                onClick={() => setTab('modes')}
                className="px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors"
                style={{
                  background: tab === 'modes' ? 'var(--btn-bg)' : 'transparent',
                  color: tab === 'modes' ? 'var(--btn-text)' : 'var(--text-muted)',
                }}
              >
                Modes ({VAANI_MODES.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('memory')}
                className="px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors"
                style={{
                  background: tab === 'memory' ? 'var(--btn-bg)' : 'transparent',
                  color: tab === 'memory' ? 'var(--btn-text)' : 'var(--text-muted)',
                }}
              >
                Memory & Privacy
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'modes' ? (
          <>
            {/* Search input */}
            <div
              className="flex items-center gap-2 px-4 py-2.5 border-b"
              style={{ borderColor: 'var(--border)' }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 44 specialized modes (e.g., Audio Drill, Scam Scanner, Brain Dump)..."
                className="flex-1 bg-transparent text-sm focus:outline-none placeholder:opacity-50"
                style={{ color: 'var(--text-primary)' }}
              />
              {activeModeId && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectMode(null);
                    onClose();
                  }}
                  className="text-xs px-2.5 py-1 rounded-full border cursor-pointer"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  Reset Mode
                </button>
              )}
            </div>

            {/* Collection Filter */}
            <div
              className="flex items-center gap-1.5 px-4 py-2 overflow-x-auto border-b"
              style={{ borderColor: 'var(--border)' }}
            >
              {COLLECTIONS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setCollection(col)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border cursor-pointer transition-colors"
                  style={
                    collection === col
                      ? {
                          background: 'var(--btn-bg)',
                          color: 'var(--btn-text)',
                          borderColor: 'var(--btn-bg)',
                        }
                      : {
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          borderColor: 'var(--border)',
                        }
                  }
                >
                  {col}
                </button>
              ))}
            </div>

            {/* Mode List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {filteredModes.length === 0 ? (
                <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                  No matching modes found.
                </div>
              ) : (
                filteredModes.map((mode) => {
                  const isSelected = activeModeId === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        if (mode.id === 'ghost-session') {
                          onToggleGhostMode();
                        } else {
                          onSelectMode(mode);
                        }
                        onClose();
                      }}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl border transition-all flex items-start justify-between gap-3 cursor-pointer hover:opacity-90"
                      style={{
                        background: isSelected ? 'var(--surface)' : 'transparent',
                        borderColor: isSelected ? 'var(--text-accent)' : 'var(--border)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-accent)' }} />
                          <span className="text-sm font-medium">{mode.title}</span>
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full border"
                            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                          >
                            {mode.collection}
                          </span>
                        </div>
                        <p className="text-xs mt-1 line-clamp-1" style={{ color: 'var(--text-muted)' }}>
                          {mode.description}
                        </p>
                      </div>
                      {isSelected && (
                        <span
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                          style={{ background: 'var(--btn-bg)', color: 'var(--btn-text)' }}
                        >
                          Active
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Ghost Session Card */}
            <div
              className="p-4 rounded-xl border flex items-center justify-between gap-4"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            >
              <div className="flex items-start gap-3">
                <EyeOff className="w-5 h-5 mt-0.5 shrink-0" style={{ color: 'var(--text-accent)' }} />
                <div>
                  <div className="text-sm font-semibold">Ghost Session</div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Skip Supabase persistence for this session and keep conversation ephemeral.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleGhostMode}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border shrink-0"
                style={
                  ghostMode
                    ? { background: 'var(--btn-bg)', color: 'var(--btn-text)', borderColor: 'var(--btn-bg)' }
                    : { borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }
                }
              >
                {ghostMode ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Session Memory Inspector */}
            <div
              className="p-4 rounded-xl border space-y-3"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4" style={{ color: 'var(--text-accent)' }} />
                  <span className="text-sm font-semibold">Session Memory Inspector</span>
                </div>
                {onClearMemory && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearMemory}
                    className="inline-flex items-center gap-1 text-xs text-rose-400 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Session
                  </button>
                )}
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {messages.length} turns recorded in current session.{' '}
                {ghostMode
                  ? 'Ghost Session is active — messages are not written to Supabase.'
                  : 'Persisted to Supabase & local session storage when active.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
