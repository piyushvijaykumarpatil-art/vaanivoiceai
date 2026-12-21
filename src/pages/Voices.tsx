import React, { useState } from 'react';
import { Play, Square, Check, Volume2 } from 'lucide-react';
import type { GeminiVoiceName, UserSettings, VoiceGender } from '../types';

interface VoicesProps {
  settings: UserSettings;
  onUpdateSettings: (next: Partial<UserSettings>) => void;
}

interface VoiceProfile {
  id: GeminiVoiceName;
  name: string;
  gender: VoiceGender;
  languageTag: string;
  description: string;
  sampleLine: string;
}

const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'Aoede',
    name: 'Aoede',
    gender: 'female',
    languageTag: 'English • Multilingual',
    description: 'Warm, clear, and expressive studio voice ideal for explanations and daily conversation.',
    sampleLine: 'Hello! I am Vaani in the Aoede voice. Ready whenever you are.',
  },
  {
    id: 'Kore',
    name: 'Kore',
    gender: 'female',
    languageTag: 'English • Indian Accent Ready',
    description: 'Bright, crisp, and energetic delivery suited for quick study drills and quizzes.',
    sampleLine: 'Hi there! Let us solve today’s questions step by step.',
  },
  {
    id: 'Puck',
    name: 'Puck',
    gender: 'male',
    languageTag: 'English • Multilingual',
    description: 'Friendly, conversational, and natural male tone for brainstorming and coding help.',
    sampleLine: 'Hey! I am Puck. Ask me anything or share a photo to get started.',
  },
  {
    id: 'Charon',
    name: 'Charon',
    gender: 'male',
    languageTag: 'English • Calm Tone',
    description: 'Deep, calm, and steady voice built for focused exam revision and long explanations.',
    sampleLine: 'Take a deep breath. Let us review this concept clearly and calmly.',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    gender: 'male',
    languageTag: 'English • Direct',
    description: 'Crisp, structured, and authoritative delivery for technical and analytical answers.',
    sampleLine: 'Ready. Share your prompt or equation and I will walk through the solution.',
  },
];

/**
 * Minimal grid of voice profiles with play preview, language tag, and active selection ring.
 */
export const Voices: React.FC<VoicesProps> = ({ settings, onUpdateSettings }) => {
  const [previewingId, setPreviewingId] = useState<GeminiVoiceName | null>(null);

  const handlePreview = (profile: VoiceProfile) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (previewingId === profile.id) {
      window.speechSynthesis.cancel();
      setPreviewingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(profile.sampleLine);
    utterance.rate = settings.voiceSpeed || 1.0;
    utterance.pitch = profile.gender === 'female' ? 1.08 : 0.92;
    utterance.volume = settings.voiceVolume ?? 1.0;
    utterance.onend = () => setPreviewingId(null);
    utterance.onerror = () => setPreviewingId(null);
    setPreviewingId(profile.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mb-8">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.24em] mb-2"
          style={{ color: 'var(--text-muted)' }}
        >
          VOICE PROFILES
        </p>
        <h1
          className="font-display-serif text-3xl sm:text-4xl font-semibold"
          style={{ color: 'var(--text-heading)' }}
        >
          Choose Vaani’s Voice
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {VOICE_PROFILES.map((profile) => {
          const isSelected = settings.voice === profile.id;
          const isPreviewing = previewingId === profile.id;
          return (
            <div
              key={profile.id}
              onClick={() =>
                onUpdateSettings({ voice: profile.id, voiceGender: profile.gender })
              }
              className="rounded-2xl p-5 vaani-surface cursor-pointer transition-all flex flex-col justify-between gap-4"
              style={{
                borderColor: isSelected ? 'var(--text-accent)' : 'var(--border)',
                boxShadow: isSelected ? '0 0 0 1px var(--text-accent)' : undefined,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4" style={{ color: 'var(--text-accent)' }} />
                    <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {profile.name}
                    </h2>
                  </div>

                  {isSelected && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--btn-bg)',
                        color: 'var(--btn-text)',
                      }}
                    >
                      <Check className="w-3 h-3" />
                      Active
                    </span>
                  )}
                </div>

                <p className="text-[11px] font-medium mb-2" style={{ color: 'var(--text-accent)' }}>
                  {profile.languageTag} • {profile.gender === 'female' ? 'Female' : 'Male'}
                </p>

                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {profile.description}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePreview(profile);
                }}
                className="w-full py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                  backgroundColor: isPreviewing ? 'var(--orb-glow)' : 'transparent',
                }}
              >
                {isPreviewing ? (
                  <>
                    <Square className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />
                    <span>Stop Preview</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />
                    <span>Play Preview</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
