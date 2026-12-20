import { useEffect, useRef } from 'react';

interface WaveformCanvasProps {
  active: boolean;
  processing: boolean;
  speaking: boolean;
  audioLevel: number;
}

export function WaveformCanvas({
  active,
  processing,
  speaking,
  audioLevel,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelRef = useRef(audioLevel);
  levelRef.current = audioLevel;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;
    const bars = 40;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const gap = width / bars;
      const barWidth = Math.max(2, gap * 0.48);
      const midY = height / 2;

      for (let i = 0; i < bars; i++) {
        const norm = i / (bars - 1);
        const envelope = Math.sin(norm * Math.PI);
        let amp = 0.08;

        if (active) {
          const live = Math.max(0.24, levelRef.current);
          amp =
            0.14 +
            envelope *
              live *
              (0.55 + 0.45 * Math.abs(Math.sin(phase * 1.9 + i * 0.36)));
        } else if (processing) {
          amp = 0.16 + envelope * 0.42 * (0.5 + 0.5 * Math.sin(phase * 2.8 - i * 0.42));
        } else if (speaking) {
          amp = 0.14 + envelope * 0.5 * (0.45 + 0.55 * Math.abs(Math.sin(phase * 2.3 + i * 0.52)));
        } else {
          amp = 0.08 + envelope * 0.08;
        }

        const barH = Math.max(3, amp * (height - 8));
        const x = i * gap + (gap - barWidth) / 2;
        const y = midY - barH / 2;

        if (active) {
          ctx.fillStyle = '#1D4ED8';
        } else if (processing) {
          ctx.fillStyle = '#B45309';
        } else if (speaking) {
          ctx.fillStyle = '#15803D';
        } else {
          ctx.fillStyle = '#CBD5E1';
        }

        const radius = Math.min(barWidth / 2, barH / 2);
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, radius);
        ctx.fill();
      }

      ctx.restore();

      if (!prefersReduced && (active || processing || speaking)) {
        phase += 0.06;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, processing, speaking]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="voice-waveform"
      className="h-14 w-full block"
    />
  );
}
