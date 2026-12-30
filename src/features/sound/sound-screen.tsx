'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { PlayIcon } from '@/components/icons/play';
import { SquareIcon } from '@/components/icons/square';
import { TrashIcon } from '@/components/icons/trash';
import { useToast } from '@/components/toast';
import { ToggleGroup } from '@/components/toggle-group';
import { audibleCount, SOUNDS } from '../workspace/data';
import { PageHeader } from '../workspace/page-header';
import { useWorkspace } from '../workspace/workspace';
import { Channel } from './channel';
import { Playlists } from './playlists';
import { PresetPicker } from './preset-picker';
import { SavePreset } from './save-preset';

const GROUPS = [
  { name: 'Noise', sounds: SOUNDS.slice(0, 3) },
  { name: 'Nature', sounds: SOUNDS.slice(3, 7) },
  { name: 'Places', sounds: SOUNDS.slice(7) },
];

function Listen() {
  const { mix, session, status, settings, listening, listen, updateSettings } = useWorkspace();
  const inSession = status === 'running' && session?.kind === 'focus';
  if (inSession && settings.soundOn) return null;
  if (inSession) {
    return (
      <Button
        variant="ghost"
        className="max-md:h-11"
        onClick={() => updateSettings({ soundOn: true })}
      >
        Unmute
      </Button>
    );
  }
  const playing = listening && settings.soundOn;
  const Icon = playing ? SquareIcon : PlayIcon;
  return (
    <Button
      variant="ghost"
      className="max-md:h-11"
      disabled={!playing && audibleCount(mix) === 0}
      onClick={() => listen(!playing)}
    >
      <Icon size={14} aria-hidden="true" />
      {playing ? 'Stop' : 'Listen'}
    </Button>
  );
}

export function SoundScreen() {
  const { toast } = useToast();
  const [view, setView] = React.useState<'sounds' | 'music'>('sounds');
  const {
    presets,
    preset,
    edited,
    mix,
    applyPreset,
    replacePreset,
    deletePreset,
    setPresets,
    clearMix,
    listen,
  } = useWorkspace();

  // The mixer goes quiet when you leave it.
  React.useEffect(() => () => listen(false), [listen]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-5 py-9 max-md:gap-5 md:px-10 md:py-10">
      <PageHeader title="Sound" description={
          view === 'music' ? 'Play a list from start to end.' : 'Raise a fader to bring a sound in.'
        }>
        <div className="flex items-center gap-2 max-md:flex-row-reverse max-[380px]:flex-wrap max-[380px]:justify-end">
          <Listen />
          <Button
            variant="ghost"
            className="max-md:h-11"
            disabled={audibleCount(mix) === 0}
            onClick={clearMix}
          >
            Clear mix
          </Button>
          <SavePreset />
        </div>
      </PageHeader>

      <div className="flex min-h-11 flex-wrap items-center gap-2 max-md:gap-y-4">
        {presets.length > 0 ? (
          <PresetPicker className="min-w-0 max-md:flex-1" onPick={() => listen(true)} />
        ) : (
          <p className="text-muted-foreground text-base text-pretty">
            No presets yet. Set the faders, then save the mix to use it from the timer.
          </p>
        )}
        {preset && (
          <>
            {edited && (
              <Button
                variant="ghost"
                aria-label={`Update ${preset.name}`}
                className="shrink-0 max-md:h-11 max-md:px-3"
                onClick={() => replacePreset(preset.id)}
              >
                Update
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${preset.name}`}
              className="text-muted-foreground hover:text-foreground shrink-0 max-md:size-11"
              onClick={() => {
                const before = presets;
                deletePreset(preset.id);
                toast({
                  title: `${preset.name} deleted`,
                  action: {
                    label: 'Undo',
                    onClick: () => {
                      setPresets(before);
                      applyPreset(preset);
                    },
                  },
                });
              }}
            >
              <TrashIcon size={16} aria-hidden="true" />
            </Button>
          </>
        )}
        <ToggleGroup
          type="single"
          required
          aria-label="Show"
          value={view}
          onValueChange={(next) => setView(next as typeof view)}
          className="max-md:w-full md:ms-auto"
        >
          <ToggleGroup.Item value="sounds" className="px-3.5 max-md:h-10 max-md:flex-1">
            Sounds
          </ToggleGroup.Item>
          <ToggleGroup.Item value="music" className="px-3.5 max-md:h-10 max-md:flex-1">
            Music
          </ToggleGroup.Item>
        </ToggleGroup>
      </div>

      {view === 'music' ? <Playlists /> : <Faders />}
    </div>
  );
}

function Faders() {
  return (
    <>
      <div className="flex flex-1 items-center gap-10 max-md:hidden lg:gap-16">
        {GROUPS.map((group) => (
          <section
            key={group.name}
            aria-label={group.name}
            className="min-w-0"
            style={{ flex: group.sounds.length }}
          >
            <ul className="flex gap-2">
              {group.sounds.map((sound) => (
                <Channel key={sound.id} sound={sound} orientation="vertical" />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <ul aria-label="Sounds" className="flex flex-col gap-1 md:hidden">
        {SOUNDS.map((sound) => (
          <Channel key={sound.id} sound={sound} orientation="horizontal" />
        ))}
      </ul>
    </>
  );
}
