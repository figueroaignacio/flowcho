'use client';

import * as React from 'react';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { Input } from '@/components/input';
import { Slider } from '@/components/slider';
import { Switch } from '@/components/switch';
import { useToast } from '@/components/toast';
import { ToggleGroup } from '@/components/toggle-group';
import { eraseKept } from '../account/keeper';
import { MinutesField } from '../workspace/minutes-field';
import { askToNotify, useNotificationPermission } from '../workspace/notify';
import { PageHeader } from '../workspace/page-header';
import { SettingRow } from '../workspace/setting-row';
import type { Settings } from '../workspace/storage';
import { useWorkspace } from '../workspace/workspace';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-2 md:grid-cols-[11rem_minmax(0,1fr)]">
      <h2 className="pt-4 text-[17px] font-medium">{title}</h2>
      <div className="divide-border flex flex-col divide-y">{children}</div>
    </section>
  );
}

function Choice<Key extends keyof Settings>({
  name,
  options,
  ...props
}: {
  name: Key;
  options: { value: Settings[Key] & string; label: string }[];
}) {
  const { settings, updateSettings } = useWorkspace();
  return (
    <ToggleGroup
      {...props}
      type="single"
      required
      className="max-sm:w-full"
      value={String(settings[name])}
      onValueChange={(value) => updateSettings({ [name]: value })}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="px-3 max-md:h-10 max-sm:flex-1"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup>
  );
}

type SwitchKey = {
  [Key in keyof Settings]: Settings[Key] extends boolean ? Key : never;
}[keyof Settings];

function Flag({ name, ...props }: { name: SwitchKey }) {
  const { settings, updateSettings } = useWorkspace();
  return (
    <Switch
      {...props}
      checked={settings[name]}
      onCheckedChange={(checked) => updateSettings({ [name]: checked })}
    />
  );
}

function NotifyFlag({ name, ...props }: { name: 'notifyEnd' | 'notifyBreak' }) {
  const { settings, updateSettings } = useWorkspace();
  const { toast } = useToast();
  const permission = useNotificationPermission();

  const change = async (checked: boolean) => {
    if (!checked) return updateSettings({ [name]: false });
    const answer = await askToNotify();
    if (answer === 'granted') updateSettings({ [name]: true });
    if (answer === 'denied') {
      toast({
        title: 'Notifications are blocked',
        description: 'Allow them for this site in your browser, then turn this on.',
      });
    }
  };

  return (
    <Switch
      {...props}
      disabled={permission === 'unsupported'}
      checked={settings[name] && permission === 'granted'}
      onCheckedChange={(checked) => void change(checked)}
    />
  );
}

function EraseData() {
  const { log, account, erase } = useWorkspace();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [pending, start] = React.useTransition();
  const eraseAll = () =>
    start(async () => {
      try {
        // The account first: if it cannot be reached, nothing is lost here either.
        await eraseKept();
      } catch {
        toast({
          title: 'Nothing was erased',
          description: 'Your account is out of reach. Check your connection and try again.',
        });
        return;
      }
      erase();
      setOpen(false);
      toast({ title: 'Everything erased' });
    });
  const count = `${log.length} ${log.length === 1 ? 'session' : 'sessions'}`;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline" className="shrink-0 max-md:h-11">
          Erase everything
        </Button>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Erase everything?</Dialog.Title>
          <Dialog.Description>
            {log.length > 0 && `${count} in your statistics, `}
            {log.length > 0 ? 'your' : 'Your'} presets, modes and settings go back to the start.
            {account && ' Your account loses the sessions too, on every device.'} There is no copy
            to restore.
          </Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Dialog.Close asChild>
            <Button variant="outline" className="max-md:h-11">
              Cancel
            </Button>
          </Dialog.Close>
          <Button
            variant="destructive"
            className="max-md:h-11"
            loading={pending}
            onClick={eraseAll}
          >
            Erase everything
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

export function SettingsScreen({ account }: { account: React.ReactNode }) {
  const { settings, account: owner, updateSettings, canSave } = useWorkspace();
  const canNotify = useNotificationPermission() !== 'unsupported';

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-5 py-9 md:gap-12 md:px-10 md:py-10">
      <PageHeader
        title="Settings"
        description={
          canSave
            ? 'Changes are saved in this browser as you make them.'
            : 'This browser is not letting Momentum save, so changes last until you close it.'
        }
      />

      <Section title="Appearance">
        <SettingRow wide label="Theme">
          <Choice
            name="theme"
            options={[
              { value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' },
              { value: 'system', label: 'System' },
            ]}
          />
        </SettingRow>
        <SettingRow label="Show seconds" description="Off shows whole minutes, which is calmer.">
          <Flag name="showSeconds" />
        </SettingRow>
      </Section>

      <Section title="Sound">
        <SettingRow wide label="Volume" description="For the whole mix.">
          <Slider
            className="w-52 shrink-0 max-sm:w-full"
            value={[settings.volume]}
            onValueChange={([volume = 0]) => updateSettings({ volume })}
          >
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumb aria-label="Volume" />
          </Slider>
        </SettingRow>
        <SettingRow label="Fade in" description="Bring the sound up over the first 5 seconds.">
          <Flag name="fadeIn" />
        </SettingRow>
        <SettingRow label="Keep playing while paused">
          <Flag name="keepSoundOnPause" />
        </SettingRow>
      </Section>

      <Section title="Timer">
        <SettingRow wide label="Direction">
          <Choice
            name="direction"
            options={[
              { value: 'down', label: 'Time left' },
              { value: 'up', label: 'Time spent' },
            ]}
          />
        </SettingRow>
        <SettingRow label="Daily goal">
          <MinutesField
            unit="hour"
            min={1}
            max={12}
            step={1}
            value={settings.dailyGoal}
            onValueChange={(dailyGoal) => updateSettings({ dailyGoal })}
          />
        </SettingRow>
        <SettingRow label="Focus days a week">
          <MinutesField
            unit="day"
            min={1}
            max={7}
            step={1}
            value={settings.daysGoal}
            onValueChange={(daysGoal) => updateSettings({ daysGoal })}
          />
        </SettingRow>
      </Section>

      <Section title="Session">
        <SettingRow
          label="Ask before finishing early"
          description="One question, only when time is left."
        >
          <Flag name="confirmFinish" />
        </SettingRow>
        <SettingRow
          label="Keep the screen awake"
          description={
            'wakeLock' in navigator ? 'While a session runs.' : 'This browser cannot do it.'
          }
        >
          <Flag name="keepAwake" />
        </SettingRow>
      </Section>

      <Section title="Notifications">
        <SettingRow
          label="When a session ends"
          description={
            canNotify
              ? 'Only when you are looking at something else.'
              : 'This browser cannot show notifications here.'
          }
        >
          <NotifyFlag name="notifyEnd" />
        </SettingRow>
        <SettingRow label="When a break ends">
          <NotifyFlag name="notifyBreak" />
        </SettingRow>
        <SettingRow label="Play a soft chime" description="When either one ends, if sound is on.">
          <Flag name="chime" />
        </SettingRow>
      </Section>

      <Section title="Personal">
        <SettingRow wide label="Name" description="Optional. You see it when a session ends.">
          <Input
            className="w-52 max-md:h-11 max-sm:w-full"
            autoComplete="given-name"
            placeholder="Your name"
            value={settings.name}
            onChange={(event) => updateSettings({ name: event.target.value })}
          />
        </SettingRow>
        <SettingRow wide label="Week starts on">
          <Choice
            name="weekStart"
            options={[
              { value: 'monday', label: 'Monday' },
              { value: 'sunday', label: 'Sunday' },
            ]}
          />
        </SettingRow>
      </Section>

      <Section title="Account">{account}</Section>

      <Section title="Your data">
        <SettingRow
          bare
          wide
          label={owner ? 'Kept in your account' : 'Kept in this browser'}
          description={
            owner
              ? 'Your sessions, with a copy here while you are signed in. Mixes, modes and settings stay in this browser.'
              : "Sessions, mixes and settings stay here. Clearing the browser's site data erases them too."
          }
        >
          <EraseData />
        </SettingRow>
      </Section>
    </div>
  );
}
