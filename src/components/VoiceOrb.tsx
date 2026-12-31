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
 * Volumetric additive-light 3D Voice Orb (2x DPR Canvas):
 * - Multi-layered silky harmonic wave mesh wrapped inside a glowing sphere
 * - Additive ('lighter') incandescent blend where wave ribbons cross
 * - Symmetrical outer concentric soundwave arcs on left & right
 * - Symmetrical horizontal audio flare beam with micro-equalizer bars & stardust
 */
export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  voiceState = 'IDLE',
  analyserNode = null,
  size = 200,
  showStateLabel = false,
}) => {
  const { themeConfig } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const phaseRef = useRef(0);
  const smoothVolRef = useRef(0);

  // Wide panoramic stage so left & right soundwave arcs + flare beam extend freely
  const canvasWidth = Math.round(size * 2.55);
  const canvasHeight = Math.round(size * 1.24);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile =
      window.innerWidth < 768 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const dpr = isMobile ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);

    const freqData = analyserNode ? new Uint8Array(analyserNode.frequencyBinCount) : null;
    let isPaused = document.hidden;
    let lastFrameTime = 0;
    const frameInterval = isMobile ? 1000 / 30 : 0;

    // Seeded stardust particles orbiting along the flare wings
    const particles = Array.from({ length: isMobile ? 16 : 36 }, (_, i) => ({
      side: i % 2 === 0 ? 1 : -1,
      dist: 0.48 + ((i * 37) % 100) / 110,
      yOffset: (((i * 53) % 100) / 50 - 1) * 0.42,
      radius: 0.7 + (i % 3) * 0.45,
      speed: 0.4 + (i % 5) * 0.18,
      phase: i * 1.7,
    }));

    const render = (timestamp = 0) => {
      if (isPaused) return;
      if (frameInterval > 0 && lastFrameTime && timestamp - lastFrameTime < frameInterval) {
        rafRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = timestamp;
      let targetVol = 0.14;
      if (analyserNode && freqData) {
        analyserNode.getByteFrequencyData(freqData);
        let sum = 0;
        const len = Math.min(freqData.length, 48);
        for (let i = 0; i < len; i++) sum += freqData[i];
        targetVol = Math.min(1, sum / (len * 165));
      } else if (voiceState === 'SPEAKING') {
        targetVol = 0.62 + Math.sin(phaseRef.current * 4.2) * 0.24;
      } else if (voiceState === 'LISTENING') {
        targetVol = 0.38 + Math.sin(phaseRef.current * 3.1) * 0.14;
      } else if (voiceState === 'THINKING' || voiceState === 'CONNECTING') {
        targetVol = 0.28 + Math.sin(phaseRef.current * 5.0) * 0.1;
      }

      smoothVolRef.current += (targetVol - smoothVolRef.current) * 0.14;
      const vol = smoothVolRef.current;

      const speed =
        voiceState === 'THINKING'
          ? 0.042
          : voiceState === 'SPEAKING'
          ? 0.032
          : voiceState === 'LISTENING'
          ? 0.025
          : 0.013;
      phaseRef.current += speed;
      const p = phaseRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);

      const cx = canvasWidth / 2;
      const cy = canvasHeight / 2;
      const sphereR = size * 0.46;
      const [stop0, stop1, stop2] =
        voiceState === 'INTERRUPTED'
          ? ['#FDA4AF', '#F43F5E', '#9F1239']
          : themeConfig.orbStops;

      // Additive volumetric glow blending
      ctx.globalCompositeOperation = 'lighter';

      // 1. Soft atmospheric radial aura behind the sphere
      const aura = ctx.createRadialGradient(cx, cy, sphereR * 0.15, cx, cy, sphereR * 2.0);
      aura.addColorStop(0, themeConfig.orbGlow);
      aura.addColorStop(0.35, `${stop1}28`);
      aura.addColorStop(0.7, `${stop0}10`);
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR * 2.0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Symmetrical Horizontal Energy Flare Beam + Equalizer Micro-Bars
      const flareSpan = canvasWidth * 0.48;
      const beamGrad = ctx.createLinearGradient(cx - flareSpan, cy, cx + flareSpan, cy);
      beamGrad.addColorStop(0, 'transparent');
      beamGrad.addColorStop(0.18, `${stop0}55`);
      beamGrad.addColorStop(0.38, stop1);
      beamGrad.addColorStop(0.5, '#FFFFFF');
      beamGrad.addColorStop(0.62, stop2);
      beamGrad.addColorStop(0.82, `${stop2}55`);
      beamGrad.addColorStop(1, 'transparent');

      // Soft wide horizontal glow pass
      ctx.save();
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 4 + vol * 4;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.moveTo(cx - flareSpan, cy);
      ctx.lineTo(cx + flareSpan, cy);
      ctx.stroke();

      // Crisp core laser line
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.72 + vol * 0.25;
      ctx.beginPath();
      ctx.moveTo(cx - flareSpan, cy);
      ctx.lineTo(cx + flareSpan, cy);
      ctx.stroke();

      // Symmetrical micro-equalizer bars along left & right outer wings
      for (let side = -1; side <= 1; side += 2) {
        for (let b = 0; b < 22; b++) {
          const frac = b / 22;
          const x = cx + side * (sphereR * 1.12 + frac * (flareSpan - sphereR * 1.18));
          const env = Math.pow(1 - frac, 1.35);
          const barH =
            (2.5 +
              Math.abs(Math.sin(b * 0.75 + p * 2.8)) * (10 + vol * 22)) *
            env;
          ctx.strokeStyle = b % 2 === 0 ? stop2 : stop0;
          ctx.globalAlpha = 0.42 * env;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(x, cy - barH);
          ctx.lineTo(x, cy + barH);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Outer Symmetrical Concentric Soundwave Arcs bracketing Left & Right
      const arcMults = [1.14, 1.3, 1.48, 1.66];
      arcMults.forEach((mult, idx) => {
        const r = sphereR * mult + vol * (3 + idx * 2.5);
        const arcSpan = (0.34 - idx * 0.04) * Math.PI;
        const alpha = (0.58 - idx * 0.11) * (0.72 + vol * 0.45);

        const arcGrad = ctx.createLinearGradient(cx, cy - r * 0.78, cx, cy + r * 0.78);
        arcGrad.addColorStop(0, 'transparent');
        arcGrad.addColorStop(0.32, stop0);
        arcGrad.addColorStop(0.5, '#FFFFFF');
        arcGrad.addColorStop(0.68, stop2);
        arcGrad.addColorStop(1, 'transparent');

        ctx.save();
        ctx.strokeStyle = arcGrad;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = idx === 0 ? 1.8 : 1.15;
        if (!isMobile) {
          ctx.shadowColor = stop2;
          ctx.shadowBlur = idx === 0 ? 10 : 5;
        }

        // Right arc
        ctx.beginPath();
        ctx.arc(cx, cy, r, -arcSpan, arcSpan);
        ctx.stroke();

        // Left arc
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI - arcSpan, Math.PI + arcSpan);
        ctx.stroke();
        ctx.restore();
      });

      // 4. Inner Volumetric Silky 3D Wave Mesh clipped to sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.clip();

      // Soft multi-color radial inner glow base
      const innerGlow = ctx.createRadialGradient(
        cx - sphereR * 0.25,
        cy - sphereR * 0.2,
        sphereR * 0.05,
        cx,
        cy,
        sphereR * 1.05
      );
      innerGlow.addColorStop(0, `${stop0}50`);
      innerGlow.addColorStop(0.45, `${stop1}35`);
      innerGlow.addColorStop(0.85, `${stop2}28`);
      innerGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = innerGlow;
      ctx.fillRect(cx - sphereR, cy - sphereR, sphereR * 2, sphereR * 2);

      // Vertical glowing 3D latitude/longitude mesh ellipses
      ctx.lineWidth = 0.7;
      for (let m = 0; m < 10; m++) {
        const angle = (m / 10) * Math.PI + p * 0.28;
        const rx = Math.max(2, Math.abs(Math.cos(angle)) * sphereR);
        ctx.strokeStyle = m % 2 === 0 ? stop0 : stop2;
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, sphereR * 0.98, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Silky Fine Harmonic Sine Wave Ribbons (hoist gradient once outside loop)
      const ribbonCount = isMobile ? 14 : 28;
      const xStep = isMobile ? 4 : 2;
      const ribbonGrad = ctx.createLinearGradient(cx - sphereR, cy, cx + sphereR, cy);
      ribbonGrad.addColorStop(0, stop0);
      ribbonGrad.addColorStop(0.5, '#FFFFFF');
      ribbonGrad.addColorStop(1, stop2);
      ctx.strokeStyle = ribbonGrad;

      for (let r = 0; r < ribbonCount; r++) {
        const frac = r / (ribbonCount - 1);
        const yNorm = frac * 2 - 1;
        const yBase = cy + yNorm * sphereR * 0.78;
        const depthFade = Math.sqrt(Math.max(0.08, 1 - yNorm * yNorm * 0.85));
        const freq = 2.6 + (r % 5) * 0.55;
        const amp = sphereR * (0.1 + vol * 0.2) * depthFade;

        ctx.beginPath();
        for (let x = cx - sphereR; x <= cx + sphereR; x += xStep) {
          const normX = (x - cx) / sphereR;
          const sphereEnv = Math.sqrt(Math.max(0, 1 - normX * normX));
          const wave1 = Math.sin(normX * freq + p * 1.35 + r * 0.42);
          const wave2 = Math.cos(normX * (freq * 1.65) - p * 0.9 + r * 0.28) * 0.42;
          const y = yBase + (wave1 + wave2) * amp * sphereEnv;
          if (x === cx - sphereR) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const isCore = Math.abs(r - ribbonCount / 2) < 2;
        ctx.globalAlpha = isCore ? 0.55 : 0.17 * depthFade;
        ctx.lineWidth = isCore ? 1.45 : 0.75;
        ctx.stroke();
      }

      // Bright incandescent twin voice wave slicing cleanly across the center
      for (let w = 0; w < 2; w++) {
        ctx.beginPath();
        for (let x = cx - sphereR; x <= cx + sphereR; x += xStep) {
          const normX = (x - cx) / sphereR;
          const env = Math.sqrt(Math.max(0, 1 - normX * normX));
          const y =
            cy +
            Math.sin(normX * (w === 0 ? 4.4 : 6.2) + p * (w === 0 ? 2.4 : -1.9)) *
              sphereR *
              (0.14 + vol * 0.24) *
              env;
          if (x === cx - sphereR) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = w === 0 ? '#FFFFFF' : stop2;
        ctx.globalAlpha = w === 0 ? 0.85 : 0.55;
        ctx.lineWidth = w === 0 ? 1.9 : 1.15;
        if (!isMobile) {
          ctx.shadowColor = stop1;
          ctx.shadowBlur = 12;
        }
        ctx.stroke();
      }

      ctx.restore();

      // 5. Soft Glowing Rim (no harsh thick border)
      ctx.save();
      const rimGrad = ctx.createLinearGradient(cx - sphereR, cy - sphereR, cx + sphereR, cy + sphereR);
      rimGrad.addColorStop(0, stop0);
      rimGrad.addColorStop(0.45, '#FFFFFF');
      rimGrad.addColorStop(1, stop2);
      ctx.strokeStyle = rimGrad;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1.25;
      if (!isMobile) {
        ctx.shadowColor = stop1;
        ctx.shadowBlur = 22 + vol * 16;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 6. Floating Stardust Sparkles orbiting both wings
      for (const pt of particles) {
        const px = cx + pt.side * sphereR * (pt.dist + 0.55 + Math.sin(p * pt.speed + pt.phase) * 0.14);
        const py = cy + sphereR * pt.yOffset * Math.cos(p * pt.speed * 0.7 + pt.phase);
        ctx.globalAlpha = 0.28 + 0.4 * Math.abs(Math.sin(p * 1.4 + pt.phase));
        ctx.fillStyle = pt.side > 0 ? stop2 : stop0;
        ctx.beginPath();
        ctx.arc(px, py, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafRef.current = requestAnimationFrame(render);
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
      if (!isPaused) {
        lastFrameTime = 0;
        rafRef.current = requestAnimationFrame(render);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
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
    <div className="relative inline-flex flex-col items-center justify-center select-none max-w-full">
      <canvas
        ref={canvasRef}
        style={{ width: canvasWidth, height: canvasHeight }}
        className="max-w-full h-auto transition-transform duration-500"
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
