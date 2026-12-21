import React, { useEffect, useRef } from 'react';
import type { VoiceState } from '../types';
import { useTheme } from '../context/ThemeContext';

interface VoiceOrbProps {
  voiceState?: VoiceState;
  analyserNode?: AnalyserNode | null;
  size?: number;
  showStateLabel?: boolean;
}

/**
 * Theme-reactive animated Canvas orb with concentric geometric rings.
 * Colors follow the active theme's orb gradient (plum, emerald, sapphire, pearl)
 * and react visually to IDLE, CONNECTING, LISTENING, THINKING, SPEAKING, and INTERRUPTED.
 */
export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  voiceState = 'IDLE',
  analyserNode = null,
  size = 220,
  showStateLabel = false,
}) => {
  const { themeConfig } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const phaseRef = useRef(0);
  const smoothVolRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const binCount = analyserNode ? analyserNode.frequencyBinCount : 64;
    const freqData = new Uint8Array(binCount);
    const [stop0, stop1, stop2] = themeConfig.orbStops;

    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const baseR = size * 0.29;

      let rawVol = 0;
      if (analyserNode && (voiceState === 'SPEAKING' || voiceState === 'LISTENING')) {
        analyserNode.getByteFrequencyData(freqData);
        let sum = 0;
        const n = Math.min(32, binCount);
        for (let i = 0; i < n; i++) sum += freqData[i];
        rawVol = sum / (n * 255);
      } else if (voiceState === 'THINKING' || voiceState === 'CONNECTING') {
        rawVol = 0.14 + Math.sin(phaseRef.current * 2.2) * 0.06;
      } else if (voiceState === 'INTERRUPTED') {
        rawVol = 0.35;
      }

      smoothVolRef.current += (rawVol - smoothVolRef.current) * 0.2;
      const vol = smoothVolRef.current;

      const speed =
        voiceState === 'SPEAKING'
          ? 0.045 + vol * 0.09
          : voiceState === 'LISTENING'
          ? 0.032 + vol * 0.07
          : voiceState === 'THINKING' || voiceState === 'CONNECTING'
          ? 0.04
          : 0.016;
      phaseRef.current += speed;
      const p = phaseRef.current;

      // 1. Soft cosmic glow behind orb
      const halo = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, size * 0.49);
      halo.addColorStop(0, themeConfig.orbGlow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
      ctx.fill();

      // 2. Faint concentric geometric rings
      for (let r = 0; r < 2; r++) {
        ctx.save();
        ctx.beginPath();
        const radius = baseR * (1.28 + r * 0.24 + vol * 0.22);
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle =
          voiceState === 'INTERRUPTED' ? 'rgba(244, 63, 94, 0.55)' : themeConfig.linework;
        ctx.lineWidth = r === 0 ? 1.2 : 0.9;
        ctx.setLineDash(r === 0 ? [8, 10] : [4, 12]);
        ctx.lineDashOffset = p * (r === 0 ? 16 : -14);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Fluid gradient sphere
      ctx.save();
      ctx.beginPath();
      const points = 48;
      const deform = voiceState === 'IDLE' ? 2.5 : 5 + vol * 18;
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const wave =
          Math.sin(angle * 3 + p) * deform * 0.55 +
          Math.cos(angle * 5 - p * 1.2) * deform * 0.35;
        const rad = baseR * (1 + vol * 0.28) + wave;
        const x = cx + Math.cos(angle) * rad;
        const y = cy + Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      const sphereGrad = ctx.createLinearGradient(
        cx - baseR,
        cy - baseR,
        cx + baseR,
        cy + baseR
      );
      if (voiceState === 'INTERRUPTED') {
        sphereGrad.addColorStop(0, '#FDA4AF');
        sphereGrad.addColorStop(0.5, '#F43F5E');
        sphereGrad.addColorStop(1, '#9F1239');
      } else {
        sphereGrad.addColorStop(0, stop0);
        sphereGrad.addColorStop(0.52, stop1);
        sphereGrad.addColorStop(1, stop2);
      }

      // Outer delicate concentric orbital rings (like sacred-tech halo)
      const ringRadii = [baseR * 1.18, baseR * 1.36, baseR * 1.54];
      ringRadii.forEach((r, idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r + vol * (6 + idx * 3), 0, Math.PI * 2);
        ctx.strokeStyle = idx % 2 === 0 ? stop1 : stop0;
        ctx.globalAlpha = (idx === 0 ? 0.38 : 0.18) + vol * 0.2;
        ctx.lineWidth = idx === 0 ? 1.4 : 0.9;
        if (idx === 1) ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.restore();
      });

      // Subtle horizontal frequency wing filaments extending from the orb
      ctx.save();
      for (let wing = -1; wing <= 1; wing += 2) {
        ctx.beginPath();
        const startX = cx + wing * baseR * 0.98;
        const span = baseR * 0.65;
        for (let t = 0; t <= 24; t++) {
          const frac = t / 24;
          const x = startX + wing * frac * span;
          const amp = (1 - frac) * (6 + vol * 18);
          const y = cy + Math.sin(frac * 10 - p * 2.5) * amp;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = stop1;
        ctx.globalAlpha = 0.32 + vol * 0.35;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = sphereGrad;
      ctx.shadowColor = voiceState === 'INTERRUPTED' ? 'rgba(244,63,94,0.6)' : themeConfig.orbGlow;
      ctx.shadowBlur = 32 + vol * 36;
      ctx.fill();

      // Inner 3D luminous waveform ribbons clipped inside the sphere
      ctx.save();
      ctx.clip();
      for (let ribbon = 0; ribbon < 5; ribbon++) {
        ctx.beginPath();
        const phaseOffset = ribbon * 1.15;
        const ribbonAmp = baseR * (0.14 + vol * 0.28) * (1 - ribbon * 0.1);
        for (let x = cx - baseR; x <= cx + baseR; x += 2) {
          const norm = (x - cx) / baseR;
          const envelope = Math.max(0, 1 - norm * norm);
          const y =
            cy +
            Math.sin(norm * (3.5 + ribbon * 0.6) + p * (1.8 + ribbon * 0.25) + phaseOffset) *
              ribbonAmp *
              envelope;
          if (x === cx - baseR) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = ribbon % 2 === 0 ? '#FFFFFF' : stop1;
        ctx.globalAlpha = 0.35 + (ribbon === 0 ? 0.3 : 0);
        ctx.lineWidth = ribbon === 0 ? 1.8 : 1.0;
        ctx.stroke();
      }
      ctx.restore();

      // Inner specular sheen
      const sheen = ctx.createRadialGradient(
        cx - baseR * 0.32,
        cy - baseR * 0.32,
        baseR * 0.05,
        cx,
        cy,
        baseR * 1.05
      );
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
      ctx.fillStyle = sheen;
      ctx.fill();
      ctx.restore();

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [voiceState, analyserNode, size, themeConfig]);

  const labelText =
    voiceState === 'CONNECTING'
      ? 'Connecting...'
      : voiceState === 'LISTENING'
      ? 'Listening...'
      : voiceState === 'THINKING'
      ? 'Thinking...'
      : voiceState === 'SPEAKING'
      ? 'Speaking...'
      : voiceState === 'INTERRUPTED'
      ? 'Interrupted'
      : 'Idle';

  return (
    <div className="relative inline-flex flex-col items-center justify-center select-none">
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="transition-transform duration-500"
      />
      {showStateLabel && (
        <span
          role="status"
          aria-live="polite"
          className="mt-1 px-3 py-0.5 rounded-full text-[11px] font-medium border vaani-surface"
          style={{ color: 'var(--text-accent)' }}
        >
          {labelText}
        </span>
      )}
    </div>
  );
};
