import { useEffect, useRef } from 'react';
import { useHandCursor } from '../context/HandTrackingContext';
import { useDwell } from '../hooks/useDwell';
import { DwellLoader } from './DwellLoader';

interface DwellArrowProps {
  direction: 'left' | 'right';
  onActivate: () => void;
  disabled?: boolean;
}

export function DwellArrow({ direction, onActivate, disabled = false }: DwellArrowProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const { cursor, enabled } = useHandCursor();
  const { progress, isHovering, isComplete, reset } = useDwell(
    cursor,
    ref,
    enabled && !disabled
  );
  const fired = useRef(false);

  useEffect(() => {
    if (isComplete && !disabled && !fired.current) {
      fired.current = true;
      onActivate();
      setTimeout(() => {
        fired.current = false;
        reset();
      }, 600);
    }
  }, [isComplete, disabled, onActivate, reset]);

  const label = direction === 'left' ? 'Previous background' : 'Next background';

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-label={label}
      className={`flex h-full w-20 shrink-0 items-center justify-center rounded-xl border-neutral-200 bg-white transition-colors md:w-24 ${
        direction === 'left' ? 'border-r' : 'border-l'
      } ${isHovering ? 'bg-neutral-100' : ''} ${disabled ? 'opacity-40' : ''}`}
    >
      <div className="relative flex size-16 items-center justify-center">
        <DwellLoader
          progress={progress}
          active={isHovering && !disabled}
          size={64}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        />
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden
          className="relative z-10 text-neutral-800"
        >
          {direction === 'left' ? (
            <path
              d="M15 6L9 12L15 18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M9 6L15 12L9 18"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>
    </button>
  );
}
