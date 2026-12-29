'use client';

import { ToggleGroup } from '@/components/toggle-group';
import { cn } from '@/lib/cn';
import { useWorkspace } from '../workspace/workspace';
import { MixGlyph } from './mix-glyph';

export function PresetPicker({ className, onPick }: { className?: string; onPick?: () => void }) {
  const { presets, preset, edited, mix, applyPreset } = useWorkspace();

  return (
    <ToggleGroup
      type="single"
      required
      aria-label="Sound preset"
      value={preset?.id ?? ''}
      onValueChange={(id) => {
        const next = presets.find((entry) => entry.id === id);
        if (!next) return;
        applyPreset(next);
        onPick?.();
      }}
      className={cn(
        'hide-scrollbar max-w-full gap-1 overflow-x-auto bg-transparent p-0 inset-shadow-none',
        className,
      )}
    >
      {presets.map((entry) => {
        const active = entry.id === preset?.id;
        return (
          <ToggleGroup.Item
            key={entry.id}
            value={entry.id}
            onClick={() => active && edited && applyPreset(entry)}
            className="text-muted-foreground data-[state=on]:bg-selected dark:data-[state=on]:bg-selected data-[state=on]:text-foreground shrink-0 gap-2.5 rounded-md px-3 data-[state=on]:shadow-none max-md:h-11"
          >
            <MixGlyph mix={active ? mix : entry.mix} />
            {entry.name}
            {active && edited && <span className="text-muted-foreground font-normal">edited</span>}
          </ToggleGroup.Item>
        );
      })}
    </ToggleGroup>
  );
}
