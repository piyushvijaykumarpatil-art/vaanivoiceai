import React, { useState } from 'react';
import { X, Volume2, Globe, Sparkles, Brain, Shield, Sliders, Check, Key, Play, BookOpen, Palette, Database } from 'lucide-react';
import { UserSettings, GeminiVoiceName, LanguageCode, PersonalityType, MemoryMode, VoiceGender, KnowledgeDomain, LuxuryTheme } from '../../types';
import { GenderSelector } from '../Navigation/GenderSelector';
import { DatabaseStudio } from '../Database/DatabaseStudio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (newSettings: Partial<UserSettings>) => void;
  hasServerKey: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  hasServerKey,
}) => {
  const [activeTab, setActiveTab] = useState<'theme' | 'voice' | 'knowledge' | 'language' | 'personality' | 'memory' | 'database' | 'privacy'>('theme');
  const [localSettings, setLocalSettings] = useState<UserSettings>(settings);

  if (!isOpen) return null;

  const luxuryThemes: Array<{ id: LuxuryTheme; title: string; desc: string; previewClass: string; dot: string }> = [
    { id: 'gold', title: '24K Champagne Gold', desc: 'Obsidian onyx with 24K gold and warm amber glow.', previewClass: 'from-amber-500 via-yellow-400 to-amber-600', dot: 'bg-amber-400' },
    { id: 'emerald', title: 'Imperial Emerald & Jade', desc: 'Deep forest green with sovereign emerald glow.', previewClass: 'from-emerald-400 via-teal-300 to-emerald-600', dot: 'bg-emerald-400' },
    { id: 'sapphire', title: 'Royal Sapphire & Blue', desc: 'Deep cosmic ocean with celestial electric sapphire glow.', previewClass: 'from-blue-400 via-indigo-300 to-blue-600', dot: 'bg-blue-400' },
    { id: 'ruby', title: 'Velvet Rose & Ruby', desc: 'Luxurious burgundy with vivid rose crimson shimmer.', previewClass: 'from-rose-400 via-pink-300 to-rose-600', dot: 'bg-rose-400' },
    { id: 'amethyst', title: 'Mystic Amethyst & Purple', desc: 'Neon royal violet with radiant cyber amethyst starlight.', previewClass: 'from-purple-400 via-fuchsia-300 to-purple-600', dot: 'bg-purple-400' },
    { id: 'cyan', title: 'Cyber Titanium & Cyan', desc: 'Futuristic titanium with vibrant aurora cyan matrix.', previewClass: 'from-cyan-400 via-teal-300 to-cyan-600', dot: 'bg-cyan-400' },
  ];

  const voices: Array<{ name: GeminiVoiceName; gender: VoiceGender; description: string; persona: string }> = [
    { name: 'Aoede', gender: 'female', description: 'Melodious, warm & expressive (Female Default)', persona: 'Natural & Gentle' },
    { name: 'Kore', gender: 'female', description: 'Crisp, bright & cheerful (Female)', persona: 'Optimistic & Radiant' },
    { name: 'Puck', gender: 'male', description: 'Energetic, witty & warm (Male Default)', persona: 'Playful & Engaging' },
    { name: 'Charon', gender: 'male', description: 'Deep, calm & grounding (Male)', persona: 'Thoughtful & Relaxed' },
    { name: 'Fenrir', gender: 'male', description: 'Authoritative, strong & focused (Male)', persona: 'Polished & Direct' },
  ];

  const knowledgeDomains: Array<{ id: KnowledgeDomain; title: string; desc: string; icon: string }> = [
    { id: 'general', title: 'Omniscient General AI', desc: 'World knowledge equivalent to GPT-4o & Gemini 2.0 Pro.', icon: '🌐' },
    { id: 'coding', title: 'Senior Software & Tech', desc: 'Full-stack architecture, Python, React, algorithms & debugging.', icon: '💻' },
    { id: 'science', title: 'Deep Science & Math', desc: 'Quantum physics, astrophysics, calculus, chemistry & biology.', icon: '🔬' },
    { id: 'creative', title: 'Creative Writing & Poetry', desc: 'Poetry, storytelling, Hindi shayari, scriptwriting & lyrics.', icon: '✍️' },
    { id: 'philosophy', title: 'Philosophy & Life Wisdom', desc: 'Stoicism, Upanishads, existentialism, ethics & life guidance.', icon: '🧘' },
    { id: 'study', title: 'Master Exam & Study Tutor', desc: 'Step-by-step tutoring, concept breakdowns, practice quizzes.', icon: '📚' },
  ];

  const personalities: Array<{ id: PersonalityType; name: string; desc: string }> = [
    { id: 'friendly', name: 'Friendly', desc: 'Warm, approachable, empathetic, and always supportive.' },
    { id: 'calm', name: 'Calm', desc: 'Peaceful, soft-spoken, grounding, and relaxing pace.' },
    { id: 'funny', name: 'Funny', desc: 'Playful humor, witty banter, and fun responses.' },
    { id: 'motivational', name: 'Motivational', desc: 'Energetic, inspiring, and pushes you towards your goals.' },
    { id: 'intelligent', name: 'Intelligent', desc: 'Thoughtful, curious, analytical, and loves deep dives.' },
    { id: 'casual', name: 'Casual Friend', desc: 'Speaks like a close friend over coffee. Relaxed and real.' },
    { id: 'professional', name: 'Professional', desc: 'Crisp, structured, and focused while remaining polite.' },
  ];

  const playVoicePreview = (voiceName: GeminiVoiceName) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const isFemale = voiceName === 'Aoede' || voiceName === 'Kore';
    const utterance = new SpeechSynthesisUtterance(
      `Hello! I am Vaani. This is my ${voiceName} voice tone. Ready to talk whenever you are!`
    );
    utterance.pitch = isFemale ? 1.1 : 0.9;
    utterance.rate = localSettings.voiceSpeed || 1.0;
    utterance.volume = localSettings.voiceVolume || 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const handleGenderSelect = (gender: VoiceGender, defaultVoice: GeminiVoiceName) => {
    setLocalSettings({ ...localSettings, voiceGender: gender, voice: defaultVoice });
  };

  const handleSave = () => {
    onSaveSettings(localSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl bg-[#0c101a] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-teal-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">Settings & Voice Personas</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center px-6 border-b border-slate-800/80 overflow-x-auto no-scrollbar gap-2 py-2">
          {[
            { id: 'theme', label: 'Color Theme', icon: Palette },
            { id: 'voice', label: 'Voice & Gender', icon: Volume2 },
            { id: 'knowledge', label: 'Knowledge Domain', icon: BookOpen },
            { id: 'language', label: 'Language', icon: Globe },
            { id: 'personality', label: 'Personality', icon: Sparkles },
            { id: 'memory', label: 'Memory', icon: Brain },
            { id: 'database', label: 'Database & Storage', icon: Database },
            { id: 'privacy', label: 'API Key & Privacy', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 0. Color Theme Tab */}
          {activeTab === 'theme' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Select Luxury Color Theme
              </label>
              <p className="text-xs text-slate-400 mb-4">
                Choose your preferred glassmorphic palette. Changes will instantly update the Chrono-Orb, ambient mists, and borders.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {luxuryThemes.map((th) => (
                  <button
                    key={th.id}
                    onClick={() => setLocalSettings({ ...localSettings, theme: th.id })}
                    className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden ${
                      (localSettings.theme || 'gold') === th.id
                        ? 'bg-slate-900/90 border-amber-400/80 shadow-lg shadow-amber-500/10 scale-[1.02]'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {/* Color Banner */}
                    <div className={`h-2 w-full rounded-full bg-gradient-to-r ${th.previewClass} mb-3`} />
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${th.dot} shadow-sm`} />
                        <span className="font-bold text-sm text-white">{th.title}</span>
                      </div>
                      {(localSettings.theme || 'gold') === th.id && (
                        <Check className="w-4 h-4 text-amber-400" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{th.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 1. Voice & Gender Tab */}
          {activeTab === 'voice' && (
            <div className="space-y-6">
              {/* Gender Selector Section */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Voice Gender Selection
                </label>
                <GenderSelector
                  gender={localSettings.voiceGender || 'female'}
                  currentVoice={localSettings.voice}
                  onSelectGender={handleGenderSelect}
                  compact={false}
                />
              </div>

              {/* Gemini Voice Models */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  Google Gemini Voice Models
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {voices.map((v) => (
                    <div
                      key={v.name}
                      onClick={() => setLocalSettings({ ...localSettings, voice: v.name, voiceGender: v.gender })}
                      className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                        localSettings.voice === v.name
                          ? 'bg-teal-500/15 border-teal-500 text-teal-200 shadow-md shadow-teal-500/10'
                          : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{v.name}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-semibold">
                            {v.gender}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playVoicePreview(v.name);
                          }}
                          title="Preview Voice Tone"
                          className="p-1 rounded-lg bg-teal-500/20 text-teal-300 hover:bg-teal-500/30"
                        >
                          <Play className="w-3 h-3 fill-current" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{v.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                    <span>Voice Speed ({localSettings.voiceSpeed}x)</span>
                    <span className="text-slate-500">Normal: 1.0x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.5"
                    step="0.05"
                    value={localSettings.voiceSpeed}
                    onChange={(e) => setLocalSettings({ ...localSettings, voiceSpeed: parseFloat(e.target.value) })}
                    className="w-full accent-teal-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                    <span>Volume ({Math.round(localSettings.voiceVolume * 100)}%)</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.05"
                    value={localSettings.voiceVolume}
                    onChange={(e) => setLocalSettings({ ...localSettings, voiceVolume: parseFloat(e.target.value) })}
                    className="w-full accent-teal-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. Knowledge Domain Tab */}
          {activeTab === 'knowledge' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                AI Knowledge Domain & Specialty
              </label>
              <p className="text-xs text-slate-400 mb-4">
                Choose a specialized domain or keep Omniscient General AI for complete ChatGPT/Gemini capability.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {knowledgeDomains.map((kd) => (
                  <button
                    key={kd.id}
                    onClick={() => setLocalSettings({ ...localSettings, knowledgeDomain: kd.id })}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      (localSettings.knowledgeDomain || 'general') === kd.id
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-200 shadow-md shadow-cyan-500/10'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{kd.icon}</span>
                        <span className="font-bold text-sm text-white">{kd.title}</span>
                      </div>
                      {(localSettings.knowledgeDomain || 'general') === kd.id && (
                        <Check className="w-4 h-4 text-cyan-400" />
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{kd.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. Language Tab */}
          {activeTab === 'language' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Preferred Spoken Language
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'auto', title: 'Auto Detect (Recommended)', desc: 'Detects and adapts seamlessly across all 9 Indian and international languages.' },
                  { id: 'mr', title: 'मराठी (Marathi)', desc: 'Authentic conversational Marathi dialogue with Aarohi/Manohar neural voices.' },
                  { id: 'hi', title: 'हिन्दी (Hindi)', desc: 'Natural conversational Hindi & Hinglish phrases with Swara/Madhur neural voices.' },
                  { id: 'en', title: 'English (Indian)', desc: 'Primary responses in natural conversational English with Neerja/Prabhat neural voices.' },
                  { id: 'te', title: 'తెలుగు (Telugu)', desc: 'Fluent Telugu conversation with Shruti/Mohan neural voices.' },
                  { id: 'kn', title: 'ಕನ್ನಡ (Kannada)', desc: 'Expressive Kannada conversation with Sapna/Gagan neural voices.' },
                  { id: 'pa', title: 'ਪੰਜਾਬੀ (Punjabi)', desc: 'Energetic Punjabi conversation with Gurpreet/Ojas neural voices.' },
                  { id: 'ta', title: 'தமிழ் (Tamil)', desc: 'Authentic Tamil conversation with Pallavi/Valluvar neural voices.' },
                  { id: 'bn', title: 'বাংলা (Bengali)', desc: 'Sweet and melodious Bengali dialogue with Tanishaa/Bashkar neural voices.' },
                  { id: 'gu', title: 'ગુજરાતી (Gujarati)', desc: 'Warm Gujarati conversation with Dhwani/Niranjan neural voices.' },
                ].map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => setLocalSettings({ ...localSettings, language: lang.id as LanguageCode })}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      localSettings.language === lang.id
                        ? 'bg-amber-500/15 border-amber-500 text-amber-200 shadow-md shadow-amber-500/10'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-white">{lang.title}</span>
                      {localSettings.language === lang.id && <Check className="w-4 h-4 text-amber-400" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{lang.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Personality Tab */}
          {activeTab === 'personality' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                AI Companion Personality Style
              </label>
              <div className="space-y-2.5">
                {personalities.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setLocalSettings({ ...localSettings, personality: p.id })}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
                      localSettings.personality === p.id
                        ? 'bg-purple-500/15 border-purple-500 text-purple-200 shadow-sm'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{p.name}</span>
                        {localSettings.personality === p.id && (
                          <span className="px-2 py-0.5 text-[10px] bg-purple-500/20 text-purple-300 rounded-full">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{p.desc}</p>
                    </div>
                    {localSettings.personality === p.id && <Check className="w-5 h-5 text-purple-400" />}
                  </button>
                ))}
              </div>

              {/* Emotion Awareness Switch */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-slate-200">Emotion Awareness</span>
                  <p className="text-xs text-slate-400">
                    Adapts companion tone gently when you sound sad, excited, or stressed.
                  </p>
                </div>
                <button
                  onClick={() => setLocalSettings({ ...localSettings, emotionAwareness: !localSettings.emotionAwareness })}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                    localSettings.emotionAwareness ? 'bg-teal-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      localSettings.emotionAwareness ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Auto-Mute Microphone Switch */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-slate-200">Auto-Mute Microphone</span>
                  <p className="text-xs text-slate-400">
                    Automatically mutes your mic after you speak to block room echoes and background voices.
                  </p>
                </div>
                <button
                  onClick={() => setLocalSettings({ ...localSettings, autoMute: !localSettings.autoMute })}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                    localSettings.autoMute ? 'bg-purple-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      localSettings.autoMute ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* 5. Memory Tab */}
          {activeTab === 'memory' && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Default Memory Mode
              </label>
              <div className="grid grid-cols-1 gap-3">
                {[
                  { id: 'no-memory', title: 'No Memory', desc: 'Completely forgets everything as soon as the session ends.' },
                  { id: 'session', title: 'Session Memory', desc: 'Maintains short-term context during conversation, then clears.' },
                  { id: 'long-term', title: 'Long-Term Memory', desc: 'Stores user-approved facts and preferences in your browser.' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setLocalSettings({ ...localSettings, memoryMode: m.id as MemoryMode })}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      localSettings.memoryMode === m.id
                        ? 'bg-purple-500/15 border-purple-500 text-purple-200'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-white">{m.title}</span>
                      {localSettings.memoryMode === m.id && <Check className="w-4 h-4 text-purple-400" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{m.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5.5 Database & Storage Tab */}
          {activeTab === 'database' && (
            <DatabaseStudio />
          )}

          {/* 6. Privacy & API Key Tab */}
          {activeTab === 'privacy' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                <div className="flex items-center gap-2 mb-1">
                  <Key className="w-4 h-4 text-teal-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Server API Key Status
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      hasServerKey ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span className="text-xs text-slate-300 font-medium">
                    {hasServerKey
                      ? 'Server GEMINI_API_KEY is active and ready for Gemini Live WebSocket.'
                      : 'No server GEMINI_API_KEY found in .env. Running in built-in fallback companion mode.'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Custom Gemini API Key Override (Optional)
                </label>
                <input
                  type="password"
                  value={localSettings.customApiKey || ''}
                  onChange={(e) => setLocalSettings({ ...localSettings, customApiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className="w-full bg-slate-950 text-sm text-slate-100 p-3 rounded-xl border border-slate-800 focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="p-4 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-xs text-slate-300 space-y-2">
                <div className="font-semibold text-teal-200">Zero Secret Leakage Guarantee:</div>
                <p className="text-slate-400 leading-relaxed">
                  All live audio streams are proxied securely through your local Node.js backend. Secret keys are never exposed in browser HTML or public JavaScript bundles.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800/80 bg-slate-950/80 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-teal-500/20 transition-all"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
