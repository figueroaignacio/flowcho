import { cn } from '@/lib/cn';
import { type Mix, SOUNDS } from '../workspace/data';

export function MixGlyph({ mix, className }: { mix: Mix; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('flex h-4 shrink-0 items-end gap-0.5', className)}>
      {SOUNDS.map(({ id }) => {
        const { level, muted } = mix[id];
        const audible = level > 0 && !muted;
        return (
          <span
            key={id}
            className={cn(
              'min-h-0.5 w-0.5 rounded-full bg-current transition-[height] duration-300',
              !audible && 'opacity-35',
            )}
            style={{ height: `${audible ? level : 0}%` }}
          />
        );
      })}
    </span>
  );
}
