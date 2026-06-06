export interface VideoLayout {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export function getVideoLayout(
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number
): VideoLayout {
  const scale = Math.max(canvasWidth / videoWidth, canvasHeight / videoHeight);
  const sw = videoWidth * scale;
  const sh = videoHeight * scale;
  const sx = (canvasWidth - sw) / 2;
  const sy = (canvasHeight - sh) / 2;
  return { sx, sy, sw, sh };
}

/** Draw source mirrored horizontally to match selfie preview. */
export function drawMirrored(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  layout: VideoLayout,
  canvasWidth: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(canvasWidth, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, layout.sx, layout.sy, layout.sw, layout.sh);
  ctx.restore();
}

/** Draw mask — high-quality scaling for crisp silhouettes. */
export function drawMirroredMask(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  layout: VideoLayout,
  canvasWidth: number
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(canvasWidth, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, layout.sx, layout.sy, layout.sw, layout.sh);
  ctx.restore();
}
