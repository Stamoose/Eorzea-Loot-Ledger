import React, { useEffect, useRef } from 'react';

export interface PortraitAuraCanvasProps {
  portraitRef: React.RefObject<HTMLElement | null>;
  borderRadius?: number;
  isActive?: boolean;
  className?: string;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lineWidth: number;
  baseLength: number;
  peakAlpha: number;
  life: number;
  maxLife: number;
  phase: number;
  curlFreq: number;
  curlAmp: number;
}

interface FrameBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PARTICLE_COUNT = 16;

export const PortraitAuraCanvas: React.FC<PortraitAuraCanvasProps> = ({
  portraitRef,
  borderRadius = 16,
  isActive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isActiveRef = useRef<boolean>(isActive);
  const cachedSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const cachedFrameRef = useRef<FrameBounds | null>(null);
  const particlesRef = useRef<SparkParticle[] | null>(null);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateCachedMetrics = (overrideWidth?: number, overrideHeight?: number) => {
      const nextWidth = Math.floor(overrideWidth ?? container.clientWidth);
      const nextHeight = Math.floor(overrideHeight ?? container.clientHeight);
      if (nextWidth <= 0 || nextHeight <= 0) return;

      // Cap resolution at dpr = 1 for soft glowing embers (no expensive retina fill overhead)
      if (cachedSizeRef.current.width !== nextWidth || cachedSizeRef.current.height !== nextHeight) {
        cachedSizeRef.current = { width: nextWidth, height: nextHeight };
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }

      const portraitEl = portraitRef.current;
      if (portraitEl) {
        const containerRect = container.getBoundingClientRect();
        const portraitRect = portraitEl.getBoundingClientRect();
        if (portraitRect.width > 20 && portraitRect.height > 20) {
          cachedFrameRef.current = {
            x: portraitRect.left - containerRect.left,
            y: portraitRect.top - containerRect.top,
            w: portraitRect.width,
            h: portraitRect.height,
          };
          return;
        }
      }

      const fallbackH = Math.min(410, nextHeight * 0.62);
      const fallbackW = fallbackH * (640 / 873);
      cachedFrameRef.current = {
        x: (nextWidth - fallbackW) * 0.5,
        y: (nextHeight - fallbackH) * 0.5,
        w: fallbackW,
        h: fallbackH,
      };
    };

    const getFallbackFrame = (w: number, h: number): FrameBounds => {
      const fallbackH = Math.min(410, h * 0.62);
      const fallbackW = fallbackH * (640 / 873);
      return {
        x: (w - fallbackW) * 0.5,
        y: (h - fallbackH) * 0.5,
        w: fallbackW,
        h: fallbackH,
      };
    };

    const spawnSpark = (initialAgeRatio = 0): SparkParticle => {
      const { width, height } = cachedSizeRef.current;
      const frame = cachedFrameRef.current || getFallbackFrame(width || 1000, height || 700);
      const edgeRoll = Math.random();
      let x = frame.x;
      let y = frame.y + frame.h;
      let vx = 0;
      let vy = -(0.4 + Math.random() * 0.45);

      if (edgeRoll < 0.34) {
        x = frame.x - (2 + Math.random() * 6);
        y = frame.y + frame.h * (0.12 + Math.random() * 0.88);
        vx = -(0.18 + Math.random() * 0.25);
        vy = -(0.38 + Math.random() * 0.42);
      } else if (edgeRoll < 0.68) {
        x = frame.x + frame.w + (2 + Math.random() * 6);
        y = frame.y + frame.h * (0.12 + Math.random() * 0.88);
        vx = 0.18 + Math.random() * 0.25;
        vy = -(0.38 + Math.random() * 0.42);
      } else {
        const normX = Math.random();
        x = frame.x + normX * frame.w;
        y = frame.y + frame.h + (2 + Math.random() * 5);
        vx = (normX - 0.5) * 0.32 + (Math.random() - 0.5) * 0.12;
        vy = -(0.42 + Math.random() * 0.45);
      }

      const maxLife = 72 + Math.random() * 48;
      const life = initialAgeRatio * maxLife;

      return {
        x: x + vx * life,
        y: y + vy * life,
        vx,
        vy,
        lineWidth: 1.4 + Math.random() * 0.7,
        baseLength: 4 + Math.random() * 2.5,
        peakAlpha: 0.28 + Math.random() * 0.17,
        life,
        maxLife,
        phase: Math.random() * Math.PI * 2,
        curlFreq: 2.6 + Math.random() * 2.4,
        curlAmp: 0.08 + Math.random() * 0.12,
      };
    };

    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      const radius = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      if (!isActiveRef.current) {
        animationFrameId = 0;
        return;
      }

      const { width, height } = cachedSizeRef.current;
      const frame = cachedFrameRef.current;

      if (width <= 0 || height <= 0 || !frame) {
        animationFrameId = requestAnimationFrame(renderFrame);
        return;
      }

      if (!particlesRef.current) {
        particlesRef.current = Array.from({ length: PARTICLE_COUNT }, (_, idx) =>
          spawnSpark(idx / PARTICLE_COUNT)
        );
      }

      const particles = particlesRef.current;
      const elapsed = (now - startTime) * 0.001;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.4);

      ctx.clearRect(0, 0, width, height);

      // 1. Two-pass dual-tone perimeter glow (zero shadowBlur overhead)
      const borderGrad = ctx.createLinearGradient(0, frame.y, 0, frame.y + frame.h);
      borderGrad.addColorStop(0, '#38bdf8');
      borderGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.7)');
      borderGrad.addColorStop(0.76, 'rgba(245, 158, 11, 0.8)');
      borderGrad.addColorStop(1, '#f59e0b');

      ctx.save();
      drawRoundedRect(frame.x - 0.5, frame.y - 0.5, frame.w + 1, frame.h + 1, borderRadius);
      // Soft outer halo pass
      ctx.globalAlpha = 0.24 * pulse;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = borderGrad;
      ctx.stroke();

      // Crisp inner perimeter pass
      ctx.globalAlpha = 0.92;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Warm lower base accent pass
      const lowerGlowGrad = ctx.createLinearGradient(0, frame.y + frame.h * 0.55, 0, frame.y + frame.h);
      lowerGlowGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      lowerGlowGrad.addColorStop(1, `rgba(245, 158, 11, ${0.42 * pulse})`);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
      ctx.strokeStyle = lowerGlowGrad;
      ctx.stroke();
      ctx.restore();

      // 2. Sparse directional glowing sparks with two-pass additive bloom (no shadowBlur)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const curlVx = Math.sin(elapsed * p.curlFreq + p.phase) * p.curlAmp;
        const stepVx = p.vx + curlVx;
        const stepVy = p.vy;

        if (!prefersReducedMotion) {
          p.life += 1;
          p.x += stepVx;
          p.y += stepVy;

          if (p.life >= p.maxLife) {
            particles[i] = spawnSpark(0);
            continue;
          }
        }

        const progress = Math.max(0, Math.min(1, p.life / p.maxLife));
        const fadeIn = progress < 0.15 ? progress / 0.15 : 1;
        const fadeOut = progress <= 0.5 ? 1 : Math.max(0, (1 - progress) / 0.5);
        const opacity = Math.min(0.45, p.peakAlpha * fadeIn * fadeOut);

        if (opacity <= 0.01) continue;

        const speed = Math.hypot(stepVx, stepVy) || 0.01;
        const dx = stepVx / speed;
        const dy = stepVy / speed;
        const streakLen = Math.max(4, Math.min(8, p.baseLength + speed * 2.5));

        const tailX = p.x - dx * streakLen;
        const tailY = p.y - dy * streakLen;

        // Pass 1: Soft outer amber halo stroke
        ctx.strokeStyle = `rgba(245, 158, 11, ${opacity * 0.28})`;
        ctx.lineWidth = p.lineWidth * 2.4;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Pass 2: Sharp directional gradient spark core
        const streakGrad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
        streakGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
        streakGrad.addColorStop(0.6, `rgba(245, 158, 11, ${opacity * 0.8})`);
        streakGrad.addColorStop(1, `rgba(254, 240, 138, ${opacity})`);

        ctx.strokeStyle = streakGrad;
        ctx.lineWidth = p.lineWidth;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      ctx.restore();

      if (!prefersReducedMotion && isActiveRef.current) {
        animationFrameId = requestAnimationFrame(renderFrame);
      } else {
        animationFrameId = 0;
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const containerEntry = entries.find((e) => e.target === container);
            updateCachedMetrics(
              containerEntry?.contentRect.width,
              containerEntry?.contentRect.height
            );
            if (isActiveRef.current && animationFrameId === 0) {
              animationFrameId = requestAnimationFrame(renderFrame);
            }
          })
        : null;

    resizeObserver?.observe(container);
    if (portraitRef.current) {
      resizeObserver?.observe(portraitRef.current);
    }

    // Initial cache & kick off loop if active
    const initRaf = requestAnimationFrame(() => {
      updateCachedMetrics();
      if (isActiveRef.current && animationFrameId === 0) {
        animationFrameId = requestAnimationFrame(renderFrame);
      }
    });

    return () => {
      cancelAnimationFrame(initRaf);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      resizeObserver?.disconnect();
    };
  }, [portraitRef, borderRadius, isActive]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none select-none absolute inset-0 z-[5] ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
    </div>
  );
};
