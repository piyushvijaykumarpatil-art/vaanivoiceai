/**
 * Audio Utilities for Vaani Real-Time Voice Processing
 * Handles PCM 16-bit 16kHz microphone stream encoding,
 * 24kHz Gemini Live audio decoding, audio queue buffering, and barge-in interruption.
 */

// Converts ArrayBuffer or ArrayBufferView to Base64
export function arrayBufferToBase64(buffer: ArrayBufferLike | ArrayBufferView): string {
  let binary = '';
  const bytes = buffer instanceof Uint8Array 
    ? buffer 
    : 'buffer' in buffer 
    ? new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    : new Uint8Array(buffer as ArrayBuffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Converts Base64 to ArrayBuffer
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Downsamples Float32Array buffer to 16kHz and converts to 16-bit PCM Int16Array
export function downsampleTo16kHzPCM(
  inputBuffer: Float32Array,
  inputSampleRate: number
): Int16Array {
  const targetSampleRate = 16000;
  if (inputSampleRate === targetSampleRate) {
    const output = new Int16Array(inputBuffer.length);
    for (let i = 0; i < inputBuffer.length; i++) {
      const s = Math.max(-1, Math.min(1, inputBuffer[i]));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return output;
  }

  const sampleRateRatio = inputSampleRate / targetSampleRate;
  const newLength = Math.round(inputBuffer.length / sampleRateRatio);
  const result = new Int16Array(newLength);

  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * sampleRateRatio);
    let accum = 0;
    let count = 0;

    for (let i = offsetBuffer; i < nextOffsetBuffer && i < inputBuffer.length; i++) {
      accum += inputBuffer[i];
      count++;
    }

    const avg = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, avg));
    result[offsetResult] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF;

    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }

  return result;
}

// Computes Root Mean Square (RMS) volume from Float32Array
export function calculateRMS(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / buffer.length);
}

// Converts 16-bit PCM (24kHz) to Web Audio AudioBuffer
export function pcmToAudioBuffer(
  pcmData: Int16Array,
  audioContext: AudioContext,
  sampleRate: number = 24000
): AudioBuffer {
  const audioBuffer = audioContext.createBuffer(1, pcmData.length, sampleRate);
  const channelData = audioBuffer.getChannelData(0);

  for (let i = 0; i < pcmData.length; i++) {
    // Normalize Int16 [-32768, 32767] to Float32 [-1.0, 1.0]
    channelData[i] = pcmData[i] / 32768.0;
  }

  return audioBuffer;
}

/**
 * Real-time Audio Stream Queue Player
 * Seamlessly chains PCM chunks together and handles immediate cancellation for barge-in
 */
export class AudioStreamPlayer {
  private audioContext: AudioContext | null = null;
  private scheduledTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private isPlaying: boolean = false;
  private analyserNode: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;

  constructor() {
    // Lazy initialized on first user gesture
  }

  public init(): AudioContext {
    if (!this.audioContext) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx({ sampleRate: 24000 });
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.analyserNode);
      this.analyserNode.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return this.audioContext;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyserNode;
  }

  public setVolume(volume: number): void {
    if (this.gainNode) {
      this.gainNode.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.audioContext?.currentTime || 0);
    }
  }

  public playChunk(pcmBase64: string, sampleRate: number = 24000): void {
    const ctx = this.init();
    const arrayBuffer = base64ToArrayBuffer(pcmBase64);
    const pcm16 = new Int16Array(arrayBuffer);

    if (pcm16.length === 0) return;

    const audioBuffer = pcmToAudioBuffer(pcm16, ctx, sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    if (this.gainNode) {
      source.connect(this.gainNode);
    } else {
      source.connect(ctx.destination);
    }

    const startTime = Math.max(this.scheduledTime, ctx.currentTime);
    source.start(startTime);
    this.scheduledTime = startTime + audioBuffer.duration;
    this.activeSources.push(source);
    this.isPlaying = true;

    source.onended = () => {
      const index = this.activeSources.indexOf(source);
      if (index > -1) {
        this.activeSources.splice(index, 1);
      }
      if (this.activeSources.length === 0 && ctx.currentTime >= this.scheduledTime) {
        this.isPlaying = false;
      }
    };
  }

  public playChime(type: 'start' | 'response' | 'interrupted' = 'response'): void {
    try {
      const ctx = this.init();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      if (type === 'start') {
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      } else if (type === 'interrupted') {
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 0.1);
      } else {
        // Soft welcoming chime
        osc.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18); // A5
      }

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

      if (this.analyserNode) {
        osc.connect(gain);
        gain.connect(this.analyserNode);
      } else {
        osc.connect(gain);
        gain.connect(ctx.destination);
      }

      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } catch (e) {}
  }

  /**
   * CRITICAL FOR BARGE-IN:
   * Immediately terminates all currently scheduled/playing audio and clears the buffer.
   */
  public stopAndClear(): void {
    console.log('[AudioStreamPlayer] Barge-in triggered: Stopping all active audio playback.');
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {}
    }
    this.activeSources = [];
    if (this.audioContext) {
      this.scheduledTime = this.audioContext.currentTime;
    }
    this.isPlaying = false;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public cleanup(): void {
    this.stopAndClear();
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch (e) {}
      this.audioContext = null;
    }
  }
}
