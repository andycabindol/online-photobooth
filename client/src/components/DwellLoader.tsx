interface DwellLoaderProps {
  progress: number;
  active: boolean;
  size?: number;
  className?: string;
}

/** Inline dwell progress ring — sits after label text, not as overlay */
export function DwellLoader({ progress, active, size = 28, className = '' }: DwellLoaderProps) {
  if (!active) return null;

  const r = (size - 6) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;

  return (
    <svg
      width={size}
      height={size}
      className={`shrink-0 ${className.includes('absolute') ? '' : 'inline-block align-middle'} ${className}`}
      aria-hidden
    >
      <circle cx={c} cy={c} r={r} fill="none" stroke="#e5e5e5" strokeWidth="2.5" />
      <circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke="#171717"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - progress)}
        transform={`rotate(-90 ${c} ${c})`}
      />
    </svg>
  );
}
