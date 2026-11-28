import React, { useEffect, useRef } from 'react';

export interface StatVisualizerProps {
  color: string;
  isHovered?: boolean;
  isActive?: boolean;
  seed?: number;
  className?: string;
}

export const StatVisualizer: React.FC<StatVisualizerProps> = ({
  color,
  isHovered = false,
  isActive = true,
  seed = 0,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isHoveredRef = useRef<boolean>(isHovered);
  const isActiveRef = useRef<boolean>(isActive);
  const widthRef = useRef<number>(0);

  useEffect(() => {
    isHoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const HEIGHT = 14;
    const BAR_WIDTH = 2;
    const BAR_GAP = 1;
    const STRIDE = BAR_WIDTH + BAR_GAP;

    let jitterValues = new Float32Array(64);
    let hoverBoost = isHoveredRef.current ? 1 : 0;
    let animationFrameId = 0;
    const startTime = performance.now();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyDimensions = (nextWidth: number) => {
      const clampedWidth = Math.floor(nextWidth);
      if (clampedWidth <= 0) return;
      if (widthRef.current !== clampedWidth) {
        widthRef.current = clampedWidth;
        canvas.width = clampedWidth;
        canvas.height = HEIGHT;
      }
    };

    const renderFrame = (now: number) => {
      if (!isActiveRef.current) {
        animationFrameId = 0;
        return;
      }

      const width = widthRef.current;
      if (width <= 0) {
        animationFrameId = requestAnimationFrame(renderFrame);
        return;
      }

      const elapsed = (now - startTime) * 0.001;
      const targetHover = isHoveredRef.current ? 1 : 0;
      hoverBoost += (targetHover - hoverBoost) * 0.12;

      const barCount = Math.max(8, Math.floor((width + BAR_GAP) / STRIDE));
      if (jitterValues.length < barCount) {
        jitterValues = new Float32Array(barCount + 8);
      }

      ctx.clearRect(0, 0, width, HEIGHT);

      const ampMultiplier = 1 + hoverBoost * 0.42;
      const totalContentWidth = barCount * STRIDE - BAR_GAP;
      const startX = Math.max(0, Math.floor((width - totalContentWidth) * 0.5));

      ctx.fillStyle = color;

      // Two-pass rendering (soft outer halo pass + crisp bar pass) instead of expensive shadowBlur
      for (let i = 0; i < barCount; i++) {
        const normX = i / Math.max(1, barCount - 1);
        const envelope = 0.65 + 0.35 * Math.sin(normX * Math.PI);

        const waveA = Math.sin(elapsed * 2.4 + i * 0.42 + seed * 1.37);
        const waveB = Math.cos(elapsed * 1.55 - i * 0.27 + seed * 2.11);
        const targetJitter = (Math.random() - 0.5) * 0.22;
        jitterValues[i] = jitterValues[i] * 0.84 + targetJitter * 0.16;

        const normalized = Math.max(
          0.12,
          Math.min(
            1,
            (0.42 + waveA * 0.2 + waveB * 0.14 + jitterValues[i]) *
              envelope *
              ampMultiplier
          )
        );

        const barHeight = Math.max(2, Math.min(HEIGHT - 1, normalized * (HEIGHT - 2)));
        const x = startX + i * STRIDE;
        const y = HEIGHT - barHeight;
        const barAlpha = 0.72 + normalized * 0.28;

        // Pass 1: Subtle glow halo
        ctx.globalAlpha = barAlpha * (0.2 + hoverBoost * 0.12);
        ctx.fillRect(x - 0.5, Math.max(0, y - 1), BAR_WIDTH + 1, barHeight + 1);

        // Pass 2: Crisp equalizer bar
        ctx.globalAlpha = barAlpha;
        ctx.fillRect(x, y, BAR_WIDTH, barHeight);
      }

      ctx.globalAlpha = 1;

      if (!prefersReducedMotion && isActiveRef.current) {
        animationFrameId = requestAnimationFrame(renderFrame);
      } else {
        animationFrameId = 0;
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry && entry.contentRect.width > 0) {
              applyDimensions(entry.contentRect.width);
              if (isActiveRef.current && animationFrameId === 0) {
                animationFrameId = requestAnimationFrame(renderFrame);
              }
            }
          })
        : null;

    resizeObserver?.observe(container);

    if (isActive && widthRef.current > 0 && animationFrameId === 0) {
      animationFrameId = requestAnimationFrame(renderFrame);
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      resizeObserver?.disconnect();
    };
  }, [color, seed, isActive]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-[14px] overflow-hidden pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-[14px]" />
    </div>
  );
};
