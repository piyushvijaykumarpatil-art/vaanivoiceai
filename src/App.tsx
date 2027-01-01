import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthModal } from './components/AuthModal';
import { Navbar, type AppRoute } from './components/Navbar';
import { Home } from './pages/Home';
import { ChatPage } from './pages/Chat';
import { Voices } from './pages/Voices';
import { About } from './pages/About';
import { SettingsModal } from './components/SettingsModal';
import { ModePalette } from './components/ModePalette';
import { type ChatDisplayMessage } from './components/ChatMessageList';
import { useMemory } from './hooks/useMemory';
import { useGeminiLive } from './hooks/useGeminiLive';
import {
  checkServerHealth,
  saveSessionToDB,
  streamChatMessage,
  type AttachedImageData,
} from './services/apiService';
import {
  analyzeAndSaveStudyFile,
  listStudyMaterials,
} from './services/studyService';
import type { VaaniModeDefinition } from './config/modes';
import type {
  LanguageCode,
  StudyMaterial,
  StudyMode,
  TranscriptMessage,
  UserSettings,
  VoiceState,
} from './types';

const SETTINGS_KEY = 'vaani_user_settings';
const SESSION_KEY = 'vaani_active_session_id';

const DEFAULT_SETTINGS: UserSettings = {
  voice: 'Aoede',
  voiceGender: 'female',
  language: 'en',
  personality: 'friendly',
  knowledgeDomain: 'general',
  theme: 'gold',
  memoryMode: 'session',
  voiceSpeed: 1.0,
  voiceVolume: 1.0,
  voicePitch: 1.0,
  emotionAwareness: true,
  showTranscriptByDefault: true,
  soundEffects: true,
  autoDetectLanguage: false,
  autoMute: false,
  autoPlayReplies: true,
};

function getRouteFromPath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/chat') return 'chat';
  if (clean === '/voices') return 'voices';
  if (clean === '/about') return 'about';
  return 'home';
}

const SPEECH_LOCALE: Record<LanguageCode, string> = {
  auto: 'en-IN',
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  pa: 'pa-IN',
  ml: 'ml-IN',
  or: 'or-IN',
};

const CHAT_HISTORY_PREFIX = 'vaani_chat_history_';
const MAX_SAVED_MESSAGES = 80;

function getUserChatKey(userId: string): string {
  return `${CHAT_HISTORY_PREFIX}${userId}`;
}

function loadUserMessages(userId: string): ChatDisplayMessage[] {
  try {
    const raw = localStorage.getItem(getUserChatKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object' && m.id && m.sender && typeof m.text === 'string'))
      .map((m) => ({
        ...(m as unknown as ChatDisplayMessage),
        timestamp: m.timestamp ? new Date(String(m.timestamp)) : new Date(),
        isPartial: false,
      }));
  } catch {
    return [];
  }
}

function saveUserMessages(userId: string, msgs: ChatDisplayMessage[]): void {
  try {
    const clean = msgs
      .filter((m) => !m.isPartial && !m.isError)
      .slice(-MAX_SAVED_MESSAGES)
      .map((m) => {
        // Avoid blowing localStorage quota with huge raw base64 image payloads
        const copy: Record<string, unknown> = {
          id: m.id,
          sender: m.sender,
          text: m.text,
          timestamp: m.timestamp instanceof Date ? m.timestamp.toISOString() : new Date().toISOString(),
        };
        if (m.language) copy.language = m.language;
        if (m.emotion) copy.emotion = m.emotion;
        return copy;
      });
    localStorage.setItem(getUserChatKey(userId), JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function clearUserMessages(userId: string): void {
  try {
    localStorage.removeItem(getUserChatKey(userId));
  } catch {
    // Ignore storage errors
  }
}

function AppContent() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromPath(window.location.pathname));
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [ghostMode, setGhostMode] = useState(false);
  const [activeOsMode, setActiveOsMode] = useState<VaaniModeDefinition | null>(null);

  const [hasServerKey, setHasServerKey] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [studyMode, setStudyMode] = useState<StudyMode>('normal');
  const [activeMaterial, setActiveMaterial] = useState<StudyMaterial | null>(null);
  const [savedMaterials, setSavedMaterials] = useState<StudyMaterial[]>([]);
  const [attachedImage, setAttachedImage] = useState<AttachedImageData | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [typeOnlyMode, setTypeOnlyMode] = useState(false);
  const [messages, setMessages] = useState<ChatDisplayMessage[]>([]);
  const [isSpeakingLocal, setIsSpeakingLocal] = useState(false);

  const chatAbortRef = useRef<AbortController | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioAbortRef = useRef<AbortController | null>(null);
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const { memories, setMemoryMode } = useMemory();

  const requireAuth = useCallback((): boolean => {
    if (!user) {
      openAuthModal();
      return false;
    }
    return true;
  }, [user, openAuthModal]);

  const [sessionId] = useState<string>(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) return saved;
    const newId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    localStorage.setItem(SESSION_KEY, newId);
    return newId;
  });

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const targetPath = next === 'home' ? '/' : `/${next}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Global Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Persist user settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
    setMemoryMode(ghostMode ? 'no-memory' : settings.memoryMode);
  }, [settings, ghostMode, setMemoryMode]);

  // Initial health & per-user saved study materials check (resets cleanly on user switch)
  useEffect(() => {
    checkServerHealth().then((health) => {
      setHasServerKey(health.hasApiKey);
    });
  }, []);

  const hydratedUserRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveMaterial(null);
    if (!user?.id) {
      hydratedUserRef.current = null;
      setMessages([]);
      setSavedMaterials([]);
      return;
    }
    hydratedUserRef.current = user.id;
    setMessages(loadUserMessages(user.id));
    listStudyMaterials().then((mats) => {
      setSavedMaterials(mats);
    });
  }, [user?.id]);

  // Persist messages strictly per user (user-wise) whenever they change
  useEffect(() => {
    if (!user?.id || hydratedUserRef.current !== user.id) return;
    if (ghostMode || settings.memoryMode === 'no-memory') return;
    saveUserMessages(user.id, messages);
  }, [messages, user?.id, ghostMode, settings.memoryMode]);

  const handleLiveTranscriptUpdate = useCallback((msg: TranscriptMessage) => {
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === msg.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...msg };
        return next;
      }
      return [...prev, msg];
    });
  }, []);

  const {
    liveState,
    isLiveConnected,
    isLiveConnecting,
    isLiveMuted,
    liveError,
    liveMicAnalyser,
    liveOutputAnalyser,
    quizScore,
    weakTopics,
    connectLive,
    disconnectLive,
    toggleLiveMute,
    interruptLivePlayback,
    sendRealtimeText,
  } = useGeminiLive({
    settings,
    memories,
    studyMode,
    activeMaterial,
    onTranscriptUpdate: handleLiveTranscriptUpdate,
  });

  useEffect(() => {
    if (liveError) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: 'ai',
          text: `Voice connection issue: ${liveError}`,
          timestamp: new Date(),
          isError: true,
        },
      ]);
    }
  }, [liveError]);

  const stopBrowserSpeech = useCallback(() => {
    audioAbortRef.current?.abort();
    audioAbortRef.current = null;
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.src = '';
      } catch {}
      audioPlayerRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingLocal(false);
  }, []);

  const speakBrowserText = useCallback(
    async (rawText: string) => {
      if (!rawText.trim()) return;
      stopBrowserSpeech();

      const cleaned = rawText
        .replace(/\$\$[\s\S]*?\$\$/g, ' ')
        .replace(/\$[^$]*\$/g, ' ')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/[*#_`~[\]]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 900);
      if (!cleaned) return;

      // 1. Try Gemini TTS (/api/tts) with the EXACT SAME voice as Live Call
      const preferredVoice =
        settings.voice || (settings.voiceGender === 'male' ? 'Puck' : 'Aoede');
      const controller = new AbortController();
      audioAbortRef.current = controller;
      try {
        setIsSpeakingLocal(true);
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            text: cleaned,
            language: settings.language === 'auto' ? 'en' : settings.language,
            gender: settings.voiceGender || 'female',
            voice: preferredVoice,
            rate: settings.voiceSpeed || 1.0,
          }),
        });
        if (res.ok) {
          const blob = await res.blob();
          if (blob.size > 200 && !controller.signal.aborted) {
            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            audio.playbackRate = Math.max(0.75, Math.min(1.5, settings.voiceSpeed || 1.0));
            audioPlayerRef.current = audio;
            audio.onended = () => {
              URL.revokeObjectURL(url);
              setIsSpeakingLocal(false);
            };
            audio.onerror = () => {
              URL.revokeObjectURL(url);
              setIsSpeakingLocal(false);
            };
            await audio.play();
            return;
          }
        }
      } catch {
        if (controller.signal.aborted) {
          setIsSpeakingLocal(false);
          return;
        }
      }

      // 2. Browser speechSynthesis fallback with explicit matching locale voice
      if (!('speechSynthesis' in window)) {
        setIsSpeakingLocal(false);
        return;
      }
      const targetLocale = SPEECH_LOCALE[settings.language] || 'en-IN';
      const langPrefix = targetLocale.split('-')[0].toLowerCase();
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));

      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = targetLocale;
      if (matchedVoice) utter.voice = matchedVoice;
      utter.rate = settings.voiceSpeed || 1.0;
      utter.pitch = settings.voicePitch || 1.0;
      utter.onstart = () => setIsSpeakingLocal(true);
      utter.onend = () => setIsSpeakingLocal(false);
      utter.onerror = () => setIsSpeakingLocal(false);
      window.speechSynthesis.speak(utter);
    },
    [settings.language, settings.voiceGender, settings.voiceSpeed, settings.voicePitch, stopBrowserSpeech]
  );

  const handleToggleCall = useCallback(() => {
    if (!requireAuth()) return;
    if (isLiveConnected || isLiveConnecting) {
      disconnectLive();
    } else {
      connectLive();
    }
  }, [requireAuth, isLiveConnected, isLiveConnecting, connectLive, disconnectLive]);

  const handleStopStreaming = useCallback(() => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    setIsStreaming(false);
    interruptLivePlayback();
    stopBrowserSpeech();
  }, [interruptLivePlayback, stopBrowserSpeech]);

  const runStreamingChat = useCallback(
    async (promptText: string, explicitImage?: AttachedImageData) => {
      if (!requireAuth()) return;
      const trimmed = promptText.trim();
      const imageToSend = explicitImage || attachedImage || undefined;
      if (!trimmed && !imageToSend) return;

      const userLabel =
        trimmed || `Solve uploaded image${imageToSend?.filename ? ` (${imageToSend.filename})` : ''}`;

      const userMsgId = `u_${Date.now()}`;
      const botMsgId = `a_${Date.now() + 1}`;

      const historyPayload = messages
        .filter((m) => !m.isError && m.text.trim())
        .slice(-10)
        .map((m) => ({
          role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
          parts: [{ text: m.text }],
        }));

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          sender: 'user',
          text: userLabel,
          timestamp: new Date(),
        },
        {
          id: botMsgId,
          sender: 'ai',
          text: '',
          timestamp: new Date(),
          isPartial: true,
        },
      ]);

      if (!explicitImage && attachedImage) {
        setAttachedImage(null);
      }

      chatAbortRef.current?.abort();
      const controller = new AbortController();
      chatAbortRef.current = controller;
      setIsStreaming(true);

      try {
        const effectivePrompt = activeOsMode
          ? `[Active Mode: ${activeOsMode.title} — ${activeOsMode.systemPrompt}]\n\n${trimmed}`
          : trimmed;

        const materialContext = activeMaterial
          ? [
              `Title: ${activeMaterial.title}`,
              `Topic: ${activeMaterial.topic}`,
              activeMaterial.summary ? `Summary:\n${activeMaterial.summary}` : '',
              activeMaterial.extractedQuestions.length > 0
                ? `Questions:\n${activeMaterial.extractedQuestions
                    .slice(0, 25)
                    .map((q, i) => `${i + 1}. ${q}`)
                    .join('\n')}`
                : '',
              activeMaterial.rawText
                ? `Document Text:\n${activeMaterial.rawText.slice(0, 4500)}`
                : '',
            ]
              .filter(Boolean)
              .join('\n\n')
          : undefined;

        const fullReply = await streamChatMessage({
          message: effectivePrompt || 'Please solve all visible questions step by step.',
          history: historyPayload,
          language: settings.language,
          personality: settings.personality,
          studyMode,
          hasActiveMaterial: Boolean(activeMaterial),
          materialContext,
          inlineData: imageToSend,
          signal: controller.signal,
          onChunk: (partial) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === botMsgId ? { ...m, text: partial, isPartial: true } : m))
            );
          },
        });

        setMessages((prev) =>
          prev.map((m) => (m.id === botMsgId ? { ...m, text: fullReply, isPartial: false } : m))
        );

        if ((settings.autoPlayReplies ?? true) && !typeOnlyMode && !isLiveConnected) {
          speakBrowserText(fullReply);
        }

        if (!ghostMode && settings.memoryMode !== 'no-memory') {
          const updatedMsgs: TranscriptMessage[] = [
            ...messages.slice(-20),
            { id: userMsgId, sender: 'user', text: userLabel, timestamp: new Date() },
            { id: botMsgId, sender: 'ai', text: fullReply, timestamp: new Date() },
          ];
          void saveSessionToDB({
            id: sessionId,
            title: userLabel.slice(0, 48),
            startedAt: new Date().toISOString(),
            durationSeconds: 0,
            language: settings.language,
            personality: settings.personality,
            messages: updatedMsgs,
            messageCount: updatedMsgs.length,
          }).catch(() => {});
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.name === 'AbortError'
            ? 'Generation stopped.'
            : err instanceof Error
            ? err.message
            : 'Request failed.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? {
                  ...m,
                  text: msg,
                  isPartial: false,
                  isError: !(err instanceof Error && err.name === 'AbortError'),
                }
              : m
          )
        );
      } finally {
        setIsStreaming(false);
        if (chatAbortRef.current === controller) {
          chatAbortRef.current = null;
        }
      }
    },
    [
      attachedImage,
      messages,
      activeOsMode,
      activeMaterial,
      settings.language,
      settings.personality,
      settings.autoPlayReplies,
      settings.memoryMode,
      studyMode,
      typeOnlyMode,
      isLiveConnected,
      ghostMode,
      sessionId,
      speakBrowserText,
    ]
  );

  const handleUnifiedSend = useCallback(
    (text: string) => {
      if (!requireAuth()) return;
      if (isLiveConnected && !attachedImage && !typeOnlyMode) {
        const sentLive = sendRealtimeText(text);
        if (sentLive) {
          setMessages((prev) => [
            ...prev,
            {
              id: `u_${Date.now()}`,
              sender: 'user',
              text,
              timestamp: new Date(),
            },
          ]);
          return;
        }
      }
      void runStreamingChat(text);
    },
    [isLiveConnected, attachedImage, typeOnlyMode, sendRealtimeText, runStreamingChat]
  );

  const handleInstantImageSolve = useCallback(
    (image: AttachedImageData) => {
      if (!requireAuth()) return;
      navigate('chat');
      void runStreamingChat(
        'Solve the questions shown in this image cleanly with step-by-step calculations and clear headings.',
        image
      );
    },
    [navigate, runStreamingChat]
  );

  const handleMaterialSelectedWithChat = useCallback((material: StudyMaterial | null) => {
    setActiveMaterial(material);
    if (!material) return;
    const typeLabel = material.fileType === 'txt' ? 'TXT' : material.fileType === 'image' ? 'Image' : 'PDF';
    const userMsg: ChatDisplayMessage = {
      id: `file_u_${Date.now()}`,
      sender: 'user',
      text: `Uploaded ${typeLabel}: ${material.title}`,
      timestamp: new Date(),
    };
    const summaryLines = [
      `**${material.title}** is loaded and ready for study!`,
      material.summary ? `\n${material.summary}` : '',
      material.extractedQuestions.length > 0
        ? `\n\nExtracted **${material.extractedQuestions.length} questions** — tap any question above or ask me to explain one step by step.`
        : '\n\nAsk any question about this material below!',
    ]
      .filter(Boolean)
      .join('');
    const aiMsg: ChatDisplayMessage = {
      id: `file_a_${Date.now() + 1}`,
      sender: 'ai',
      text: summaryLines,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg, aiMsg]);
  }, []);

  const handleHomeFileUpload = useCallback(
    async (file: File) => {
      if (!requireAuth()) return;
      navigate('chat');
      const loadingId = `file_load_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: loadingId,
          sender: 'user',
          text: `Uploading: ${file.name}...`,
          timestamp: new Date(),
        },
      ]);
      try {
        const result = await analyzeAndSaveStudyFile(file);
        setMessages((prev) => prev.filter((m) => m.id !== loadingId));
        setSavedMaterials((prev) => [
          result.material,
          ...prev.filter((m) => m.id !== result.material.id),
        ]);
        handleMaterialSelectedWithChat(result.material);
      } catch (err: unknown) {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== loadingId),
          {
            id: `err_${Date.now()}`,
            sender: 'ai',
            text: err instanceof Error ? err.message : 'Failed to process uploaded file.',
            timestamp: new Date(),
            isError: true,
          },
        ]);
      }
    },
    [navigate, handleMaterialSelectedWithChat]
  );

  const handleToggleGhostMode = useCallback(() => {
    setGhostMode((prev) => {
      const next = !prev;
      if (!next) {
        setMessages([]);
      }
      return next;
    });
  }, []);

  const effectiveVoiceState: VoiceState = isStreaming
    ? 'THINKING'
    : isSpeakingLocal
    ? 'SPEAKING'
    : liveState;

  const activeAnalyser =
    liveState === 'SPEAKING' ? liveOutputAnalyser : liveMicAnalyser;

  const handleClearChat = useCallback(() => {
    setMessages([]);
    if (user?.id) {
      clearUserMessages(user.id);
    }
  }, [user?.id]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenCommandPalette={() => setIsPaletteOpen(true)}
        ghostMode={ghostMode}
        onToggleGhost={handleToggleGhostMode}
      />

      <main className="flex-1">
        {route === 'home' && (
          <Home
            language={settings.language}
            voiceState={effectiveVoiceState}
            analyserNode={activeAnalyser}
            onChangeLanguage={(lang) => setSettings((s) => ({ ...s, language: lang }))}
            onStartChat={() => navigate('chat')}
            onSpeakWithMic={() => {
              if (!requireAuth()) return;
              navigate('chat');
              if (!isLiveConnected && !isLiveConnecting) {
                connectLive();
              }
            }}
            onSubmitPrompt={(prompt) => {
              if (!requireAuth()) return;
              navigate('chat');
              void handleUnifiedSend(prompt);
            }}
            onInstantImageShare={handleInstantImageSolve}
            onUploadStudyFile={handleHomeFileUpload}
          />
        )}

        {route === 'chat' && !authLoading && !user && (
          <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 bg-[#03030A]">
            <div className="w-full max-w-md rounded-2xl border border-indigo-400/25 bg-[#080816]/90 p-8 text-center shadow-[0_0_60px_rgba(79,70,229,0.22)]">
              <h2
                className="text-2xl font-semibold text-white tracking-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Sign in to start studying
              </h2>
              <p className="mt-2.5 text-sm text-white/60 leading-relaxed">
                Create your free student account so your uploaded PDFs, `.txt` notes, images, and chat history stay private and separate from other users.
              </p>
              <button
                type="button"
                onClick={openAuthModal}
                className="vaani-btn-primary mt-6 rounded-full px-8 py-3 text-sm font-semibold cursor-pointer"
              >
                Sign In / Create Account
              </button>
            </div>
          </div>
        )}

        {route === 'chat' && user && (
          <ChatPage
            language={settings.language}
            onLanguageChange={(lang) => setSettings((s) => ({ ...s, language: lang }))}
            voiceState={effectiveVoiceState}
            analyserNode={activeAnalyser}
            messages={messages}
            activeModeTitle={activeOsMode?.title}
            ghostMode={ghostMode}
            studyMode={studyMode}
            onStudyModeChange={setStudyMode}
            activeMaterial={activeMaterial}
            savedMaterials={savedMaterials}
            onMaterialSelected={handleMaterialSelectedWithChat}
            onMaterialsChange={setSavedMaterials}
            onImageAttached={setAttachedImage}
            onInstantImageSolve={handleInstantImageSolve}
            isLiveConnected={isLiveConnected}
            isLiveConnecting={isLiveConnecting}
            isLiveMuted={isLiveMuted}
            typeOnlyMode={typeOnlyMode}
            isStreaming={isStreaming}
            onToggleCall={handleToggleCall}
            onToggleMute={toggleLiveMute}
            onToggleTypeOnly={() => setTypeOnlyMode((v) => !v)}
            onSend={handleUnifiedSend}
            onStop={handleStopStreaming}
            onClearChat={handleClearChat}
            onSpeakMessage={speakBrowserText}
            onStopSpeaking={stopBrowserSpeech}
            quizScore={quizScore}
            weakTopicsCount={weakTopics.length}
          />
        )}

        {route === 'voices' && (
          <Voices
            settings={settings}
            onUpdateSettings={(next) => setSettings((s) => ({ ...s, ...next }))}
          />
        )}

        {route === 'about' && <About />}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={(next) => setSettings((s) => ({ ...s, ...next }))}
        hasServerKey={hasServerKey}
      />

      <ModePalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        activeModeId={activeOsMode?.id || null}
        onSelectMode={(mode) => {
          setActiveOsMode(mode);
          if (mode?.suggestedStudyMode) {
            setStudyMode(mode.suggestedStudyMode);
          }
          if (mode) {
            navigate('chat');
          }
        }}
        ghostMode={ghostMode}
        onToggleGhostMode={handleToggleGhostMode}
        messages={messages}
        onClearMemory={handleClearChat}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
        <AuthModal />
      </AuthProvider>
    </ThemeProvider>
  );
}
