import React, { useRef, useState } from 'react';
import { ArrowRight, Mic, Paperclip, Send, Search, Loader2 } from 'lucide-react';
import type { LanguageCode, VoiceState } from '../types';
import type { AttachedImageData } from '../services/apiService';
import { compressImageToJpegBase64, validateStudyFile } from '../services/studyService';
import { useTheme } from '../context/ThemeContext';
import { VoiceOrb } from '../components/VoiceOrb';
import { LanguageDropdown } from '../components/LanguageDropdown';
import { CosmicNebulaCanvas } from '../components/CosmicNebulaCanvas';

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
    viewBox="0 0 320 320"
    fill="none"
    aria-hidden="true"
    className={className}
    style={{ color: 'var(--linework)' }}
  >
    <circle cx="160" cy="160" r="148" stroke="currentColor" strokeWidth="0.9" />
    <circle cx="160" cy="160" r="134" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 5" />
    <circle cx="160" cy="160" r="106" stroke="currentColor" strokeWidth="0.9" />
    <circle cx="160" cy="160" r="76" stroke="currentColor" strokeWidth="0.8" />
    <circle cx="160" cy="160" r="46" stroke="currentColor" strokeWidth="0.7" strokeDasharray="2 4" />
    {/* 8-point sacred geometry star */}
    <polygon points="160,18 282,230 38,230" stroke="currentColor" strokeWidth="0.85" />
    <polygon points="160,302 38,90 282,90" stroke="currentColor" strokeWidth="0.85" />
    <rect x="60" y="60" width="200" height="200" stroke="currentColor" strokeWidth="0.75" />
    <rect
      x="60"
      y="60"
      width="200"
      height="200"
      transform="rotate(45 160 160)"
      stroke="currentColor"
      strokeWidth="0.75"
    />
    {/* Radial spokes */}
    <line x1="160" y1="4" x2="160" y2="316" stroke="currentColor" strokeWidth="0.6" />
    <line x1="4" y1="160" x2="316" y2="160" stroke="currentColor" strokeWidth="0.6" />
    <line x1="48" y1="48" x2="272" y2="272" stroke="currentColor" strokeWidth="0.6" />
    <line x1="272" y1="48" x2="48" y2="272" stroke="currentColor" strokeWidth="0.6" />
  </svg>
);

const StarSparkle: React.FC<{ cx: number; cy: number; r?: number; color: string }> = ({
  cx,
  cy,
  r = 6,
  color,
}) => (
  <path
    d={`M${cx} ${cy - r} L${cx + r * 0.25} ${cy - r * 0.25} L${cx + r} ${cy} L${cx + r * 0.25} ${cy + r * 0.25} L${cx} ${cy + r} L${cx - r * 0.25} ${cy + r * 0.25} L${cx - r} ${cy} L${cx - r * 0.25} ${cy - r * 0.25} Z`}
    fill={color}
    fillOpacity="0.85"
  />
);

/**
 * 1:1 Reference-matched Home Hero:
 * - Diagonal cosmic nebula wash + starfield + concentric orbital rings + corner mandalas
 * - Clean single-screen 100vh stack:
 *   LIVE CHAT & VOICE -> Vaani AI -> 3D Layered VoiceOrb ->
 *   CHOOSE LANGUAGE -> Start Chat -> / Speak with Mic -> Minimal Prompt Bar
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
  const { themeConfig } = useTheme();
  const [promptText, setPromptText] = useState('');
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const rx = (-ny * 6.5).toFixed(2);
    const ry = (nx * 7.5).toFixed(2);
    el.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  };

  const handleStagePointerLeave = () => {
    if (stageRef.current) {
      stageRef.current.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
    }
  };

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
    <section
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className="relative h-[calc(100vh-3.5rem)] w-full flex flex-col items-center justify-center px-4 py-4 overflow-hidden"
    >
      {/* Layer 1: Procedural Diagonal Cosmic Nebula + Stardust Canvas */}
      <CosmicNebulaCanvas />

      {/* Layers 2 & 3: Concentric Orbital Rings, Constellation Sparkles & Mandalas */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        {/* Concentric Orbital Rings, Starfield & Constellation Sparkles */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          className="absolute inset-0 w-full h-full"
          style={{ color: 'var(--linework)' }}
        >
          {/* Full concentric rings centered on the Voice Orb */}
          <circle cx="720" cy="430" r="220" stroke="currentColor" strokeWidth="1" />
          <circle cx="720" cy="430" r="325" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="720" cy="430" r="445" stroke="currentColor" strokeWidth="0.9" />
          <circle cx="720" cy="430" r="575" stroke="currentColor" strokeWidth="0.75" />

          {/* Faint constellation lines extending to top-right & bottom-left */}
          <polyline
            points="995,210 1090,305 1185,265 1295,180"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <polyline
            points="165,710 265,645 345,675 430,585"
            stroke="currentColor"
            strokeWidth="0.9"
          />

          {/* 4-point star sparkles at key constellation nodes */}
          <StarSparkle cx={995} cy={210} r={7} color={themeConfig.textAccent} />
          <StarSparkle cx={1090} cy={305} r={8} color={themeConfig.textAccent} />
          <StarSparkle cx={265} cy={645} r={7} color={themeConfig.textAccent} />

          {/* Sparse tiny starfield dots */}
          {[
            [180, 190],
            [290, 310],
            [420, 150],
            [560, 220],
            [880, 140],
            [1020, 480],
            [1210, 560],
            [1140, 720],
            [510, 740],
            [140, 520],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.4" fill="#FFFFFF" fillOpacity="0.32" />
          ))}
        </svg>

        {/* Layer 3: Crisp Sacred Geometry Corner Mandalas */}
        <MandalaCornerSvg className="absolute -top-20 -right-20 w-72 h-72 sm:w-[340px] sm:h-[340px] opacity-95" />
        <MandalaCornerSvg className="absolute -bottom-24 -left-24 w-72 h-72 sm:w-[340px] sm:h-[340px] opacity-95" />
      </div>

      {/* Centered 3D Parallax Hero Stack (Fits cleanly inside 100vh) */}
      <div
        ref={stageRef}
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 160ms ease-out',
        }}
        className="relative z-10 w-full max-w-xl mx-auto flex flex-col items-center text-center gap-3 sm:gap-3.5 will-change-transform"
      >
        {/* 1. Eyebrow */}
        <p
          className="text-[11px] font-medium uppercase tracking-[0.22em]"
          style={{ color: 'rgba(248, 250, 252, 0.72)' }}
        >
          LIVE CHAT &amp; VOICE
        </p>

        {/* 2. Main Serif Heading */}
        <h1
          className="font-display-serif text-5xl sm:text-[62px] font-semibold tracking-tight leading-none"
          style={{
            color: 'var(--text-heading)',
            textShadow: `0 0 28px ${themeConfig.orbGlow}`,
          }}
        >
          Vaani AI
        </h1>

        {/* 3. Volumetric 3D Layered Voice Orb */}
        <div className="-my-3 flex items-center justify-center w-full">
          <VoiceOrb
            voiceState={voiceState}
            analyserNode={analyserNode}
            size={200}
          />
        </div>

        {/* 4. Compact Language Dropdown */}
        <div className="flex flex-col items-center gap-1.5">
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: 'rgba(248, 250, 252, 0.65)' }}
          >
            CHOOSE LANGUAGE
          </span>
          <LanguageDropdown value={language} onChange={onChangeLanguage} />
        </div>

        {/* 5. Action Button Row (Rounded Rectangles — rounded-lg) */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onStartChat}
            className="vaani-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold shadow-lg cursor-pointer"
          >
            <span>Start Chat</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onSpeakWithMic}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-medium border border-white/20 bg-white/5 hover:bg-white/10 text-white transition-colors cursor-pointer"
          >
            <span>Speak with Mic</span>
            <Mic className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />
          </button>
        </div>

        {/* 6. Minimal Prompt Bar */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[460px] mt-1 flex items-center gap-2 rounded-lg border border-white/15 bg-black/35 backdrop-blur-md px-3.5 py-2 transition-colors focus-within:border-white/30"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf,image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <Search className="w-3.5 h-3.5 shrink-0 text-white/40" />

          <input
            type="text"
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            placeholder='Ask anything... (e.g., "What is today&#39;s Tithi and Panchang?")'
            className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-white/45 focus:outline-none"
          />

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onSpeakWithMic}
              aria-label="Voice input"
              title="Speak with Mic"
              className="p-1.5 rounded-md text-white/50 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingFile}
              aria-label="Attach PDF or image"
              title="Attach PDF or image"
              className="p-1.5 rounded-md text-white/50 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
            >
              {isProcessingFile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Paperclip className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="submit"
              disabled={!promptText.trim()}
              aria-label="Send prompt"
              title="Send"
              className="p-1.5 rounded-md text-white/50 hover:text-[var(--text-accent)] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
