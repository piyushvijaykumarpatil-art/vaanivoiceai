import React, { useEffect, useRef } from 'react';
import { TranscriptMessage } from '../../types';
import { X, Copy, Trash2, Check, Sparkles, User, MessageSquare } from 'lucide-react';
import { RichMathText } from '../RichMathText';

interface TranscriptDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  transcript: TranscriptMessage[];
  onClear: () => void;
}

export const TranscriptDrawer: React.FC<TranscriptDrawerProps> = ({
  isOpen,
  onClose,
  transcript,
  onClear,
}) => {
  const [copied, setCopied] = React.useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  const handleCopy = () => {
    const text = transcript
      .map(
        m =>
          `[${new Date(m.timestamp).toLocaleTimeString()}] ${
            m.sender === 'user' ? 'You' : 'Vaani'
          }: ${m.text}`
      )
      .join('\n\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Conversation Transcript"
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-96 bg-[#0c101a]/95 backdrop-blur-xl border-l border-slate-800 shadow-2xl flex flex-col transition-all duration-300"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-teal-400" />
          <h2 className="text-sm font-semibold text-slate-100 uppercase tracking-wider">Live Transcript</h2>
          <span className="px-2 py-0.5 text-[10px] font-medium bg-teal-500/20 text-teal-300 rounded-full border border-teal-500/30">
            {transcript.length} turns
          </span>
        </div>

        <div className="flex items-center gap-2">
          {transcript.length > 0 && (
            <>
              <button
                onClick={handleCopy}
                title="Copy Transcript"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={onClear}
                title="Clear Transcript"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            onClick={onClose}
            title="Close Drawer"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {transcript.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
            <Sparkles className="w-8 h-8 text-teal-500/40 mb-3 animate-pulse" />
            <p className="text-sm font-medium text-slate-400">No conversation yet</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
              Tap the microphone and start speaking to see real-time subtitles here.
            </p>
          </div>
        ) : (
          transcript.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.sender === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1 px-1">
                {msg.sender === 'user' ? (
                  <>
                    <span className="text-[11px] text-slate-400 font-medium">You</span>
                    <User className="w-3 h-3 text-slate-400" />
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-teal-400" />
                    <span className="text-[11px] text-teal-400 font-medium">Vaani</span>
                    {msg.emotion && (
                      <span className="text-[10px] px-1.5 py-0.2 bg-teal-500/10 text-teal-300 rounded border border-teal-500/20">
                        {msg.emotion}
                      </span>
                    )}
                  </>
                )}
                <span className="text-[10px] text-slate-500">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div
                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white rounded-br-none shadow-md shadow-teal-500/10'
                    : 'bg-slate-800/80 text-slate-200 border border-slate-700/60 rounded-bl-none shadow-sm'
                }`}
              >
                <RichMathText text={msg.text} />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-900/60 text-center">
        <p className="text-[11px] text-slate-400">
          Voice is the primary interface • Transcripts are optional
        </p>
      </div>
    </aside>
  );
};
