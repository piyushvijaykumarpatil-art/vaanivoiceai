import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Sparkles, Square, User, Volume2 } from 'lucide-react';
import type { LanguageCode, TranscriptMessage } from '../types';
import { RichMathText } from './RichMathText';

export interface ChatDisplayMessage extends TranscriptMessage {
  isError?: boolean;
}

interface MessageBubbleProps {
  message: ChatDisplayMessage;
  isPlaying: boolean;
  onToggleSpeak?: (message: ChatDisplayMessage) => void;
}

/**
 * Memoized message bubble with theme-aware contrast and inline audio playback.
 */
const MessageBubble: React.FC<MessageBubbleProps> = React.memo(
  ({ message, isPlaying, onToggleSpeak }) => {
    const isUser = message.sender === 'user';
    const isError = Boolean(message.isError);

    return (
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className="flex items-center gap-1.5 mb-1 px-1 text-[11px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {isUser ? (
            <>
              <span>You</span>
              <User className="w-3 h-3" />
            </>
          ) : isError ? (
            <>
              <AlertCircle className="w-3 h-3 text-rose-500" />
              <span className="text-rose-500 font-semibold">API Error</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3 h-3" style={{ color: 'var(--text-accent)' }} />
              <span className="font-semibold" style={{ color: 'var(--text-accent)' }}>
                Vaani AI
              </span>
            </>
          )}
        </div>

        <div
          className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-sm border ${
            isUser
              ? 'rounded-br-sm'
              : isError
              ? 'bg-rose-500/10 border-rose-500/40 text-rose-500 rounded-bl-sm'
              : 'rounded-bl-sm'
          }`}
          style={
            isUser
              ? {
                  background: 'var(--btn-bg)',
                  color: 'var(--btn-text)',
                  borderColor: 'var(--border-strong)',
                }
              : isError
              ? undefined
              : {
                  background: 'var(--surface-solid)',
                  color: 'var(--text-primary)',
                  borderColor: 'var(--border)',
                }
          }
        >
          {message.text ? (
            <RichMathText text={message.text} />
          ) : message.isPartial ? (
            <span
              className="inline-flex items-center gap-1.5 text-xs"
              style={{ color: 'var(--text-accent)' }}
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Thinking...
            </span>
          ) : null}

          {message.isPartial && message.text && (
            <span
              className="inline-block w-1.5 h-3.5 ml-0.5 align-middle animate-pulse"
              style={{ background: 'var(--text-accent)' }}
            />
          )}

          {!isUser && !isError && message.text && !message.isPartial && onToggleSpeak && (
            <div
              className="mt-2.5 pt-2 border-t flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => onToggleSpeak(message)}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border transition-colors cursor-pointer"
                style={{
                  borderColor: isPlaying ? 'var(--text-accent)' : 'var(--border)',
                  color: isPlaying ? 'var(--text-accent)' : 'var(--text-muted)',
                  background: 'var(--surface)',
                }}
              >
                {isPlaying ? (
                  <>
                    <Square className="w-2.5 h-2.5 fill-current" />
                    Stop Audio
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3 h-3" />
                    Play Audio
                  </>
                )}
              </button>

              {/* Slim inline waveform bar */}
              <div className="flex items-center gap-0.5 h-3.5 flex-1 max-w-[120px] justify-end">
                {[0.4, 0.75, 0.55, 0.9, 0.6, 0.85, 0.45, 0.7, 0.5, 0.8].map((h, idx) => (
                  <span
                    key={idx}
                    className={`w-0.5 rounded-full transition-all ${
                      isPlaying ? 'animate-pulse' : 'opacity-40'
                    }`}
                    style={{
                      height: `${Math.round(h * 100)}%`,
                      background: 'var(--text-accent)',
                      animationDelay: `${idx * 70}ms`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);

MessageBubble.displayName = 'MessageBubble';

interface ChatMessageListProps {
  messages: ChatDisplayMessage[];
  language?: LanguageCode;
  onSpeakMessage?: (text: string) => void;
  onStopSpeaking?: () => void;
}

/**
 * Clean theme-aware scrollable chat transcript with inline audio playback.
 */
export const ChatMessageList: React.FC<ChatMessageListProps> = React.memo(
  ({ messages, onSpeakMessage, onStopSpeaking }) => {
    const bottomRef = useRef<HTMLDivElement | null>(null);
    const [playingId, setPlayingId] = useState<string | null>(null);

    useEffect(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages.length, messages[messages.length - 1]?.text]);

    if (messages.length === 0) return null;

    const handleToggleSpeak = (msg: ChatDisplayMessage) => {
      if (playingId === msg.id) {
        onStopSpeaking?.();
        setPlayingId(null);
      } else {
        setPlayingId(msg.id);
        onSpeakMessage?.(msg.text);
      }
    };

    return (
      <div className="w-full max-w-3xl mx-auto space-y-4 text-left">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isPlaying={playingId === msg.id}
            onToggleSpeak={onSpeakMessage ? handleToggleSpeak : undefined}
          />
        ))}
        <div ref={bottomRef} />
      </div>
    );
  }
);

ChatMessageList.displayName = 'ChatMessageList';
