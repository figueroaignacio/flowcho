'use client';

import { Volume2, VolumeX } from 'lucide-react';
import { Slider } from '@/components/slider';
import { Toggle } from '@/components/toggle';
import { cn } from '@/lib/cn';
import { type SOUNDS } from '../workspace/data';
import { useWorkspace } from '../workspace/workspace';
import { useMaking } from './use-engine';

export function Channel({
  sound,
  orientation,
}: {
  sound: (typeof SOUNDS)[number];
  orientation: 'vertical' | 'horizontal';
}) {
  const { mix, setLayer, listen } = useWorkspace();
  const making = useMaking(sound.id);
  const { level, muted } = mix[sound.id];
  const vertical = orientation === 'vertical';
  const Icon = sound.icon;

  const fader = (
    <Slider
      orientation={orientation}
      className={vertical ? 'h-[clamp(14rem,44svh,25rem)] w-16' : 'h-11'}
      value={[level]}
      onValueChange={([next = 0]) => {
        setLayer(sound.id, { level: next, muted: next > level ? false : muted });
        listen(true);
      }}
      getAriaValueText={(value) => (muted ? `${value}%, muted` : `${value}%`)}
    >
      <Slider.Track className={vertical ? 'w-11' : undefined}>
        <Slider.Range className={cn('transition-colors', muted && 'bg-border-interactive')} />
      </Slider.Track>
      <Slider.Thumb aria-label={`${sound.name} level`} className={vertical ? 'w-14' : undefined} />
    </Slider>
  );

  const mute = (
    <Toggle
      size="sm"
      pressed={muted}
      onPressedChange={(next) => setLayer(sound.id, { muted: next })}
      disabled={level === 0}
      aria-label={`Mute ${sound.name.toLowerCase()}`}
      className="text-muted-foreground max-md:size-11"
    >
      {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
    </Toggle>
  );

  const off = level === 0 || muted;
  // The first time a sound is used it takes a moment to be made.
  const pulse = making && !off && 'animate-pulse';

  if (!vertical) {
    return (
      <li className="grid min-h-14 grid-cols-[5.25rem_minmax(0,1fr)_2rem_2.75rem] items-center gap-3">
        <span className={cn('text-base font-medium', off && 'text-muted-foreground')}>
          {sound.short}
        </span>
        {fader}
        <span className={cn('text-muted-foreground text-end text-[15px] tabular-nums', pulse)}>
          {level}
        </span>
        {mute}
      </li>
    );
  }

  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-4">
      <span className={cn('text-sm tabular-nums', off && 'text-muted-foreground', pulse)}>
        {muted ? 'Muted' : level}
      </span>
      {fader}
      <span
        className={cn(
          'flex flex-col items-center gap-2 text-center text-sm font-medium transition-colors',
          off && 'text-muted-foreground',
        )}
      >
        <Icon size={18} aria-hidden="true" />
        <span className="max-lg:hidden">{sound.name}</span>
        <span className="lg:hidden">{sound.short}</span>
      </span>
      {mute}
    </li>
  );
}
