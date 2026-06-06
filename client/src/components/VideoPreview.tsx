import { useEffect, useRef } from 'react';
import { drawMirrored, getVideoLayout } from '../utils/videoLayout';

/** Lightweight mirrored camera preview — no ML, just drawImage. */
export function VideoPreview({
  videoRef,
  active,
  className = '',
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  active: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let last = 0;
    const fps = 24;

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      if (now - last < 1000 / fps) return;
      last = now;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 480;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const layout = getVideoLayout(video.videoWidth, video.videoHeight, w, h);
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(0, 0, w, h);
      drawMirrored(ctx, video, layout, w);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [active, videoRef]);

  return <canvas ref={canvasRef} className={`h-full w-full object-cover ${className}`} />;
}
