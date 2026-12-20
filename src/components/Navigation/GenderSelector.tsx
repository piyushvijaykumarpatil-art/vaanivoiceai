import React from 'react';
import { VoiceGender, GeminiVoiceName } from '../../types';
import { UserCheck, Sparkles } from 'lucide-react';

interface GenderSelectorProps {
  gender: VoiceGender;
  currentVoice: GeminiVoiceName;
  onSelectGender: (gender: VoiceGender, defaultVoice: GeminiVoiceName) => void;
  compact?: boolean;
}

export const GenderSelector: React.FC<GenderSelectorProps> = ({
  gender,
  currentVoice,
  onSelectGender,
  compact = false,
}) => {
  const options: Array<{ id: VoiceGender; label: string; defaultVoice: GeminiVoiceName; icon: string }> = [
    { id: 'female', label: 'Female Voice', defaultVoice: 'Aoede', icon: '👩' },
    { id: 'male', label: 'Male Voice', defaultVoice: 'Puck', icon: '👨' },
    { id: 'neutral', label: 'Neutral', defaultVoice: 'Aoede', icon: '✨' },
  ];

  if (compact) {
    const cycleGender = () => {
      const nextIndex = (options.findIndex(o => o.id === gender) + 1) % options.length;
      const next = options[nextIndex];
      onSelectGender(next.id, next.defaultVoice);
    };

    const current = options.find(o => o.id === gender) || options[0];

    return (
      <button
        onClick={cycleGender}
        title={`Voice Gender: ${current.label} (Click to toggle)`}
        className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 hover:text-teal-300 rounded-full hover:bg-slate-800 transition-colors"
      >
        <span>{current.icon}</span>
        <span className="capitalize">{gender}</span>
      </button>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950/70 border border-slate-800 rounded-2xl">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onSelectGender(opt.id, opt.defaultVoice)}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            gender === opt.id
              ? 'bg-gradient-to-r from-teal-500/20 to-cyan-500/20 text-teal-300 border border-teal-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
          }`}
        >
          <span>{opt.icon}</span>
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
};
