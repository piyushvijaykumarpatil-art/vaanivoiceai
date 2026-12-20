import React, { useEffect, useRef } from 'react';
import type { EmotionState, LuxuryTheme, VoiceState } from '../types';
import { LiveOrb } from './Avatar/LiveOrb';

interface LiveVoiceOrbProps {
  voiceState: VoiceState;
  micAnalyser: AnalyserNode | null;
  outputAnalyser: AnalyserNode | null;
  isBargeIn?: boolean;
  emotion?: EmotionState;
  theme?: LuxuryTheme;
  size?: number;
}

/**
 * Responsive dark glassmorphic Live Voice Orb driven by real-time AnalyserNode
 * amplitude data from both mic input (listening) and AI output (speaking).
 * Clearly shows Idle, Connecting, Listening, and Speaking states plus a pulsing
 * barge-in ring on interruption.
 */
export const LiveVoiceOrb: React.FC<LiveVoiceOrbProps> = ({
  voiceState,
  micAnalyser,
  outputAnalyser,
  isBargeIn = false,
  emotion = 'neutral',
  theme = 'gold',
  size = 250,
}) => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const visualState: VoiceState = isBargeIn ? 'INTERRUPTED' : voiceState;
  const orbState: VoiceState =
    visualState === 'CONNECTING' ? 'THINKING' : visualState;

  const activeAnalyser =
    visualState === 'SPEAKING'
      ? outputAnalyser
      : visualState === 'LISTENING'
      ? micAnalyser
      : outputAnalyser || micAnalyser;

  const statusMeta = isBargeIn
    ? {
        label: 'Interrupted',
        dot: 'bg-rose-400 animate-ping',
        pill: 'bg-rose-500/20 text-rose-200 border-rose-500/50',
      }
    : voiceState === 'CONNECTING'
    ? {
        label: 'Connecting',
        dot: 'bg-amber-400 animate-pulse',
        pill: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
      }
    : voiceState === 'LISTENING'
    ? {
        label: 'Listening',
        dot: 'bg-emerald-400 animate-ping',
        pill: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
      }
    : voiceState === 'SPEAKING'
    ? {
        label: 'Speaking',
        dot: 'bg-amber-300 animate-pulse',
        pill: 'bg-amber-500/25 text-amber-100 border-amber-400/50',
      }
    : voiceState === 'THINKING'
    ? {
        label: 'Thinking',
        dot: 'bg-amber-400 animate-pulse',
        pill: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
      }
    : {
        label: 'Idle',
        dot: 'bg-slate-400',
        pill: 'bg-[#0B0F17]/90 text-slate-300 border-amber-500/25',
      };

  useEffect(() => {
    const ringEl = ringRef.current;
    if (!ringEl) return;

    const data = activeAnalyser ? new Uint8Array(activeAnalyser.frequencyBinCount) : null;

    const tick = () => {
      let amplitude = 0;
      if (
        activeAnalyser &&
        data &&
        (visualState === 'LISTENING' || visualState === 'SPEAKING')
      ) {
        activeAnalyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i] - 128) / 128;
          sum += norm * norm;
        }
        amplitude = Math.min(1, Math.sqrt(sum / data.length) * 3.8);
      }

      const scale = 1 + amplitude * 0.16;
      const opacity = isBargeIn
        ? 0.95
        : amplitude > 0.03
        ? 0.35 + amplitude * 0.55
        : 0.16;
      ringEl.style.transform = `scale(${scale.toFixed(3)})`;
      ringEl.style.opacity = opacity.toFixed(2);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [activeAnalyser, visualState, isBargeIn]);

  const ringColorClass = isBargeIn
    ? 'border-rose-400/80 shadow-[0_0_45px_rgba(244,63,94,0.65)] animate-ping'
    : visualState === 'LISTENING'
    ? 'border-emerald-400/60 shadow-[0_0_38px_rgba(16,185,129,0.4)]'
    : visualState === 'SPEAKING'
    ? 'border-amber-400/70 shadow-[0_0_42px_rgba(245,158,11,0.45)]'
    : visualState === 'CONNECTING' || visualState === 'THINKING'
    ? 'border-amber-300/50 animate-pulse'
    : 'border-amber-500/20';

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* Amplitude-reactive halo ring */}
        <div
          ref={ringRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-4 rounded-full border-2 transition-colors duration-200 ${ringColorClass}`}
        />

        {/* Pulsing barge-in shockwave ring */}
        {isBargeIn && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full border border-rose-400/70 animate-ripple"
          />
        )}

        <LiveOrb
          voiceState={orbState}
          analyserNode={activeAnalyser}
          emotion={emotion}
          size={size}
          theme={theme}
        />
      </div>

      {/* Live state pill */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-1 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide backdrop-blur-xl transition-all ${statusMeta.pill}`}
      >
        <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
        <span>{statusMeta.label}</span>
      </div>
    </div>
  );
};
