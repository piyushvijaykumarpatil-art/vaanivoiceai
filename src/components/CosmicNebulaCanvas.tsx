import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

interface StarParticle {
  x: number;
  y: number;
  z: number; // depth 0.25 .. 1.0
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  accent: boolean;
}

interface ClickBurst {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number; // 1 -> 0
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  decay: number;
  color: string;
}

/**
 * Live interactive 3D cosmic wallpaper canvas:
 * - Pre-rendered diagonal Milky Way nebula buffer for smooth 60fps performance
 * - 3-layer depth-sorted animated starfield with mouse parallax & cursor constellation links
 * - Live click/tap shockwave rings + radial stardust particle bursts anywhere on screen
 */
export const CosmicNebulaCanvas: React.FC = () => {
  const { themeConfig } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgBufferRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, px: -9999, py: -9999, active: false });
  const smoothMouseRef = useRef({ x: 0.5, y: 0.5 });
  const burstsRef = useRef<ClickBurst[]>([]);
  const sparksRef = useRef<SparkParticle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile =
      window.innerWidth < 768 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    let rafId = 0;
    let lastFrameTime = 0;
    const frameInterval = isMobile ? 1000 / 28 : 0; // ~28fps cap on mobile keeps battery & scroll smooth
    let isPaused = document.hidden;

    const [c1, c2, c3] = themeConfig.nebulaColors;
    const accent = themeConfig.textAccent;
    const [orb0, orb1, orb2] = themeConfig.orbStops;

    // Build deterministic offscreen nebula backdrop once per resize/theme change
    const buildBackdrop = () => {
      const buf = document.createElement('canvas');
      const scale = isMobile ? 0.5 : 1;
      buf.width = Math.max(1, Math.round(w * scale));
      buf.height = Math.max(1, Math.round(h * scale));
      const bctx = buf.getContext('2d');
      if (!bctx) return;
      bctx.scale(scale, scale);

      bctx.fillStyle = themeConfig.bgBase;
      bctx.fillRect(0, 0, w, h);

      let seed = 4219;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      bctx.globalCompositeOperation = 'screen';

      // Diagonal Milky Way nebula cloud wisps (fewer on mobile for faster paint)
      const wispCount = isMobile ? 18 : 48;
      for (let i = 0; i < wispCount; i++) {
        const t = i / Math.max(1, wispCount - 1);
        const bx = w * (0.08 + t * 0.84) + (rand() - 0.5) * w * 0.28;
        const by = h * (0.86 - t * 0.72) + (rand() - 0.5) * h * 0.28;
        const rad = (w * 0.14 + rand() * w * 0.18) * (0.65 + Math.sin(t * Math.PI) * 0.55);

        const grad = bctx.createRadialGradient(bx, by, 0, bx, by, rad);
        const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
        grad.addColorStop(0, col);
        grad.addColorStop(0.45, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        bctx.globalAlpha = 0.085 + rand() * 0.08;
        bctx.fillStyle = grad;
        bctx.beginPath();
        bctx.ellipse(bx, by, rad, rad * (0.42 + rand() * 0.25), -0.42 + (rand() - 0.5) * 0.35, 0, Math.PI * 2);
        bctx.fill();
      }

      // Warm central aura behind orb
      const coreGlow = bctx.createRadialGradient(w * 0.5, h * 0.48, 0, w * 0.5, h * 0.48, Math.min(w, h) * 0.38);
      coreGlow.addColorStop(0, themeConfig.orbGlow);
      coreGlow.addColorStop(0.5, c2);
      coreGlow.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.globalAlpha = 0.26;
      bctx.fillStyle = coreGlow;
      bctx.beginPath();
      bctx.arc(w * 0.5, h * 0.48, Math.min(w, h) * 0.38, 0, Math.PI * 2);
      bctx.fill();

      // Corner mandala backlit halos
      const corners: Array<[number, number]> = [
        [w * 0.92, h * 0.12],
        [w * 0.08, h * 0.88],
      ];
      for (const [cx, cy] of corners) {
        const g = bctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.24);
        g.addColorStop(0, accent);
        g.addColorStop(0.4, c1);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bctx.globalAlpha = 0.14;
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(cx, cy, Math.min(w, h) * 0.24, 0, Math.PI * 2);
        bctx.fill();
      }

      // Edge vignette
      bctx.globalCompositeOperation = 'source-over';
      bctx.globalAlpha = 1;
      const vignette = bctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        Math.min(w, h) * 0.22,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.48)');
      bctx.fillStyle = vignette;
      bctx.fillRect(0, 0, w, h);

      bgBufferRef.current = buf;
    };

    const starCount = isMobile
      ? 34
      : Math.min(110, Math.max(60, Math.floor((w * h) / 13000)));
    const stars: StarParticle[] = Array.from({ length: starCount }, (_, i) => {
      const z = 0.25 + ((i * 73) % 100) / 133;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        vx: (Math.random() - 0.5) * 0.22 * z,
        vy: (-0.06 - Math.random() * 0.16) * z,
        r: (0.6 + Math.random() * 1.45) * (0.6 + z * 0.65),
        alpha: 0.22 + Math.random() * 0.55,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.03,
        accent: i % 3 === 0,
      };
    });

    const handleResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      buildBackdrop();
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
      if (!isPaused && !prefersReducedMotion) {
        lastFrameTime = 0;
        rafId = requestAnimationFrame(render);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      mouseRef.current = {
        x: e.clientX / Math.max(1, w),
        y: e.clientY / Math.max(1, h),
        px: e.clientX,
        py: e.clientY,
        active: true,
      };
    };

    const handlePointerLeave = () => {
      mouseRef.current.active = false;
      mouseRef.current.px = -9999;
      mouseRef.current.py = -9999;
    };

    const spawnClickEffect = (clientX: number, clientY: number) => {
      // Lighter burst on mobile to keep touch interactions instant
      if (isMobile) {
        burstsRef.current.push({ x: clientX, y: clientY, radius: 6, maxRadius: 110, life: 0.9 });
        const palette = [orb0, orb1, '#FFFFFF'];
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8;
          const speed = 1.6 + Math.random() * 2.2;
          sparksRef.current.push({
            x: clientX,
            y: clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: 1.1 + Math.random() * 1.2,
            life: 1,
            decay: 0.038,
            color: palette[i % palette.length],
          });
        }
        return;
      }

      // Double expanding shockwave ring
      burstsRef.current.push(
        { x: clientX, y: clientY, radius: 6, maxRadius: 145, life: 1 },
        { x: clientX, y: clientY, radius: 2, maxRadius: 88, life: 0.9 }
      );

      // Radial stardust burst
      const palette = [orb0, orb1, orb2, '#FFFFFF'];
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.25;
        const speed = 1.6 + Math.random() * 3.4;
        sparksRef.current.push({
          x: clientX,
          y: clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.0 + Math.random() * 1.9,
          life: 1,
          decay: 0.018 + Math.random() * 0.018,
          color: palette[i % palette.length],
        });
      }

      // Gently push nearby stars outward like a 3D ripple
      for (const s of stars) {
        const dx = s.x - clientX;
        const dy = s.y - clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 180) {
          const force = (1 - dist / 180) * 2.4 * s.z;
          s.vx += (dx / dist) * force;
          s.vy += (dy / dist) * force;
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      spawnClickEffect(e.clientX, e.clientY);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    if (!isMobile) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      window.addEventListener('pointerleave', handlePointerLeave);
    }
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    const render = (timestamp = 0) => {
      if (isPaused) return;
      if (frameInterval > 0 && lastFrameTime && timestamp - lastFrameTime < frameInterval) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = timestamp;

      // Smooth cursor interpolation for silky 3D parallax (desktop only)
      if (!isMobile) {
        smoothMouseRef.current.x += (mouseRef.current.x - smoothMouseRef.current.x) * 0.05;
        smoothMouseRef.current.y += (mouseRef.current.y - smoothMouseRef.current.y) * 0.05;
      }
      const offsetX = isMobile ? 0 : (smoothMouseRef.current.x - 0.5) * 34;
      const offsetY = isMobile ? 0 : (smoothMouseRef.current.y - 0.5) * 24;

      ctx.save();
      ctx.scale(dpr, dpr);

      if (bgBufferRef.current) {
        ctx.drawImage(bgBufferRef.current, 0, 0, w, h);
      } else {
        ctx.fillStyle = themeConfig.bgBase;
        ctx.fillRect(0, 0, w, h);
      }

      if (!isMobile) {
        ctx.globalCompositeOperation = 'lighter';
      }

      // Interactive cursor soft spotlight halo (desktop only)
      if (!isMobile && mouseRef.current.active) {
        const mx = mouseRef.current.px;
        const my = mouseRef.current.py;
        const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 170);
        glow.addColorStop(0, `${accent}1E`);
        glow.addColorStop(0.55, `${orb0}0D`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, 170, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animate & draw 3D depth-sorted star particles + cursor constellation lines
      const projected: Array<{ sx: number; sy: number; z: number }> = [];
      for (const s of stars) {
        s.x += s.vx;
        s.y += s.vy;
        // Damp ripple velocity back toward calm drift
        s.vx *= 0.992;
        s.vy *= 0.992;
        if (Math.abs(s.vy) < 0.06 * s.z) s.vy -= 0.002 * s.z;

        if (s.x < -20) s.x = w + 20;
        if (s.x > w + 20) s.x = -20;
        if (s.y < -20) s.y = h + 20;
        if (s.y > h + 20) s.y = -20;

        s.twinklePhase += s.twinkleSpeed;
        const sx = s.x - offsetX * s.z;
        const sy = s.y - offsetY * s.z;
        if (!isMobile) {
          projected.push({ sx, sy, z: s.z });
        }

        const twinkle = 0.65 + Math.sin(s.twinklePhase) * 0.35;
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.fillStyle = s.accent ? accent : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();

        // Connect star to active cursor with delicate constellation filament (desktop only)
        if (!isMobile && mouseRef.current.active) {
          const dx = sx - mouseRef.current.px;
          const dy = sy - mouseRef.current.py;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            ctx.globalAlpha = (1 - dist / 145) * 0.28;
            ctx.strokeStyle = s.accent ? accent : orb0;
            ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(mouseRef.current.px, mouseRef.current.py);
            ctx.stroke();
          }
        }
      }

      // Faint mesh links between close foreground stars (desktop only — skips O(N^2) work on mobile)
      if (!isMobile) {
        ctx.lineWidth = 0.6;
        for (let i = 0; i < projected.length; i++) {
          const a = projected[i];
          if (a.z < 0.58) continue;
          for (let j = i + 1; j < projected.length; j++) {
            const b = projected[j];
            if (b.z < 0.58) continue;
            const d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
            if (d < 92) {
              ctx.globalAlpha = (1 - d / 92) * 0.12;
              ctx.strokeStyle = accent;
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.stroke();
            }
          }
        }
      }

      // Render expanding click shockwave rings
      for (let i = burstsRef.current.length - 1; i >= 0; i--) {
        const b = burstsRef.current[i];
        b.radius += (b.maxRadius - b.radius) * 0.095 + 1.1;
        b.life -= 0.026;
        if (b.life <= 0) {
          burstsRef.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, b.life) * 0.6;
        ctx.strokeStyle = i % 2 === 0 ? accent : orb0;
        ctx.lineWidth = 1.6 * b.life + 0.4;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Render radial click stardust sparks
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
        const sp = sparksRef.current[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.life -= sp.decay;
        if (sp.life <= 0) {
          sparksRef.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, sp.life) * 0.9;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sp.life + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    if (prefersReducedMotion) {
      render(0);
    } else {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (!isMobile) {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerleave', handlePointerLeave);
      }
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [themeConfig]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 w-full h-full z-0"
    />
  );
};
