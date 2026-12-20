import React, { useEffect, useRef } from 'react';
import { AlertCircle, Loader2, Sparkles, User } from 'lucide-react';
import type { TranscriptMessage } from '../types';

export interface ChatDisplayMessage extends TranscriptMessage {
  isError?: boolean;
}

interface MessageBubbleProps {
  message: ChatDisplayMessage;
}

function renderMessageContent(text: string) {
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const inner = part.slice(3, -3);
      const newlineIdx = inner.indexOf('\n');
      const code = newlineIdx >= 0 ? inner.slice(newlineIdx + 1) : inner;
      const lang = newlineIdx >= 0 ? inner.slice(0, newlineIdx).trim() : '';
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto rounded-xl bg-[#04060A] border border-slate-800 p-3 text-[12px] font-mono text-emerald-200 leading-relaxed"
        >
          {lang && (
            <span className="block text-[10px] uppercase tracking-wider text-slate-500 mb-1">
              {lang}
            </span>
          )}
          <code>{code}</code>
        </pre>
      );
    }
    return (
      <span key={idx} className="whitespace-pre-wrap">
        {part}
      </span>
    );
  });
}

/**
 * Memoized message bubble so previous messages never re-render while new tokens stream in.
 */
const MessageBubble: React.FC<MessageBubbleProps> = React.memo(({ message }) => {
  const isUser = message.sender === 'user';
  const isError = Boolean(message.isError);

  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-slate-400">
        {isUser ? (
          <>
            <span>You</span>
            <User className="w-3 h-3" />
          </>
        ) : isError ? (
          <>
            <AlertCircle className="w-3 h-3 text-rose-400" />
            <span className="text-rose-300 font-semibold">API Error</span>
          </>
        ) : (
          <>
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span className="text-amber-300 font-semibold">Vaani</span>
          </>
        )}
      </div>

      <div
        className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed shadow-md ${
          isUser
            ? 'bg-gradient-to-r from-amber-500/20 to-yellow-500/15 border border-amber-400/35 text-amber-50 rounded-br-sm'
            : isError
            ? 'bg-rose-950/60 border border-rose-500/45 text-rose-200 rounded-bl-sm'
            : 'bg-[#0B0F17]/90 border border-slate-800/90 text-slate-100 rounded-bl-sm'
        }`}
      >
        {message.text ? (
          renderMessageContent(message.text)
        ) : message.isPartial ? (
          <span className="inline-flex items-center gap-1.5 text-amber-300 text-xs">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Thinking...
          </span>
        ) : null}
        {message.isPartial && message.text && (
          <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-amber-400 animate-pulse" />
        )}
      </div>
    </div>
  );
});

MessageBubble.displayName = 'MessageBubble';

interface ChatMessageListProps {
  messages: ChatDisplayMessage[];
}

/**
 * Compact scrollable chat transcript displayed in ConversationView when messages exist.
 */
export const ChatMessageList: React.FC<ChatMessageListProps> = React.memo(({ messages }) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, messages[messages.length - 1]?.text]);

  if (messages.length === 0) return null;

  return (
    <div className="w-full max-w-2xl mx-auto my-2 max-h-56 overflow-y-auto rounded-2xl border border-amber-500/20 bg-[#060910]/70 p-3 space-y-3 backdrop-blur-xl text-left">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
});

ChatMessageList.displayName = 'ChatMessageList';
