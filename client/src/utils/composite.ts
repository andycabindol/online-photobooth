import type { BackgroundOption } from '../types';
import { drawMirrored, drawMirroredMask, getVideoLayout } from './videoLayout';

function parseGradient(bg: string): { stops: { offset: number; color: string }[] } | null {
  const match = bg.match(/linear-gradient\(([^)]+)\)/);
  if (!match) return null;
  const parts = match[1].split(',').map((s) => s.trim());
  const stops: { offset: number; color: string }[] = [];
  let colorIndex = 0;
  for (const part of parts) {
    if (part.includes('deg') || part === 'to right' || part === '180deg') continue;
    const pctMatch = part.match(/(\d+)%/);
    const offset = pctMatch ? parseInt(pctMatch[1], 10) / 100 : colorIndex / Math.max(parts.length - 2, 1);
    const color = part.replace(/\d+%\s*/, '').trim();
    if (color.startsWith('#') || color.startsWith('rgb')) {
      stops.push({ offset, color });
      colorIndex++;
    }
  }
  return stops.length ? { stops } : null;
}

function drawBackground(ctx: CanvasRenderingContext2D, background: BackgroundOption, width: number, height: number): void {
  if (background.id === 'original') return;
  if (background.style.background && typeof background.style.background === 'string') {
    const gradient = parseGradient(background.style.background);
    if (gradient) {
      const g = ctx.createLinearGradient(0, 0, width, height);
      gradient.stops.forEach((stop) => g.addColorStop(stop.offset, stop.color));
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = '#e5e5e5';
    }
  } else {
    ctx.fillStyle = '#e5e5e5';
  }
  ctx.fillRect(0, 0, width, height);
}

function cutoutPerson(
  pCtx: CanvasRenderingContext2D,
  person: CanvasImageSource,
  mask: CanvasImageSource,
  width: number,
  height: number
): void {
  pCtx.clearRect(0, 0, width, height);
  pCtx.drawImage(person, 0, 0, width, height);
  pCtx.globalCompositeOperation = 'destination-in';
  pCtx.drawImage(mask, 0, 0, width, height);
  pCtx.globalCompositeOperation = 'source-over';
}

export function compositePhoto(
  video: HTMLVideoElement,
  maskCanvas: HTMLCanvasElement,
  background: BackgroundOption,
  width: number,
  height: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const layout = getVideoLayout(video.videoWidth, video.videoHeight, width, height);

  drawBackground(ctx, background, width, height);

  const personCanvas = document.createElement('canvas');
  personCanvas.width = width;
  personCanvas.height = height;
  const pCtx = personCanvas.getContext('2d')!;

  const maskFull = document.createElement('canvas');
  maskFull.width = width;
  maskFull.height = height;
  const mCtx = maskFull.getContext('2d')!;
  if (maskCanvas.width === width && maskCanvas.height === height) {
    mCtx.drawImage(maskCanvas, 0, 0);
  } else {
    drawMirroredMask(mCtx, maskCanvas, layout, width);
  }

  const videoFrame = document.createElement('canvas');
  videoFrame.width = width;
  videoFrame.height = height;
  const vCtx = videoFrame.getContext('2d')!;
  drawMirrored(vCtx, video, layout, width);

  cutoutPerson(pCtx, videoFrame, maskFull, width, height);
  ctx.drawImage(personCanvas, 0, 0);

  if (background.id === 'original') {
    ctx.globalCompositeOperation = 'destination-over';
    drawMirrored(ctx, video, layout, width);
    ctx.globalCompositeOperation = 'source-over';
  }

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to create image'));
    }, 'image/png', 0.95);
  });
}

export function compositeFromImage(
  imageDataUrl: string,
  maskDataUrl: string | null,
  background: BackgroundOption,
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No context'));
        return;
      }

      drawBackground(ctx, background, width, height);

      if (maskDataUrl && background.id !== 'original') {
        const maskImg = new Image();
        maskImg.onload = () => {
          const personCanvas = document.createElement('canvas');
          personCanvas.width = width;
          personCanvas.height = height;
          const pCtx = personCanvas.getContext('2d')!;
          cutoutPerson(pCtx, img, maskImg, width, height);
          ctx.drawImage(personCanvas, 0, 0);
          resolve(canvas);
        };
        maskImg.onerror = () => reject(new Error('Mask load failed'));
        maskImg.src = maskDataUrl;
      } else {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas);
      }
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = imageDataUrl;
  });
}
