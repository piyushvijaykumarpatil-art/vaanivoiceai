import React, { useState, useEffect, useCallback } from 'react';
import { UserSettings, ConversationSession, TranscriptMessage, StudyMaterial, StudyMode } from './types';
import { Header } from './components/Navigation/Header';
import { LandingPage } from './components/Pages/LandingPage';
import { ConversationView } from './components/Pages/ConversationView';
import { MemoryManager } from './components/Pages/MemoryManager';
import { HistoryView } from './components/Pages/HistoryView';
import { SettingsModal } from './components/Pages/SettingsModal';
import { TranscriptDrawer } from './components/Transcript/TranscriptDrawer';
import { FeedbackModal } from './components/Feedback/FeedbackModal';
import { useMemory } from './hooks/useMemory';
import { useLiveVoice } from './hooks/useLiveVoice';
import { useGeminiLive } from './hooks/useGeminiLive';
import { listStudyMaterials } from './services/studyService';
import {
  AttachedImageData,
  checkServerHealth,
  fetchSessionsFromDB,
  saveSessionToDB,
  deleteSessionFromDB,
  clearAllSessionsFromDB,
  saveSettingsToDB,
  streamChatMessage,
} from './services/apiService';
import type { ChatDisplayMessage } from './components/ChatMessageList';
import { Sparkles, CheckCircle2 } from 'lucide-react';

const SETTINGS_STORAGE_KEY = 'vaani_user_settings';
const CONVERSATIONS_STORAGE_KEY = 'vaani_conversations';

const DEFAULT_SETTINGS: UserSettings = {
  voiceGender: 'female',
  voice: 'Aoede',
  voiceSpeed: 1.0,
  voiceVolume: 1.0,
  voicePitch: 1.0,
  language: 'auto',
  personality: 'friendly',
  knowledgeDomain: 'general',
  memoryMode: 'session',
  emotionAwareness: true,
  theme: 'gold',
  showTranscriptByDefault: false,
  soundEffects: true,
  autoDetectLanguage: true,
  autoMute: false,
};

export const App: React.FC = () => {
  // Navigation State
  const [currentView, setCurrentView] = useState<'landing' | 'conversation' | 'memory' | 'history'>('landing');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState<boolean>(false);
  const [isTranscriptOpen, setIsTranscriptOpen] = useState<boolean>(false);
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);
  const [memoryToast, setMemoryToast] = useState<string | null>(null);

  // Study Mode & Saved Study Materials State
  const [studyMode, setStudyMode] = useState<StudyMode>('normal');
  const [activeMaterial, setActiveMaterial] = useState<StudyMaterial | null>(null);
  const [savedMaterials, setSavedMaterials] = useState<StudyMaterial[]>([]);
  const [typeOnlyMode, setTypeOnlyMode] = useState<boolean>(false);
  const [liveTranscriptMessages, setLiveTranscriptMessages] = useState<ChatDisplayMessage[]>([]);
  const [attachedImage, setAttachedImage] = useState<AttachedImageData | null>(null);
  const [isStreamingChat, setIsStreamingChat] = useState<boolean>(false);
  const streamAbortRef = React.useRef<AbortController | null>(null);

  // Load saved study materials from Supabase / local cache on mount
  useEffect(() => {
    listStudyMaterials().then((items) => {
      if (items && items.length > 0) {
        setSavedMaterials(items);
      }
    });
  }, []);

  // Settings State
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  // History State
  const [sessions, setSessions] = useState<ConversationSession[]>(() => {
    try {
      const saved = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Load persistent sessions from backend DB on mount
  useEffect(() => {
    fetchSessionsFromDB().then((dbSessions) => {
      if (dbSessions && dbSessions.length > 0) {
        setSessions(dbSessions);
        localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(dbSessions));
      }
    });
  }, []);

  // Memory Hook
  const {
    memoryMode,
    setMemoryMode,
    memories,
    addMemory,
    updateMemory,
    deleteMemory,
    deleteAllMemories,
    forgetEverything,
  } = useMemory();

  useEffect(() => {
    if (settings.memoryMode !== memoryMode) {
      setSettings(prev => ({ ...prev, memoryMode }));
    }
  }, [memoryMode]);

  const handleUpdateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
      saveSettingsToDB(updated);
      if (newSettings.memoryMode && newSettings.memoryMode !== memoryMode) {
        setMemoryMode(newSettings.memoryMode);
      }
      return updated;
    });
  };

  useEffect(() => {
    checkServerHealth().then(res => {
      setHasServerKey(res.hasApiKey);
    });
  }, []);

  const handleMemorySuggested = (content: string) => {
    if (memoryMode === 'long-term') {
      addMemory(content);
      setMemoryToast(`Saved memory: "${content}"`);
      setTimeout(() => setMemoryToast(null), 4000);
    }
  };

  const handleSessionEnded = async (transcript: TranscriptMessage[]) => {
    if (memoryMode === 'no-memory' || transcript.length === 0) return;

    const firstUserMsg = transcript.find(m => m.sender === 'user')?.text;
    const title = firstUserMsg
      ? firstUserMsg.length > 35
        ? `${firstUserMsg.substring(0, 35)}...`
        : firstUserMsg
      : `Voice Session (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;

    const newSession: ConversationSession = {
      id: `sess_${Date.now()}`,
      title,
      startedAt: transcript[0].timestamp.toString(),
      endedAt: new Date().toISOString(),
      durationSeconds: Math.max(10, Math.round(transcript.length * 4)),
      language: settings.language,
      personality: settings.personality,
      messages: transcript,
      messageCount: transcript.length,
    };

    setSessions(prev => {
      const updated = [newSession, ...prev];
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    // Persist to backend database
    await saveSessionToDB(newSession);
  };

  const {
    voiceState,
    isActive,
    isMuted,
    transcript,
    currentEmotion,
    connectionError,
    micAnalyser,
    outputAnalyser,
    startSession,
    stopSession,
    toggleMute,
    handleInterrupt,
    sendPromptText,
    clearTranscript,
  } = useLiveVoice({
    settings,
    memories,
    onMemorySuggested: handleMemorySuggested,
    onSessionEnded: handleSessionEnded,
  });

  const handleLiveTranscriptUpdate = useCallback((msg: TranscriptMessage) => {
    setLiveTranscriptMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === msg.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = msg;
        return updated;
      }
      return [...prev, msg];
    });
  }, []);

  const {
    liveState,
    isLiveConnected,
    isLiveConnecting,
    isLiveMuted,
    isBargeIn,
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

  // Merge existing text-chat transcripts with live Gemini voice transcripts chronologically
  const combinedTranscript = [...transcript, ...liveTranscriptMessages].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  // Sync live transcript turns into session history when call ends
  const prevLiveConnectedRef = React.useRef(false);
  useEffect(() => {
    if (prevLiveConnectedRef.current && !isLiveConnected && liveTranscriptMessages.length > 0) {
      handleSessionEnded(liveTranscriptMessages);
    }
    prevLiveConnectedRef.current = isLiveConnected;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLiveConnected]);

  const effectiveVoiceState = isLiveConnected || isLiveConnecting || isBargeIn ? liveState : voiceState;
  const effectiveMicAnalyser = isLiveConnected ? liveMicAnalyser : micAnalyser;
  const effectiveOutputAnalyser = isLiveConnected ? liveOutputAnalyser : outputAnalyser;
  const effectiveError = liveError || connectionError;

  const handleStartTalking = () => {
    setCurrentView('conversation');
    if (!typeOnlyMode) {
      connectLive();
    } else {
      startSession();
    }
  };

  const handleToggleActive = () => {
    if (isLiveConnected || isLiveConnecting) {
      disconnectLive();
    } else if (!typeOnlyMode) {
      connectLive();
    } else if (isActive) {
      stopSession();
    } else {
      startSession();
    }
  };

  const handleToggleTypeOnly = () => {
    setTypeOnlyMode((prev) => {
      const next = !prev;
      if (next && (isLiveConnected || isLiveConnecting)) {
        disconnectLive();
      }
      return next;
    });
  };

  const handleStopStreaming = useCallback(() => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setIsStreamingChat(false);
  }, []);

  const handleUnifiedSendPromptText = useCallback(
    async (text: string, overrideImage?: AttachedImageData) => {
      const cleanText = text.trim();
      const activeImage = overrideImage || attachedImage;
      if (!cleanText && !activeImage) return;

      // If in an active live voice session with NO attached image, send directly over Gemini Live WebSocket
      if (isLiveConnected && !activeImage && sendRealtimeText(cleanText)) {
        return;
      }

      // Abort any previous in-flight stream
      streamAbortRef.current?.abort();
      const controller = new AbortController();
      streamAbortRef.current = controller;

      const userMsg: ChatDisplayMessage = {
        id: `user_${Date.now()}`,
        sender: 'user',
        text: activeImage
          ? `${cleanText || 'Solve this attached question/paper step-by-step.'} [Image: ${activeImage.filename || 'photo'}]`
          : cleanText,
        timestamp: new Date(),
        language: settings.language,
      };
      const aiMsgId = `ai_${Date.now() + 1}`;
      const aiPlaceholder: ChatDisplayMessage = {
        id: aiMsgId,
        sender: 'ai',
        text: '',
        timestamp: new Date(),
        language: settings.language,
        isPartial: true,
      };

      // Optimistic UI: append user message + streaming AI bubble immediately
      setLiveTranscriptMessages((prev) => [...prev, userMsg, aiPlaceholder]);
      setIsStreamingChat(true);

      if (!overrideImage && attachedImage) {
        setAttachedImage(null);
      }

      const history = combinedTranscript
        .filter((m) => !m.isPartial && !(m as ChatDisplayMessage).isError && m.text.trim())
        .slice(-10)
        .map((m) => ({
          role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
          parts: [{ text: m.text }],
        }));

      const materialContext = activeMaterial
        ? `Title: ${activeMaterial.title}\nSummary:\n${activeMaterial.summary.slice(0, 2500)}${
            activeMaterial.extractedQuestions.length
              ? `\nQuestions:\n${activeMaterial.extractedQuestions.slice(0, 25).join('\n')}`
              : ''
          }`
        : undefined;

      try {
        const finalText = await streamChatMessage({
          message: cleanText || 'Solve the question(s) in this image clearly step-by-step.',
          history,
          language: settings.language,
          personality: settings.personality,
          studyMode,
          hasActiveMaterial: Boolean(activeMaterial),
          materialContext,
          inlineData: activeImage || undefined,
          signal: controller.signal,
          onChunk: (partial) => {
            setLiveTranscriptMessages((prev) =>
              prev.map((m) => (m.id === aiMsgId ? { ...m, text: partial, isPartial: true } : m))
            );
          },
        });

        const completedAi: ChatDisplayMessage = {
          ...aiPlaceholder,
          text: finalText,
          isPartial: false,
        };
        setLiveTranscriptMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? completedAi : m))
        );

        // Non-blocking background sync to backend / Supabase
        void handleSessionEnded([...combinedTranscript, userMsg, completedAi]);
      } catch (err: unknown) {
        const errorText =
          err instanceof Error ? err.message : 'Failed to reach Gemini API.';
        setLiveTranscriptMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? { ...m, text: errorText, isPartial: false, isError: true }
              : m
          )
        );
      } finally {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null;
          setIsStreamingChat(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      attachedImage,
      isLiveConnected,
      sendRealtimeText,
      settings.language,
      settings.personality,
      studyMode,
      activeMaterial,
      combinedTranscript,
    ]
  );

  const handleInstantImageSolve = useCallback(
    (img: AttachedImageData) => {
      void handleUnifiedSendPromptText('Solve this clearly step-by-step.', img);
    },
    [handleUnifiedSendPromptText]
  );

  const handleUnifiedInterrupt = () => {
    if (isLiveConnected) {
      interruptLivePlayback();
    } else {
      handleInterrupt();
    }
  };

  const handleClearCombinedTranscript = () => {
    clearTranscript();
    setLiveTranscriptMessages([]);
  };

  const handleDeleteSession = async (id: string) => {
    setSessions(prev => {
      const updated = prev.filter(s => s.id !== id);
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    await deleteSessionFromDB(id);
  };

  const handleRenameSession = async (id: string, newTitle: string) => {
    let targetSession: ConversationSession | undefined;
    setSessions(prev => {
      const updated = prev.map(s => {
        if (s.id === id) {
          targetSession = { ...s, title: newTitle };
          return targetSession;
        }
        return s;
      });
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    if (targetSession) {
      await saveSessionToDB(targetSession);
    }
  };

  const handleClearAllHistory = async () => {
    setSessions([]);
    localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
    await clearAllSessionsFromDB();
  };

  const handleForgetConversation = () => {
    handleClearCombinedTranscript();
    disconnectLive();
    stopSession();
    setCurrentView('conversation');
  };

  return (
    <div className={`min-h-screen theme-${settings.theme || 'gold'} text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200 transition-colors duration-500`}>
      {/* Navigation Header */}
      <Header
        currentView={currentView}
        onNavigate={setCurrentView}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onToggleTranscript={() => setIsTranscriptOpen(!isTranscriptOpen)}
        isTranscriptOpen={isTranscriptOpen}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        turnCount={combinedTranscript.length}
        activeMaterial={activeMaterial}
        onClearActiveMaterial={() => setActiveMaterial(null)}
      />

      {/* Memory Toast Alert */}
      {memoryToast && (
        <div className="fixed top-16 right-4 z-50 p-3.5 rounded-2xl bg-purple-500/20 border border-purple-500/40 backdrop-blur-md shadow-xl text-xs text-purple-200 flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-purple-400" />
          <span>{memoryToast}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1">
        {currentView === 'landing' && (
          <LandingPage
            onStartTalking={handleStartTalking}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenFeedback={() => setIsFeedbackOpen(true)}
            onNavigate={setCurrentView}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {currentView === 'conversation' && (
          <ConversationView
            voiceState={effectiveVoiceState}
            isActive={isLiveConnected || isActive}
            isMuted={isLiveConnected ? isLiveMuted : isMuted}
            currentEmotion={currentEmotion}
            connectionError={effectiveError}
            settings={settings}
            micAnalyser={effectiveMicAnalyser}
            outputAnalyser={effectiveOutputAnalyser}
            isLiveConnected={isLiveConnected}
            isLiveConnecting={isLiveConnecting}
            isLiveMuted={isLiveMuted}
            isBargeIn={isBargeIn}
            typeOnlyMode={typeOnlyMode}
            isStreaming={isStreamingChat}
            messages={combinedTranscript as ChatDisplayMessage[]}
            studyMode={studyMode}
            activeMaterial={activeMaterial}
            savedMaterials={savedMaterials}
            quizScore={quizScore}
            weakTopics={weakTopics}
            onToggleActive={handleToggleActive}
            onToggleMute={isLiveConnected ? toggleLiveMute : toggleMute}
            onToggleTypeOnly={handleToggleTypeOnly}
            onStudyModeChange={setStudyMode}
            onMaterialSelected={setActiveMaterial}
            onMaterialsChange={setSavedMaterials}
            onImageAttached={setAttachedImage}
            onInstantImageSolve={handleInstantImageSolve}
            onInterrupt={handleUnifiedInterrupt}
            onStopStreaming={handleStopStreaming}
            onSendPromptText={handleUnifiedSendPromptText}
            onUpdateSettings={handleUpdateSettings}
            onOpenFeedback={() => setIsFeedbackOpen(true)}
          />
        )}

        {currentView === 'memory' && (
          <MemoryManager
            memoryMode={memoryMode}
            memories={memories}
            onSetMemoryMode={setMemoryMode}
            onAddMemory={addMemory}
            onUpdateMemory={updateMemory}
            onDeleteMemory={deleteMemory}
            onDeleteAllMemories={deleteAllMemories}
            onForgetEverything={() => {
              forgetEverything();
              setSessions([]);
              handleClearCombinedTranscript();
            }}
            onForgetConversation={handleForgetConversation}
          />
        )}

        {currentView === 'history' && (
          <HistoryView
            sessions={sessions}
            onDeleteSession={handleDeleteSession}
            onRenameSession={handleRenameSession}
            onClearAllHistory={handleClearAllHistory}
          />
        )}
      </main>

      {/* Side Transcript Drawer */}
      <TranscriptDrawer
        isOpen={isTranscriptOpen}
        onClose={() => setIsTranscriptOpen(false)}
        transcript={combinedTranscript}
        onClear={handleClearCombinedTranscript}
      />

      {/* Feedback & Share Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleUpdateSettings}
        hasServerKey={hasServerKey}
      />
    </div>
  );
};
export default App;
