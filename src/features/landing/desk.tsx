'use client';

import * as React from 'react';
import { Slider } from '@/components/slider';
import { cn } from '@/lib/cn';
import { createMix, SOUNDS, type SoundId } from '../workspace/data';
import { Picture } from './picture';

const LEVELS = createMix({ brown: 45, rain: 60, forest: 75, ocean: 55, wind: 20, cafe: 70 });

export function Desk() {
  const [mix, setMix] = React.useState(LEVELS);
  const levels = React.useMemo(
    () =>
      Object.fromEntries(SOUNDS.map(({ id }) => [id, mix[id].level / 100])) as Record<
        SoundId,
        number
      >,
    [mix],
  );

  return (
    <div className="flex flex-col gap-8 md:gap-6">
      <Picture name="room" input={levels} className="h-72 sm:h-96 md:h-[30rem]" />
      <ul
        aria-label="Try the mixer"
        className="grid grid-cols-4 gap-x-2 gap-y-10 md:grid-cols-8 md:gap-x-3"
      >
        {SOUNDS.map(({ id, name, short }) => (
          <li key={id} className="flex flex-col items-center gap-5">
            <Slider
              orientation="vertical"
              className="h-28 w-full md:h-44"
              value={[mix[id].level]}
              onValueChange={([level = 0]) =>
                setMix((current) => ({ ...current, [id]: { level, muted: false } }))
              }
            >
              <Slider.Track className="w-[clamp(2.25rem,4.4vw,3.75rem)]">
                <Slider.Range />
              </Slider.Track>
              <Slider.Thumb
                aria-label={`${name} level`}
                className="h-3.5 w-[clamp(3rem,5.2vw,4.5rem)]"
              />
            </Slider>
            <span
              className={cn(
                'text-center text-[15px] font-medium transition-colors',
                mix[id].level === 0 && 'text-muted-foreground',
              )}
            >
              <span className="max-lg:hidden">{name}</span>
              <span className="lg:hidden">{short}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
