import React from 'react';
import { VoiceState } from '../../types';
import { Volume2, Sparkles, StopCircle, Radio } from 'lucide-react';

interface StateIndicatorProps {
  state: VoiceState;
  isMuted?: boolean;
}

export const StateIndicator: React.FC<StateIndicatorProps> = ({ state }) => {
  const getStatusDetails = () => {
    switch (state) {
      case 'CONNECTING':
        return {
          label: 'Connecting Live...',
          color: 'text-amber-200 border-amber-400/40 bg-amber-500/15 shadow-amber-500/10 shadow-lg',
          dotColor: 'bg-amber-300 animate-ping',
          icon: Radio,
        };
      case 'LISTENING':
        return {
          label: 'Listening Live',
          color: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15 shadow-emerald-500/10 shadow-lg',
          dotColor: 'bg-emerald-400 animate-ping',
          icon: Radio,
        };
      case 'SPEAKING':
        return {
          label: 'Speaking Answer...',
          color: 'text-amber-300 border-amber-500/40 bg-amber-500/15 shadow-amber-500/10 shadow-lg',
          dotColor: 'bg-amber-400 animate-ping',
          icon: Volume2,
        };
      case 'THINKING':
        return {
          label: 'Synthesizing Speech...',
          color: 'text-purple-300 border-purple-500/40 bg-purple-500/15 shadow-purple-500/10 shadow-lg',
          dotColor: 'bg-purple-400 animate-pulse',
          icon: Sparkles,
        };
      case 'INTERRUPTED':
        return {
          label: 'Voice Playback Stopped',
          color: 'text-rose-300 border-rose-500/40 bg-rose-500/15',
          dotColor: 'bg-rose-400',
          icon: StopCircle,
        };
      case 'IDLE':
      default:
        return {
          label: 'Ready — Type Below',
          color: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
          dotColor: 'bg-emerald-400',
          icon: Radio,
        };
    }
  };

  const { label, color, dotColor, icon: Icon } = getStatusDetails();

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full border backdrop-blur-md transition-all duration-300 ${color}`}
    >
      <span className="relative flex h-2 w-2">
        <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`} />
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor.split(' ')[0]}`} />
      </span>
      <Icon className="w-3.5 h-3.5 opacity-90" />
      <span className="text-xs font-semibold tracking-wide">{label}</span>
    </div>
  );
};
