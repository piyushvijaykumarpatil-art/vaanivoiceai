import React from 'react';
import { Sparkles, Languages, Volume2, ArrowRight, Share2, Crown, Compass, Zap, Palette, Globe, Check } from 'lucide-react';
import { UserSettings, VoiceGender, GeminiVoiceName, LanguageCode, LuxuryTheme } from '../../types';
import { GenderSelector } from '../Navigation/GenderSelector';

interface LandingPageProps {
  onStartTalking: () => void;
  onOpenSettings: () => void;
  onOpenFeedback: () => void;
  onNavigate: (view: 'landing' | 'conversation' | 'memory' | 'history') => void;
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartTalking,
  onOpenFeedback,
  settings,
  onUpdateSettings,
}) => {
  const handleGenderSelect = (gender: VoiceGender, defaultVoice: GeminiVoiceName) => {
    onUpdateSettings({ voiceGender: gender, voice: defaultVoice });
  };

  // Luxury Color Themes
  const luxuryThemes: Array<{ id: LuxuryTheme; label: string; dot: string; subtitle: string }> = [
    { id: 'gold', label: '24K Gold', dot: 'bg-amber-400', subtitle: 'Imperial Onyx & Gold' },
    { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-400', subtitle: 'Sovereign Royal Jade' },
    { id: 'sapphire', label: 'Sapphire', dot: 'bg-blue-400', subtitle: 'Celestial Sapphire Blue' },
    { id: 'ruby', label: 'Ruby', dot: 'bg-rose-400', subtitle: 'Crimson Velvet Ruby' },
    { id: 'amethyst', label: 'Amethyst', dot: 'bg-purple-400', subtitle: 'Cyber Mystic Purple' },
    { id: 'cyan', label: 'Cyan', dot: 'bg-cyan-400', subtitle: 'Aurora Titanium Cyan' },
  ];

  // Complete List of Supported Languages (9 Indian Languages + English)
  const languageOptions: Array<{ code: LanguageCode; label: string; name: string; script: string; flag: string }> = [
    { code: 'mr', label: 'मराठी', name: 'Marathi', script: 'मराठी', flag: '🇮🇳' },
    { code: 'hi', label: 'हिन्दी', name: 'Hindi', script: 'हिन्दी', flag: '🇮🇳' },
    { code: 'en', label: 'English', name: 'English', script: 'English', flag: '🌐' },
    { code: 'te', label: 'తెలుగు', name: 'Telugu', script: 'తెలుగు', flag: '🇮🇳' },
    { code: 'kn', label: 'ಕನ್ನಡ', name: 'Kannada', script: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'pa', label: 'ਪੰਜਾਬੀ', name: 'Punjabi', script: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'ta', label: 'தமிழ்', name: 'Tamil', script: 'தமிழ்', flag: '🇮🇳' },
    { code: 'bn', label: 'বাংলা', name: 'Bengali', script: 'বাংলা', flag: '🇮🇳' },
    { code: 'gu', label: 'ગુજરાતી', name: 'Gujarati', script: 'ગુજરાતી', flag: '🇮🇳' },
  ];

  const currentLangObj = languageOptions.find(l => l.code === settings.language) || languageOptions[0];

  return (
    <div className="min-h-[calc(100vh-65px)] flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-10 max-w-6xl mx-auto">
      {/* Hero Section */}
      <div className="flex flex-col items-center text-center mt-2 sm:mt-4 max-w-3xl mx-auto">
        {/* Top Royal Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-emerald-500/15 border border-amber-500/30 text-amber-200 text-xs font-semibold mb-4 shadow-lg shadow-amber-500/5 backdrop-blur-md">
          <Crown className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          <span>The Sovereign Voice AI Experience • Imperial Edition</span>
        </div>

        {/* Main Royal Headings */}
        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-tight">
          Talk to <span className="gold-gradient-text">Vaani</span>
        </h1>

        {/* Creator Attribution Badge */}
        <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-600/20 border border-amber-500/40 text-amber-200 text-xs sm:text-sm font-semibold shadow-md backdrop-blur-md animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span>🚀 Made by <strong className="text-white font-bold">Piyush</strong> • NIAT 1st Year Student</span>
        </div>

        <p className="text-lg sm:text-2xl font-medium text-slate-200 mt-4 leading-relaxed">
          Type anything — Vaani speaks back with a studio-grade human voice.
        </p>

        <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed max-w-2xl">
          Possesses full world knowledge across <strong className="text-amber-200">Science</strong>, <strong className="text-amber-200">Coding</strong>, <strong className="text-amber-200">Philosophy</strong>, and <strong className="text-amber-200">Exam Tutoring</strong>. Choose your starting theme and language below!
        </p>

        {/* ======================================================== */}
        {/* 🎨 1. STARTING WEBSITE THEME SELECTION SECTION */}
        {/* ======================================================== */}
        <div className="mt-8 w-full max-w-2xl bg-[#080D16]/90 border border-amber-500/30 rounded-3xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Palette className="w-4 h-4 text-amber-400" />
            <span className="text-xs sm:text-sm font-bold text-amber-200 uppercase tracking-wider">
              1. Choose Website Starting Theme
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {luxuryThemes.map((th) => {
              const isSelected = (settings.theme || 'gold') === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: th.id })}
                  className={`flex items-center gap-2.5 p-2.5 rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400 shadow-lg shadow-amber-500/20 scale-102 ring-1 ring-amber-400/50'
                      : 'bg-[#0B0F17]/80 border-slate-800/80 hover:border-amber-500/40 hover:bg-[#121826]'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${th.dot} flex-shrink-0 shadow-sm`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                      {th.label}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">{th.subtitle}</p>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ======================================================== */}
        {/* 🌐 2. STARTING LANGUAGE SELECTION SECTION (ALL 9 LANGUAGES) */}
        {/* ======================================================== */}
        <div className="mt-5 w-full max-w-2xl bg-[#080D16]/90 border border-amber-500/30 rounded-3xl p-4 sm:p-5 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-amber-400" />
            <span className="text-xs sm:text-sm font-bold text-amber-200 uppercase tracking-wider">
              2. Choose Starting Language (9 Indian Languages + English)
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
            {languageOptions.map((lang) => {
              const isSelected = settings.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdateSettings({ language: lang.code })}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-500/25 via-yellow-400/20 to-amber-600/25 border-amber-400 shadow-md shadow-amber-500/20 scale-102 ring-1 ring-amber-400/50'
                      : 'bg-[#0B0F17]/80 border-slate-800/80 hover:border-amber-500/40 hover:bg-[#121826]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base">{lang.flag}</span>
                    <div className="min-w-0">
                      <p className={`text-xs font-bold truncate ${isSelected ? 'text-amber-200' : 'text-slate-200'}`}>
                        {lang.label}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">{lang.name}</p>
                    </div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ======================================================== */}
        {/* 🎭 3. VOICE PERSONA PICKER */}
        {/* ======================================================== */}
        <div className="mt-5 w-full max-w-sm">
          <label className="block text-[11px] font-semibold text-amber-300 uppercase tracking-widest mb-2 text-center">
            3. Choose Voice Persona
          </label>
          <GenderSelector
            gender={settings.voiceGender || 'female'}
            currentVoice={settings.voice}
            onSelectGender={handleGenderSelect}
          />
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mt-8 w-full sm:w-auto">
          <button
            onClick={onStartTalking}
            className="w-full sm:w-auto px-9 py-4 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-extrabold text-base shadow-2xl shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 group cursor-pointer"
          >
            <Volume2 className="w-5 h-5 group-hover:scale-110 text-slate-950 transition-transform" />
            <span>Launch Vaani in {currentLangObj.label}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform text-slate-950" />
          </button>

          <button
            onClick={onOpenFeedback}
            className="w-full sm:w-auto px-6 py-4 rounded-full bg-[#0B0F17]/90 hover:bg-[#121824] text-slate-300 hover:text-amber-300 border border-amber-500/20 text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-amber-400" />
            <span>Share & Feedback</span>
          </button>
        </div>

        {/* Live Audio Badge */}
        <div className="flex items-center gap-2 mt-6 text-xs text-amber-400/80 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Active: {currentLangObj.label} ({currentLangObj.name}) • {settings.theme ? settings.theme.toUpperCase() : 'GOLD'} Theme • Studio Neural Voice</span>
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-10">
        {/* Feature 1 */}
        <div className="p-5 rounded-2xl glass-royal glass-royal-hover transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-3">
            <Languages className="w-5 h-5 text-amber-400" />
          </div>
          <h3 className="font-bold text-white text-sm mb-1">9 Indian Languages</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Native fluency in Marathi, Hindi, English, Telugu, Kannada, Punjabi, Tamil, Bengali & Gujarati.
          </p>
        </div>

        {/* Feature 2 */}
        <div className="p-5 rounded-2xl glass-royal glass-royal-hover transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-3">
            <Volume2 className="w-5 h-5 text-emerald-400" />
          </div>
          <h3 className="font-bold text-white text-sm mb-1">Studio Neural Voice</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Ultra-realistic human voices with emotional cadence and natural pronunciation.
          </p>
        </div>

        {/* Feature 3 */}
        <div className="p-5 rounded-2xl glass-royal glass-royal-hover transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-3">
            <Compass className="w-5 h-5 text-amber-400" />
          </div>
          <h3 className="font-bold text-white text-sm mb-1">Live Calendar & Weather</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Live IST clock, Shravan season, upcoming festivals, tithi, and city weather.
          </p>
        </div>

        {/* Feature 4 */}
        <div className="p-5 rounded-2xl glass-royal glass-royal-hover transition-all duration-300">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-3">
            <Palette className="w-5 h-5 text-emerald-400" />
          </div>
          <h3 className="font-bold text-white text-sm mb-1">6 Luxury Themes</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Instant 1-click theme customizer: 24K Gold, Emerald, Sapphire, Ruby, Amethyst, and Cyan.
          </p>
        </div>
      </div>
    </div>
  );
};
