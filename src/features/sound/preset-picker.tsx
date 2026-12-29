'use client';

import { SlidersVertical, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/button';
import { DropdownMenu } from '@/components/dropdown-menu';
import { cn } from '@/lib/cn';
import { audibleCount, type Mix, type Preset, SOUNDS } from '../workspace/data';
import { useWorkspace } from '../workspace/workspace';
import { MixGlyph } from './mix-glyph';

const ITEM = 'min-h-9.5 max-md:min-h-12 max-md:text-base';

/** "Brown noise, rain, wind" */
function describe(mix: Mix) {
  const names = SOUNDS.filter(({ id }) => mix[id].level > 0 && !mix[id].muted).map(
    ({ name }, index) => (index === 0 ? name : name.toLowerCase()),
  );
  return names.join(', ') || 'No sound';
}

interface PresetPickerProps {
  className?: string;
  /** Adds the way to the mixer, for the pages that are not the mixer. */
  mixer?: boolean;
  onPick?: () => void;
}

export function PresetPicker({ className, mixer = false, onPick }: PresetPickerProps) {
  const { presets, preset, edited, mix, applyPreset } = useWorkspace();
  const name = preset?.name ?? (audibleCount(mix) > 0 ? 'Unsaved mix' : 'No mix');
  const pick = (next: Preset) => {
    applyPreset(next);
    onPick?.();
  };

  return (
    <DropdownMenu className={cn('w-56 max-w-full max-md:w-full', className)}>
      <DropdownMenu.Trigger
        aria-label={`Sound mix, ${name}${edited ? ', edited' : ''}`}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'w-full gap-2.5 px-3 max-md:h-11 max-md:text-base',
        )}
      >
        <MixGlyph mix={mix} />
        <span className="flex min-w-0 flex-1">
          <span className="truncate">{name}</span>
          {edited && <span className="shrink-0">, edited</span>}
        </span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content className="max-h-[min(25.5rem,var(--available-height))] w-74 max-w-[calc(100vw-2rem)]">
        {presets.length === 0 && <DropdownMenu.Label>No saved mixes yet</DropdownMenu.Label>}
        {presets.map((entry) => (
          <DropdownMenu.RadioItem
            key={entry.id}
            checked={entry.id === preset?.id}
            onSelect={() => pick(entry)}
            className="aria-checked:bg-selected aria-checked:focus:bg-accent min-h-12 max-md:min-h-14 max-md:text-base"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{entry.name}</span>
              <span className="text-muted-foreground truncate text-[13px] max-md:text-sm">
                {describe(entry.mix)}
              </span>
            </span>
            <MixGlyph mix={entry.mix} className="me-1" />
          </DropdownMenu.RadioItem>
        ))}
        {presets.length > 0 && (edited || mixer) && <DropdownMenu.Separator />}
        {preset && edited && (
          <DropdownMenu.Item className={ITEM} onSelect={() => pick(preset)}>
            <Undo2 size={16} aria-hidden="true" />
            Undo changes
          </DropdownMenu.Item>
        )}
        {mixer && (
          <DropdownMenu.Item asChild className={ITEM}>
            <Link href="/sound">
              <SlidersVertical size={16} aria-hidden="true" />
              {presets.length > 0 ? 'Open the mixer' : 'Make one in the mixer'}
            </Link>
          </DropdownMenu.Item>
        )}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}
