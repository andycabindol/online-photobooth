import { useEffect, useRef, useState } from 'react';
import type { Point } from '../types';
import { DWELL_MS } from '../constants/backgrounds';

export function useDwell(
  cursor: Point | null,
  elementRef: React.RefObject<HTMLElement | null>,
  enabled: boolean,
  dwellMs = DWELL_MS
) {
  const [progress, setProgress] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || !cursor || !elementRef.current) {
      setProgress(0);
      setIsHovering(false);
      startRef.current = null;
      return;
    }

    const el = elementRef.current;
    const rect = el.getBoundingClientRect();
    const x = cursor.x * window.innerWidth;
    const y = cursor.y * window.innerHeight;

    const inside =
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

    if (!inside) {
      setProgress(0);
      setIsHovering(false);
      startRef.current = null;
      return;
    }

    setIsHovering(true);

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const p = Math.min(elapsed / dwellMs, 1);
      setProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [cursor, enabled, dwellMs, elementRef]);

  const reset = () => {
    startRef.current = null;
    setProgress(0);
    setIsHovering(false);
  };

  const isComplete = progress >= 1;

  return { progress, isHovering, isComplete, reset };
}
