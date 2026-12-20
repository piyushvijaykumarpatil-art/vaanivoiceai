import React from 'react';
import { Sparkles, BookOpenCheck, HelpCircle, Headphones, FileText, X } from 'lucide-react';
import type { StudyMaterial, StudyMode } from '../types';

interface StudyModeToggleProps {
  mode: StudyMode;
  onChange: (mode: StudyMode) => void;
  quizScore?: number;
  weakTopicsCount?: number;
  hasActiveMaterial?: boolean;
}

const MODES: Array<{
  id: StudyMode;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'normal',
    label: 'Normal',
    hint: 'All-knowledge companion with live search & exact math',
    icon: Sparkles,
  },
  {
    id: 'explain',
    label: 'Explain Simply',
    hint: 'Plain, exam-ready point-based explanations',
    icon: BookOpenCheck,
  },
  {
    id: 'quiz',
    label: 'Voice Quiz',
    hint: 'One question at a time with grading & weak-topic tracking',
    icon: HelpCircle,
  },
  {
    id: 'audio_qa',
    label: 'Audio Revision',
    hint: 'Reads each question aloud with answer repeated twice',
    icon: Headphones,
  },
];

/**
 * Compact mode switcher above the chat dock:
 * Normal | Explain Simply | Voice Quiz | Audio Revision
 */
export const StudyModeToggle: React.FC<StudyModeToggleProps> = ({
  mode,
  onChange,
  quizScore = 0,
  weakTopicsCount = 0,
  hasActiveMaterial = false,
}) => {
  const searchDisabled = hasActiveMaterial && mode !== 'normal';

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 w-full">
      <div
        role="tablist"
        aria-label="Study mode"
        className="inline-flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full rounded-full bg-[#070A10]/90 border border-amber-500/25 p-1 backdrop-blur-xl shadow-lg"
      >
        {MODES.map((item) => {
          const Icon = item.icon;
          const isSelected = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              title={item.hint}
              onClick={() => onChange(item.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 shadow-md shadow-amber-500/25'
                  : 'text-slate-400 hover:text-amber-200 hover:bg-amber-500/10'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {hasActiveMaterial && (
        <span
          title={
            searchDisabled
              ? 'Google Search grounding disabled for faster paper-focused answers'
              : 'Google Search grounding enabled'
          }
          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
            searchDisabled
              ? 'bg-slate-900/90 border-slate-700 text-slate-400'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
          }`}
        >
          {searchDisabled ? 'Search: OFF' : 'Search: ON'}
        </span>
      )}

      {mode === 'quiz' && (quizScore > 0 || weakTopicsCount > 0) && (
        <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold">
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-emerald-300">
            Score: {quizScore}
          </span>
          {weakTopicsCount > 0 && (
            <span className="rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 text-rose-200">
              {weakTopicsCount} weak topic{weakTopicsCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

interface ActiveNotePillProps {
  material: StudyMaterial;
  onClear: () => void;
}

/**
 * Header pill showing the active study material with a quick Clear button.
 */
export const ActiveNotePill: React.FC<ActiveNotePillProps> = ({ material, onClear }) => {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 max-w-[190px] shadow-sm">
      <FileText className="w-3 h-3 shrink-0 text-emerald-400" />
      <span className="truncate" title={material.title}>
        {material.title}
      </span>
      <button
        type="button"
        onClick={onClear}
        title="Clear active note"
        aria-label="Clear active note"
        className="ml-0.5 rounded-full p-0.5 text-emerald-300 hover:bg-emerald-500/30 hover:text-white transition-colors cursor-pointer"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};
