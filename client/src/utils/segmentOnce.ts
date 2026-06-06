import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';

const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation';

/** Run segmentation once per capture (not every frame). Model is closed after use. */
export function segmentOnce(video: HTMLVideoElement): Promise<HTMLCanvasElement> {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = video.videoWidth;
  maskCanvas.height = video.videoHeight;

  return new Promise((resolve, reject) => {
    const seg = new SelfieSegmentation({
      locateFile: (file) => `${CDN}/${file}`,
    });
    // Model 1 = higher-quality landscape/full-body segmentation
    seg.setOptions({ modelSelection: 1 });

    const timeout = window.setTimeout(() => {
      seg.close();
      reject(new Error('Segmentation timeout'));
    }, 15000);

    seg.onResults((results) => {
      window.clearTimeout(timeout);
      if (!results.segmentationMask) {
        seg.close();
        reject(new Error('No mask'));
        return;
      }
      const ctx = maskCanvas.getContext('2d');
      if (!ctx) {
        seg.close();
        reject(new Error('No canvas context'));
        return;
      }
      ctx.drawImage(results.segmentationMask, 0, 0, maskCanvas.width, maskCanvas.height);
      seg.close();
      resolve(maskCanvas);
    });

    void seg.send({ image: video }).catch((err) => {
      window.clearTimeout(timeout);
      seg.close();
      reject(err);
    });
  });
}
