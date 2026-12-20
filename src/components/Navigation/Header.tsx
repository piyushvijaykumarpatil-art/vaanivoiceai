import { Sparkles, Brain, History, Settings as SettingsIcon, MessageSquare, Volume2, Globe, Share2, BookOpen, Crown, Palette } from 'lucide-react';
import { UserSettings, LanguageCode, PersonalityType, VoiceGender, KnowledgeDomain, GeminiVoiceName, LuxuryTheme, StudyMaterial } from '../../types';
import { GenderSelector } from './GenderSelector';
import { ActiveNotePill } from '../StudyModeToggle';

interface HeaderProps {
  currentView: 'landing' | 'conversation' | 'memory' | 'history';
  onNavigate: (view: 'landing' | 'conversation' | 'memory' | 'history') => void;
  onOpenSettings: () => void;
  onOpenFeedback: () => void;
  onToggleTranscript: () => void;
  isTranscriptOpen: boolean;
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  turnCount: number;
  activeMaterial?: StudyMaterial | null;
  onClearActiveMaterial?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  onOpenSettings,
  onOpenFeedback,
  onToggleTranscript,
  isTranscriptOpen,
  settings,
  onUpdateSettings,
  turnCount,
  activeMaterial = null,
  onClearActiveMaterial,
}) => {
  const domainLabels: Record<KnowledgeDomain, string> = {
    general: 'Omniscient AI',
    coding: 'Code & Tech',
    science: 'Deep Science',
    creative: 'Creative & Stories',
    philosophy: 'Philosophy',
    study: 'Exam Partner',
  };

  const themes: Array<{ id: LuxuryTheme; label: string; dot: string }> = [
    { id: 'gold', label: '24K Gold', dot: 'bg-amber-400' },
    { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-400' },
    { id: 'sapphire', label: 'Sapphire', dot: 'bg-blue-400' },
    { id: 'ruby', label: 'Ruby', dot: 'bg-rose-400' },
    { id: 'amethyst', label: 'Amethyst', dot: 'bg-purple-400' },
    { id: 'cyan', label: 'Cyan', dot: 'bg-cyan-400' },
  ];

  const cycleTheme = () => {
    const currentIndex = themes.findIndex(t => t.id === (settings.theme || 'gold'));
    const nextIndex = (currentIndex + 1) % themes.length;
    onUpdateSettings({ theme: themes[nextIndex].id });
  };

  const cycleDomain = () => {
    const domains: KnowledgeDomain[] = ['general', 'coding', 'science', 'creative', 'philosophy', 'study'];
    const currentIndex = domains.indexOf(settings.knowledgeDomain || 'general');
    const nextDomain = domains[(currentIndex + 1) % domains.length];
    onUpdateSettings({ knowledgeDomain: nextDomain });
  };

  const handleGenderChange = (gender: VoiceGender, defaultVoice: GeminiVoiceName) => {
    onUpdateSettings({ voiceGender: gender, voice: defaultVoice });
  };

  const currentThemeObj = themes.find(t => t.id === (settings.theme || 'gold')) || themes[0];

  return (
    <header className="sticky top-0 z-30 w-full backdrop-blur-2xl bg-[#05070B]/85 border-b border-amber-500/20 px-4 sm:px-6 py-3 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo & Creator Attribution */}
        <button
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-3 group text-left focus:outline-none"
        >
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 p-0.5 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-[#070A10] rounded-[14px] flex items-center justify-center">
              <Crown className="w-4 h-4 text-amber-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight gold-gradient-text">Vaani</span>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 rounded-full border border-amber-500/30 shadow-sm">
                Imperial
              </span>
            </div>
            <p className="text-[10px] text-amber-300/80 font-medium">Made by Piyush • NIAT 1st Year Student</p>
          </div>
        </button>

        {/* Center Quick Mode Controls (When in Conversation View) */}
        {currentView === 'conversation' && (
          <div className="hidden lg:flex items-center gap-2 bg-[#0B0F17]/90 border border-amber-500/20 p-1 rounded-full shadow-lg">
            {/* Gender Quick Switch */}
            <GenderSelector
              gender={settings.voiceGender || 'female'}
              currentVoice={settings.voice}
              onSelectGender={handleGenderChange}
              compact={true}
            />

            <span className="w-px h-4 bg-amber-500/20" />

            {/* Knowledge Domain Quick Switch */}
            <button
              onClick={cycleDomain}
              title="Click to cycle Knowledge Mode"
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-amber-200 hover:text-white rounded-full hover:bg-amber-500/10 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>{domainLabels[settings.knowledgeDomain || 'general']}</span>
            </button>
          </div>
        )}

        {/* Navigation Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Active Study Note Pill (with Clear button) */}
          {activeMaterial && onClearActiveMaterial && (
            <ActiveNotePill material={activeMaterial} onClear={onClearActiveMaterial} />
          )}

          {/* Quick 1-Click Theme Switcher */}
          <button
            onClick={cycleTheme}
            className="px-2.5 sm:px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-amber-500/30 text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm"
            title="Click to cycle luxury colors (Gold, Emerald, Sapphire, Ruby, Amethyst, Cyan)"
          >
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <span className={`w-2 h-2 rounded-full ${currentThemeObj.dot} animate-pulse`} />
            <span className="hidden sm:inline text-amber-200">{currentThemeObj.label}</span>
          </button>

          {/* Main Voice Chat Launch */}
          {currentView !== 'conversation' && (
            <button
              onClick={() => onNavigate('conversation')}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-105 transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Start Voice</span>
            </button>
          )}

          {/* Transcript Toggle */}
          {currentView === 'conversation' && (
            <button
              onClick={onToggleTranscript}
              className={`p-2 sm:px-3 sm:py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                isTranscriptOpen 
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm' 
                  : 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
              title="Toggle Live Transcript Subtitles"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Transcripts ({turnCount})</span>
            </button>
          )}

          {/* Feedback & Share */}
          <button
            onClick={onOpenFeedback}
            className="p-2 sm:px-3 sm:py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-amber-300 border border-slate-800 text-xs font-semibold transition-all flex items-center gap-1.5"
            title="Share & Feedback"
          >
            <Share2 className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">Feedback</span>
          </button>

          {/* Settings Modal Button */}
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-amber-300 border border-slate-800 hover:border-amber-500/30 transition-all"
            title="Settings & Personas"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
