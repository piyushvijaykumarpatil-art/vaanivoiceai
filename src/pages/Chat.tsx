import React from 'react';
import { Mic, MicOff, Sparkles, Trash2 } from 'lucide-react';
import type {
  LanguageCode,
  StudyMaterial,
  StudyMode,
  VoiceState,
} from '../types';
import type { AttachedImageData } from '../services/apiService';
import { VoiceOrb } from '../components/VoiceOrb';
import { LanguageDropdown } from '../components/LanguageDropdown';
import { ChatMessageList, type ChatDisplayMessage } from '../components/ChatMessageList';
import { ChatInputDock } from '../components/ChatInputDock';
import { ActiveNotePill, StudyModeToggle } from '../components/StudyModeToggle';
import { QuestionSolverPanel } from '../components/QuestionSolverPanel';

interface ChatPageProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  voiceState: VoiceState;
  analyserNode: AnalyserNode | null;
  messages: ChatDisplayMessage[];
  activeModeTitle?: string;
  ghostMode?: boolean;
  studyMode: StudyMode;
  onStudyModeChange: (mode: StudyMode) => void;
  activeMaterial: StudyMaterial | null;
  savedMaterials: StudyMaterial[];
  onMaterialSelected: (material: StudyMaterial | null) => void;
  onMaterialsChange: (materials: StudyMaterial[]) => void;
  onImageAttached: (image: AttachedImageData | null) => void;
  onInstantImageSolve: (image: AttachedImageData) => void;
  isLiveConnected: boolean;
  isLiveConnecting: boolean;
  isLiveMuted: boolean;
  typeOnlyMode: boolean;
  isStreaming: boolean;
  onToggleCall: () => void;
  onToggleMute: () => void;
  onToggleTypeOnly: () => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onClearChat: () => void;
  onSpeakMessage: (text: string) => void;
  onStopSpeaking: () => void;
  quizScore?: number;
  weakTopicsCount?: number;
}

export const ChatPage: React.FC<ChatPageProps> = ({
  language,
  onLanguageChange,
  voiceState,
  analyserNode,
  messages,
  activeModeTitle,
  ghostMode,
  studyMode,
  onStudyModeChange,
  activeMaterial,
  savedMaterials,
  onMaterialSelected,
  onMaterialsChange,
  onImageAttached,
  onInstantImageSolve,
  isLiveConnected,
  isLiveConnecting,
  isLiveMuted,
  typeOnlyMode,
  isStreaming,
  onToggleCall,
  onToggleMute,
  onToggleTypeOnly,
  onSend,
  onStop,
  onClearChat,
  onSpeakMessage,
  onStopSpeaking,
  quizScore = 0,
  weakTopicsCount = 0,
}) => {
  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto px-4 sm:px-6">
      {/* Top Status Strip inside Chat */}
      <div className="flex flex-wrap items-center justify-between gap-2 py-3 border-b shrink-0" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleCall}
            className="cursor-pointer rounded-full focus:outline-none"
            aria-label="Toggle live voice"
          >
            <VoiceOrb
              voiceState={voiceState}
              analyserNode={analyserNode}
              size={44}
            />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Vaani AI
              </span>
              {activeModeTitle && (
                <span
                  className="text-[11px] px-2 py-0.5 rounded-full border font-medium truncate"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-accent)',
                    background: 'var(--surface)',
                  }}
                >
                  {activeModeTitle}
                </span>
              )}
              {ghostMode && (
                <span className="text-[11px] px-2 py-0.5 rounded-full border border-amber-500/40 text-amber-400 font-medium">
                  Ghost Session
                </span>
              )}
            </div>
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              {voiceState === 'LISTENING'
                ? 'Listening to your voice...'
                : voiceState === 'SPEAKING'
                ? 'Speaking reply...'
                : voiceState === 'THINKING'
                ? 'Thinking...'
                : voiceState === 'CONNECTING'
                ? 'Connecting live audio...'
                : 'Live chat & voice ready'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleCall}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              isLiveConnected ? 'vaani-btn-primary' : 'vaani-surface'
            }`}
            style={isLiveConnected ? undefined : { color: 'var(--text-primary)' }}
          >
            {isLiveConnected ? (
              <>
                <MicOff className="w-3.5 h-3.5" />
                <span>Stop Speak</span>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />
                <span>Speak</span>
              </>
            )}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="p-2 rounded-full border vaani-surface transition-opacity hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title="Clear chat"
              aria-label="Clear chat"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Study Mode Switcher + Active Note Pill */}
      <div className="py-2 flex flex-wrap items-center justify-center gap-2 shrink-0">
        <StudyModeToggle
          mode={studyMode}
          onChange={onStudyModeChange}
          quizScore={quizScore}
          weakTopicsCount={weakTopicsCount}
          hasActiveMaterial={Boolean(activeMaterial)}
        />
        {activeMaterial && (
          <ActiveNotePill material={activeMaterial} onClear={() => onMaterialSelected(null)} />
        )}
      </div>

      {/* Scrollable Chat Stream */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4">
        {activeMaterial && (
          <div className="max-w-3xl mx-auto">
            <QuestionSolverPanel
              material={activeMaterial}
              studyMode={studyMode}
              language={language}
              onAskInVoice={(question) => onSend(question)}
            />
          </div>
        )}

        {messages.length === 0 ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4">
            <button
              type="button"
              onClick={onToggleCall}
              className="cursor-pointer rounded-full focus:outline-none"
              aria-label="Start live voice"
            >
              <VoiceOrb
                voiceState={voiceState}
                analyserNode={analyserNode}
                size={140}
                showStateLabel
              />
            </button>
            <h2 className="mt-4 font-display-serif text-3xl font-semibold" style={{ color: 'var(--text-heading)' }}>
              Ready when you are
            </h2>
            <p className="mt-1.5 text-sm max-w-md" style={{ color: 'var(--text-muted)' }}>
              Type a question, attach a PDF or exam paper image for instant solving, or click Speak for live voice interaction.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {[
                'Explain Newton’s laws simply',
                'Solve 2x + 5 = 17 step by step',
                'Help me prepare for a viva',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onSend(sample)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border vaani-surface hover:opacity-85 transition-opacity cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Sparkles className="w-3 h-3" style={{ color: 'var(--text-accent)' }} />
                  {sample}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ChatMessageList
            messages={messages}
            language={language}
            onSpeakMessage={onSpeakMessage}
            onStopSpeaking={onStopSpeaking}
          />
        )}
      </div>

      {/* Bottom Sticky Input Dock */}
      <div className="pt-2 pb-4 shrink-0 space-y-2 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between max-w-3xl mx-auto px-1">
          <LanguageDropdown value={language} onChange={onLanguageChange} compact dropUp />
          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Tip: Press <kbd className="px-1.5 py-0.5 rounded border text-[10px]" style={{ borderColor: 'var(--border)' }}>Ctrl+K</kbd> for Modes
          </span>
        </div>

        <ChatInputDock
          language={language}
          voiceState={voiceState}
          isLiveConnected={isLiveConnected}
          isLiveConnecting={isLiveConnecting}
          isLiveMuted={isLiveMuted}
          typeOnlyMode={typeOnlyMode}
          isStreaming={isStreaming}
          activeMaterial={activeMaterial}
          savedMaterials={savedMaterials}
          onMaterialSelected={onMaterialSelected}
          onMaterialsChange={onMaterialsChange}
          onImageAttached={onImageAttached}
          onInstantImageSolve={onInstantImageSolve}
          onToggleCall={onToggleCall}
          onToggleMute={onToggleMute}
          onToggleTypeOnly={onToggleTypeOnly}
          onSend={onSend}
          onStop={onStop}
        />
      </div>
    </div>
  );
};
