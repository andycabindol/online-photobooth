import { useEffect, useRef, useState } from 'react';
import { PHOTO_STRIP_CAPTION, PHOTO_STRIP_COUNT } from '../constants/layout';
import { stripSlotOffsetY } from '../utils/photoboothStrip';

const PREVIEW_SLOT = 88;
const PREVIEW_GAP = 4;
const PREVIEW_PAD = 10;
const PREVIEW_CAPTION_H = 36;

interface FlyingPhoto {
  src: string;
  slotIndex: number;
  key: number;
}

interface LiveStripPreviewProps {
  frames: string[];
  flying: FlyingPhoto | null;
  onFlyComplete: (slotIndex: number, src: string) => void;
}

export function LiveStripPreview({ frames, flying, onFlyComplete }: LiveStripPreviewProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [flyStyle, setFlyStyle] = useState<React.CSSProperties | null>(null);

  useEffect(() => {
    if (!flying || !stripRef.current) return;

    const strip = stripRef.current;
    const slotEl = strip.querySelector(`[data-slot="${flying.slotIndex}"]`);
    if (!slotEl) return;

    const slotRect = slotEl.getBoundingClientRect();
    const slotCx = slotRect.left + slotRect.width / 2;
    const slotCy = slotRect.top + slotRect.height / 2;
    const startSize = Math.min(window.innerWidth, window.innerHeight) * 0.38;

    setFlyStyle({
      ['--fly-start-x' as string]: '50vw',
      ['--fly-start-y' as string]: '50vh',
      ['--fly-start-size' as string]: `${startSize}px`,
      ['--fly-end-x' as string]: `${slotCx}px`,
      ['--fly-end-y' as string]: `${slotCy}px`,
      ['--fly-end-size' as string]: `${PREVIEW_SLOT}px`,
    });

    const timer = window.setTimeout(() => {
      onFlyComplete(flying.slotIndex, flying.src);
      setFlyStyle(null);
    }, 520);

    return () => window.clearTimeout(timer);
  }, [flying, onFlyComplete]);

  const stripH =
    PREVIEW_PAD * 2 +
    PHOTO_STRIP_COUNT * PREVIEW_SLOT +
    (PHOTO_STRIP_COUNT - 1) * PREVIEW_GAP +
    PREVIEW_CAPTION_H;

  return (
    <>
      {flyStyle && flying && (
        <img
          key={flying.key}
          src={flying.src}
          alt=""
          className="photo-fly-to-strip pointer-events-none fixed z-[22] object-cover"
          style={flyStyle}
        />
      )}

      <div
        ref={stripRef}
        className="pointer-events-none absolute bottom-6 right-6 z-[18] overflow-hidden rounded-lg bg-white shadow-lg"
        style={{ width: PREVIEW_SLOT + PREVIEW_PAD * 2, minHeight: stripH }}
      >
        <div className="relative p-2">
          {Array.from({ length: PHOTO_STRIP_COUNT }, (_, i) => {
            const src = frames[i];
            const y = stripSlotOffsetY(i, PREVIEW_SLOT, PREVIEW_GAP, 0);
            return (
              <div
                key={i}
                data-slot={i}
                className="absolute left-2 overflow-hidden bg-neutral-200"
                style={{
                  top: y,
                  width: PREVIEW_SLOT,
                  height: PREVIEW_SLOT,
                }}
              >
                {src && (
                  <img
                    src={src}
                    alt=""
                    className="strip-slot-enter h-full w-full object-cover"
                  />
                )}
              </div>
            );
          })}
          <div
            style={{
              height:
                PHOTO_STRIP_COUNT * PREVIEW_SLOT + (PHOTO_STRIP_COUNT - 1) * PREVIEW_GAP,
            }}
          />
          <p className="mt-1 px-0.5 text-center text-[9px] font-medium leading-tight text-neutral-800">
            {PHOTO_STRIP_CAPTION}
          </p>
        </div>
      </div>
    </>
  );
}
