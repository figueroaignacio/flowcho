import * as React from 'react';
import { cn } from '@/lib/cn';

interface ScrubProps {
  label: string;
  /** What the value means, for people who hear it. */
  says: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  children?: React.ReactNode;
}

/** Lays a slider over a drawing, so it can be read by dragging, touching or with the arrow keys. */
export function Scrub({ label, says, min, max, value, onChange, className, children }: ScrubProps) {
  const thumb = { '--thumb': `calc(100cqw / ${max - min + 1})` } as React.CSSProperties;
  return (
    <div
      className={cn(
        'has-focus-visible:ring-ring @container rounded-sm has-focus-visible:ring-2',
        className,
      )}
    >
      {children}
      <input
        type="range"
        aria-label={label}
        aria-valuetext={says}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={thumb}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:h-full [&::-moz-range-thumb]:w-(--thumb) [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-(--thumb) [&::-webkit-slider-thumb]:appearance-none"
      />
    </div>
  );
}
