import { useState, useRef, useCallback, useEffect } from 'react';
import type {
  MemoryItem,
  StudyMaterial,
  StudyMode,
  TranscriptMessage,
  UserSettings,
  VoiceState,
} from '../types';
import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  calculateRMS,
  downsampleTo16kHzPCM,
  pcmToAudioBuffer,
} from '../services/audioUtils';
import { saveStudySession } from '../services/studyService';
import {
  buildGeminiLiveSystemInstruction,
  evaluateMathExpression,
  GEMINI_LIVE_MODEL,
  getGeminiLiveTools,
  shouldEnableGoogleSearch,
} from '../utils/studyPrompts';

interface UseGeminiLiveProps {
  settings: UserSettings;
  memories: MemoryItem[];
  studyMode: StudyMode;
  activeMaterial: StudyMaterial | null;
  onTranscriptUpdate?: (message: TranscriptMessage) => void;
}

interface LiveTokenResponse {
  token?: string;
  model?: string;
  apiVersion?: string;
  error?: string;
}

interface GeminiLiveServerMessage {
  setupComplete?: Record<string, unknown>;
  toolCall?: {
    functionCalls?: Array<{
      id?: string;
      name?: string;
      args?: Record<string, unknown>;
    }>;
  };
  serverContent?: {
    modelTurn?: {
      parts?: Array<{
        text?: string;
        inlineData?: {
          mimeType?: string;
          data?: string;
        };
      }>;
    };
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    turnComplete?: boolean;
    interrupted?: boolean;
    groundingMetadata?: unknown;
  };
}

const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;
const BARGE_IN_RMS_THRESHOLD = 0.085;
const BARGE_IN_HOLD_FRAMES = 3;
const MAX_RECONNECT_ATTEMPTS = 2;

export function useGeminiLive({
  settings,
  memories,
  studyMode,
  activeMaterial,
  onTranscriptUpdate,
}: UseGeminiLiveProps) {
  const [liveState, setLiveState] = useState<VoiceState>('IDLE');
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [isLiveConnecting, setIsLiveConnecting] = useState(false);
  const [isLiveMuted, setIsLiveMuted] = useState(false);
  const [isBargeIn, setIsBargeIn] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveMicAnalyser, setLiveMicAnalyser] = useState<AnalyserNode | null>(null);
  const [liveOutputAnalyser, setLiveOutputAnalyser] = useState<AnalyserNode | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [weakTopics, setWeakTopics] = useState<string[]>([]);

  // Refs for clean async lifecycle management
  const wsRef = useRef<WebSocket | null>(null);
  const setupCompleteRef = useRef(false);
  const manualCloseRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const interruptTimerRef = useRef<number | null>(null);
  const sessionIdRef = useRef<string>(`study_${Date.now()}`);

  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const scheduledSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const isSpeakingRef = useRef(false);
  const isMutedRef = useRef(false);
  const bargeInFramesRef = useRef(0);

  const inputTranscriptBufRef = useRef('');
  const outputTranscriptBufRef = useRef('');
  const inputTurnIdRef = useRef<string | null>(null);
  const outputTurnIdRef = useRef<string | null>(null);

  // Keep latest props in refs
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const memoriesRef = useRef(memories);
  memoriesRef.current = memories;
  const studyModeRef = useRef(studyMode);
  studyModeRef.current = studyMode;
  const activeMaterialRef = useRef(activeMaterial);
  activeMaterialRef.current = activeMaterial;
  const onTranscriptRef = useRef(onTranscriptUpdate);
  onTranscriptRef.current = onTranscriptUpdate;
  const quizScoreRef = useRef(quizScore);
  quizScoreRef.current = quizScore;
  const weakTopicsRef = useRef(weakTopics);
  weakTopicsRef.current = weakTopics;

  useEffect(() => {
    isMutedRef.current = isLiveMuted;
    if (workletNodeRef.current) {
      workletNodeRef.current.port.postMessage({ muted: isLiveMuted });
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !isLiveMuted;
      });
    }
  }, [isLiveMuted]);

  useEffect(() => {
    if (gainNodeRef.current && outputContextRef.current) {
      gainNodeRef.current.gain.setValueAtTime(
        Math.max(0, Math.min(1, settings.voiceVolume ?? 1)),
        outputContextRef.current.currentTime
      );
    }
  }, [settings.voiceVolume]);

  const pulseBargeIn = useCallback(() => {
    setIsBargeIn(true);
    if (interruptTimerRef.current) {
      window.clearTimeout(interruptTimerRef.current);
    }
    interruptTimerRef.current = window.setTimeout(() => {
      setIsBargeIn(false);
    }, 900);
  }, []);

  const flushPlaybackQueue = useCallback(
    (markInterrupted = false) => {
      scheduledSourcesRef.current.forEach((source) => {
        try {
          source.stop();
          source.disconnect();
        } catch {}
      });
      scheduledSourcesRef.current.clear();

      if (outputContextRef.current) {
        nextStartTimeRef.current = outputContextRef.current.currentTime;
      } else {
        nextStartTimeRef.current = 0;
      }

      if (isSpeakingRef.current || markInterrupted) {
        isSpeakingRef.current = false;
        if (wsRef.current?.readyState === WebSocket.OPEN && setupCompleteRef.current) {
          setLiveState(markInterrupted ? 'INTERRUPTED' : 'LISTENING');
          if (markInterrupted) {
            window.setTimeout(() => {
              if (wsRef.current?.readyState === WebSocket.OPEN && !isSpeakingRef.current) {
                setLiveState('LISTENING');
              }
            }, 600);
          }
        }
      }

      if (markInterrupted) {
        pulseBargeIn();
      }
    },
    [pulseBargeIn]
  );

  const teardownMedia = useCallback(async () => {
    if (workletNodeRef.current) {
      try {
        workletNodeRef.current.port.onmessage = null;
        workletNodeRef.current.disconnect();
      } catch {}
      workletNodeRef.current = null;
    }
    if (scriptNodeRef.current) {
      try {
        scriptNodeRef.current.onaudioprocess = null;
        scriptNodeRef.current.disconnect();
      } catch {}
      scriptNodeRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {}
      sourceNodeRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    flushPlaybackQueue(false);

    if (inputContextRef.current && inputContextRef.current.state !== 'closed') {
      try {
        await inputContextRef.current.close();
      } catch {}
      inputContextRef.current = null;
    }
    if (outputContextRef.current && outputContextRef.current.state !== 'closed') {
      try {
        await outputContextRef.current.close();
      } catch {}
      outputContextRef.current = null;
    }

    gainNodeRef.current = null;
    setLiveMicAnalyser(null);
    setLiveOutputAnalyser(null);
  }, [flushPlaybackQueue]);

  const commitTurnTranscript = useCallback((sender: 'user' | 'ai', isPartial: boolean) => {
    const bufRef = sender === 'user' ? inputTranscriptBufRef : outputTranscriptBufRef;
    const idRef = sender === 'user' ? inputTurnIdRef : outputTurnIdRef;
    const text = bufRef.current.trim();
    if (!text) return;

    if (!idRef.current) {
      idRef.current = `live_${sender}_${Date.now()}`;
    }

    onTranscriptRef.current?.({
      id: idRef.current,
      sender,
      text,
      timestamp: new Date(),
      language: settingsRef.current.language,
      isPartial,
    });

    if (!isPartial) {
      bufRef.current = '';
      idRef.current = null;
    }
  }, []);

  const sendPcmChunk = useCallback(
    (pcmBuffer: ArrayBuffer, rms: number) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN || !setupCompleteRef.current) return;
      if (isMutedRef.current) return;

      // Client-side barge-in when user speaks clearly mid-response
      if (isSpeakingRef.current && rms > BARGE_IN_RMS_THRESHOLD) {
        bargeInFramesRef.current += 1;
        if (bargeInFramesRef.current >= BARGE_IN_HOLD_FRAMES) {
          bargeInFramesRef.current = 0;
          flushPlaybackQueue(true);
        }
      } else {
        bargeInFramesRef.current = 0;
      }

      if (rms < 0.0005 && !isSpeakingRef.current) return;

      const base64Data = arrayBufferToBase64(pcmBuffer);
      try {
        ws.send(
          JSON.stringify({
            realtimeInput: {
              audio: {
                mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}`,
                data: base64Data,
              },
            },
          })
        );
      } catch {}
    },
    [flushPlaybackQueue]
  );

  const queuePcmAudio = useCallback(async (base64Pcm: string, mimeType?: string) => {
    const ctx = outputContextRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {}
    }

    const rateMatch = mimeType?.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : OUTPUT_SAMPLE_RATE;

    const bytes = base64ToArrayBuffer(base64Pcm);
    const pcm16 = new Int16Array(bytes);
    if (pcm16.length === 0) return;

    const audioBuffer = pcmToAudioBuffer(pcm16, ctx, sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    if (gainNodeRef.current) {
      source.connect(gainNodeRef.current);
    } else {
      source.connect(ctx.destination);
    }

    // Gapless, click-free scheduling
    const now = ctx.currentTime;
    const startTime = Math.max(nextStartTimeRef.current, now + 0.015);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    scheduledSourcesRef.current.add(source);
    if (!isSpeakingRef.current) {
      isSpeakingRef.current = true;
      setLiveState('SPEAKING');
    }

    source.onended = () => {
      scheduledSourcesRef.current.delete(source);
      if (scheduledSourcesRef.current.size === 0 && outputContextRef.current) {
        if (outputContextRef.current.currentTime >= nextStartTimeRef.current - 0.05) {
          isSpeakingRef.current = false;
          if (wsRef.current?.readyState === WebSocket.OPEN && setupCompleteRef.current) {
            setLiveState('LISTENING');
          }
        }
      }
    };
  }, []);

  const handleToolCall = useCallback(
    (functionCalls: NonNullable<GeminiLiveServerMessage['toolCall']>['functionCalls']) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN || !functionCalls?.length) return;

      const functionResponses = functionCalls.map((call) => {
        const name = call.name || '';
        const args = call.args || {};

        if (name === 'calculate_expression') {
          const expr = String(args.expression || '');
          const evalResult = evaluateMathExpression(expr);
          if (evalResult.ok) {
            return {
              id: call.id,
              name,
              response: {
                expression: evalResult.expression,
                result: evalResult.result,
              },
            };
          }
          return {
            id: call.id,
            name,
            response: { error: evalResult.error || 'Invalid expression' },
          };
        }

        if (name === 'record_quiz_result') {
          const isCorrect = Boolean(args.isCorrect);
          const topic = String(args.topic || 'General').trim();
          const scoreDelta =
            typeof args.scoreDelta === 'number' ? args.scoreDelta : isCorrect ? 1 : 0;

          const nextScore = quizScoreRef.current + scoreDelta;
          const nextWeak = isCorrect
            ? weakTopicsRef.current.filter((t) => t.toLowerCase() !== topic.toLowerCase())
            : Array.from(new Set([...weakTopicsRef.current, topic])).slice(0, 12);

          setQuizScore(nextScore);
          setWeakTopics(nextWeak);

          const activeMode = studyModeRef.current;
          saveStudySession({
            id: sessionIdRef.current,
            materialId: activeMaterialRef.current?.id || null,
            mode: activeMode === 'explain' || activeMode === 'audio_qa' ? activeMode : 'quiz',
            weakTopics: nextWeak,
            score: nextScore,
            updatedAt: new Date().toISOString(),
          }).catch(() => {});

          return {
            id: call.id,
            name,
            response: { saved: true, isCorrect, topic, score: nextScore, weakTopics: nextWeak },
          };
        }

        return {
          id: call.id,
          name,
          response: { error: `Unknown tool: ${name}` },
        };
      });

      try {
        ws.send(JSON.stringify({ toolResponse: { functionResponses } }));
      } catch {}
    },
    []
  );

  const disconnectLive = useCallback(async () => {
    manualCloseRef.current = true;
    setupCompleteRef.current = false;
    reconnectAttemptsRef.current = 0;

    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    if (wsRef.current) {
      const socket = wsRef.current;
      wsRef.current = null;
      try {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
        if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
          socket.close(1000, 'User ended live voice call');
        }
      } catch {}
    }

    inputTranscriptBufRef.current = '';
    outputTranscriptBufRef.current = '';
    inputTurnIdRef.current = null;
    outputTurnIdRef.current = null;
    setIsLiveConnected(false);
    setIsLiveConnecting(false);
    setIsLiveMuted(false);

    await teardownMedia();
    setLiveState('IDLE');
  }, [teardownMedia]);

  const startCapture = useCallback(async () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    const outputCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
    await outputCtx.resume();
    const gainNode = outputCtx.createGain();
    gainNode.gain.value = Math.max(0, Math.min(1, settingsRef.current.voiceVolume ?? 1));
    const outAnalyser = outputCtx.createAnalyser();
    outAnalyser.fftSize = 256;
    outAnalyser.smoothingTimeConstant = 0.78;
    gainNode.connect(outAnalyser);
    outAnalyser.connect(outputCtx.destination);
    outputContextRef.current = outputCtx;
    gainNodeRef.current = gainNode;
    setLiveOutputAnalyser(outAnalyser);

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });
    mediaStreamRef.current = stream;

    const inputCtx = new AudioCtx({ sampleRate: INPUT_SAMPLE_RATE });
    await inputCtx.resume();
    inputContextRef.current = inputCtx;

    const source = inputCtx.createMediaStreamSource(stream);
    sourceNodeRef.current = source;

    const inAnalyser = inputCtx.createAnalyser();
    inAnalyser.fftSize = 256;
    inAnalyser.smoothingTimeConstant = 0.78;
    source.connect(inAnalyser);
    setLiveMicAnalyser(inAnalyser);

    if (inputCtx.audioWorklet) {
      try {
        await inputCtx.audioWorklet.addModule('/pcm-processor.js');
        const workletNode = new AudioWorkletNode(inputCtx, 'pcm-processor');
        workletNode.port.onmessage = (
          event: MessageEvent<{ type?: string; pcmBuffer?: ArrayBuffer; rms?: number }>
        ) => {
          if (event.data?.type === 'pcm' && event.data.pcmBuffer) {
            sendPcmChunk(event.data.pcmBuffer, event.data.rms ?? 0);
          }
        };
        source.connect(workletNode);
        workletNode.connect(inputCtx.destination);
        workletNodeRef.current = workletNode;
        return;
      } catch (workletErr) {
        console.warn('[useGeminiLive] AudioWorklet failed, using ScriptProcessorNode fallback:', workletErr);
      }
    }

    // Fallback: ScriptProcessorNode
    const scriptNode = inputCtx.createScriptProcessor(2048, 1, 1);
    scriptNode.onaudioprocess = (event: AudioProcessingEvent) => {
      const floatData = event.inputBuffer.getChannelData(0);
      const rms = calculateRMS(floatData);
      const pcm16 = downsampleTo16kHzPCM(floatData, inputCtx.sampleRate);
      sendPcmChunk(pcm16.buffer as ArrayBuffer, rms);
    };
    source.connect(scriptNode);
    scriptNode.connect(inputCtx.destination);
    scriptNodeRef.current = scriptNode;
  }, [sendPcmChunk]);

  const connectLive = useCallback(async () => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    manualCloseRef.current = false;
    setupCompleteRef.current = false;
    sessionIdRef.current = `study_${Date.now()}`;
    setLiveError(null);
    setIsLiveConnecting(true);
    setLiveState('CONNECTING');

    try {
      const tokenRes = await fetch('/api/live-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const tokenData = (await tokenRes.json().catch(() => ({}))) as LiveTokenResponse;
      if (!tokenRes.ok || !tokenData.token) {
        throw new Error(
          tokenData.error ||
            'Could not mint Gemini Live ephemeral token. Set GEMINI_API_KEY on the server.'
        );
      }

      await startCapture();

      const apiVersion = tokenData.apiVersion || 'v1beta';
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.${apiVersion}.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(tokenData.token)}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        const systemInstruction = buildGeminiLiveSystemInstruction({
          mode: studyModeRef.current,
          language: settingsRef.current.language,
          voiceGender: settingsRef.current.voiceGender,
          personality: settingsRef.current.personality,
          memories: memoriesRef.current,
          activeMaterial: activeMaterialRef.current,
        });

        const preferredVoice =
          settingsRef.current.voice ||
          (settingsRef.current.voiceGender === 'male' ? 'Puck' : 'Aoede');

        ws.send(
          JSON.stringify({
            setup: {
              model: GEMINI_LIVE_MODEL,
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: preferredVoice,
                    },
                  },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: {
                parts: [{ text: systemInstruction }],
              },
              tools: getGeminiLiveTools({
                mode: studyModeRef.current,
                activeMaterial: activeMaterialRef.current,
              }),
            },
          })
        );
      };

      ws.onmessage = async (event: MessageEvent) => {
        let rawText = '';
        if (typeof event.data === 'string') {
          rawText = event.data;
        } else if (event.data instanceof Blob) {
          rawText = await event.data.text();
        } else {
          return;
        }

        let msg: GeminiLiveServerMessage;
        try {
          msg = JSON.parse(rawText) as GeminiLiveServerMessage;
        } catch {
          return;
        }

        if (msg.setupComplete) {
          setupCompleteRef.current = true;
          reconnectAttemptsRef.current = 0;
          setIsLiveConnecting(false);
          setIsLiveConnected(true);
          setLiveState('LISTENING');
          return;
        }

        if (msg.toolCall?.functionCalls?.length) {
          handleToolCall(msg.toolCall.functionCalls);
        }

        const content = msg.serverContent;
        if (!content) return;

        if (content.interrupted) {
          flushPlaybackQueue(true);
          if (outputTranscriptBufRef.current) {
            commitTurnTranscript('ai', false);
          }
          return;
        }

        const parts = content.modelTurn?.parts || [];
        for (const part of parts) {
          if (part.inlineData?.data && part.inlineData.mimeType?.includes('audio/pcm')) {
            await queuePcmAudio(part.inlineData.data, part.inlineData.mimeType);
          } else if (part.inlineData?.data && !part.inlineData.mimeType) {
            await queuePcmAudio(part.inlineData.data);
          }
        }

        if (content.inputTranscription?.text) {
          inputTranscriptBufRef.current += content.inputTranscription.text;
          commitTurnTranscript('user', true);
        }

        if (content.outputTranscription?.text) {
          outputTranscriptBufRef.current += content.outputTranscription.text;
          commitTurnTranscript('ai', true);
        }

        if (content.turnComplete) {
          if (inputTranscriptBufRef.current) commitTurnTranscript('user', false);
          if (outputTranscriptBufRef.current) commitTurnTranscript('ai', false);
        }
      };

      ws.onerror = () => {
        setLiveError('Live voice connection encountered a network error.');
      };

      ws.onclose = async (closeEvent: CloseEvent) => {
        setupCompleteRef.current = false;
        wsRef.current = null;
        setIsLiveConnected(false);
        await teardownMedia();

        if (manualCloseRef.current || closeEvent.code === 1000) {
          setIsLiveConnecting(false);
          setLiveState('IDLE');
          return;
        }

        const reason = closeEvent.reason || `Connection closed (code ${closeEvent.code})`;
        if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttemptsRef.current += 1;
          setLiveError(
            `Disconnected (${reason}). Reconnecting (${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS})...`
          );
          setIsLiveConnecting(true);
          setLiveState('CONNECTING');
          reconnectTimerRef.current = window.setTimeout(() => {
            connectLive();
          }, 1200 * reconnectAttemptsRef.current);
        } else {
          setLiveError(
            `Live voice closed: ${reason}. Retry or use Type-Only mode.`
          );
          setIsLiveConnecting(false);
          setLiveState('IDLE');
        }
      };
    } catch (err: unknown) {
      await teardownMedia();
      let friendly = 'Unable to start Gemini Live voice session.';
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          friendly = 'Microphone permission denied. Allow mic access or switch to Type-Only mode.';
        } else if (err.name === 'NotFoundError') {
          friendly = 'No microphone detected. Continue in Type-Only mode.';
        } else {
          friendly = err.message || friendly;
        }
      } else if (err instanceof Error) {
        friendly = err.message;
      }
      setLiveError(friendly);
      setIsLiveConnected(false);
      setIsLiveConnecting(false);
      setLiveState('IDLE');
    }
  }, [commitTurnTranscript, flushPlaybackQueue, handleToolCall, queuePcmAudio, startCapture, teardownMedia]);

  const toggleLiveMute = useCallback(() => {
    setIsLiveMuted((prev) => !prev);
  }, []);

  const sendRealtimeText = useCallback(
    (text: string): boolean => {
      const clean = text.trim();
      const ws = wsRef.current;
      if (!clean || !ws || ws.readyState !== WebSocket.OPEN || !setupCompleteRef.current) {
        return false;
      }

      if (isSpeakingRef.current) {
        flushPlaybackQueue(true);
      }

      ws.send(JSON.stringify({ realtimeInput: { text: clean } }));

      onTranscriptRef.current?.({
        id: `live_typed_${Date.now()}`,
        sender: 'user',
        text: clean,
        timestamp: new Date(),
        language: settingsRef.current.language,
        isPartial: false,
      });

      return true;
    },
    [flushPlaybackQueue]
  );

  // Track Google Search grounding toggle (disabled automatically in paper study modes)
  const searchGroundingEnabled = shouldEnableGoogleSearch(studyMode, activeMaterial);
  const prevSearchEnabledRef = useRef<boolean>(searchGroundingEnabled);

  // Push dynamic study mode / note updates mid-call.
  // Because Gemini Live `tools` are bound on `setup`, if googleSearch toggles
  // while connected we cleanly reopen the session once so the tool list updates immediately.
  const prevContextSigRef = useRef<string>('');
  useEffect(() => {
    const sig = `${studyMode}:${activeMaterial?.id || 'none'}`;
    if (!prevContextSigRef.current) {
      prevContextSigRef.current = sig;
      prevSearchEnabledRef.current = searchGroundingEnabled;
      return;
    }
    if (prevContextSigRef.current === sig) return;
    prevContextSigRef.current = sig;

    const searchFlipped = prevSearchEnabledRef.current !== searchGroundingEnabled;
    prevSearchEnabledRef.current = searchGroundingEnabled;

    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && setupCompleteRef.current) {
      if (searchFlipped) {
        disconnectLive().then(() => {
          connectLive();
        });
        return;
      }

      const instruction = buildGeminiLiveSystemInstruction({
        mode: studyMode,
        language: settingsRef.current.language,
        voiceGender: settingsRef.current.voiceGender,
        personality: settingsRef.current.personality,
        memories: memoriesRef.current,
        activeMaterial,
      });
      ws.send(
        JSON.stringify({
          clientContent: {
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text: `[SYSTEM CONTEXT UPDATE — apply immediately without reading this tag aloud]\n${instruction}\nAcknowledge briefly in one short sentence and continue in the active mode.`,
                  },
                ],
              },
            ],
            turnComplete: true,
          },
        })
      );
    }
  }, [studyMode, activeMaterial, searchGroundingEnabled, disconnectLive, connectLive]);

  // Reset quiz progress when switching study material
  useEffect(() => {
    setQuizScore(0);
    setWeakTopics([]);
    sessionIdRef.current = `study_${Date.now()}`;
  }, [activeMaterial?.id]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      manualCloseRef.current = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (interruptTimerRef.current) window.clearTimeout(interruptTimerRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, 'Component unmounted');
        } catch {}
        wsRef.current = null;
      }
      teardownMedia();
    };
  }, [teardownMedia]);

  return {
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
    interruptLivePlayback: () => flushPlaybackQueue(true),
    sendRealtimeText,
  };
}
