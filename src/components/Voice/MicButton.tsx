import React from 'react';
import { Mic, MicOff, Square, VolumeX } from 'lucide-react';
import { VoiceState } from '../../types';

interface MicButtonProps {
  isActive: boolean;
  isMuted: boolean;
  voiceState: VoiceState;
  onToggleActive: () => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
}

export const MicButton: React.FC<MicButtonProps> = ({
  isActive,
  isMuted,
  voiceState,
  onToggleActive,
  onToggleMute,
  onInterrupt,
}) => {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        {/* Animated Ripple Rings when Active */}
        {isActive && !isMuted && (
          <>
            <span className="absolute w-28 h-28 rounded-full bg-teal-500/20 animate-ping opacity-75" />
            <span className="absolute w-36 h-36 rounded-full bg-cyan-500/10 animate-pulse" />
          </>
        )}

        {/* Central Main Mic Button */}
        <button
          onClick={onToggleActive}
          aria-label={isActive ? 'End Conversation' : 'Start Talking with Vaani'}
          className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-2xl focus:outline-none focus:ring-4 focus:ring-teal-500/50 ${
            isActive
              ? isMuted
                ? 'bg-amber-600/90 hover:bg-amber-500 text-white shadow-amber-500/30'
                : voiceState === 'SPEAKING'
                ? 'bg-gradient-to-tr from-cyan-600 to-teal-500 hover:from-cyan-500 hover:to-teal-400 text-white shadow-teal-500/40 scale-105'
                : 'bg-gradient-to-tr from-teal-600 to-emerald-500 hover:from-teal-500 hover:to-emerald-400 text-white shadow-emerald-500/40 scale-105'
              : 'bg-gradient-to-tr from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 hover:scale-105 shadow-teal-500/30'
          }`}
        >
          {isActive ? (
            isMuted ? (
              <MicOff className="w-9 h-9" />
            ) : voiceState === 'SPEAKING' ? (
              <Square className="w-8 h-8 fill-current" />
            ) : (
              <Mic className="w-9 h-9 animate-bounce" />
            )
          ) : (
            <Mic className="w-10 h-10" />
          )}

          <span className="text-[11px] font-semibold tracking-wider uppercase mt-1">
            {isActive ? (voiceState === 'SPEAKING' ? 'Stop' : 'End') : 'Talk'}
          </span>
        </button>
      </div>

      {/* Auxiliary Controls (Mute & Barge-In Button) when Session is Active */}
      {isActive && (
        <div className="flex items-center gap-3 mt-1 animate-fade-in">
          {/* Mute Toggle */}
          <button
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 ${
              isMuted
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-slate-800/60 text-slate-300 border-slate-700 hover:bg-slate-700/60'
            }`}
          >
            {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isMuted ? 'Unmute' : 'Mute'}</span>
          </button>

          {/* Quick Barge-In / Interruption Button if Vaani is speaking */}
          {voiceState === 'SPEAKING' && (
            <button
              onClick={onInterrupt}
              aria-label="Interrupt and speak"
              className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30 flex items-center gap-1.5 animate-pulse"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Interrupt / Stop</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
