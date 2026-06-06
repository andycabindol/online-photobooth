import { useEffect, useRef } from 'react';
import { useHandCursor } from '../context/HandTrackingContext';
import { useDwell } from '../hooks/useDwell';
import { DwellLoader } from './DwellLoader';

interface DwellZoneProps {
  children: React.ReactNode;
  onActivate: () => void;
  disabled?: boolean;
  className?: string;
}

export function DwellZone({ children, onActivate, disabled = false, className = '' }: DwellZoneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { cursor, enabled } = useHandCursor();
  const { progress, isHovering, isComplete, reset } = useDwell(cursor, ref, enabled && !disabled);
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

  const showLoader = isHovering && !disabled;

  return (
    <div
      ref={ref}
      className={`flex items-center justify-center gap-3 rounded-xl border border-neutral-300 bg-white px-8 py-6 text-lg text-neutral-800 ${isHovering ? 'border-neutral-900' : ''} ${disabled ? 'opacity-40' : ''} ${className}`}
    >
      <span>{children}</span>
      <DwellLoader progress={progress} active={showLoader} />
    </div>
  );
}
