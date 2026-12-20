import React from 'react';
import { VoiceState } from '../../types';
import { useAudioVisualizer } from '../../hooks/useAudioVisualizer';

interface VoiceWaveformProps {
  analyserNode: AnalyserNode | null;
  voiceState: VoiceState;
}

export const VoiceWaveform: React.FC<VoiceWaveformProps> = ({ analyserNode, voiceState }) => {
  const { frequencies } = useAudioVisualizer(analyserNode, voiceState);
  const bars = frequencies.slice(0, 20);

  return (
    <div className="flex items-center justify-center gap-1.5 h-8 px-4 py-1">
      {bars.map((freq, index) => {
        const height = Math.max(4, Math.min(32, freq * 38));
        return (
          <span
            key={index}
            style={{
              height: `${height}px`,
              transition: 'height 75ms ease-out',
            }}
            className={`w-1 rounded-full ${
              voiceState === 'SPEAKING'
                ? 'bg-gradient-to-t from-amber-500 to-yellow-300 shadow-[0_0_10px_rgba(245,158,11,0.7)]'
                : voiceState === 'LISTENING'
                ? 'bg-gradient-to-t from-emerald-500 to-teal-300 shadow-[0_0_10px_rgba(16,185,129,0.7)]'
                : voiceState === 'THINKING'
                ? 'bg-gradient-to-t from-amber-400 to-yellow-200 shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                : 'bg-slate-800/60'
            }`}
          />
        );
      })}
    </div>
  );
};
