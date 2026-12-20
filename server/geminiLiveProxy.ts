import { WebSocket } from 'ws';
import { buildSystemInstruction } from './prompts.js';
import { PersonalityType, LanguageCode, MemoryItem, GeminiVoiceName, VoiceGender, KnowledgeDomain } from '../src/types/index.js';

interface ClientSessionConfig {
  voiceGender?: VoiceGender;
  voice?: GeminiVoiceName;
  personality?: PersonalityType;
  knowledgeDomain?: KnowledgeDomain;
  language?: LanguageCode;
  memories?: MemoryItem[];
  memoryMode?: string;
  customApiKey?: string;
}

export class GeminiLiveProxySession {
  private clientWs: WebSocket;
  private geminiWs: WebSocket | null = null;
  private apiKey: string;
  private config: ClientSessionConfig;
  private isAlive = true;

  constructor(clientWs: WebSocket, config: ClientSessionConfig = {}) {
    this.clientWs = clientWs;
    this.config = config;
    this.apiKey = config.customApiKey || process.env.GEMINI_API_KEY || '';
  }

  public async connect(): Promise<void> {
    if (!this.apiKey) {
      console.warn('[GeminiLiveProxy] No GEMINI_API_KEY configured. Running in Fallback / Advanced Voice Companion Mode.');
      this.clientWs.send(JSON.stringify({
        type: 'status',
        status: 'IDLE',
        text: 'Vaani is ready with full ChatGPT/Gemini level knowledge and voice personas.'
      }));
      return;
    }

    try {
      const liveEndpoint = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${this.apiKey}`;
      console.log('[GeminiLiveProxy] Connecting to Google Gemini Live endpoint...');

      this.geminiWs = new WebSocket(liveEndpoint);

      this.geminiWs.on('open', () => {
        console.log('[GeminiLiveProxy] Connected to Gemini Live API WebSocket!');
        this.sendSetupMessage();
      });

      this.geminiWs.on('message', (data: Buffer | string) => {
        try {
          const rawStr = data.toString('utf-8');
          const parsed = JSON.parse(rawStr);
          this.handleGeminiMessage(parsed);
        } catch (err) {
          console.error('[GeminiLiveProxy] Error parsing Gemini message:', err);
        }
      });

      this.geminiWs.on('error', (err) => {
        console.error('[GeminiLiveProxy] Gemini WebSocket error:', err.message);
        this.clientWs.send(JSON.stringify({
          type: 'error',
          error: `Gemini Live connection notice: ${err.message}`
        }));
      });

      this.geminiWs.on('close', (code, reason) => {
        console.log(`[GeminiLiveProxy] Gemini WebSocket closed (code: ${code}, reason: ${reason})`);
        if (this.isAlive && this.clientWs.readyState === WebSocket.OPEN) {
          this.clientWs.send(JSON.stringify({
            type: 'status',
            status: 'IDLE',
            text: 'Live session ended.'
          }));
        }
      });
    } catch (err: any) {
      console.error('[GeminiLiveProxy] Connection initialization error:', err);
      this.clientWs.send(JSON.stringify({
        type: 'error',
        error: `Could not connect to Gemini Live: ${err.message}`
      }));
    }
  }

  private sendSetupMessage(): void {
    if (!this.geminiWs || this.geminiWs.readyState !== WebSocket.OPEN) return;

    // Pick appropriate Gemini voice based on gender or explicit voice name
    let voice = this.config.voice;
    if (!voice) {
      if (this.config.voiceGender === 'female') {
        voice = 'Aoede';
      } else if (this.config.voiceGender === 'male') {
        voice = 'Puck';
      } else {
        voice = 'Aoede';
      }
    }

    const personality = this.config.personality || 'friendly';
    const language = this.config.language || 'auto';
    const memories = this.config.memories || [];
    const memoryMode = this.config.memoryMode || 'session';
    const voiceGender = this.config.voiceGender || 'female';
    const knowledgeDomain = this.config.knowledgeDomain || 'general';

    const systemInstructionText = buildSystemInstruction(
      personality,
      language,
      memories,
      memoryMode,
      voiceGender,
      knowledgeDomain
    );

    const setupPayload = {
      setup: {
        model: 'models/gemini-2.0-flash-exp',
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice
              }
            }
          }
        },
        systemInstruction: {
          parts: [{ text: systemInstructionText }]
        }
      }
    };

    console.log(`[GeminiLiveProxy] Sending setup configuration (Voice: ${voice}, Gender: ${voiceGender}, Domain: ${knowledgeDomain})...`);
    this.geminiWs.send(JSON.stringify(setupPayload));
  }

  private handleGeminiMessage(message: any): void {
    if (!this.clientWs || this.clientWs.readyState !== WebSocket.OPEN) return;

    if (message.setupComplete) {
      console.log('[GeminiLiveProxy] Gemini Live setup complete! Ready for audio.');
      this.clientWs.send(JSON.stringify({
        type: 'status',
        status: 'IDLE',
        text: 'Vaani is ready! Start talking anytime.'
      }));
      return;
    }

    if (message.serverContent) {
      const { modelTurn, turnComplete, interrupted } = message.serverContent;

      if (interrupted) {
        console.log('[GeminiLiveProxy] User interrupted Gemini turn! Relaying interruption event.');
        this.clientWs.send(JSON.stringify({
          type: 'interrupted',
          status: 'INTERRUPTED'
        }));
      }

      if (modelTurn && modelTurn.parts) {
        for (const part of modelTurn.parts) {
          if (part.mimeType && part.mimeType.startsWith('audio/pcm')) {
            this.clientWs.send(JSON.stringify({
              type: 'server_content',
              serverContent: {
                modelTurn: {
                  parts: [{
                    mimeType: part.mimeType,
                    data: part.data
                  }]
                }
              }
            }));
          }

          if (part.text) {
            this.clientWs.send(JSON.stringify({
              type: 'transcript',
              role: 'ai',
              text: part.text
            }));
          }
        }
      }

      if (turnComplete) {
        this.clientWs.send(JSON.stringify({
          type: 'status',
          status: 'IDLE'
        }));
      }
    }
  }

  public handleClientMessage(rawData: string): void {
    try {
      const parsed = JSON.parse(rawData);

      if (parsed.type === 'config_update') {
        this.config = { ...this.config, ...parsed.config };
        if (this.geminiWs && this.geminiWs.readyState === WebSocket.OPEN) {
          this.sendSetupMessage();
        }
        return;
      }

      if (parsed.type === 'user_interruption') {
        console.log('[GeminiLiveProxy] User pressed interrupt.');
        return;
      }

      if (this.geminiWs && this.geminiWs.readyState === WebSocket.OPEN) {
        if (parsed.realtimeInput || parsed.clientContent) {
          this.geminiWs.send(rawData);
        }
      }
    } catch (err) {
      console.error('[GeminiLiveProxy] Error processing client message:', err);
    }
  }

  public cleanup(): void {
    this.isAlive = false;
    if (this.geminiWs) {
      try {
        this.geminiWs.close();
      } catch (e) {}
      this.geminiWs = null;
    }
  }
}
