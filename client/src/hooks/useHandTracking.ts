import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Hands, type Results } from '@mediapipe/hands';
import { indexTipToCursor } from '../utils/handCursor';

const HAND_MODEL_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands';
const HAND_FPS = 12;

export interface HandState {
  cursor: { x: number; y: number } | null;
  fingerDetected: boolean;
}

/**
 * Hand tracking on an existing video element (no second camera).
 * Throttled to HAND_FPS to reduce CPU/RAM.
 */
export function useHandTracking(
  videoRef: RefObject<HTMLVideoElement | null>,
  enabled: boolean
): HandState {
  const [state, setState] = useState<HandState>({ cursor: null, fingerDetected: false });
  const handsRef = useRef<Hands | null>(null);
  const busyRef = useRef(false);
  const lastFrameRef = useRef(0);
  const missFramesRef = useRef(0);

  const onResults = useCallback((results: Results) => {
    if (results.multiHandLandmarks?.length) {
      const cursor = indexTipToCursor(results.multiHandLandmarks[0][8]);
      if (cursor) {
        missFramesRef.current = 0;
        setState({ cursor, fingerDetected: true });
        return;
      }
    }
    missFramesRef.current += 1;
    if (missFramesRef.current >= 4) {
      setState({ cursor: null, fingerDetected: false });
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ cursor: null, fingerDetected: false });
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const hands = new Hands({
      locateFile: (file) => `${HAND_MODEL_CDN}/${file}`,
    });
    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    hands.onResults(onResults);
    handsRef.current = hands;

    const tick = (now: number) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(tick);

      const video = videoRef.current;
      if (!video || video.readyState < 2 || busyRef.current) return;

      const interval = 1000 / HAND_FPS;
      if (now - lastFrameRef.current < interval) return;
      lastFrameRef.current = now;

      busyRef.current = true;
      void hands
        .send({ image: video })
        .catch(() => {})
        .finally(() => {
          busyRef.current = false;
        });
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      hands.close();
      handsRef.current = null;
      setState({ cursor: null, fingerDetected: false });
    };
  }, [enabled, onResults, videoRef]);

  return state;
}
