import { cn } from '@/lib/cn';

const COUNT = 120;
const CALM = 0.34;

const TICKS = Array.from({ length: COUNT }, (_, index) => {
  const position = index / (COUNT - 1);
  const settled = position * position * (3 - 2 * position);
  const noise = Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1;
  return {
    scale: Number(((0.08 + 0.92 * noise) * (1 - settled) + CALM * settled).toFixed(3)),
    opacity: Number((0.32 + 0.68 * settled).toFixed(3)),
  };
});

interface NoiseFieldProps {
  quiet: boolean;
  progress: number;
  className?: string;
}

/** The flat version of the hero picture: what shows before WebGL is up, or without it. */
export function NoiseField({ quiet, progress, className }: NoiseFieldProps) {
  const filled = quiet ? Math.max(1, Math.round(progress * COUNT)) : 0;
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex h-44 items-center justify-between px-3 pb-6 transition-opacity duration-700 md:h-70 md:px-5 md:pb-7',
        className,
      )}
    >
      {TICKS.map((tick, index) => (
        <span
          key={index}
          className={cn(
            'h-full w-[clamp(1.5px,0.24vw,3.5px)] rounded-full transition-[scale,opacity,background-color] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
            !quiet || index < filled ? 'bg-primary' : 'bg-foreground/30',
          )}
          style={{
            scale: `1 ${quiet ? CALM : tick.scale}`,
            opacity: quiet ? 1 : tick.opacity,
            transitionDelay: `${quiet ? index * 4 : (COUNT - index) * 2}ms`,
          }}
        />
      ))}
    </div>
  );
}
