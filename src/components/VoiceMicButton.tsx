import React from 'react';
import { PhoneCall, PhoneOff, Mic, MicOff, Keyboard, Loader2 } from 'lucide-react';

interface VoiceMicButtonProps {
  isConnected: boolean;
  isConnecting: boolean;
  isMuted: boolean;
  typeOnlyMode: boolean;
  onToggleCall: () => void;
  onToggleMute: () => void;
  onToggleTypeOnly: () => void;
}

/**
 * Compact controls inside the chat dock for:
 * - Start / Stop Live Call
 * - Mute Mic
 * - Fallback to Type-Only
 */
export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  isConnected,
  isConnecting,
  isMuted,
  typeOnlyMode,
  onToggleCall,
  onToggleMute,
  onToggleTypeOnly,
}) => {
  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      {/* Mute Mic (shown during active live call) */}
      {isConnected && (
        <button
          type="button"
          onClick={onToggleMute}
          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          aria-pressed={isMuted}
          className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
            isMuted
              ? 'bg-amber-500/20 border-amber-400/60 text-amber-300 shadow-sm shadow-amber-500/15'
              : 'bg-slate-900/90 border-slate-700/80 text-emerald-300 hover:border-emerald-400/50 hover:bg-slate-800'
          }`}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      )}

      {/* Start / Stop Live Call */}
      <button
        type="button"
        onClick={onToggleCall}
        title={
          isConnected
            ? 'Stop Live Call'
            : isConnecting
            ? 'Cancel connecting'
            : 'Start Live Call with Gemini Live'
        }
        aria-label={isConnected || isConnecting ? 'Stop Live Call' : 'Start Live Call'}
        className={`h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
          isConnected || isConnecting
            ? 'border-rose-500/50 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 shadow-rose-500/10'
            : 'border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 shadow-emerald-500/10'
        }`}
      >
        {isConnecting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isConnected ? (
          <PhoneOff className="w-3.5 h-3.5" />
        ) : (
          <PhoneCall className="w-3.5 h-3.5" />
        )}
        <span className="hidden sm:inline">
          {isConnecting ? 'Cancel' : isConnected ? 'End Call' : 'Live Call'}
        </span>
      </button>

      {/* Fallback to Type-Only */}
      <button
        type="button"
        onClick={onToggleTypeOnly}
        title={typeOnlyMode ? 'Switch back to Voice + Text mode' : 'Fallback to Type-Only mode'}
        aria-label={typeOnlyMode ? 'Enable live voice mode' : 'Fallback to Type-Only mode'}
        aria-pressed={typeOnlyMode}
        className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
          typeOnlyMode
            ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
            : 'bg-slate-900/90 border-slate-700/80 text-slate-400 hover:text-amber-200 hover:border-amber-500/40'
        }`}
      >
        <Keyboard className="w-4 h-4" />
      </button>
    </div>
  );
};
