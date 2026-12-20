import { useState, useEffect, useRef, useCallback } from 'react';
import {
  VoiceState,
  UserSettings,
  TranscriptMessage,
  MemoryItem,
  EmotionState,
  ServerAudioMessage
} from '../types';
import {
  arrayBufferToBase64,
  downsampleTo16kHzPCM,
  calculateRMS,
  AudioStreamPlayer
} from '../services/audioUtils';
import { sendChatMessage, estimateEmotionFromText } from '../services/apiService';

interface UseLiveVoiceProps {
  settings: UserSettings;
  memories: MemoryItem[];
  onMemorySuggested?: (content: string) => void;
  onSessionEnded?: (transcript: TranscriptMessage[]) => void;
}

export function useLiveVoice({
  settings,
  memories,
  onMemorySuggested,
  onSessionEnded,
}: UseLiveVoiceProps) {
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [currentEmotion, setCurrentEmotion] = useState<EmotionState>('neutral');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);

  // Audio references
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorNodeRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const audioPlayerRef = useRef<AudioStreamPlayer>(new AudioStreamPlayer());
  const wsRef = useRef<WebSocket | null>(null);

  // Web Speech fallback recognizer
  const recognitionRef = useRef<any>(null);
  const speechSynthRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Interruption / VAD thresholds
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const currentAiTurnRef = useRef<string>('');

  // Keep state refs in sync for callbacks
  const voiceStateRef = useRef<VoiceState>(voiceState);
  voiceStateRef.current = voiceState;

  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;

  // Ensure voices are loaded and primed
  const [voicesLoaded, setVoicesLoaded] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        const v = window.speechSynthesis.getVoices();
        if (v && v.length > 0) {
          setVoicesLoaded(true);
        }
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const isBotSpeakingRef = useRef<boolean>(false);
  const lastBotSpeechEndTimeRef = useRef<number>(0);
  const isActiveRef = useRef<boolean>(false);
  isActiveRef.current = isActive;

  // Safe helper to re-arm / restart speech recognition for continuous next talk
  const safeRestartRecognition = useCallback(() => {
    if (!isActiveRef.current || !recognitionRef.current) return;
    try {
      recognitionRef.current.start();
      console.log('[useLiveVoice] Speech Recognition actively listening for next user talk.');
    } catch (err: any) {
      // If already started or transitioning, ignore
      console.log('[useLiveVoice] Recognition already active or starting:', err?.message || err);
    }
  }, []);

  // Play audio speech via high-quality server TTS or speech synthesis fallback
  const speakTextFallback = useCallback((text: string, language: string = 'en') => {
    if (typeof window === 'undefined') return;

    // 1. Stop any currently playing audio for clean turn
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }

    isBotSpeakingRef.current = true;

    // 2. Try High-Quality Server-Side TTS Stream First (100% Reliable across all browsers & phones)
    try {
      const cleanText = text.replace(/[*_#`~[\]()]/g, ' ').substring(0, 300).trim();
      const langParam = language || settings.language || 'en';
      const genderParam = settings.voiceGender || 'female';
      const ttsUrl = `/api/tts?text=${encodeURIComponent(cleanText)}&lang=${langParam}&gender=${genderParam}&v=${Date.now()}`;

      const audio = new Audio(ttsUrl);
      audio.volume = Math.max(0.1, settings.voiceVolume ?? 1.0);
      audio.playbackRate = Math.max(0.8, Math.min(1.4, settings.voiceSpeed || 1.0));
      activeAudioRef.current = audio;

      audio.onplay = () => {
        console.log('[useLiveVoice] Server TTS audio started playing (Echo Shield ACTIVE)');
        isBotSpeakingRef.current = true;
        setVoiceState('SPEAKING');
      };

      audio.onended = () => {
        console.log('[useLiveVoice] Server TTS audio ended. Re-arming microphone for next talk...');
        lastBotSpeechEndTimeRef.current = Date.now();
        activeAudioRef.current = null;

        // Reverb cooldown: wait 650ms to allow room echo to decay, then reopen mic for user's next talk
        setTimeout(() => {
          isBotSpeakingRef.current = false;
          setVoiceState('IDLE');
          if (settings.autoMute) {
            setIsMuted(false);
          }
          safeRestartRecognition();
        }, 650);
      };

      audio.onerror = () => {
        console.warn('[useLiveVoice] Server TTS audio error, falling back to Web Speech Synthesis');
        playWebSpeechSynthesis(text, language);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('[useLiveVoice] Autoplay was prevented by browser, falling back to speech synthesis:', err);
          playWebSpeechSynthesis(text, language);
        });
      }
    } catch (err) {
      console.warn('[useLiveVoice] Server TTS initialization failed, using Web Speech:', err);
      playWebSpeechSynthesis(text, language);
    }
  }, [settings, safeRestartRecognition]);

  // Web Speech Synthesis Secondary Fallback
  const playWebSpeechSynthesis = (text: string, language: string) => {
    if (!('speechSynthesis' in window)) {
      isBotSpeakingRef.current = false;
      lastBotSpeechEndTimeRef.current = Date.now();
      setVoiceState('IDLE');
      safeRestartRecognition();
      return;
    }

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices() || [];
      const isFemale = settings.voiceGender === 'female';
      const isMale = settings.voiceGender === 'male';

      const targetLang = language || settings.language || 'en';
      if (targetLang === 'hi') {
        const hiVoices = voices.filter(v => v.lang.startsWith('hi'));
        const chosen = isFemale
          ? hiVoices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('swara') || v.name.toLowerCase().includes('google')) || hiVoices[0]
          : hiVoices.find(v => v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('madhur') || v.name.toLowerCase().includes('google')) || hiVoices[0];
        if (chosen) utterance.voice = chosen;
        utterance.lang = 'hi-IN';
      } else if (targetLang === 'mr') {
        const mrVoices = voices.filter(v => v.lang.startsWith('mr') || v.lang.startsWith('hi'));
        if (mrVoices.length > 0) utterance.voice = mrVoices[0];
        utterance.lang = 'mr-IN';
      } else if (targetLang === 'te') {
        const teVoices = voices.filter(v => v.lang.startsWith('te') || v.lang.startsWith('en-IN'));
        if (teVoices.length > 0) utterance.voice = teVoices[0];
        utterance.lang = 'te-IN';
      } else if (targetLang === 'kn') {
        const knVoices = voices.filter(v => v.lang.startsWith('kn') || v.lang.startsWith('en-IN'));
        if (knVoices.length > 0) utterance.voice = knVoices[0];
        utterance.lang = 'kn-IN';
      } else if (targetLang === 'pa') {
        const paVoices = voices.filter(v => v.lang.startsWith('pa') || v.lang.startsWith('hi'));
        if (paVoices.length > 0) utterance.voice = paVoices[0];
        utterance.lang = 'pa-IN';
      } else if (targetLang === 'ta') {
        const taVoices = voices.filter(v => v.lang.startsWith('ta') || v.lang.startsWith('en-IN'));
        if (taVoices.length > 0) utterance.voice = taVoices[0];
        utterance.lang = 'ta-IN';
      } else if (targetLang === 'bn') {
        const bnVoices = voices.filter(v => v.lang.startsWith('bn') || v.lang.startsWith('hi'));
        if (bnVoices.length > 0) utterance.voice = bnVoices[0];
        utterance.lang = 'bn-IN';
      } else if (targetLang === 'gu') {
        const guVoices = voices.filter(v => v.lang.startsWith('gu') || v.lang.startsWith('hi'));
        if (guVoices.length > 0) utterance.voice = guVoices[0];
        utterance.lang = 'gu-IN';
      } else {
        const enVoices = voices.filter(v => v.lang.startsWith('en'));
        const chosen = isFemale
          ? enVoices.find(v => (v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('neerja') || v.name.toLowerCase().includes('samantha') || v.name.toLowerCase().includes('google') || v.name.toLowerCase().includes('natural')) && !v.name.toLowerCase().includes('male')) || enVoices[0]
          : enVoices.find(v => (v.name.toLowerCase().includes('male') || v.name.toLowerCase().includes('prabhat') || v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('google')) && !v.name.toLowerCase().includes('female')) || enVoices[0];
        if (chosen) utterance.voice = chosen;
        utterance.lang = 'en-IN';
      }

      utterance.rate = Math.max(0.8, Math.min(1.4, settings.voiceSpeed || 1.0));
      utterance.pitch = settings.voicePitch || (isFemale ? 1.05 : isMale ? 0.95 : 1.0);
      utterance.volume = Math.max(0.1, settings.voiceVolume ?? 1.0);

      utterance.onstart = () => {
        isBotSpeakingRef.current = true;
        setVoiceState('SPEAKING');
      };
      utterance.onend = () => {
        lastBotSpeechEndTimeRef.current = Date.now();
        setTimeout(() => {
          isBotSpeakingRef.current = false;
          setVoiceState('IDLE');
          safeRestartRecognition();
        }, 650);
      };
      utterance.onerror = () => {
        lastBotSpeechEndTimeRef.current = Date.now();
        setTimeout(() => {
          isBotSpeakingRef.current = false;
          setVoiceState('IDLE');
          safeRestartRecognition();
        }, 650);
      };

      speechSynthRef.current = utterance;
      setTimeout(() => window.speechSynthesis.speak(utterance), 50);
    } catch (e) {
      isBotSpeakingRef.current = false;
      lastBotSpeechEndTimeRef.current = Date.now();
      setVoiceState('IDLE');
      safeRestartRecognition();
    }
  };

  /**
   * BARGE-IN / INTERRUPTION
   * Instantly stops audio playback and tells server to stop generation.
   */
  const handleInterrupt = useCallback(() => {
    console.log('[useLiveVoice] Barge-in executed: Cancelling speech.');
    
    // Stop server TTS audio immediately
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }

    audioPlayerRef.current.stopAndClear();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setVoiceState('INTERRUPTED');

    // Notify backend WebSocket
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'user_interruption' }));
    }

    setTimeout(() => {
      setVoiceState('LISTENING');
    }, 250);
  }, []);

  // Process user text / query (from speech recognition or fallback)
  const handleUserSpeech = useCallback(async (userText: string) => {
    if (!userText.trim()) return;

    // Add user message to transcript
    const userMsg: TranscriptMessage = {
      id: `msg_${Date.now()}_user`,
      sender: 'user',
      text: userText.trim(),
      timestamp: new Date(),
    };

    setTranscript(prev => [...prev, userMsg]);
    setVoiceState('THINKING');

    // Auto-Mute: Immediately mute mic after user speaks if autoMute setting is enabled
    if (settings.autoMute) {
      console.log('[useLiveVoice] Auto-Mute active: Mic muted after turn.');
      setIsMuted(true);
    }

    // Estimate emotion
    const estimated = await estimateEmotionFromText(userText);
    if (settings.emotionAwareness) {
      setCurrentEmotion(estimated);
    }

    // If connected to live WebSocket, send clientContent
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && isLiveConnected) {
      wsRef.current.send(JSON.stringify({
        clientContent: {
          turns: [
            {
              role: 'user',
              parts: [{ text: userText }]
            }
          ],
          turnComplete: true
        }
      }));
    } else {
      // Fallback API request
      try {
        const response = await sendChatMessage({
          message: userText,
          history: transcript.slice(-6).map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }]
          })),
          personality: settings.personality,
          language: settings.language,
          voiceGender: settings.voiceGender,
          knowledgeDomain: settings.knowledgeDomain,
          memories,
          memoryMode: settings.memoryMode,
          customApiKey: settings.customApiKey
        });

        if (response.suggestedMemory && onMemorySuggested) {
          onMemorySuggested(response.suggestedMemory);
        }

        // Play acoustic chime
        if (settings.soundEffects !== false) {
          audioPlayerRef.current.playChime('response');
        }

        const aiMsg: TranscriptMessage = {
          id: `msg_${Date.now()}_ai`,
          sender: 'ai',
          text: response.text,
          timestamp: new Date(),
          language: response.detectedLanguage,
          emotion: response.detectedEmotion,
        };

        setTranscript(prev => [...prev, aiMsg]);
        speakTextFallback(response.text, response.detectedLanguage);
      } catch (err: any) {
        console.error('[useLiveVoice] Error in fallback chat:', err);
        setVoiceState('IDLE');
      }
    }
  }, [transcript, settings, memories, isLiveConnected, speakTextFallback, onMemorySuggested]);

  // Connect to backend WebSocket proxy
  const connectWebSocket = useCallback(() => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws/live?voice=${settings.voice}&personality=${settings.personality}&language=${settings.language}&gender=${settings.voiceGender}&domain=${settings.knowledgeDomain}`;

      console.log(`[useLiveVoice] Connecting to WebSocket: ${wsUrl}`);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[useLiveVoice] WebSocket connected successfully');
        setIsLiveConnected(true);
        setConnectionError(null);

        // Send initial configuration
        ws.send(JSON.stringify({
          type: 'config_update',
          config: {
            voiceGender: settings.voiceGender,
            voice: settings.voice,
            personality: settings.personality,
            knowledgeDomain: settings.knowledgeDomain,
            language: settings.language,
            memories: settings.memoryMode === 'long-term' ? memories : [],
            memoryMode: settings.memoryMode,
            customApiKey: settings.customApiKey
          }
        }));
      };

      ws.onmessage = (event) => {
        try {
          const msg: ServerAudioMessage = JSON.parse(event.data);

          if (msg.type === 'interrupted') {
            handleInterrupt();
          } else if (msg.type === 'server_content') {
            const parts = msg.serverContent?.modelTurn?.parts || [];
            for (const part of parts) {
              if (part.data) {
                setVoiceState('SPEAKING');
                audioPlayerRef.current.playChunk(part.data, 24000);
              }
            }
          } else if (msg.type === 'transcript') {
            if (msg.text) {
              currentAiTurnRef.current += msg.text;
              setTranscript(prev => {
                const last = prev[prev.length - 1];
                if (last && last.sender === 'ai' && last.isPartial) {
                  return [
                    ...prev.slice(0, -1),
                    { ...last, text: currentAiTurnRef.current }
                  ];
                } else {
                  return [
                    ...prev,
                    {
                      id: `msg_${Date.now()}_ai`,
                      sender: 'ai',
                      text: currentAiTurnRef.current,
                      timestamp: new Date(),
                      isPartial: true
                    }
                  ];
                }
              });
            }
          } else if (msg.type === 'status') {
            if (msg.status === 'IDLE') {
              setVoiceState('IDLE');
              // Finalize partial transcript
              if (currentAiTurnRef.current) {
                setTranscript(prev => {
                  const last = prev[prev.length - 1];
                  if (last && last.isPartial) {
                    return [
                      ...prev.slice(0, -1),
                      { ...last, isPartial: false }
                    ];
                  }
                  return prev;
                });
                currentAiTurnRef.current = '';
              }
            }
          } else if (msg.type === 'error') {
            console.warn('[useLiveVoice] Server message notice:', msg.error);
          }
        } catch (e) {
          console.error('[useLiveVoice] Error parsing WS message:', e);
        }
      };

      ws.onerror = (err) => {
        console.warn('[useLiveVoice] WebSocket encountered an error:', err);
        setIsLiveConnected(false);
      };

      ws.onclose = () => {
        console.log('[useLiveVoice] WebSocket connection closed.');
        setIsLiveConnected(false);
      };
    } catch (e: any) {
      console.warn('[useLiveVoice] WebSocket connection initialization failed:', e);
    }
  }, [settings, memories, handleInterrupt]);

  // Start microphone stream & Web Audio processing
  const startSession = useCallback(async () => {
    try {
      setConnectionError(null);

      // 1. Explicitly unlock AudioContext and SpeechSynthesis on user click gesture
      audioPlayerRef.current.init();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
      }

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioCtx({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });
      mediaStreamRef.current = stream;

      // Audio analysis node
      const source = audioContext.createMediaStreamSource(stream);
      sourceNodeRef.current = source;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      micAnalyserRef.current = analyser;
      source.connect(analyser);

      // ScriptProcessor for PCM 16kHz audio chunks
      const bufferSize = 4096;
      const processor = audioContext.createScriptProcessor(bufferSize, 1, 1);
      processorNodeRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return;

        const inputBuffer = e.inputBuffer.getChannelData(0);
        const rms = calculateRMS(inputBuffer);

        // Acoustic Echo Suppression: Ignore mic input while the bot is outputting speech or during room reverb cooldown
        const isEchoWindow = isBotSpeakingRef.current || (Date.now() - lastBotSpeechEndTimeRef.current < 900);

        // VAD / Barge-in detection
        if (!isEchoWindow && rms > 0.04) {
          if (voiceStateRef.current === 'IDLE') {
            setVoiceState('LISTENING');
          }
          isSpeakingRef.current = true;
        }

        // Downsample and convert to 16-bit PCM
        const pcm16 = downsampleTo16kHzPCM(inputBuffer, audioContext.sampleRate);
        const base64Data = arrayBufferToBase64(pcm16.buffer);

        // Stream audio chunk to WebSocket (only when not echoing bot's own speaker output)
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && !isEchoWindow) {
          wsRef.current.send(JSON.stringify({
            realtimeInput: {
              mediaChunks: [
                {
                  mimeType: 'audio/pcm;rate=16000',
                  data: base64Data
                }
              ]
            }
          }));
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

      // Initialize Web Speech Recognition for speech-to-text fallback
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          
          if (settings.language === 'mr') {
            recognition.lang = 'mr-IN';
          } else if (settings.language === 'hi') {
            recognition.lang = 'hi-IN';
          } else if (settings.language === 'te') {
            recognition.lang = 'te-IN';
          } else if (settings.language === 'kn') {
            recognition.lang = 'kn-IN';
          } else if (settings.language === 'pa') {
            recognition.lang = 'pa-IN';
          } else if (settings.language === 'ta') {
            recognition.lang = 'ta-IN';
          } else if (settings.language === 'bn') {
            recognition.lang = 'bn-IN';
          } else if (settings.language === 'gu') {
            recognition.lang = 'gu-IN';
          } else if (settings.language === 'en') {
            recognition.lang = 'en-IN';
          } else {
            recognition.lang = 'hi-IN';
          }

          recognition.onresult = (event: any) => {
            // ECHO SHIELD: Completely ignore recognition if the bot was speaking or during cooldown
            if (isBotSpeakingRef.current || voiceStateRef.current === 'SPEAKING' || (Date.now() - lastBotSpeechEndTimeRef.current < 750)) {
              console.log('[SpeechRecognition] Echo Shield: Ignored speaker echo transcript.');
              return;
            }

            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
              if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
              } else {
                interimTranscript += event.results[i][0].transcript;
              }
            }

            if (interimTranscript.trim() && voiceStateRef.current === 'IDLE') {
              setVoiceState('LISTENING');
            }

            if (finalTranscript.trim()) {
              console.log('[SpeechRecognition] Genuine user speech received:', finalTranscript);
              handleUserSpeech(finalTranscript);
            }
          };

          recognition.onend = () => {
            console.log('[SpeechRecognition] Recognition cycle completed/paused.');
            // Auto-restart listening if the voice session is active and the bot is not speaking
            if (isActiveRef.current && recognitionRef.current) {
              if (!isBotSpeakingRef.current && voiceStateRef.current !== 'SPEAKING') {
                setTimeout(() => {
                  if (isActiveRef.current && recognitionRef.current && !isBotSpeakingRef.current && voiceStateRef.current !== 'SPEAKING') {
                    try {
                      recognitionRef.current.start();
                      console.log('[SpeechRecognition] Continuous listening auto-resumed for next talk.');
                    } catch (e) {
                      // Already started
                    }
                  }
                }, 200);
              }
            }
          };

          recognition.onerror = (err: any) => {
            console.log('[SpeechRecognition] Speech recognition status:', err.error);
            if (err.error === 'no-speech' || err.error === 'aborted') {
              // Standard timeout from silence; onend will automatically re-arm it
              return;
            }
            if (err.error === 'not-allowed') {
              setConnectionError('Microphone permission not granted. Please enable microphone access in your browser.');
            }
          };

          recognition.start();
          recognitionRef.current = recognition;
        } catch (e) {
          console.warn('[SpeechRecognition] Could not start speech recognition:', e);
        }
      }

      // Connect WebSocket
      connectWebSocket();

      isActiveRef.current = true;
      setIsActive(true);
      setVoiceState('IDLE');
    } catch (err: any) {
      console.error('[useLiveVoice] Failed to start voice session:', err);
      setConnectionError(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Microphone access was denied. Please allow microphone permissions in your browser to talk to Vaani.'
          : `Audio error: ${err.message || 'Unable to access audio device'}`
      );
      isActiveRef.current = false;
      setIsActive(false);
      setVoiceState('IDLE');
    }
  }, [settings, connectWebSocket, handleInterrupt, handleUserSpeech]);

  // End voice session
  const stopSession = useCallback(() => {
    isActiveRef.current = false;

    if (processorNodeRef.current) {
      processorNodeRef.current.disconnect();
      processorNodeRef.current = null;
    }

    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        rec.stop();
      } catch (e) {}
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    audioPlayerRef.current.stopAndClear();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setIsActive(false);
    setVoiceState('IDLE');
    setIsLiveConnected(false);

    if (onSessionEnded && transcript.length > 0) {
      onSessionEnded(transcript);
    }
  }, [transcript, onSessionEnded]);

  // Toggle Mute
  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  // Send explicit prompt text (e.g. from prompt chips or text fallback)
  const sendPromptText = useCallback((text: string) => {
    handleUserSpeech(text);
  }, [handleUserSpeech]);

  // Clear current transcript
  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSession();
      audioPlayerRef.current.cleanup();
    };
  }, [stopSession]);

  return {
    voiceState,
    isActive,
    isMuted,
    transcript,
    currentEmotion,
    connectionError,
    isLiveConnected,
    micAnalyser: micAnalyserRef.current,
    outputAnalyser: audioPlayerRef.current.getAnalyser(),
    startSession,
    stopSession,
    toggleMute,
    handleInterrupt,
    sendPromptText,
    clearTranscript,
  };
}
