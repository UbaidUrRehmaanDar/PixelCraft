import { useEffect, useRef } from 'react';
import type { RuntimeDrawCommand } from '../../core/runtime/host.ts';

export function CanvasSurface({
  width,
  height,
  draws,
  stale,
}: {
  width: number;
  height: number;
  draws: RuntimeDrawCommand[];
  stale: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const safeWidth = Math.max(1, Math.min(4096, Math.round(width) || 640));
  const safeHeight = Math.max(1, Math.min(4096, Math.round(height) || 420));

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a0d16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const draw of draws) {
      if (draw.op === 'fillRect') {
        ctx.fillStyle = draw.color;
        ctx.fillRect(draw.x, draw.y, draw.w, draw.h);
      } else if (draw.op === 'arc') {
        ctx.fillStyle = draw.color;
        ctx.beginPath();
        ctx.arc(draw.x, draw.y, draw.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (draw.op === 'line') {
        ctx.strokeStyle = draw.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(draw.x1, draw.y1);
        ctx.lineTo(draw.x2, draw.y2);
        ctx.stroke();
      } else if (draw.op === 'pixel') {
        ctx.fillStyle = draw.color;
        ctx.fillRect(draw.x, draw.y, 1, 1);
      } else if (draw.op === 'text') {
        ctx.fillStyle = draw.color;
        ctx.font = '16px ui-monospace, SFMono-Regular, Consolas, monospace';
        ctx.textBaseline = 'top';
        ctx.fillText(draw.text, draw.x, draw.y);
      }
    }
  }, [draws, safeWidth, safeHeight]);

  const exportPng = () => {
    const canvas = ref.current;
    if (!canvas) return;
    const anchor = document.createElement('a');
    anchor.href = canvas.toDataURL('image/png');
    anchor.download = 'pixelcraft-frame.png';
    anchor.click();
  };

  return (
    <div className={stale ? 'runtime-surface stale' : 'runtime-surface'}>
      <canvas
        ref={ref}
        data-testid="runtime-canvas"
        width={safeWidth}
        height={safeHeight}
        aria-label="PixelCraft program canvas"
      />
      {stale ? <span className="runtime-stale-label">stale frame — source changed</span> : null}
      <button type="button" className="button small runtime-png" onClick={exportPng}>
        Export PNG
      </button>
    </div>
  );
}
