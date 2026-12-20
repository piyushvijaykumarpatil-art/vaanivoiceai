/**
 * AudioWorkletProcessor for Vaani Gemini Live API
 *
 * Captures mono microphone audio, resamples smoothly to 16 kHz if the
 * AudioContext runs at a higher rate (e.g., 44.1 kHz / 48 kHz), encodes
 * samples as 16-bit signed PCM (little-endian), and posts chunks to the
 * main thread via transferable ArrayBuffers.
 */
const TARGET_SAMPLE_RATE = 16000;
const CHUNK_SAMPLES = 1024; // ~64 ms at 16 kHz for responsive voice streaming & barge-in

class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._outputBuffer = new Int16Array(CHUNK_SAMPLES);
    this._writeIndex = 0;
    this._sumSquares = 0;
    this._resampleCursor = 0;
    this._muted = false;

    this.port.onmessage = (event) => {
      if (event.data && typeof event.data.muted === 'boolean') {
        this._muted = event.data.muted;
      }
    };
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) {
      return true;
    }

    if (this._muted) {
      return true;
    }

    const channel = input[0];
    const ratio = sampleRate / TARGET_SAMPLE_RATE;

    if (ratio === 1) {
      for (let i = 0; i < channel.length; i++) {
        this._pushSample(channel[i]);
      }
    } else {
      // Linear interpolation downsampling to 16 kHz
      let cursor = this._resampleCursor;
      while (cursor < channel.length) {
        const index = Math.floor(cursor);
        const frac = cursor - index;
        const s0 = channel[index];
        const s1 = index + 1 < channel.length ? channel[index + 1] : s0;
        this._pushSample(s0 + (s1 - s0) * frac);
        cursor += ratio;
      }
      this._resampleCursor = cursor - channel.length;
    }

    return true;
  }

  _pushSample(raw) {
    const clamped = raw < -1 ? -1 : raw > 1 ? 1 : raw;
    this._sumSquares += clamped * clamped;

    // Signed 16-bit PCM (little-endian on all Web Audio platforms)
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    this._outputBuffer[this._writeIndex++] = int16;

    if (this._writeIndex >= CHUNK_SAMPLES) {
      const rms = Math.sqrt(this._sumSquares / CHUNK_SAMPLES);
      const copy = new Int16Array(this._outputBuffer);
      this.port.postMessage(
        {
          type: 'pcm',
          pcmBuffer: copy.buffer,
          rms,
        },
        [copy.buffer]
      );
      this._writeIndex = 0;
      this._sumSquares = 0;
    }
  }
}

registerProcessor('pcm-processor', PcmCaptureProcessor);
