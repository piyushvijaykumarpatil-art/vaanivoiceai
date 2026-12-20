import React, { useEffect, useRef } from 'react';
import { VoiceState, EmotionState, LuxuryTheme } from '../../types';

interface LiveOrbProps {
  voiceState: VoiceState;
  analyserNode: AnalyserNode | null;
  emotion?: EmotionState;
  size?: number;
  theme?: LuxuryTheme;
}

export const LiveOrb: React.FC<LiveOrbProps> = ({
  voiceState,
  analyserNode,
  emotion = 'neutral',
  size = 320,
  theme = 'gold',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const phaseRef = useRef<number>(0);
  const smoothedVolumeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High-DPI Retina support
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const bufferLength = analyserNode ? analyserNode.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);

    const getColors = () => {
      if (voiceState === 'INTERRUPTED') {
        return {
          inner: '#FFE4E6',
          mid: '#F43F5E',
          outer: '#9F1239',
          glow: 'rgba(244, 63, 94, 0.55)',
          goldRing: '#FDA4AF',
          sparkle: '#FFF1F2'
        };
      }
      if (voiceState === 'SPEAKING') {
        if (theme === 'emerald') {
          return {
            inner: '#ECFDF5',
            mid: '#10B981',
            outer: '#064E3B',
            glow: 'rgba(16, 185, 129, 0.7)',
            goldRing: '#6EE7B7',
            sparkle: '#D1FAE5'
          };
        }
        if (theme === 'sapphire') {
          return {
            inner: '#EFF6FF',
            mid: '#3B82F6',
            outer: '#1E3A8A',
            glow: 'rgba(59, 130, 246, 0.7)',
            goldRing: '#93C5FD',
            sparkle: '#DBEAFE'
          };
        }
        if (theme === 'ruby') {
          return {
            inner: '#FFF1F2',
            mid: '#F43F5E',
            outer: '#881337',
            glow: 'rgba(244, 63, 94, 0.7)',
            goldRing: '#FDA4AF',
            sparkle: '#FFE4E6'
          };
        }
        if (theme === 'amethyst') {
          return {
            inner: '#FAF5FF',
            mid: '#A855F7',
            outer: '#581C87',
            glow: 'rgba(168, 85, 247, 0.7)',
            goldRing: '#D8B4FE',
            sparkle: '#F3E8FF'
          };
        }
        if (theme === 'cyan') {
          return {
            inner: '#ECFEFF',
            mid: '#06B6D4',
            outer: '#164E63',
            glow: 'rgba(6, 182, 212, 0.7)',
            goldRing: '#67E8F9',
            sparkle: '#CFFAFE'
          };
        }
        // Gold theme default
        return {
          inner: '#FEF3C7',
          mid: '#F59E0B',
          outer: '#B45309',
          glow: 'rgba(245, 158, 11, 0.7)',
          goldRing: '#FDE68A',
          sparkle: '#FFFBEB'
        };
      }
      if (voiceState === 'LISTENING') {
        return {
          inner: '#FDF4FF',
          mid: '#C084FC',
          outer: '#6B21A8',
          glow: 'rgba(192, 132, 252, 0.65)',
          goldRing: '#E9D5FF',
          sparkle: '#FAF5FF'
        };
      }
      if (voiceState === 'THINKING') {
        return {
          inner: '#FFFBEB',
          mid: '#F59E0B',
          outer: '#92400E',
          glow: 'rgba(245, 158, 11, 0.65)',
          goldRing: '#FCD34D',
          sparkle: '#FEF3C7'
        };
      }

      // IDLE Themed Luxury Core
      if (theme === 'emerald') {
        return {
          inner: '#ECFDF5',
          mid: '#059669',
          outer: '#064E3B',
          glow: 'rgba(16, 185, 129, 0.45)',
          goldRing: '#A7F3D0',
          sparkle: '#D1FAE5'
        };
      }
      if (theme === 'sapphire') {
        return {
          inner: '#EFF6FF',
          mid: '#2563EB',
          outer: '#1E3A8A',
          glow: 'rgba(59, 130, 246, 0.45)',
          goldRing: '#BFDBFE',
          sparkle: '#DBEAFE'
        };
      }
      if (theme === 'ruby') {
        return {
          inner: '#FFF1F2',
          mid: '#E11D48',
          outer: '#881337',
          glow: 'rgba(244, 63, 94, 0.45)',
          goldRing: '#FECDD3',
          sparkle: '#FFE4E6'
        };
      }
      if (theme === 'amethyst') {
        return {
          inner: '#FAF5FF',
          mid: '#9333EA',
          outer: '#581C87',
          glow: 'rgba(168, 85, 247, 0.45)',
          goldRing: '#E9D5FF',
          sparkle: '#F3E8FF'
        };
      }
      if (theme === 'cyan') {
        return {
          inner: '#ECFEFF',
          mid: '#0891B2',
          outer: '#164E63',
          glow: 'rgba(6, 182, 212, 0.45)',
          goldRing: '#A5F3FC',
          sparkle: '#CFFAFE'
        };
      }

      // IDLE Royal Gold (Default)
      return {
        inner: '#FFFBEB',
        mid: '#D97706',
        outer: '#064E3B',
        glow: 'rgba(217, 119, 6, 0.4)',
        goldRing: '#FDE68A',
        sparkle: '#FEF9C3'
      };
    };

    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const centerX = size / 2;
      const centerY = size / 2;
      const baseRadius = size * 0.28;

      // Extract Audio Volume
      let volume = 0;
      if (analyserNode && (voiceState === 'SPEAKING' || voiceState === 'LISTENING')) {
        analyserNode.getByteFrequencyData(dataArray);
        let sum = 0;
        const count = Math.min(32, bufferLength);
        for (let i = 0; i < count; i++) {
          sum += dataArray[i];
        }
        volume = sum / (count * 255);
      }

      smoothedVolumeRef.current += (volume - smoothedVolumeRef.current) * 0.22;
      const curVol = smoothedVolumeRef.current;

      phaseRef.current += voiceState === 'SPEAKING' ? 0.045 + curVol * 0.1 : 0.022;
      const phase = phaseRef.current;
      const colors = getColors();

      // 1. Royal Outer Ambient Mist
      const mistGrad = ctx.createRadialGradient(
        centerX, centerY, baseRadius * 0.4,
        centerX, centerY, baseRadius * (2.2 + curVol * 0.85)
      );
      mistGrad.addColorStop(0, colors.glow);
      mistGrad.addColorStop(0.45, colors.glow.replace(/[\d.]+\)$/, '0.18)'));
      mistGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.save();
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, size * 0.49, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. 3D Gyroscopic Golden Orbit Rings
      for (let r = 0; r < 2; r++) {
        ctx.save();
        ctx.translate(centerX, centerY);
        const tiltAngle = (r === 0 ? 0.4 : -0.4) + Math.sin(phase * 0.5) * 0.1;
        ctx.rotate(tiltAngle);
        
        ctx.beginPath();
        const rx = baseRadius * (1.4 + r * 0.28 + curVol * 0.3);
        const ry = rx * 0.45; // 3D Perspective flattening
        ctx.ellipse(0, 0, rx, ry, phase * (r === 0 ? 0.8 : -0.8), 0, Math.PI * 2);

        const ringGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
        ringGrad.addColorStop(0, 'rgba(253, 230, 138, 0.7)');
        ringGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.2)');
        ringGrad.addColorStop(1, 'rgba(253, 230, 138, 0.8)');

        ctx.strokeStyle = ringGrad;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([12 + r * 4, 14]);
        ctx.lineDashOffset = phase * (r === 0 ? 20 : -18);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Multi-layer 24K Liquid Gold & Emerald Fluid Core
      const layers = 4;
      for (let layer = 0; layer < layers; layer++) {
        ctx.save();
        ctx.beginPath();
        const numPoints = 20;
        const layerOffset = (layer * Math.PI) / 2.2;
        const layerRadius = baseRadius * (1 - layer * 0.09 + curVol * 0.42);

        for (let i = 0; i <= numPoints; i++) {
          const angle = (i / numPoints) * Math.PI * 2;
          const wave1 = Math.sin(angle * 3 + phase + layerOffset) * (10 + curVol * 35);
          const wave2 = Math.cos(angle * 5 - phase * 0.95) * (7 + curVol * 22);
          const wave3 = Math.sin(angle * 2 + phase * 1.6) * (4 + curVol * 16);
          const currentR = layerRadius + wave1 + wave2 + wave3;

          const x = centerX + Math.cos(angle) * currentR;
          const y = centerY + Math.sin(angle) * currentR;

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        const grad = ctx.createRadialGradient(
          centerX - baseRadius * 0.3,
          centerY - baseRadius * 0.3,
          baseRadius * 0.08,
          centerX,
          centerY,
          layerRadius * 1.3
        );

        if (layer === 0) {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.18, colors.inner);
          grad.addColorStop(0.65, colors.mid);
          grad.addColorStop(1, colors.outer);
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.92;
          ctx.shadowColor = colors.glow;
          ctx.shadowBlur = 40 + curVol * 50;
        } else if (layer === 1) {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.28, colors.inner);
          grad.addColorStop(1, colors.mid);
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.65;
        } else if (layer === 2) {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.5, colors.inner);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.38;
        } else {
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.8, 'transparent');
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.22;
        }

        ctx.fill();
        ctx.restore();
      }

      // 4. Floating 24K Gold Stardust Particles
      const particleCount = voiceState === 'SPEAKING' ? 14 : 7;
      for (let p = 0; p < particleCount; p++) {
        const pAngle = phase * 0.7 + (p * Math.PI * 2) / particleCount;
        const pDist = baseRadius * (1.25 + Math.sin(phase * 2 + p) * 0.32 + curVol * 0.5);
        const px = centerX + Math.cos(pAngle) * pDist;
        const py = centerY + Math.sin(pAngle) * pDist;

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 2.8 + curVol * 3.8, 0, Math.PI * 2);
        ctx.fillStyle = colors.sparkle;
        ctx.shadowColor = colors.goldRing;
        ctx.shadowBlur = 20;
        ctx.globalAlpha = 0.85 + Math.sin(phase * 2.5 + p) * 0.15;
        ctx.fill();
        ctx.restore();
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [voiceState, analyserNode, emotion, size]);

  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: size, height: size }}>
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="transition-transform duration-700 ease-out hover:scale-105"
      />
    </div>
  );
};
