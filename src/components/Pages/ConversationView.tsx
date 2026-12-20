import React, { useState, useEffect } from 'react';
import { VoiceState, UserSettings, EmotionState, LanguageCode, LuxuryTheme, StudyMaterial, StudyMode } from '../../types';
import { LiveVoiceOrb } from '../LiveVoiceOrb';
import { VoiceMicButton } from '../VoiceMicButton';
import { StudyUploader } from '../StudyUploader';
import { StudyModeToggle } from '../StudyModeToggle';
import { StateIndicator } from '../Avatar/StateIndicator';
import { VoiceWaveform } from '../Voice/VoiceWaveform';
import { Send, Volume2, Clock, Globe, Palette, Calendar, StopCircle, AlertTriangle } from 'lucide-react';

interface ConversationViewProps {
  voiceState: VoiceState;
  isActive: boolean;
  isMuted: boolean;
  currentEmotion: EmotionState;
  connectionError: string | null;
  settings: UserSettings;
  micAnalyser: AnalyserNode | null;
  outputAnalyser: AnalyserNode | null;
  isLiveConnected: boolean;
  isLiveConnecting: boolean;
  isLiveMuted: boolean;
  isBargeIn: boolean;
  typeOnlyMode: boolean;
  studyMode: StudyMode;
  activeMaterial: StudyMaterial | null;
  savedMaterials: StudyMaterial[];
  quizScore: number;
  weakTopics: string[];
  onToggleActive: () => void;
  onToggleMute: () => void;
  onToggleTypeOnly: () => void;
  onStudyModeChange: (mode: StudyMode) => void;
  onMaterialSelected: (material: StudyMaterial | null) => void;
  onMaterialsChange: (materials: StudyMaterial[]) => void;
  onInterrupt: () => void;
  onSendPromptText: (text: string) => void;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  onOpenFeedback: () => void;
}

export const ConversationView: React.FC<ConversationViewProps> = ({
  voiceState,
  currentEmotion,
  connectionError,
  settings,
  micAnalyser,
  outputAnalyser,
  isLiveConnected,
  isLiveConnecting,
  isLiveMuted,
  isBargeIn,
  typeOnlyMode,
  studyMode,
  activeMaterial,
  savedMaterials,
  quizScore,
  weakTopics,
  onToggleActive,
  onToggleMute,
  onToggleTypeOnly,
  onStudyModeChange,
  onMaterialSelected,
  onMaterialsChange,
  onInterrupt,
  onSendPromptText,
  onUpdateSettings,
}) => {
  const [textInput, setTextInput] = useState('');
  const [liveTime, setLiveTime] = useState<string>('');

  // Ticking digital clock in IST
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      };
      setLiveTime(new Intl.DateTimeFormat('en-IN', options).format(now));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Luxury Color Themes
  const luxuryThemes: Array<{ id: LuxuryTheme; label: string; dot: string }> = [
    { id: 'gold', label: '24K Gold', dot: 'bg-amber-400' },
    { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-400' },
    { id: 'sapphire', label: 'Sapphire', dot: 'bg-blue-400' },
    { id: 'ruby', label: 'Ruby', dot: 'bg-rose-400' },
    { id: 'amethyst', label: 'Amethyst', dot: 'bg-purple-400' },
    { id: 'cyan', label: 'Cyan', dot: 'bg-cyan-400' },
  ];

  // Language Lists
  const languages: Array<{ code: LanguageCode; label: string; name: string }> = [
    { code: 'mr', label: '🇮🇳 मराठी', name: 'Marathi' },
    { code: 'hi', label: '🇮🇳 हिन्दी', name: 'Hindi' },
    { code: 'en', label: '🌐 English', name: 'English' },
    { code: 'te', label: '🇮🇳 తెలుగు', name: 'Telugu' },
    { code: 'kn', label: '🇮🇳 ಕನ್ನಡ', name: 'Kannada' },
    { code: 'pa', label: '🇮🇳 ਪੰਜਾਬੀ', name: 'Punjabi' },
    { code: 'ta', label: '🇮🇳 தமிழ்', name: 'Tamil' },
    { code: 'bn', label: '🇮🇳 বাংলা', name: 'Bengali' },
    { code: 'gu', label: '🇮🇳 ગુજરાતી', name: 'Gujarati' },
  ];

  // Curated Multi-Language Starter Suggestions including Context Memory & Recall
  const marathiChips = [
    { label: "💬 मी आधी काय विचारलं होतं?", text: "मी आधी कोणता प्रश्न विचारला होता आणि आपण काय चर्चा केली होती?" },
    { label: "🏛️ NIAT पुणे बद्दल सांगा", text: "NIAT पुणे इन्स्टिट्यूट बद्दल माहिती सांगा." },
    { label: "⏰ आत्ता किती वाजले?", text: "आत्ता किती वाजले आहेत आणि आजची तारीख काय आहे?" },
    { label: "🎉 आज कोणता सण आहे?", text: "आज कोणता सण आहे आणि आगामी सण कोणते आहेत?" },
    { label: "👑 छत्रपती शिवाजी महाराज सुविचार", text: "मला छत्रपती शिवाजी महाराजांचा एक तेजस्वी सुविचार सांगा." },
    { label: "🌤️ पुण्यात आजचे हवामान?", text: "पुण्यात आजचे हवामान कसे आहे?" },
  ];

  const hindiChips = [
    { label: "💬 मैंने पिछला सवाल क्या पूछा था?", text: "मैंने पिछला सवाल क्या पूछा था और हमारी क्या बात हुई थी?" },
    { label: "🏛️ NIAT पुणे के बारे में बताओ", text: "NIAT पुणे इंस्टीट्यूट के बारे में बताओ।" },
    { label: "⏰ अभी कितने बजे हैं?", text: "अभी कितने बजे हैं और आज कौन सा दिन और तारीख है?" },
    { label: "🎉 आज कौन सा त्योहार है?", text: "आज कौन सा त्योहार है और आने वाले त्योहार कौन से हैं?" },
    { label: "✨ खूबसूरत प्रेरक विचार", text: "मुझे एक बहुत प्यारा और मोटिवेशनल सुविचार सुनाओ!" },
    { label: "🌤️ आज का मौसम कैसा है?", text: "आज का मौसम और तापमान कैसा है?" },
  ];

  const englishChips = [
    { label: "💬 What was our last chat?", text: "What did I just ask you earlier and what was our conversation about?" },
    { label: "🏛️ Tell me about NIAT Pune", text: "Tell me about NIAT Pune and who built you." },
    { label: "⏰ What is the current time?", text: "What is the exact time right now and today's date?" },
    { label: "🎉 Today's Indian Festivals?", text: "Which Indian festival or observance is today?" },
    { label: "✨ Daily Inspirational Quote", text: "Give me an inspiring thought for today." },
    { label: "🌤️ Live Weather Report", text: "What is the live weather forecast today?" },
  ];

  const teluguChips = [
    { label: "⏰ సమయం ఎంత అయింది?", text: "ఇప్పుడు సమయం ఎంత మరియు ఈ రోజు తేదీ ఏమిటి?" },
    { label: "🎉 ఈ రోజు పండుగ ఏమిటి?", text: "ఈ రోజు ఏ పండుగ మరియు రాబోయే పండుగలు ఏమిటి?" },
    { label: "🌤️ వాతావరణం ఎలా ఉంది?", text: "ఈ రోజు వాతావరణం మరియు ఉష్ణోగ్రత ఎలా ఉంది?" },
    { label: "😄 మంచి తెలుగు జోక్", text: "నాకు ఒక నవ్వు తెప్పించే మంచి తెలుగు జోక్ చెప్పు!" },
    { label: "✨ స్ఫూర్తిదాయకమైన సూక్తి", text: "నాకు ఒక మంచి స్ఫూర్తిదాయకమైన మాట చెప్పు!" },
  ];

  const kannadaChips = [
    { label: "⏰ ಈಗ ಸಮಯ ಎಷ್ಟು?", text: "ಈಗ ಸಮಯ ಎಷ್ಟು ಮತ್ತು ಇಂದಿನ ದಿನಾಂಕವೇನು?" },
    { label: "🎉 ಇಂದು ಯಾವ ಹಬ್ಬ?", text: "ಇಂದು ಯಾವ ಹಬ್ಬ ಮತ್ತು ಮುಂಬರುವ ಹಬ್ಬಗಳು ಯಾವುವು?" },
    { label: "🌤️ ಹವಾಮಾನ ಹೇಗಿದೆ?", text: "ಇಂದಿನ ಹವಾಮಾನ ಮತ್ತು ತಾಪಮಾನ ಹೇಗಿದೆ?" },
    { label: "😄 ಕನ್ನಡ ಹಾಸ್ಯ", text: "ನನಗೆ ಒಂದು ಮೋಜಿನ ಕನ್ನಡ ಜೋಕ್ ಹೇಳು!" },
    { label: "✨ ಪ್ರೇರಣಾದಾಯಕ ಮಾತು", text: "ನನಗೆ ಒಂದು ಒಳ್ಳೆಯ ಪ್ರೇರಣಾದಾಯಕ ಮಾತು ಹೇಳು!" },
  ];

  const punjabiChips = [
    { label: "⏰ ਹੁਣ ਕਿੰਨੇ ਵਜੇ ਹਨ?", text: "ਹੁਣ ਕਿੰਨੇ ਵਜੇ ਹਨ ਅਤੇ ਅੱਜ ਦੀ ਤਾਰੀਖ ਕੀ ਹੈ?" },
    { label: "🎉 ਅੱਜ ਕਿਹੜਾ ਤਿਉਹਾਰ ਹੈ?", text: "ਅੱਜ ਕਿਹੜਾ ਤਿਉਹਾਰ ਹੈ ਅਤੇ ਆਉਣ ਵਾਲੇ ਤਿਉਹਾਰ ਕਿਹੜੇ ਹਨ?" },
    { label: "🌤️ ਮੌਸਮ ਕਿਵੇਂ ਹੈ?", text: "ਅੱਜ ਦਾ ਮੌਸਮ ਅਤੇ ਤਾਪਮਾਨ ਕਿਵੇਂ ਹੈ?" },
    { label: "😄 ਪੰਜਾਬੀ ਚੁਟਕਲਾ", text: "ਮੈਨੂੰ ਇੱਕ ਵਧੀਆ ਪੰਜਾਬੀ ਚੁਟਕਲਾ ਸੁਣਾਓ!" },
    { label: "✨ ਪ੍ਰੇਰਣਾਦਾਇਕ ਵਿਚਾਰ", text: "ਮੈਨੂੰ ਇੱਕ ਸੁੰਦਰ ਪ੍ਰੇਰਣਾਦਾਇਕ ਵਿਚਾਰ ਸੁਣਾਓ!" },
  ];

  const tamilChips = [
    { label: "⏰ இப்போது நேரம் என்ன?", text: "இப்போது நேரம் என்ன மற்றும் இன்றைய தேதி என்ன?" },
    { label: "🎉 இன்று என்ன பண்டிகை?", text: "இன்று என்ன சிறப்பு விழா அல்லது பண்டிகை?" },
    { label: "🌤️ இன்றைய வானிலை?", text: "இன்றைய வானிலை மற்றும் வெப்பநிலை எப்படி இருக்கிறது?" },
    { label: "😄 தமிழ் நகைச்சுவை", text: "எனக்கு ஒரு நல்ல தமிழ் நகைச்சுவை சொல்லுங்க!" },
    { label: "✨ ஊக்கமளிக்கும் வரிகள்", text: "எனக்கு ஒரு அழகான ஊக்கமளிக்கும் பொன்மொழி கூறுங்கள்!" },
  ];

  const bengaliChips = [
    { label: "⏰ এখন কয়টা বাজে?", text: "এখন কটা বাজে এবং আজকের তারিখ ও দিন কি?" },
    { label: "🎉 আজ কি উৎসব?", text: "আজকের বিশেষ উৎসব ও আসন্ন উৎসব কি কি?" },
    { label: "🌤️ আজকের আবহাওয়া?", text: "আজকের আবহাওয়া এবং তাপমাত্রা কেমন?" },
    { label: "😄 মজার কৌতুক", text: "আমাকে একটি চমৎকার বাংলা কৌতুক শোনাও!" },
    { label: "✨ অনুপ্রেরণামূলক বাণী", text: "আমাকে একটি সুন্দর অনুপ্রেরণামূলক বাণী শোনাও!" },
  ];

  const gujaratiChips = [
    { label: "⏰ અત્યારે કેટલા વાગ્યા?", text: "અત્યારે કેટલા વાગ્યા છે અને આજની તારીખ કઈ છે?" },
    { label: "🎉 આજે કયો તહેવાર છે?", text: "આજે કયો તહેવાર છે અને આગામી તહેવારો કયા છે?" },
    { label: "🌤️ આજનું હવામાન?", text: "આજનું હવામાન અને તાપમાન કેવું છે?" },
    { label: "😄 મજેદાર જોક", text: "મને એક સરસ અને હસાવતો ગુજરાતી જોક સંભળાવો!" },
    { label: "✨ સુંદર સુવિચાર", text: "મને એક પ્રેરણાદાયી સુંદર સુવિચાર કહો!" },
  ];

  const getChips = () => {
    switch (settings.language) {
      case 'mr': return marathiChips;
      case 'hi': return hindiChips;
      case 'te': return teluguChips;
      case 'kn': return kannadaChips;
      case 'pa': return punjabiChips;
      case 'ta': return tamilChips;
      case 'bn': return bengaliChips;
      case 'gu': return gujaratiChips;
      default: return englishChips;
    }
  };

  const currentChips = getChips();

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSendPromptText(textInput.trim());
    setTextInput('');
  };

  return (
    <div className="flex-1 flex flex-col justify-between max-w-4xl mx-auto w-full px-4 py-2 min-h-[calc(100vh-70px)]">
      {/* Notice Banner if any */}
      {connectionError && (
        <div className="mb-2 p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center gap-3 text-rose-300 text-sm animate-fade-in shadow-lg backdrop-blur-md">
          <p className="text-xs text-rose-300/90">{connectionError}</p>
        </div>
      )}

      {/* Floating Royal HUD Widget: Live Clock & Indian Calendar Badge */}
      <div className="flex items-center justify-center gap-2 mb-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B0F17]/90 border border-amber-500/25 text-amber-200 text-xs font-semibold shadow-lg backdrop-blur-xl">
          <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          <span className="font-mono text-amber-300">{liveTime || 'IST Live'}</span>
          <span className="w-px h-3 bg-amber-500/30" />
          <Calendar className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-300">Shravan Season • Indian Calendar</span>
        </div>
      </div>

      {/* Center AI Avatar & Visualizer */}
      <div className="flex-1 flex flex-col items-center justify-center w-full my-auto text-center">
        {/* Top Control Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2 max-w-full">
          <StateIndicator state={voiceState} />

          {/* Voice Gender Toggle */}
          <button
            type="button"
            onClick={() => onUpdateSettings({ voiceGender: settings.voiceGender === 'female' ? 'male' : 'female' })}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#0B0F17]/90 border border-amber-500/20 text-amber-200 hover:border-amber-500/40 transition-colors shadow-sm cursor-pointer"
          >
            <span>{settings.voiceGender === 'female' ? '👩 Female Voice' : '👨 Male Voice'}</span>
          </button>

          {/* Audio Test */}
          <button
            type="button"
            onClick={() => {
              const testMsg = settings.language === 'te' ? "నమస్కారం వాణి! ఎలా ఉన్నారు?" 
                : settings.language === 'kn' ? "ನಮಸ್ಕಾರ ವಾಣಿ! ಹೇಗಿದ್ದೀರಾ?" 
                : settings.language === 'pa' ? "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਵਾਣੀ ਜੀ! ਕਿਵੇਂ ਹੋ?" 
                : settings.language === 'ta' ? "வணக்கம் வாணி! எப்படி இருக்கிறீர்கள்?"
                : settings.language === 'bn' ? "নমস্কার বাণী! আপনি কেমন আছেন?"
                : settings.language === 'gu' ? "નમસ્તે વાણી! તમે કેમ છો?"
                : settings.language === 'mr' ? "नमस्कार वाणी! काय चाललंय?" 
                : settings.language === 'hi' ? "नमस्ते वाणी! आप कैसी हैं?" 
                : "Hey Vaani! How are you today?";
              onSendPromptText(testMsg);
            }}
            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Test Sound</span>
          </button>
        </div>

        {/* 1-Click Luxury Color Theme Palette Bar */}
        <div className="mb-2 w-full max-w-2xl overflow-x-auto no-scrollbar py-0.5">
          <div className="flex items-center justify-center gap-1.5 min-w-max mx-auto bg-[#070A10]/90 border border-amber-500/25 rounded-full p-1 shadow-inner">
            <div className="flex items-center gap-1 px-2 text-[11px] text-amber-300 font-bold">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              <span>Theme:</span>
            </div>
            {luxuryThemes.map((th) => {
              const isSelected = (settings.theme || 'gold') === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: th.id })}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/25 text-white border border-amber-400 shadow-md shadow-amber-500/20 scale-105'
                      : 'text-slate-400 hover:text-amber-200 hover:bg-slate-800/60'
                  }`}
                  title={th.label}
                >
                  <span className={`w-2 h-2 rounded-full ${th.dot} shadow-sm`} />
                  <span>{th.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Complete Indian Language Switcher Pills */}
        <div className="mb-2 w-full max-w-2xl overflow-x-auto no-scrollbar py-1">
          <div className="flex items-center justify-center gap-1.5 min-w-max mx-auto bg-[#070A10]/95 border border-amber-500/30 rounded-full p-1 shadow-inner">
            <div className="flex items-center gap-1 px-2 text-[11px] text-amber-400 font-bold">
              <Globe className="w-3.5 h-3.5" />
              <span>Language:</span>
            </div>
            {languages.map((lang) => {
              const isSelected = settings.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdateSettings({ language: lang.code })}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 shadow-md shadow-amber-500/25 scale-105'
                      : 'text-slate-400 hover:text-amber-200 hover:bg-amber-500/10'
                  }`}
                  title={lang.name}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Real-Time Gemini Live Orb Visualizer */}
        <div className="relative my-1">
          <LiveVoiceOrb
            voiceState={voiceState}
            micAnalyser={micAnalyser}
            outputAnalyser={outputAnalyser}
            isBargeIn={isBargeIn}
            size={250}
            theme={settings.theme}
          />
        </div>

        {/* Real-time Waveform */}
        <div className="mt-1 mb-1">
          <VoiceWaveform analyserNode={outputAnalyser || micAnalyser} voiceState={voiceState} />
        </div>

        {/* Active Study Weak Topics Indicator (Voice Quiz Mode) */}
        {studyMode === 'quiz' && weakTopics.length > 0 && (
          <div className="mt-1 mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 max-w-md truncate">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span className="truncate">Review topics: {weakTopics.join(', ')}</span>
          </div>
        )}

        {/* Live Subtitle Guidance */}
        <div className="text-xs text-slate-400 font-medium tracking-wide">
          {voiceState === 'SPEAKING' ? (
            <div className="text-amber-300 font-semibold animate-pulse flex items-center justify-center gap-2">
              <span>● {isLiveConnected ? 'Vaani is speaking live (speak anytime to interrupt)...' : 'Vaani is answering in voice...'}</span>
              <button 
                onClick={onInterrupt} 
                className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] hover:bg-rose-500/30 flex items-center gap-1 cursor-pointer transition-all"
              >
                <StopCircle className="w-3 h-3" />
                <span>Stop Audio</span>
              </button>
            </div>
          ) : voiceState === 'CONNECTING' ? (
            <span className="text-amber-300 font-semibold animate-pulse">● Connecting to Gemini Live API...</span>
          ) : voiceState === 'LISTENING' ? (
            <span className="text-emerald-300 font-semibold">● Listening live — speak naturally or type below</span>
          ) : voiceState === 'THINKING' ? (
            <span className="text-amber-400 font-semibold animate-pulse">● Thinking & synthesizing response...</span>
          ) : (
            <span className="text-slate-400">
              {typeOnlyMode
                ? 'Type-Only fallback active — tap Live Call anytime for real-time voice'
                : 'Tap Live Call for Gemini Live voice, or type any question below 🔊'}
            </span>
          )}
        </div>
      </div>

      {/* Interactive Starter Conversation Chips */}
      <div className="my-2">
        <div className="flex items-center justify-center gap-2 overflow-x-auto py-1.5 no-scrollbar">
          {currentChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSendPromptText(chip.text)}
              className="flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0B0F17]/90 hover:bg-[#131926] text-amber-100/90 border border-amber-500/20 hover:border-amber-500/50 transition-all transform hover:-translate-y-0.5 shadow-md backdrop-blur-md cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Study Mode Switcher above the Chat Dock */}
      <div className="mb-1.5">
        <StudyModeToggle
          mode={studyMode}
          onChange={onStudyModeChange}
          quizScore={quizScore}
          weakTopicsCount={weakTopics.length}
        />
      </div>

      {/* Bottom Permanent Luxury Unified Voice + Study Upload + Text Dock */}
      <div className="w-full max-w-2xl mx-auto pb-3 pt-1">
        <form onSubmit={handleSend} className="relative w-full flex items-center gap-2 bg-[#0B0F17]/95 border border-amber-500/40 rounded-2xl p-2 sm:p-2.5 shadow-2xl backdrop-blur-2xl transition-all focus-within:border-amber-400 focus-within:shadow-amber-500/20">
          {/* Study Material Uploader (PDF / PNG / JPG / WEBP, max 10 MB) */}
          <StudyUploader
            activeMaterial={activeMaterial}
            savedMaterials={savedMaterials}
            onMaterialSelected={onMaterialSelected}
            onMaterialsChange={onMaterialsChange}
          />

          {/* Gemini Live Controls: Start/Stop Call, Mute Mic, Fallback to Type-Only */}
          {!typeOnlyMode ? (
            <VoiceMicButton
              isConnected={isLiveConnected}
              isConnecting={isLiveConnecting}
              isMuted={isLiveMuted}
              typeOnlyMode={typeOnlyMode}
              onToggleCall={onToggleActive}
              onToggleMute={onToggleMute}
              onToggleTypeOnly={onToggleTypeOnly}
            />
          ) : (
            <VoiceMicButton
              isConnected={false}
              isConnecting={false}
              isMuted={false}
              typeOnlyMode={true}
              onToggleCall={() => {
                onToggleTypeOnly();
                onToggleActive();
              }}
              onToggleMute={onToggleMute}
              onToggleTypeOnly={onToggleTypeOnly}
            />
          )}

          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              isLiveConnected
                ? "Type to send alongside live voice..." :
              settings.language === 'te' ? "ఇక్కడ మీ ప్రశ్న రాయండి (వాణి వాయిస్‌లో సమాధానం ఇస్తుంది)..." :
              settings.language === 'kn' ? "ಇಲ್ಲಿ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ (ವಾಣಿ ಧ್ವನಿಯಲ್ಲಿ ಉತ್ತರಿಸುತ್ತದೆ)..." :
              settings.language === 'pa' ? "ਇੱਥੇ ਆਪਣਾ ਸਵਾਲ ਲਿਖੋ (ਵਾਣੀ ਆਵਾਜ਼ ਵਿੱਚ ਜਵਾਬ ਦੇਵੇਗੀ)..." :
              settings.language === 'ta' ? "இங்கே உங்கள் கேள்வியை தட்டச்சு செய்க (வாணி குரலில் பதில் கூறுவார்)..." :
              settings.language === 'bn' ? "এখানে প্রশ্ন লিখুন (বাণী কণ্ঠে উত্তর দেবে)..." :
              settings.language === 'gu' ? "અહીં તમારો પ્રશ્ન લખો (વાણી અવાજમાં જવાબ આપશે)..." :
              settings.language === 'mr' ? "इथे प्रश्न टाईप करा (वाणी आवाजात उत्तर देईल)..." :
              settings.language === 'hi' ? "यहाँ सवाल लिखें (वाणी आवाज़ में उत्तर देगी)..." :
              "Type anything — Vaani speaks the answer in voice..."
            }
            className="flex-1 min-w-0 bg-transparent px-2 sm:px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
          />

          {voiceState === 'SPEAKING' ? (
            <button
              type="button"
              onClick={onInterrupt}
              className="px-3 sm:px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer flex-shrink-0"
              title="Stop voice playback"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stop Audio</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!textInput.trim()}
              className="px-3.5 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-amber-500/25 hover:scale-105 cursor-pointer flex-shrink-0"
            >
              <span className="hidden sm:inline">{isLiveConnected ? 'Send' : 'Speak Answer'}</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
