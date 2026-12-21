import React, { useRef, useState } from 'react';
import { ArrowRight, Mic, Paperclip, Send, Loader2 } from 'lucide-react';
import type { LanguageCode, VoiceState } from '../types';
import type { AttachedImageData } from '../services/apiService';
import { compressImageToJpegBase64, validateStudyFile } from '../services/studyService';
import { VoiceOrb } from '../components/VoiceOrb';
import { LanguageDropdown } from '../components/LanguageDropdown';

interface HomeProps {
  language: LanguageCode;
  voiceState: VoiceState;
  analyserNode: AnalyserNode | null;
  onChangeLanguage: (lang: LanguageCode) => void;
  onStartChat: () => void;
  onSpeakWithMic: () => void;
  onSubmitPrompt: (text: string) => void;
  onInstantImageShare: (image: AttachedImageData) => void;
  onUploadStudyFile: (file: File) => void;
}

const MandalaCornerSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    fill="none"
    aria-hidden="true"
    className={className}
    style={{ color: 'var(--linework)' }}
  >
    <circle cx="120" cy="120" r="110" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
    <circle cx="120" cy="120" r="82" stroke="currentColor" strokeWidth="0.9" />
    <circle cx="120" cy="120" r="54" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 5" />
    <polygon points="120,14 212,120 120,226 28,120" stroke="currentColor" strokeWidth="0.8" />
    <polygon points="45,45 195,45 195,195 45,195" stroke="currentColor" strokeWidth="0.7" />
  </svg>
);

/**
 * Clean, uncluttered 100vh Home stage:
 * Eyebrow -> Serif heading "Vaani AI" -> Theme-reactive Orb ->
 * Collapsed Language Dropdown -> Action buttons -> Minimal prompt bar.
 */
export const Home: React.FC<HomeProps> = ({
  language,
  voiceState,
  analyserNode,
  onChangeLanguage,
  onStartChat,
  onSpeakWithMic,
  onSubmitPrompt,
  onInstantImageShare,
  onUploadStudyFile,
}) => {
  const [promptText, setPromptText] = useState('');
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = promptText.trim();
    if (!clean) return;
    setPromptText('');
    onSubmitPrompt(clean);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateStudyFile(file);
    if (!validation.valid) return;

    if (validation.type === 'image') {
      setIsProcessingFile(true);
      try {
        const compressed = await compressImageToJpegBase64(file, 1024, 0.72);
        onInstantImageShare({
          mimeType: compressed.mimeType,
          data: compressed.base64,
          filename: file.name,
        });
      } finally {
        setIsProcessingFile(false);
      }
      return;
    }

    onUploadStudyFile(file);
  };

  return (
    <section className="relative min-h-[calc(100vh-56px)] w-full flex flex-col items-center justify-center px-4 py-6 overflow-hidden">
      {/* Non-interactive Background Layer */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {/* Soft diagonal cosmic nebula glow behind the orb */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[340px] -rotate-12 rounded-full blur-3xl opacity-40"
          style={{
            background: `radial-gradient(ellipse at center, var(--orb-glow), transparent 70%)`,
          }}
        />

        {/* Faint SVG concentric rings + star constellations centered behind the orb */}
        <svg
          viewBox="0 0 1200 720"
          fill="none"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ color: 'var(--linework)' }}
        >
          <circle cx="600" cy="360" r="190" stroke="currentColor" strokeWidth="1" />
          <circle cx="600" cy="360" r="275" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 7" />
          <circle cx="600" cy="360" r="370" stroke="currentColor" strokeWidth="0.8" />
          <circle cx="600" cy="360" r="480" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 10" />

          {/* Subtle constellation lines & stars */}
          <polyline
            points="160,520 265,455 340,485 415,410"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <polyline
            points="820,240 910,175 985,220 1060,150"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          {[
            [160, 520],
            [265, 455],
            [340, 485],
            [415, 410],
            [820, 240],
            [910, 175],
            [985, 220],
            [1060, 150],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.2" fill="var(--text-accent)" fillOpacity="0.45" />
          ))}
        </svg>

        {/* Delicate geometric mandala linework in top-right and bottom-left corners */}
        <MandalaCornerSvg className="absolute -top-24 -right-24 w-72 h-72 sm:w-96 sm:h-96 opacity-90" />
        <MandalaCornerSvg className="absolute -bottom-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 opacity-90" />
      </div>

      {/* Centered Hero Stage */}
      <div className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center text-center gap-4 sm:gap-5">
        {/* 1. Small uppercase tracked eyebrow label */}
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.28em]"
          style={{ color: 'var(--text-muted)' }}
        >
          LIVE CHAT &amp; VOICE
        </p>

        {/* 2. Clean serif display heading */}
        <h1
          className="font-display-serif text-5xl sm:text-6xl font-semibold tracking-tight leading-none"
          style={{ color: 'var(--text-heading)' }}
        >
          Vaani AI
        </h1>

        {/* 3. Interactive Animated Orb */}
        <div className="my-1">
          <VoiceOrb voiceState={voiceState} analyserNode={analyserNode} size={196} />
        </div>

        {/* 4. Compact Language Dropdown */}
        <div className="flex flex-col items-center gap-1.5">
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: 'var(--text-muted)' }}
          >
            CHOOSE LANGUAGE
          </span>
          <LanguageDropdown value={language} onChange={onChangeLanguage} />
        </div>

        {/* 5. Action Button Row */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
          <button
            type="button"
            onClick={onStartChat}
            className="vaani-btn-primary px-6 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <span>Start Chat</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSpeakWithMic}
            className="px-5 py-2.5 rounded-full text-sm font-medium border vaani-surface inline-flex items-center gap-2 cursor-pointer transition-transform hover:scale-[1.02]"
            style={{ color: 'var(--text-primary)' }}
          >
            <Mic className="w-4 h-4" style={{ color: 'var(--text-accent)' }} />
            <span>Speak with Mic</span>
          </button>
        </div>

        {/* 6. Single Minimal Prompt Bar */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-lg mt-1 flex items-center gap-2 rounded-full border vaani-surface px-3 py-1.5 shadow-xl"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileChange}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessingFile}
            title="Attach exam paper photo or PDF"
            aria-label="Attach file or image"
            className="p-2 rounded-full hover:opacity-100 opacity-75 transition-opacity cursor-pointer"
            style={{ color: 'var(--text-accent)' }}
          >
            {isProcessingFile ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Paperclip className="w-4 h-4" />
            )}
          </button>

          <input
            type="text"
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder="Ask anything..."
            aria-label="Ask anything"
            className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none py-1.5"
            style={{ color: 'var(--text-primary)' }}
          />

          <button
            type="button"
            onClick={onSpeakWithMic}
            title="Speak with Mic"
            aria-label="Speak with Mic"
            className="p-2 rounded-full hover:opacity-100 opacity-75 transition-opacity cursor-pointer"
            style={{ color: 'var(--text-accent)' }}
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={!promptText.trim()}
            aria-label="Send prompt"
            className="vaani-btn-primary p-2 rounded-full disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </section>
  );
};
