import {
  PHOTO_STRIP_CAPTION,
  PHOTO_STRIP_CAPTION_AREA,
  PHOTO_STRIP_CAPTION_FONT_PX,
  PHOTO_STRIP_COUNT,
  PHOTO_STRIP_GAP,
  PHOTO_STRIP_PADDING,
  PHOTO_STRIP_SQUARE,
} from '../constants/layout';

const CAPTION_FONT_FAMILY = '"DM Sans", system-ui, sans-serif';

function captionFont(sizePx: number): string {
  return `500 ${sizePx}px ${CAPTION_FONT_FAMILY}`;
}

/** Word-wrap so every strip uses the same font size and layout rules. */
function wrapCaptionLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [text];
}

function drawStripCaption(ctx: CanvasRenderingContext2D, width: number, photosBottom: number): void {
  const maxWidth = width - PHOTO_STRIP_PADDING * 2;
  const fontSize = PHOTO_STRIP_CAPTION_FONT_PX;
  const lineHeight = fontSize * 1.2;

  ctx.font = captionFont(fontSize);
  ctx.fillStyle = '#171717';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lines = wrapCaptionLines(ctx, PHOTO_STRIP_CAPTION, maxWidth);
  const blockHeight = lines.length * lineHeight;
  const startY = photosBottom + PHOTO_STRIP_PADDING + (PHOTO_STRIP_CAPTION_AREA - blockHeight) / 2 + lineHeight / 2;

  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, startY + i * lineHeight);
  });
}

/** Center square crop from the live camera (mirrored like the preview). */
export function captureSquareFrame(
  video: HTMLVideoElement,
  outputSize = PHOTO_STRIP_SQUARE
): HTMLCanvasElement {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const crop = Math.min(vw, vh);
  const sx = (vw - crop) / 2;
  const sy = (vh - crop) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.translate(outputSize, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, crop, crop, 0, 0, outputSize, outputSize);
  ctx.restore();
  return canvas;
}

/** Classic vertical photobooth strip — white frame, four square photos, caption. */
export function composePhotoboothStrip(frames: HTMLCanvasElement[]): HTMLCanvasElement {
  if (frames.length !== PHOTO_STRIP_COUNT) {
    throw new Error(`Expected ${PHOTO_STRIP_COUNT} frames`);
  }

  const innerW = PHOTO_STRIP_SQUARE;
  const innerH =
    PHOTO_STRIP_COUNT * PHOTO_STRIP_SQUARE + (PHOTO_STRIP_COUNT - 1) * PHOTO_STRIP_GAP;
  const w = PHOTO_STRIP_PADDING * 2 + innerW;
  const h = PHOTO_STRIP_PADDING * 2 + innerH + PHOTO_STRIP_CAPTION_AREA + PHOTO_STRIP_PADDING;

  const strip = document.createElement('canvas');
  strip.width = w;
  strip.height = h;
  const ctx = strip.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  frames.forEach((frame, i) => {
    const x = PHOTO_STRIP_PADDING;
    const y = PHOTO_STRIP_PADDING + i * (PHOTO_STRIP_SQUARE + PHOTO_STRIP_GAP);
    ctx.drawImage(frame, x, y, PHOTO_STRIP_SQUARE, PHOTO_STRIP_SQUARE);
  });

  const photosBottom = PHOTO_STRIP_PADDING + innerH;
  drawStripCaption(ctx, w, photosBottom);

  return strip;
}

export function canvasToJpeg(canvas: HTMLCanvasElement, quality = 0.92): string {
  return canvas.toDataURL('image/jpeg', quality);
}

/** Slot index (0-based) top offset within photo area of a strip preview. */
export function stripSlotOffsetY(slotIndex: number, slotSize: number, gap: number, padding: number): number {
  return padding + slotIndex * (slotSize + gap);
}
