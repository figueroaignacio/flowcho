'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { Input } from '@/components/input';
import { audibleCount } from '../workspace/data';
import { useWorkspace } from '../workspace/workspace';
import { MixGlyph } from './mix-glyph';

export function SavePreset() {
  const { mix, presets, savePreset } = useWorkspace();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState<string>();
  const count = audibleCount(mix);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setName('');
        setError(undefined);
      }}
    >
      <Dialog.Trigger asChild>
        <Button disabled={count === 0} className="max-md:h-11">
          Save preset
        </Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const value = name.trim();
            if (!value) return setError('Give the preset a name.');
            if (presets.some((entry) => entry.name.toLowerCase() === value.toLowerCase())) {
              return setError(`You already have a preset called ${value}.`);
            }
            savePreset(value);
            setOpen(false);
          }}
        >
          <Dialog.Header>
            <Dialog.Title>Save preset</Dialog.Title>
            <Dialog.Description>It shows up under the timer, one click away.</Dialog.Description>
          </Dialog.Header>
          <div className="text-muted-foreground flex items-center gap-3 text-sm">
            <MixGlyph mix={mix} className="text-foreground h-6 gap-1 [&>span]:w-1" />
            {count} {count === 1 ? 'sound' : 'sounds'}
          </div>
          <Input
            id="preset-name"
            label="Name"
            placeholder="Late night rain"
            autoComplete="off"
            value={name}
            error={error}
            onChange={(event) => {
              setName(event.target.value);
              setError(undefined);
            }}
          />
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="outline" className="max-md:h-11">
                Cancel
              </Button>
            </Dialog.Close>
            <Button type="submit" className="max-md:h-11">
              Save preset
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}
