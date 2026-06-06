import { MASK_CONFIG } from './maskConfig';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function writeAlphaGrid(
  canvas: HTMLCanvasElement,
  alphas: Uint8ClampedArray,
  width: number,
  height: number
): void {
  const ctx = canvas.getContext('2d')!;
  const imageData = ctx.createImageData(width, height);
  const d = imageData.data;
  for (let p = 0, i = 0; p < alphas.length; p++, i += 4) {
    d[i] = 255;
    d[i + 1] = 255;
    d[i + 2] = 255;
    d[i + 3] = alphas[p];
  }
  ctx.putImageData(imageData, 0, 0);
}

function dilateAlpha(
  alphas: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Uint8ClampedArray {
  if (radius <= 0) return alphas;

  const out = new Uint8ClampedArray(alphas.length);
  const r2 = radius * radius;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let maxA = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > r2) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          maxA = Math.max(maxA, alphas[ny * width + nx]);
        }
      }
      out[y * width + x] = maxA;
    }
  }
  return out;
}

function erodeAlpha(
  alphas: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Uint8ClampedArray {
  if (radius <= 0) return alphas;

  const out = new Uint8ClampedArray(alphas.length);
  const r2 = radius * radius;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let minA = 255;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > r2) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          minA = Math.min(minA, alphas[ny * width + nx]);
        }
      }
      out[y * width + x] = minA;
    }
  }
  return out;
}

function blurAlphaCanvas(source: HTMLCanvasElement, blurPx: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = source.width;
  out.height = source.height;
  const ctx = out.getContext('2d')!;
  ctx.filter = `blur(${blurPx}px)`;
  ctx.drawImage(source, 0, 0);
  ctx.filter = 'none';
  return out;
}

function segmentationToAlpha(v: number): number {
  const { edgeMode, crispThreshold, softEdgeLow, softEdgeHigh } = MASK_CONFIG;

  if (edgeMode === 'crisp') {
    return v >= crispThreshold ? 255 : 0;
  }

  return Math.round(smoothstep(softEdgeLow, softEdgeHigh, v) * 255);
}

export function refineMaskCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const { data } = ctx.getImageData(0, 0, width, height);

  const alphas = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const v = Math.max(data[i], data[i + 1], data[i + 2]) / 255;
    alphas[p] = segmentationToAlpha(v);
  }

  const scale = MASK_CONFIG.scaleWithResolution ? width / 640 : 1;
  const dilateRadius = Math.round(MASK_CONFIG.dilateRadius * scale);
  const erodeRadius = Math.round(MASK_CONFIG.erodeRadius * scale);
  const blurPx = Math.max(0, Math.round(MASK_CONFIG.featherBlurPx * scale));

  let processed = dilateRadius > 0 ? dilateAlpha(alphas, width, height, dilateRadius) : alphas;
  if (erodeRadius > 0) {
    processed = erodeAlpha(processed, width, height, erodeRadius);
  }

  if (MASK_CONFIG.edgeMode === 'crisp') {
    for (let p = 0; p < processed.length; p++) {
      processed[p] = processed[p] >= 128 ? 255 : 0;
    }
  }

  writeAlphaGrid(canvas, processed, width, height);

  if (blurPx > 0 && (MASK_CONFIG.edgeMode === 'soft' || MASK_CONFIG.featherInCrispMode)) {
    const feathered = blurAlphaCanvas(canvas, blurPx);
    const fctx = canvas.getContext('2d')!;
    fctx.clearRect(0, 0, width, height);
    fctx.drawImage(feathered, 0, 0);
  }

  return canvas;
}
