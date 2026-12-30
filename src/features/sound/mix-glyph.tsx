import { cn } from '@/lib/cn';
import { isAudible, type Mix, musicOf, SOUNDS } from '../workspace/data';

export function MixGlyph({ mix, className }: { mix: Mix; className?: string }) {
  const music = musicOf(mix);
  const bars = [
    ...SOUNDS.map(({ id }) => ({ id, level: isAudible(mix[id]) ? mix[id].level : 0 })),
    { id: 'music', level: music ? mix[music.id].level : 0 },
  ];

  return (
    <span aria-hidden="true" className={cn('flex h-4 shrink-0 items-end gap-0.5', className)}>
      {bars.map(({ id, level }) => (
        <span
          key={id}
          className={cn(
            'min-h-0.5 w-0.5 rounded-full bg-current transition-[height] duration-300',
            level === 0 && 'opacity-35',
          )}
          style={{ height: `${level}%` }}
        />
      ))}
    </span>
  );
}
