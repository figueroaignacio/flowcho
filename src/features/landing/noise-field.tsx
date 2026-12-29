import { cn } from '@/lib/cn';

const THREADS = 22;
const POINTS = 26;
const WIDE = 1440;

const hash = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/** The same idea as the drawing: loose on the left, one ribbon on the right. */
const PATHS = Array.from({ length: THREADS }, (_, thread) => {
  const across = (thread / (THREADS - 1)) * 2 - 1;
  const points = Array.from({ length: POINTS }, (_, index) => {
    const share = index / (POINTS - 1);
    const calm = Math.min(1, Math.max(0, (share - 0.15) / 0.45));
    const loose = (hash(thread * 31 + index) - 0.5) * 150;
    const flow = across * 95 * Math.cos(share * 5 - 3.1);
    return [Math.round(share * WIDE), Math.round(130 + loose + (flow - loose) * calm)] as const;
  });
  const [first, ...rest] = points;
  // Curves through the middle of each step, so no corner shows.
  const curves = rest.map(([x, y], index) => {
    const [nextX, nextY] = rest[index + 1] ?? [x, y];
    return `Q${x} ${y} ${Math.round((x + nextX) / 2)} ${Math.round((y + nextY) / 2)}`;
  });
  return `M${first!.join(' ')}${curves.join('')}`;
});

interface NoiseFieldProps {
  quiet: boolean;
  progress: number;
  className?: string;
}

/** The flat version of the hero picture: what shows before WebGL is up, or without it. */
export function NoiseField({ quiet, progress, className }: NoiseFieldProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex h-full items-center overflow-hidden transition-opacity duration-700',
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${WIDE} 260`}
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
        className={cn(
          'text-border-interactive h-3/5 w-full transition-opacity duration-700',
          quiet && 'opacity-0',
        )}
      >
        {PATHS.map((path) => (
          <path key={path} d={path} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <div
        className={cn(
          'bg-border-interactive absolute inset-x-0 h-0.5 transition-opacity duration-700',
          !quiet && 'opacity-0',
        )}
      >
        <div
          className="bg-primary h-full origin-left"
          style={{ transform: `scaleX(${0.05 + progress * 0.9})` }}
        />
      </div>
    </div>
  );
}
