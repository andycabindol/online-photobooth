import {
  PHOTO_COUNTDOWN_SEC,
  PHOTO_FLASH_HOLD_MS,
  PHOTO_FLASH_LIT_DELAY_MS,
  PHOTO_FLASH_TRANSITION_MS,
  PHOTO_STRIP_COUNT,
  PHOTO_STRIP_GAP_MS,
  PHOTO_STRIP_SLOT_ANIM_MS,
} from '../constants/layout';
import { playShutterSound } from '../utils/shutterSound';
import {
  canvasToJpeg,
  captureSquareFrame,
  composePhotoboothStrip,
} from '../utils/photoboothStrip';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

export interface ShotResult {
  frame: HTMLCanvasElement;
  dataUrl: string;
}

export interface CaptureSessionCallbacks {
  onCountdown: (n: number | null) => void;
  onShotStatus: (index: number, total: number) => void;
  takeShot: () => Promise<ShotResult>;
  shouldAbort?: () => boolean;
}

export class SessionAbortedError extends Error {
  constructor() {
    super('Session aborted');
    this.name = 'SessionAbortedError';
  }
}

function throwIfAborted(shouldAbort?: () => boolean) {
  if (shouldAbort?.()) throw new SessionAbortedError();
}

export async function capturePhotoboothStrip(
  _video: HTMLVideoElement,
  callbacks: CaptureSessionCallbacks
): Promise<string> {
  const frames: HTMLCanvasElement[] = [];

  for (let i = 0; i < PHOTO_STRIP_COUNT; i++) {
    throwIfAborted(callbacks.shouldAbort);
    callbacks.onShotStatus(i + 1, PHOTO_STRIP_COUNT);

    for (let n = PHOTO_COUNTDOWN_SEC; n >= 1; n--) {
      throwIfAborted(callbacks.shouldAbort);
      callbacks.onCountdown(n);
      await delay(1000);
      throwIfAborted(callbacks.shouldAbort);
    }
    callbacks.onCountdown(null);

    const { frame } = await callbacks.takeShot();
    throwIfAborted(callbacks.shouldAbort);
    frames.push(frame);

    if (i < PHOTO_STRIP_COUNT - 1) {
      await delay(PHOTO_STRIP_GAP_MS + PHOTO_STRIP_SLOT_ANIM_MS);
    } else {
      await delay(PHOTO_STRIP_SLOT_ANIM_MS);
    }
    throwIfAborted(callbacks.shouldAbort);
  }

  const strip = composePhotoboothStrip(frames);
  return canvasToJpeg(strip);
}

/** Flash on → brief lit delay → capture while still bright → fade out. */
export async function flashThenCapture(
  video: HTMLVideoElement,
  setFlashOn: (on: boolean) => void
): Promise<ShotResult> {
  setFlashOn(true);
  await nextPaint();
  await delay(PHOTO_FLASH_TRANSITION_MS);
  await delay(PHOTO_FLASH_LIT_DELAY_MS);

  const frame = captureSquareFrame(video);
  playShutterSound();
  const dataUrl = canvasToJpeg(frame);

  await delay(PHOTO_FLASH_HOLD_MS);
  setFlashOn(false);
  await delay(PHOTO_FLASH_TRANSITION_MS);

  return { frame, dataUrl };
}
