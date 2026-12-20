import { useState, useEffect, useRef } from 'react';
import { VoiceState } from '../types';

export function useAudioVisualizer(
  analyserNode: AnalyserNode | null,
  voiceState: VoiceState
) {
  const [frequencies, setFrequencies] = useState<number[]>(new Array(32).fill(0));
  const [averageEnergy, setAverageEnergy] = useState<number>(0);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    const updateVisuals = () => {
      if (!active) return;

      if (analyserNode && (voiceState === 'SPEAKING' || voiceState === 'LISTENING')) {
        const bufferLength = analyserNode.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserNode.getByteFrequencyData(dataArray);

        // Sample 32 frequency bins
        const step = Math.floor(bufferLength / 32);
        const sampled: number[] = [];
        let total = 0;

        for (let i = 0; i < 32; i++) {
          const val = dataArray[i * step] || 0;
          sampled.push(val / 255);
          total += val;
        }

        const avg = total / (32 * 255);
        setFrequencies(sampled);
        setAverageEnergy(avg);
      } else {
        // Organic procedural pulse based on state
        const time = Date.now() / 1000;
        let baseEnergy = 0.08;
        
        if (voiceState === 'LISTENING') {
          baseEnergy = 0.18 + Math.sin(time * 3) * 0.08;
        } else if (voiceState === 'THINKING') {
          baseEnergy = 0.35 + Math.sin(time * 6) * 0.15;
        } else if (voiceState === 'INTERRUPTED') {
          baseEnergy = 0.5 + Math.sin(time * 12) * 0.25;
        } else {
          // IDLE soft breathing
          baseEnergy = 0.05 + Math.sin(time * 1.5) * 0.03;
        }

        const syntheticFrequencies = Array.from({ length: 32 }, (_, i) => {
          return Math.max(0, baseEnergy + Math.sin(time * 4 + i * 0.3) * (baseEnergy * 0.6));
        });

        setFrequencies(syntheticFrequencies);
        setAverageEnergy(baseEnergy);
      }

      animationFrameRef.current = requestAnimationFrame(updateVisuals);
    };

    updateVisuals();

    return () => {
      active = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [analyserNode, voiceState]);

  return {
    frequencies,
    averageEnergy,
  };
}
