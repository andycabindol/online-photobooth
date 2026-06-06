import { completeSession } from '../api/client';
import type { SessionResult } from '../types';

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  if (!blob.size) throw new Error('Failed to encode image');
  return blob;
}

export async function uploadSessionPhoto(
  imageDataUrl: string,
  backgroundId: string,
  finalBackgroundId: string
): Promise<SessionResult> {
  const blob = await dataUrlToBlob(imageDataUrl);
  const formData = new FormData();
  formData.append('photo', blob, 'photobooth-strip.jpg');
  formData.append('backgroundId', backgroundId);
  formData.append('finalBackgroundId', finalBackgroundId);

  return completeSession(formData) as Promise<SessionResult>;
}
