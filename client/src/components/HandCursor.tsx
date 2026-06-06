import { useHandCursor } from '../context/HandTrackingContext';

export function HandCursor() {
  const { cursor, fingerDetected, enabled } = useHandCursor();
  if (!enabled || !cursor) return null;

  const x = cursor.x * window.innerWidth;
  const y = cursor.y * window.innerHeight;

  return (
    <div
      className="pointer-events-none fixed z-[9999] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neutral-900 bg-white"
      style={{
        left: x,
        top: y,
        width: fingerDetected ? 20 : 12,
        height: fingerDetected ? 20 : 12,
        opacity: fingerDetected ? 1 : 0.5,
      }}
    />
  );
}
