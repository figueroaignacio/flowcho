'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { Select } from '@/components/select';
import { Switch } from '@/components/switch';
import { ToggleGroup } from '@/components/toggle-group';
import { cn } from '@/lib/cn';
import { MixGlyph } from '../sound/mix-glyph';
import { type Mode, type ModeId } from '../workspace/data';
import { ButtonLink } from '../workspace/button-link';
import { MinutesField } from '../workspace/minutes-field';
import { PageHeader } from '../workspace/page-header';
import { SettingRow } from '../workspace/setting-row';
import { useWorkspace } from '../workspace/workspace';

const lengthOf = (mode: Mode) => (mode.open ? 'Open ended' : `${mode.minutes} min`);

export function ModesScreen() {
  const router = useRouter();
  const { modes, mode, selectMode, updateMode, presets, start, status } = useWorkspace();
  const live = status === 'running' || status === 'paused';
  const update = (patch: Partial<Mode>) => updateMode(mode.id, patch);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-9 md:gap-12 md:px-10 md:py-10">
      <PageHeader title="Modes" description="Set each one up once. Changes apply right away." />

      <div className="grid items-start gap-8 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-16">
        <ToggleGroup
          type="single"
          required
          orientation="vertical"
          aria-label="Focus mode"
          value={mode.id}
          onValueChange={(id) => selectMode(id as ModeId)}
          className="w-full gap-1 bg-transparent p-0 inset-shadow-none"
        >
          {modes.map((entry) => (
            <ToggleGroup.Item
              key={entry.id}
              value={entry.id}
              className={cn(
                'data-[state=on]:bg-selected dark:data-[state=on]:bg-selected h-auto flex-col items-stretch gap-1 rounded-md px-4 py-3.5 text-start whitespace-normal data-[state=on]:shadow-none',
                entry.id !== mode.id && 'text-muted-strong',
              )}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-base font-medium">{entry.name}</span>
                <span className="text-muted-foreground text-sm font-normal tabular-nums">
                  {lengthOf(entry)}
                </span>
              </span>
              <span className="text-muted-foreground text-sm font-normal">{entry.summary}</span>
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>

        <section aria-labelledby="mode-name" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
            <div className="flex max-w-sm flex-col gap-1.5">
              <h2 id="mode-name" className="text-xl font-semibold tracking-[-0.02em]">
                {mode.name}
              </h2>
              <p className="text-muted-foreground text-base text-pretty">{mode.description}</p>
            </div>
            {live ? (
              <ButtonLink
                href="/focus"
                variant="secondary"
                className="max-md:h-12 max-md:w-full max-md:text-base"
              >
                Back to the timer
              </ButtonLink>
            ) : (
              <Button
                className="max-md:h-12 max-md:w-full max-md:text-base"
                onClick={() => {
                  start();
                  router.push('/focus');
                }}
              >
                Start {mode.name.toLowerCase()}
              </Button>
            )}
          </div>

          <div className="divide-border flex flex-col divide-y">
            <SettingRow
              wide
              label="Timer"
              description={
                mode.open ? 'Counts up until you finish.' : 'Counts down and ends on its own.'
              }
            >
              <ToggleGroup
                type="single"
                required
                className="max-sm:w-full"
                value={mode.open ? 'open' : 'timed'}
                onValueChange={(value) => update({ open: value === 'open' })}
              >
                <ToggleGroup.Item value="timed" className="px-3 max-md:h-10 max-sm:flex-1">
                  Timed
                </ToggleGroup.Item>
                <ToggleGroup.Item value="open" className="px-3 max-md:h-10 max-sm:flex-1">
                  Open ended
                </ToggleGroup.Item>
              </ToggleGroup>
            </SettingRow>
            {!mode.open && (
              <SettingRow label="Length">
                <MinutesField
                  value={mode.minutes}
                  onValueChange={(minutes) => update({ minutes })}
                />
              </SettingRow>
            )}
            <SettingRow label="Break after">
              <MinutesField
                value={mode.breakMinutes}
                max={60}
                onValueChange={(breakMinutes) => update({ breakMinutes })}
              />
            </SettingRow>
            <SettingRow wide bare label="Sound" description="Loads when you pick this mode.">
              <Select
                className="w-52 shrink-0 max-sm:w-full"
                value={presets.some((entry) => entry.id === mode.presetId) ? mode.presetId : ''}
                onValueChange={(presetId) => update({ presetId })}
                disabled={presets.length === 0}
              >
                <Field.Control>
                  <Select.Trigger
                    placeholder={presets.length === 0 ? 'No saved presets' : 'Select a preset'}
                    className="max-md:h-11"
                  />
                </Field.Control>
                <Select.Content>
                  {presets.map((entry) => (
                    <Select.Item key={entry.id} value={entry.id} textValue={entry.name}>
                      <span className="flex items-center gap-2.5">
                        <MixGlyph mix={entry.mix} />
                        {entry.name}
                      </span>
                    </Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </SettingRow>
            <SettingRow
              label="Hide the interface"
              description="Only the timer stays while a session runs. Pause to get the rest back."
            >
              <Switch
                checked={mode.hideInterface}
                onCheckedChange={(hideInterface) => update({ hideInterface })}
              />
            </SettingRow>
            <SettingRow
              label="Fade the sound out"
              description="Over the last minute, so the end is not a jolt."
            >
              <Switch checked={mode.fadeOut} onCheckedChange={(fadeOut) => update({ fadeOut })} />
            </SettingRow>
            <SettingRow label="Start the break by itself">
              <Switch
                checked={mode.autoBreak}
                onCheckedChange={(autoBreak) => update({ autoBreak })}
              />
            </SettingRow>
          </div>
        </section>
      </div>
    </div>
  );
}
