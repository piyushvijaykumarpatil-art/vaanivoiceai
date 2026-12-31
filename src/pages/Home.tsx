import React, { useEffect, useRef, useState } from 'react';
import {
  EyeOff,
  KeyRound,
  Mic,
  Paperclip,
  Send,
  ShieldCheck,
  Zap,
  Loader2,
  Star,
  Settings2,
} from 'lucide-react';
import type { LanguageCode, VoiceState } from '../types';
import type { AttachedImageData } from '../services/apiService';
import { compressImageToJpegBase64, validateStudyFile } from '../services/studyService';
import { LanguageDropdown } from '../components/LanguageDropdown';
import { EclipseGlobeCanvas } from '../components/EclipseGlobeCanvas';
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

/**
 * Isolated live ticking timer so the whole Home page doesn't re-render every second.
 */
const LiveTimer: React.FC = () => {
  const [liveSeconds, setLiveSeconds] = useState(5);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setLiveSeconds((s) => (s + 1) % 3600);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const formattedTimer = `00:${String(Math.floor(liveSeconds / 60)).padStart(2, '0')}:${String(
    liveSeconds % 60
  ).padStart(2, '0')}`;

  return (
    <div className="text-3xl font-light tracking-widest text-white/80 tabular-nums">
      {formattedTimer}
    </div>
  );
};

/**
 * Full-page cinematic Electric Indigo Eclipse redesign matching the reference video:
 * 1. Glowing neon eclipse crescent arc hero + wide-tracked "V A A N I" + glowing white pill CTA
 * 2. "Fast. Intelligent. Multilingual." split showcase with sleek phone voice mockup
 * 3. "Private & Secure" backlit violet eclipse orb + 4 dark glass glow cards
 * 4. Animated 3D dot-matrix indigo globe with 11 Languages & 44 AI Modes
 * 5. Minimal final CTA section
 */
export const Home: React.FC<HomeProps> = ({
  language,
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
  const pageRef = useRef<HTMLDivElement | null>(null);

  // Scroll-reveal choreography matching the video's smooth transitions
  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    const targets = root.querySelectorAll('.reveal-section');
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        }
      },
      { threshold: 0.14 }
    );
    targets.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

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
    <div ref={pageRef} className="relative w-full overflow-x-hidden bg-[#03030A] text-white">
      {/* Live interactive 3D starfield, mouse parallax & click shockwaves behind every section */}
      <div className="fixed inset-0 z-0 opacity-65 pointer-events-none">
        <CosmicNebulaCanvas />
      </div>

      {/* =================================================================
          SECTION 1: ELECTRIC INDIGO ECLIPSE HERO
          ================================================================= */}
      <section className="relative z-10 min-h-[calc(100vh-4rem)] w-full flex flex-col items-center justify-center px-5 pt-20 pb-16 overflow-hidden">
        {/* Giant glowing neon eclipse crescent arc sweeping across top half */}
        <div
          aria-hidden="true"
          className="intro-bloom-reveal pointer-events-none absolute left-1/2 -top-[420px] sm:-top-[470px] w-[780px] sm:w-[980px] h-[780px] sm:h-[980px] rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 62%, rgba(28,22,120,0.45) 0%, rgba(12,10,48,0.88) 54%, #03030A 72%)',
            boxShadow:
              'inset 0 -3px 16px rgba(255,255,255,0.95), inset 0 -10px 44px rgba(129,140,248,0.95), 0 18px 120px rgba(79,70,229,0.75), 0 40px 210px rgba(67,56,202,0.52)',
          }}
        />
        {/* Secondary soft royal blue/violet ambient bloom */}
        <div
          aria-hidden="true"
          className="intro-bloom-reveal pointer-events-none absolute left-1/2 -top-10 w-[520px] sm:w-[900px] h-[280px] sm:h-[420px] rounded-full blur-[48px] sm:blur-[110px] opacity-55"
          style={{
            background:
              'radial-gradient(ellipse at center, #3730A3 0%, #4C1D95 45%, transparent 75%)',
          }}
        />
        {/* Crisp SVG glowing crescent rim overlay that draws on load */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 500"
          fill="none"
          className="animate-eclipse-rim pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[1080px] max-w-[140vw] h-auto"
        >
          <defs>
            <linearGradient id="eclipseRim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#312E81" stopOpacity="0" />
              <stop offset="22%" stopColor="#818CF8" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="78%" stopColor="#818CF8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#312E81" stopOpacity="0" />
            </linearGradient>
            <filter id="eclipseBlur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M 110 0 C 220 355, 980 355, 1090 0"
            stroke="url(#eclipseRim)"
            strokeWidth="3.5"
            filter="url(#eclipseBlur)"
            className="intro-arc-draw"
          />
          <path
            d="M 155 0 C 260 325, 940 325, 1045 0"
            stroke="#6366F1"
            strokeOpacity="0.32"
            strokeWidth="1.2"
            className="intro-arc-draw"
          />
        </svg>

        {/* Centered Hero Content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center text-center mt-10 sm:mt-14">
          {/* Ultra-wide spaced geometric headline overlapping the arc */}
          <h1
            className="intro-wordmark text-4xl sm:text-6xl md:text-7xl font-medium uppercase tracking-[0.58em] sm:tracking-[0.82em] pl-[0.58em] sm:pl-[0.82em] text-white select-none"
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
            }}
          >
            VAANI
          </h1>

          <p className="intro-delay-1 mt-10 sm:mt-14 text-xs sm:text-sm font-medium uppercase tracking-[0.26em] text-white/80">
            AI Voice That Simply Works
          </p>

          {/* Primary Glowing White Pill CTA */}
          <div className="intro-delay-2 mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartChat}
              className="vaani-btn-primary rounded-full px-9 py-3.5 text-sm font-semibold cursor-pointer"
            >
              Start Chat
            </button>
            <button
              type="button"
              onClick={onSpeakWithMic}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] px-6 py-3.5 text-sm font-medium text-white/90 transition-colors cursor-pointer"
            >
              <Mic className="w-4 h-4 text-indigo-300" />
              <span>Speak with Mic</span>
            </button>
          </div>

          {/* Subtle Language selector & minimal quick prompt bar */}
          <div className="intro-delay-3 mt-7 flex flex-col items-center gap-3 w-full max-w-lg">
            <LanguageDropdown value={language} onChange={onChangeLanguage} compact />

            <form
              onSubmit={handleSubmit}
              className="w-full flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] backdrop-blur-md md:backdrop-blur-xl px-4 py-2.5 focus-within:border-indigo-400/50 transition-colors"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf,.txt,.md,text/plain,image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                type="text"
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Ask anything or upload a PDF / exam paper..."
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none px-1"
              />
              <button
                type="button"
                onClick={onSpeakWithMic}
                aria-label="Voice input"
                className="p-1.5 rounded-full text-white/50 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingFile}
                aria-label="Attach file"
                className="p-1.5 rounded-full text-white/50 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                {isProcessingFile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
              </button>
              <button
                type="submit"
                disabled={!promptText.trim()}
                aria-label="Send"
                className="p-1.5 rounded-full text-white/60 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 2: FAST. INTELLIGENT. MULTILINGUAL. (Split Phone Card)
          ================================================================= */}
      <section className="reveal-section relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div
          className="relative rounded-[28px] border border-white/[0.08] overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-center gap-10 px-8 sm:px-14 pt-12 sm:pt-16 pb-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,24,0.85) 0%, rgba(28,22,90,0.45) 75%, rgba(99,102,241,0.38) 100%)',
          }}
        >
          {/* Left Copy */}
          <div className="pb-12 sm:pb-16 text-left">
            <h2
              className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Fast.
              <br />
              Reliable.
              <br />
              Multilingual.
            </h2>
            <p className="mt-5 text-sm sm:text-base text-white/60 max-w-sm">
              Real-time voice conversations, instant PDF/image solving, and studio neural voices in 11 Indian languages.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartChat}
                className="vaani-btn-primary rounded-full px-7 py-3 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Start Talking
              </button>
              <span className="text-xs text-white/50">
                Powered by Gemini Live &amp; Neural TTS
              </span>
            </div>
          </div>

          {/* Right Sleek Phone Voice UI Mockup */}
          <div className="flex justify-center lg:justify-end">
            <div className="animate-float-gentle relative w-full max-w-[300px] rounded-t-[36px] border-t border-x border-indigo-400/30 bg-[#050512]/95 px-6 pt-5 pb-10 shadow-[0_-10px_60px_rgba(99,102,241,0.28)]">
              <div className="flex items-center justify-between text-white/70">
                <Settings2 className="w-4 h-4" />
                <span className="text-[11px] font-semibold tracking-[0.22em] uppercase">
                  VAANIAI
                </span>
                <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
              </div>

              <div className="mt-6 text-center">
                <LiveTimer />
                <div className="mt-1 text-xs text-indigo-200/80 flex items-center justify-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                  Live Neural Session
                </div>
              </div>

              {/* Embedded glowing dot globe + active pulsing ring */}
              <div className="relative mt-4 flex items-center justify-center">
                <EclipseGlobeCanvas size={230} />
                <span
                  aria-hidden="true"
                  className="animate-ring-ping absolute w-24 h-24 rounded-full border border-indigo-400/70 pointer-events-none"
                />
                <button
                  type="button"
                  onClick={onSpeakWithMic}
                  className="absolute w-24 h-24 rounded-full border-2 border-indigo-400/80 bg-[#07071A]/75 backdrop-blur-md flex flex-col items-center justify-center text-[11px] font-medium text-indigo-100 shadow-[0_0_32px_rgba(129,140,248,0.55)] cursor-pointer hover:scale-105 transition-transform"
                >
                  <span>Connected</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          SECTION 3: PRIVATE & SECURE (Backlit Eclipse Sphere + 4 Cards)
          ================================================================= */}
      <section className="reveal-section relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-24 text-center overflow-hidden">
        {/* Backlit dark eclipse orb with live sweeping solar flare */}
        <div
          aria-hidden="true"
          className="animate-flare-sweep relative mx-auto w-56 h-56 sm:w-64 sm:h-64 rounded-full mb-10"
          style={{
            background: 'radial-gradient(circle at 65% 50%, #09091A 0%, #03030A 70%)',
            boxShadow:
              '-18px 0 42px rgba(255,255,255,0.22), -6px 0 18px rgba(196,181,253,0.9), -28px 0 95px rgba(79,70,229,0.85), inset 4px 0 16px rgba(167,139,250,0.65)',
          }}
        />

        <h2
          className="text-3xl sm:text-5xl font-semibold tracking-tight text-white"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Private by design
        </h2>
        <p className="mt-4 text-sm sm:text-base text-white/55 max-w-md mx-auto">
          Server-side API keys, Ghost Session ephemeral mode, and Row Level Security keep your data under your control.
        </p>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: EyeOff, title: 'Ghost Session', desc: 'Skip Supabase persistence for sensitive chats.' },
            { icon: KeyRound, title: 'Zero Key Leaks', desc: 'GEMINI_API_KEY stays strictly server-side.' },
            { icon: ShieldCheck, title: 'Supabase RLS', desc: 'Isolated per-user study memory & notes.' },
            { icon: Zap, title: 'Instant Barge-In', desc: 'Interrupt AI speech anytime naturally.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="eclipse-glass-card rounded-2xl p-6 text-left transition-transform hover:-translate-y-1"
            >
              <Icon className="w-6 h-6 text-indigo-300 mb-5" />
              <div className="text-sm font-semibold text-white">{title}</div>
              <p className="mt-1.5 text-xs text-white/55 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* =================================================================
          SECTION 4: 3D DOT-MATRIX GLOBE (11 Languages & 44 Modes)
          ================================================================= */}
      <section className="reveal-section relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-24 flex flex-col items-center">
        <div className="relative w-full flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14">
          <div className="text-center md:text-right order-2 md:order-1">
            <div
              className="text-4xl sm:text-5xl font-semibold text-white tabular-nums"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              11
            </div>
            <div className="mt-1 text-xs sm:text-sm text-white/50">
              Indian Languages
            </div>
          </div>

          <div className="order-1 md:order-2 flex items-center justify-center">
            <EclipseGlobeCanvas size={360} />
          </div>

          <div className="text-center md:text-left order-3">
            <div
              className="text-4xl sm:text-5xl font-semibold text-white tabular-nums"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              44
            </div>
            <div className="mt-1 text-xs sm:text-sm text-white/50">
              Specialized AI Modes
            </div>
          </div>
        </div>

        <h3
          className="mt-4 text-3xl sm:text-4xl font-medium tracking-tight text-white/85"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Many languages. One voice.
        </h3>
      </section>

      {/* =================================================================
          SECTION 5: FINAL CTA
          ================================================================= */}
      <section className="reveal-section relative z-10 max-w-4xl mx-auto px-5 sm:px-8 py-28 text-center">
        <h2
          className="text-2xl sm:text-4xl font-medium tracking-tight text-white/90"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          Looking for a smarter AI companion
          <br />
          for voice, study, and action?
        </h2>
        <button
          type="button"
          onClick={onStartChat}
          className="vaani-btn-primary mt-8 rounded-full px-10 py-3.5 text-sm font-semibold cursor-pointer"
        >
          Start Chat
        </button>
      </section>
    </div>
  );
};
