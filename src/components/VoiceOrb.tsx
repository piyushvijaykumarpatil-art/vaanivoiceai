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
 * High-detail 2x-DPR 3D layered Voice Orb:
 * - Symmetrical outer concentric soundwave arcs on left & right
 * - Symmetrical horizontal glowing frequency flare beam
 * - Translucent 3D wireframe mesh/ribbon globe inside a luminous rim
 * - Multi-color radial core glow driven by the active dark theme
 */
export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  voiceState = 'IDLE',
  analyserNode = null,
  size = 180,
  showStateLabel = false,
}) => {
  const { themeConfig } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const phaseRef = useRef(0);
  const smoothVolRef = useRef(0);

  // Wide aspect ratio so left & right sound arcs + horizontal flare never clip
  const canvasWidth = Math.round(size * 2.05);
  const canvasHeight = Math.round(size * 1.24);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;

    const freqData = analyserNode ? new Uint8Array(analyserNode.frequencyBinCount) : null;

    const render = () => {
      let targetVol = 0.08;
      if (analyserNode && freqData) {
        analyserNode.getByteFrequencyData(freqData);
        let sum = 0;
        const len = Math.min(freqData.length, 48);
        for (let i = 0; i < len; i++) sum += freqData[i];
        targetVol = Math.min(1, sum / (len * 180));
      } else if (voiceState === 'SPEAKING') {
        targetVol = 0.55 + Math.sin(phaseRef.current * 4.2) * 0.22;
      } else if (voiceState === 'LISTENING') {
        targetVol = 0.34 + Math.sin(phaseRef.current * 3.1) * 0.14;
      } else if (voiceState === 'THINKING' || voiceState === 'CONNECTING') {
        targetVol = 0.24 + Math.sin(phaseRef.current * 5.0) * 0.1;
      }

      smoothVolRef.current += (targetVol - smoothVolRef.current) * 0.14;
      const vol = smoothVolRef.current;

      const speed =
        voiceState === 'THINKING'
          ? 0.045
          : voiceState === 'SPEAKING'
          ? 0.036
          : voiceState === 'LISTENING'
          ? 0.028
          : 0.015;
      phaseRef.current += speed;
      const p = phaseRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);

      const cx = canvasWidth / 2;
      const cy = canvasHeight / 2;
      const sphereR = size * 0.45;
      const [stop0, stop1, stop2] =
        voiceState === 'INTERRUPTED'
          ? ['#FDA4AF', '#F43F5E', '#9F1239']
          : themeConfig.orbStops;

      // 1. Soft atmospheric radial halo behind the sphere
      const halo = ctx.createRadialGradient(cx, cy, sphereR * 0.25, cx, cy, sphereR * 1.9);
      halo.addColorStop(0, themeConfig.orbGlow);
      halo.addColorStop(0.55, 'rgba(255,255,255,0.03)');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 2. Symmetrical Horizontal Audio Flare Beam (both left & right)
      const flareSpan = canvasWidth * 0.48;
      const flareGrad = ctx.createLinearGradient(cx - flareSpan, cy, cx + flareSpan, cy);
      flareGrad.addColorStop(0, 'transparent');
      flareGrad.addColorStop(0.22, stop0);
      flareGrad.addColorStop(0.5, '#FFFFFF');
      flareGrad.addColorStop(0.78, stop2);
      flareGrad.addColorStop(1, 'transparent');

      ctx.save();
      ctx.strokeStyle = flareGrad;
      ctx.globalAlpha = 0.55 + vol * 0.35;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - flareSpan, cy);
      ctx.lineTo(cx + flareSpan, cy);
      ctx.stroke();

      // Tapered harmonic audio ripples along both horizontal wings
      for (let w = 0; w < 2; w++) {
        ctx.beginPath();
        const sign = w === 0 ? 1 : -1;
        for (let i = -80; i <= 80; i++) {
          const frac = i / 80;
          const x = cx + frac * flareSpan;
          const distFromCenter = Math.abs(frac);
          const taper = Math.pow(1 - distFromCenter, 1.5);
          const y =
            cy +
            sign *
              Math.sin(frac * 18 - p * 2.6 + w) *
              (4 + vol * 16) *
              taper;
          if (i === -80) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = w === 0 ? stop2 : stop0;
        ctx.globalAlpha = 0.32 + vol * 0.25;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Outer Concentric Soundwave Arcs bracketing LEFT & RIGHT symmetrically
      const arcOffsets = [1.14, 1.28, 1.44, 1.62];
      arcOffsets.forEach((mult, idx) => {
        const r = sphereR * mult + vol * (3 + idx * 2.5);
        const arcSpan = (0.34 - idx * 0.035) * Math.PI;
        const alpha = (0.48 - idx * 0.09) * (0.75 + vol * 0.5);

        // Right bracket arc (-arcSpan to +arcSpan)
        ctx.save();
        const rightGrad = ctx.createLinearGradient(cx, cy - r * 0.8, cx, cy + r * 0.8);
        rightGrad.addColorStop(0, 'transparent');
        rightGrad.addColorStop(0.5, idx % 2 === 0 ? stop2 : stop0);
        rightGrad.addColorStop(1, 'transparent');
        ctx.strokeStyle = rightGrad;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = idx === 0 ? 1.5 : 1.05;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -arcSpan, arcSpan);
        ctx.stroke();

        // Left bracket arc (PI - arcSpan to PI + arcSpan)
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI - arcSpan, Math.PI + arcSpan);
        ctx.stroke();
        ctx.restore();
      });

      // 4. Translucent 3D Wireframe / Ribbon Sphere Body
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.clip();

      // Multi-color radial core fill
      const coreGrad = ctx.createRadialGradient(
        cx - sphereR * 0.22,
        cy - sphereR * 0.22,
        sphereR * 0.08,
        cx + sphereR * 0.12,
        cy + sphereR * 0.15,
        sphereR * 1.15
      );
      coreGrad.addColorStop(0, stop0);
      coreGrad.addColorStop(0.45, stop1);
      coreGrad.addColorStop(0.85, stop2);
      coreGrad.addColorStop(1, 'rgba(0,0,0,0.65)');
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = coreGrad;
      ctx.fillRect(cx - sphereR, cy - sphereR, sphereR * 2, sphereR * 2);

      // Subtle longitude wireframe ellipses rotating in 3D
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 0.75;
      for (let m = 0; m < 6; m++) {
        const angle = (m / 6) * Math.PI + p * 0.35;
        const rx = Math.max(2, Math.abs(Math.cos(angle)) * sphereR);
        ctx.strokeStyle = m % 2 === 0 ? stop0 : stop2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, sphereR, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Many fine intersecting harmonic sine ribbons inside the sphere
      const ribbonCount = 14;
      for (let r = 0; r < ribbonCount; r++) {
        const frac = r / (ribbonCount - 1);
        const yBase = cy + (frac - 0.5) * sphereR * 1.25;
        const amp = sphereR * (0.11 + vol * 0.22) * Math.sin(frac * Math.PI + 0.3);
        const freq = 2.8 + (r % 4) * 0.75;
        const speedMult = 1.1 + (r % 3) * 0.35;

        ctx.beginPath();
        for (let x = cx - sphereR; x <= cx + sphereR; x += 2) {
          const normX = (x - cx) / sphereR;
          const sphereEnv = Math.sqrt(Math.max(0, 1 - normX * normX));
          const y =
            yBase +
            Math.sin(normX * freq + p * speedMult + r * 0.55) * amp * sphereEnv +
            Math.cos(normX * 4.5 - p * 0.9 + r) * (amp * 0.35) * sphereEnv;
          if (x === cx - sphereR) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const ribbonGrad = ctx.createLinearGradient(cx - sphereR, cy, cx + sphereR, cy);
        ribbonGrad.addColorStop(0, stop0);
        ribbonGrad.addColorStop(0.5, '#FFFFFF');
        ribbonGrad.addColorStop(1, stop2);
        ctx.strokeStyle = ribbonGrad;
        ctx.globalAlpha = r === 6 || r === 7 ? 0.78 : 0.32;
        ctx.lineWidth = r === 6 || r === 7 ? 1.5 : 0.85;
        ctx.stroke();
      }
      ctx.restore();

      // 5. Crisp Luminous Sphere Rim
      ctx.save();
      const rimGrad = ctx.createLinearGradient(cx - sphereR, cy - sphereR, cx + sphereR, cy + sphereR);
      rimGrad.addColorStop(0, stop0);
      rimGrad.addColorStop(0.5, '#FFFFFF');
      rimGrad.addColorStop(1, stop2);
      ctx.strokeStyle = rimGrad;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.4;
      ctx.shadowColor = stop2;
      ctx.shadowBlur = 18 + vol * 16;
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [voiceState, analyserNode, size, canvasWidth, canvasHeight, themeConfig]);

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
        style={{ width: canvasWidth, height: canvasHeight }}
        className="max-w-full transition-transform duration-500"
      />
      {showStateLabel && (
        <span
          role="status"
          aria-live="polite"
          className="mt-1 px-3 py-0.5 rounded-md text-[11px] font-medium border vaani-surface"
          style={{ color: 'var(--text-accent)' }}
        >
          {labelText}
        </span>
      )}
    </div>
  );
};
