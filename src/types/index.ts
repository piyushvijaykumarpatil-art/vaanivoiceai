export type VoiceState = 'IDLE' | 'CONNECTING' | 'LISTENING' | 'THINKING' | 'SPEAKING' | 'INTERRUPTED';

export type LanguageCode =
  | 'auto'
  | 'en'
  | 'hi'
  | 'mr'
  | 'te'
  | 'kn'
  | 'pa'
  | 'ta'
  | 'bn'
  | 'gu'
  | 'ml'
  | 'or';

export type VoiceGender = 'female' | 'male' | 'neutral';

export type KnowledgeDomain = 'general' | 'coding' | 'science' | 'creative' | 'philosophy' | 'study';

export type PersonalityType = 
  | 'friendly' 
  | 'calm' 
  | 'funny' 
  | 'motivational' 
  | 'intelligent' 
  | 'casual' 
  | 'professional';

export type GeminiVoiceName = 'Aoede' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir';

export type MemoryMode = 'no-memory' | 'session' | 'long-term';

export type EmotionState = 
  | 'happy' 
  | 'sad' 
  | 'excited' 
  | 'angry' 
  | 'stressed' 
  | 'frustrated' 
  | 'lonely' 
  | 'tired' 
  | 'confused' 
  | 'calm' 
  | 'neutral';

export interface MemoryItem {
  id: string;
  content: string;
  category?: 'preference' | 'fact' | 'interest' | 'personal';
  createdAt: string;
  updatedAt?: string;
}

export interface TranscriptMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
  language?: string;
  emotion?: EmotionState;
  isPartial?: boolean;
}

export interface ConversationSession {
  id: string;
  title: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  language: LanguageCode;
  personality: PersonalityType;
  messages: TranscriptMessage[];
  messageCount: number;
}

export interface UserFeedback {
  id: string;
  rating: number; // 1 to 5
  category: 'voice_quality' | 'latency' | 'knowledge' | 'design' | 'general';
  comments: string;
  submittedAt: string;
  userName?: string;
}

export type LuxuryTheme = 'gold' | 'emerald' | 'sapphire' | 'ruby' | 'amethyst' | 'cyan';

export interface UserSettings {
  voiceGender: VoiceGender;
  voice: GeminiVoiceName;
  voiceSpeed: number; // 0.5 to 2.0
  voiceVolume: number; // 0.0 to 1.0
  voicePitch: number; // 0.5 to 1.5
  language: LanguageCode;
  personality: PersonalityType;
  knowledgeDomain: KnowledgeDomain;
  memoryMode: MemoryMode;
  emotionAwareness: boolean;
  theme: LuxuryTheme;
  customApiKey?: string;
  showTranscriptByDefault: boolean;
  soundEffects: boolean;
  autoDetectLanguage: boolean;
  autoMute: boolean; // Automatically mutes mic after user speaks to avoid background noise
  autoPlayReplies?: boolean;
}

export interface LiveAudioMessage {
  type: 'setup' | 'realtime_input' | 'client_content' | 'user_interruption';
  setup?: {
    model: string;
    generationConfig?: {
      responseModalities: string[];
      speechConfig?: {
        voiceConfig?: {
          prebuiltVoiceConfig?: {
            voiceName: GeminiVoiceName;
          };
        };
      };
    };
    systemInstruction?: {
      parts: Array<{ text: string }>;
    };
  };
  realtimeInput?: {
    mediaChunks: Array<{
      mimeType: string;
      data: string;
    }>;
  };
  clientContent?: {
    turns: Array<{
      role: 'user' | 'model';
      parts: Array<{ text?: string }>;
    }>;
    turnComplete: boolean;
  };
}

export interface ServerAudioMessage {
  type: 'server_content' | 'status' | 'error' | 'transcript' | 'interrupted';
  serverContent?: {
    modelTurn?: {
      parts: Array<{
        mimeType?: string;
        data?: string;
        text?: string;
      }>;
    };
    turnComplete?: boolean;
    interrupted?: boolean;
  };
  interrupted?: boolean;
  status?: VoiceState;
  text?: string;
  role?: 'user' | 'ai';
  error?: string;
  emotion?: EmotionState;
}

export type StudyMode = 'normal' | 'explain' | 'quiz' | 'audio_qa';

export type GeminiLiveStatus = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';

export interface StudyMaterial {
  id: string;
  title: string;
  topic: string;
  topicTags: string[];
  summary: string;
  extractedQuestions: string[];
  rawText: string;
  fileType?: 'pdf' | 'image' | 'txt';
  createdAt: string;
}

export interface StudySessionRecord {
  id: string;
  materialId: string | null;
  mode: 'explain' | 'quiz' | 'audio_qa';
  weakTopics: string[];
  score: number;
  updatedAt: string;
}
