import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Send, StopCircle } from 'lucide-react';
import type { LanguageCode, StudyMaterial, VoiceState } from '../types';
import type { AttachedImageData } from '../services/apiService';
import { compressImageToJpegBase64 } from '../services/studyService';
import { StudyUploader } from './StudyUploader';
import { VoiceMicButton } from './VoiceMicButton';

interface ChatInputDockProps {
  language: LanguageCode;
  voiceState: VoiceState;
  isLiveConnected: boolean;
  isLiveConnecting: boolean;
  isLiveMuted: boolean;
  typeOnlyMode: boolean;
  isStreaming: boolean;
  activeMaterial: StudyMaterial | null;
  savedMaterials: StudyMaterial[];
  onMaterialSelected: (material: StudyMaterial | null) => void;
  onMaterialsChange: (materials: StudyMaterial[]) => void;
  onImageAttached: (image: AttachedImageData | null) => void;
  onInstantImageSolve: (image: AttachedImageData) => void;
  onToggleCall: () => void;
  onToggleMute: () => void;
  onToggleTypeOnly: () => void;
  onSend: (text: string) => void;
  onStop: () => void;
}

const MAX_TEXTAREA_HEIGHT = 120;

/**
 * Isolated chat input dock — owns its own textarea state so typing never
 * re-renders the message list, LiveVoiceOrb, or study question panel.
 * Supports Enter to send, Shift+Enter for newline, auto-resize, and Stop generating.
 */
export const ChatInputDock: React.FC<ChatInputDockProps> = React.memo(
  ({
    language,
    voiceState,
    isLiveConnected,
    isLiveConnecting,
    isLiveMuted,
    typeOnlyMode,
    isStreaming,
    activeMaterial,
    savedMaterials,
    onMaterialSelected,
    onMaterialsChange,
    onImageAttached,
    onInstantImageSolve,
    onToggleCall,
    onToggleMute,
    onToggleTypeOnly,
    onSend,
    onStop,
  }) => {
    const [textInput, setTextInput] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const resizeTextarea = useCallback(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
    }, []);

    useEffect(() => {
      resizeTextarea();
    }, [textInput, resizeTextarea]);

    const submitText = useCallback(() => {
      const trimmed = textInput.trim();
      if (!trimmed) return;
      onSend(trimmed);
      setTextInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }, [textInput, onSend]);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      submitText();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitText();
      }
    };

    const handlePaste = useCallback(
      async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const items = Array.from(e.clipboardData?.items || []);
        const imageItem = items.find((item) => item.type.startsWith('image/'));
        if (!imageItem) return;
        const file = imageItem.getAsFile();
        if (!file) return;
        e.preventDefault();
        try {
          const compressed = await compressImageToJpegBase64(file, 1024, 0.72);
          onInstantImageSolve({
            mimeType: compressed.mimeType,
            data: compressed.base64,
            filename: file.name || 'pasted-image.jpg',
          });
        } catch {
          // Ignore paste errors
        }
      },
      [onInstantImageSolve]
    );

    const placeholder = isLiveConnected
      ? 'Type to send alongside live voice... (Shift+Enter for newline)'
      : language === 'te'
      ? 'ఇక్కడ మీ ప్రశ్న రాయండి...'
      : language === 'kn'
      ? 'ಇಲ್ಲಿ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ...'
      : language === 'pa'
      ? 'ਇੱਥੇ ਆਪਣਾ ਸਵਾਲ ਲਿਖੋ...'
      : language === 'ta'
      ? 'இங்கே உங்கள் கேள்வியை தட்டச்சு செய்க...'
      : language === 'bn'
      ? 'এখানে প্রশ্ন লিখুন...'
      : language === 'gu'
      ? 'અહીં તમારો પ્રશ્ન લખો...'
      : language === 'mr'
      ? 'इथे प्रश्न टाईप करा (Shift+Enter नवीन ओळ)...'
      : language === 'hi'
      ? 'यहाँ सवाल लिखें (Shift+Enter नई लाइन)...'
      : 'Ask anything or attach an exam paper... (Shift+Enter for newline)';

    const showStop = isStreaming || voiceState === 'SPEAKING';

    return (
      <div className="w-full max-w-2xl mx-auto pb-3 pt-1">
        <form
          onSubmit={handleSubmit}
          className="relative w-full flex items-end gap-2 bg-[#0B0F17]/95 border border-amber-500/40 rounded-2xl p-2 sm:p-2.5 shadow-2xl backdrop-blur-2xl transition-colors focus-within:border-amber-400 focus-within:shadow-amber-500/20"
        >
          {/* Study Material Uploader (PDF / PNG / JPG / WEBP, max 10 MB) */}
          <StudyUploader
            activeMaterial={activeMaterial}
            savedMaterials={savedMaterials}
            onMaterialSelected={onMaterialSelected}
            onMaterialsChange={onMaterialsChange}
            onImageAttached={onImageAttached}
            onInstantImageSolve={onInstantImageSolve}
          />

          {/* Gemini Live Controls: Start/Stop Call, Mute Mic, Type-Only */}
          <VoiceMicButton
            isConnected={!typeOnlyMode && isLiveConnected}
            isConnecting={!typeOnlyMode && isLiveConnecting}
            isMuted={!typeOnlyMode && isLiveMuted}
            typeOnlyMode={typeOnlyMode}
            onToggleCall={
              typeOnlyMode
                ? () => {
                    onToggleTypeOnly();
                    onToggleCall();
                  }
                : onToggleCall
            }
            onToggleMute={onToggleMute}
            onToggleTypeOnly={onToggleTypeOnly}
          />

          <textarea
            ref={textareaRef}
            rows={1}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            style={{ maxHeight: `${MAX_TEXTAREA_HEIGHT}px` }}
            className="flex-1 min-w-0 resize-none overflow-y-auto bg-transparent px-2 sm:px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none leading-snug"
          />

          {showStop ? (
            <button
              type="button"
              onClick={onStop}
              className="h-9 px-3 sm:px-4 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer flex-shrink-0"
              title={isStreaming ? 'Stop generating' : 'Stop voice playback'}
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isStreaming ? 'Stop' : 'Stop Audio'}
              </span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!textInput.trim()}
              className="h-9 px-3.5 sm:px-5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-amber-500/25 hover:scale-105 cursor-pointer flex-shrink-0"
            >
              <span className="hidden sm:inline">{isLiveConnected ? 'Send' : 'Ask'}</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>
    );
  }
);

ChatInputDock.displayName = 'ChatInputDock';
