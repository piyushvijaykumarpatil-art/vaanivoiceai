import React, { useEffect, useRef } from 'react';

interface EclipseGlobeCanvasProps {
  size?: number;
}

/**
 * Animated rotating 3D dot-matrix electric-blue/indigo globe
 * inspired by the reference video's "Many locations" section.
 */
export const EclipseGlobeCanvas: React.FC<EclipseGlobeCanvasProps> = ({ size = 340 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile =
      window.innerWidth < 768 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    // Generate evenly distributed Fibonacci sphere dots (lighter on mobile)
    const totalDots = isMobile ? 420 : 920;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const points: Array<{ x: number; y: number; z: number; highlight: boolean }> = [];
    for (let i = 0; i < totalDots; i++) {
      const y = 1 - (i / (totalDots - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;
      // Subtle continental clustering noise for authentic globe texture
      const cluster =
        Math.sin(x * 3.8 + 0.5) * Math.cos(y * 3.2 - 0.3) +
        Math.sin(z * 4.5 - y * 2.1) * 0.65;
      if (cluster > -0.25) {
        points.push({ x, y, z, highlight: cluster > 1.05 && i % 9 === 0 });
      }
    }

    let angle = 0;
    let rafId = 0;
    let isVisible = true;
    let isPageHidden = document.hidden;
    let lastFrameTime = 0;
    const frameInterval = isMobile ? 1000 / 28 : 0;
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.42;

    const shouldRun = () => isVisible && !isPageHidden;

    const startLoop = () => {
      if (rafId || !shouldRun()) return;
      lastFrameTime = 0;
      rafId = requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const render = (timestamp = 0) => {
      rafId = 0;
      if (!shouldRun()) return;
      if (frameInterval > 0 && lastFrameTime && timestamp - lastFrameTime < frameInterval) {
        rafId = requestAnimationFrame(render);
        return;
      }
      lastFrameTime = timestamp;

      angle += isMobile ? 0.0085 : 0.0045;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const tilt = 0.28;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      // Soft ambient indigo core behind globe
      const halo = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.08, cx, cy, r * 1.18);
      halo.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
      halo.addColorStop(0.55, 'rgba(56, 48, 180, 0.14)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing top rim arc
      ctx.save();
      const rim = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
      rim.addColorStop(0, 'rgba(79,70,229,0)');
      rim.addColorStop(0.5, 'rgba(165,180,252,0.55)');
      rim.addColorStop(1, 'rgba(79,70,229,0)');
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.01, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();

      // Draw rotated 3D dot matrix
      if (!isMobile) {
        ctx.globalCompositeOperation = 'lighter';
      }
      for (const p of points) {
        const rx = p.x * cosA - p.z * sinA;
        const rz0 = p.x * sinA + p.z * cosA;
        const ry = p.y * cosT - rz0 * sinT;
        const rz = p.y * sinT + rz0 * cosT;

        if (rz < -0.15) continue;

        const perspective = 1 / (1 - rz * 0.28);
        const sx = cx + rx * r * perspective;
        const sy = cy + ry * r * perspective;
        // Fade smoothly toward bottom just like the reference video
        const bottomFade = Math.max(0, Math.min(1, 1 - (ry + 0.15) * 0.95));
        const depthAlpha = Math.max(0.08, (rz + 0.2) / 1.2) * bottomFade;
        if (depthAlpha <= 0.02) continue;

        ctx.globalAlpha = depthAlpha * (p.highlight ? 0.95 : 0.78);
        ctx.fillStyle = p.highlight ? '#FFFFFF' : rz > 0.55 ? '#818CF8' : '#4338CA';
        const dotR = (p.highlight ? 2.1 : 1.35) * (0.7 + rz * 0.45);
        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fill();

        if (p.highlight && !isMobile) {
          ctx.globalAlpha = depthAlpha * 0.35;
          ctx.beginPath();
          ctx.arc(sx, sy, dotR * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries.some((e) => e.isIntersecting);
              if (shouldRun()) startLoop();
              else stopLoop();
            },
            { threshold: 0.02 }
          )
        : null;
    observer?.observe(canvas);

    const handleVisibility = () => {
      isPageHidden = document.hidden;
      if (shouldRun()) startLoop();
      else stopLoop();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    startLoop();
    return () => {
      stopLoop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="max-w-full h-auto pointer-events-none select-none"
    />
  );
};
