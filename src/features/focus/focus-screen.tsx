'use client';

import { Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { Kbd } from '@/components/kbd';
import { Progress } from '@/components/progress';
import { Slider } from '@/components/slider';
import { useToast } from '@/components/toast';
import { ToggleGroup } from '@/components/toggle-group';
import { cn } from '@/lib/cn';
import { MixGlyph } from '../sound/mix-glyph';
import { PresetPicker } from '../sound/preset-picker';
import { useBlocked } from '../sound/use-engine';
import { ButtonLink } from '../workspace/button-link';
import { formatClock, formatMinutes, type ModeId } from '../workspace/data';
import { endsAt } from '../workspace/session';
import { thisTab } from '../workspace/store';
import { useElapsed, useNow, useToday, useWorkspace } from '../workspace/workspace';
import { Ruler } from './ruler';

const BIG_BUTTON = 'h-12 px-7 text-base max-md:h-13 max-md:flex-1 max-md:text-lg';

const clockAt = (time: number) =>
  new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit' }).format(time);

function useSpace(action: () => void) {
  const latest = React.useEffectEvent(action);
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return;
      const target = event.target as HTMLElement;
      if (target.closest('button, a, input, textarea, [role="slider"], [role="dialog"]')) return;
      event.preventDefault();
      latest();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

function SoundToggle() {
  const { settings, updateSettings } = useWorkspace();
  const Icon = settings.soundOn ? Volume2 : VolumeX;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={settings.soundOn ? 'Turn sound off' : 'Turn sound on'}
      className="text-muted-foreground hover:text-foreground shrink-0 max-md:size-11"
      onClick={() => updateSettings({ soundOn: !settings.soundOn })}
    >
      <Icon size={18} aria-hidden="true" />
    </Button>
  );
}

function SoundLine() {
  const { preset, edited, mix, settings, session, playHere } = useWorkspace();
  const blocked = useBlocked();
  const elsewhere = session !== null && session.tab !== thisTab();
  const name = preset ? (edited ? `${preset.name}, edited` : preset.name) : 'Unsaved mix';

  if (settings.soundOn && session?.status === 'running' && (blocked || elsewhere)) {
    return (
      <Button
        variant="ghost"
        className="text-muted-foreground hover:text-foreground text-base max-md:h-11"
        onClick={playHere}
      >
        <Volume2 size={18} aria-hidden="true" />
        {elsewhere ? 'Play the sound in this tab' : 'Bring the sound back'}
      </Button>
    );
  }

  return (
    <div className="text-muted-foreground flex items-center justify-center gap-1 text-base">
      <SoundToggle />
      <MixGlyph mix={mix} className={cn('me-2', !settings.soundOn && 'opacity-40')} />
      {settings.soundOn ? name : 'Sound off'}
    </div>
  );
}

/** An open session stopped while the computer slept. The time away is theirs to count. */
function AwayLine() {
  const { away, countAway } = useWorkspace();
  return (
    <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-3 text-base">
      <p>Momentum was closed or asleep from {clockAt(away!)}.</p>
      <Button variant="link" className="text-base max-md:min-h-11" onClick={countAway}>
        Count that time
      </Button>
    </div>
  );
}

function Today({ className }: { className?: string }) {
  const { settings } = useWorkspace();
  const today = useToday();
  const goal = settings.dailyGoal * 60;
  return (
    <div className={cn('flex items-center gap-4 text-sm max-md:text-base', className)}>
      <span className="text-muted-foreground">Today</span>
      <Progress
        variant="plain"
        value={today}
        max={goal}
        label="Daily focus goal"
        className="w-40 max-md:w-auto max-md:flex-1"
      />
      <span className="tabular-nums">
        {formatMinutes(today)} of {formatMinutes(goal)}
      </span>
    </div>
  );
}

function FinishEarly({
  left,
  open,
  onOpenChange,
  onFinish,
}: {
  left: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFinish: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Finish with {left} left?</Dialog.Title>
          <Dialog.Description>The time you focused still counts.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          <Button variant="outline" className="max-md:h-11" onClick={onFinish}>
            Finish now
          </Button>
          <Dialog.Close asChild>
            <Button className="max-md:h-11">Keep going</Button>
          </Dialog.Close>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}

export function FocusScreen() {
  const workspace = useWorkspace();
  const { mode: selected, modes, session, sessionMode, status, settings, presets } = workspace;
  const { toast } = useToast();
  const [asking, setAsking] = React.useState(false);
  const now = useNow();
  const today = useToday();
  const elapsed = useElapsed(session);

  const mode = sessionMode ?? selected;
  const onBreak = session?.kind === 'break';
  const idle = status === 'idle';
  const running = status === 'running';
  const done = status === 'done';
  const planned = session ? session.total : mode.open ? null : mode.minutes * 60;
  const countsUp = planned === null || done || (!idle && settings.direction === 'up');
  const seconds = countsUp ? elapsed : planned - elapsed;
  const ratio = planned === null ? (elapsed % 3600) / 3600 : elapsed / planned;
  const remaining = planned === null ? null : planned - elapsed;
  const title = onBreak ? 'Break' : mode.name;
  const clock = settings.showSeconds || idle ? formatClock(seconds) : `${Math.ceil(seconds / 60)}`;
  const heading = done ? (onBreak ? 'Break over' : 'Session complete') : title;
  const name = settings.name.trim();
  const ends = (session && endsAt(session)) ?? now + (remaining ?? 0) * 1000;

  const finish = () => {
    setAsking(false);
    if (!workspace.finish()) {
      toast({ title: 'Not counted', description: 'Sessions count from 1 minute.' });
    }
  };
  const askToFinish = () => {
    if (settings.confirmFinish && !onBreak && remaining) setAsking(true);
    else finish();
  };

  useSpace(() => {
    if (idle || done) workspace.start();
    else if (running) workspace.pause();
    else workspace.resume();
  });

  const step = (by: number) =>
    workspace.updateMode(mode.id, { minutes: Math.min(180, Math.max(5, mode.minutes + by)) });

  return (
    <div className="flex min-h-svh flex-1 flex-col max-md:min-h-[calc(100svh-4.25rem-env(safe-area-inset-bottom))]">
      <div className="flex flex-1 flex-col items-center justify-center gap-8 px-5 py-9 md:gap-10 md:py-12">
        <div className="flex h-11 items-center max-md:mb-auto max-md:w-full">
          {idle ? (
            <ToggleGroup
              type="single"
              required
              aria-label="Focus mode"
              className="max-md:w-full"
              value={mode.id}
              onValueChange={(id) => workspace.selectMode(id as ModeId)}
            >
              {modes.map((entry) => (
                <ToggleGroup.Item
                  key={entry.id}
                  value={entry.id}
                  className="px-3.5 max-md:h-10 max-md:flex-1 max-md:text-[15px]"
                >
                  {entry.name}
                </ToggleGroup.Item>
              ))}
            </ToggleGroup>
          ) : (
            <p className="text-muted-foreground w-full text-center text-base" role="status">
              {heading}
              {done && name && `, ${name}`}
              {status === 'paused' && ', paused'}
            </p>
          )}
        </div>

        <div className="flex w-full max-w-2xl flex-col gap-6 md:gap-7">
          <h1
            role="timer"
            aria-label={`${title}, ${done ? formatMinutes(elapsed / 60) : clock}`}
            className={cn(
              'text-center text-[clamp(6.5rem,35vw,9.5rem)] leading-[0.86] tracking-[-0.05em] tabular-nums transition-colors duration-500 md:text-[clamp(9.5rem,19vw,15.5rem)]',
              clock.length > 5 && 'text-[clamp(5rem,28vw,7.5rem)] md:text-[clamp(8rem,16vw,13rem)]',
              status === 'paused' && 'text-muted-foreground',
            )}
          >
            {clock}
          </h1>
          <Ruler ratio={ratio} label={`${title} progress`} />
          <div className="text-muted-foreground grid min-h-9 grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm tabular-nums max-md:text-[15px]">
            {done ? (
              <p className="text-foreground col-span-3 text-center text-base text-balance">
                {onBreak ? (
                  `Next up, ${selected.name.toLowerCase()}${selected.open ? '' : ` for ${selected.minutes} min`}.`
                ) : (
                  <>
                    {formatMinutes(elapsed / 60)} of {mode.name.toLowerCase()}
                    {session!.pauses > 0 &&
                      `, ${session!.pauses} ${session!.pauses === 1 ? 'pause' : 'pauses'}`}
                    . {formatMinutes(today)} today.
                  </>
                )}
              </p>
            ) : (
              <>
                <span>{session ? `Started ${clockAt(session.id)}` : `Now ${clockAt(now)}`}</span>
                {idle && !mode.open ? (
                  <span className="text-foreground flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="5 minutes less"
                      disabled={mode.minutes <= 5}
                      className="text-muted-foreground size-9 max-md:size-11"
                      onClick={() => step(-5)}
                    >
                      <Minus size={16} aria-hidden="true" />
                    </Button>
                    <span className="min-w-14 text-center">{mode.minutes} min</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="5 minutes more"
                      disabled={mode.minutes >= 180}
                      className="text-muted-foreground size-9 max-md:size-11"
                      onClick={() => step(5)}
                    >
                      <Plus size={16} aria-hidden="true" />
                    </Button>
                  </span>
                ) : (
                  <span />
                )}
                <span className="text-end">
                  {remaining === null ? 'Open ended' : `Ends ${clockAt(ends)}`}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex min-h-13 items-center gap-4 max-md:mt-auto max-md:w-full max-md:flex-wrap md:gap-5">
          {idle && (
            <div className="relative flex max-md:flex-1">
              <Button className={BIG_BUTTON} aria-keyshortcuts="Space" onClick={workspace.start}>
                Start session
              </Button>
              <Kbd
                aria-hidden="true"
                className="absolute start-full top-1/2 ms-5 -translate-y-1/2 max-md:hidden pointer-coarse:hidden"
              >
                Space
              </Kbd>
            </div>
          )}
          {running && (
            <>
              <Button variant="secondary" className={BIG_BUTTON} onClick={workspace.pause}>
                Pause
              </Button>
              <Button variant="ghost" className={BIG_BUTTON} onClick={askToFinish}>
                Finish
              </Button>
            </>
          )}
          {status === 'paused' && (
            <>
              <Button className={BIG_BUTTON} onClick={workspace.resume}>
                Resume
              </Button>
              <Button variant="ghost" className={BIG_BUTTON} onClick={askToFinish}>
                Finish
              </Button>
            </>
          )}
          {done && (
            <>
              <Button
                className={BIG_BUTTON}
                onClick={onBreak ? workspace.start : workspace.startBreak}
              >
                {onBreak ? 'Start session' : `Take a ${mode.breakMinutes} min break`}
              </Button>
              <Button variant="ghost" className={BIG_BUTTON} onClick={workspace.close}>
                Close
              </Button>
              {!onBreak && (
                <ButtonLink
                  href="/statistics"
                  variant="link"
                  className="text-muted-foreground text-base max-md:min-h-11 max-md:w-full"
                >
                  See your week
                </ButtonLink>
              )}
            </>
          )}
        </div>
        {!idle && !done && !onBreak && (workspace.away === null ? <SoundLine /> : <AwayLine />)}
      </div>

      <FinishEarly
        left={formatMinutes(Math.ceil((remaining ?? 0) / 60))}
        open={asking && !done && !idle}
        onOpenChange={setAsking}
        onFinish={finish}
      />

      {idle && (
        <footer className="border-border flex flex-wrap items-center gap-x-6 gap-y-4 px-5 py-4 max-md:flex-col max-md:flex-nowrap max-md:items-stretch max-md:gap-y-3 max-md:pt-0 md:border-t md:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 max-md:contents">
            <div className="flex items-center gap-2 max-md:order-2">
              <SoundToggle />
              <Slider
                variant="plain"
                className="w-28 max-md:flex-1"
                value={[settings.volume]}
                disabled={!settings.soundOn}
                onValueChange={([volume = 0]) => workspace.updateSettings({ volume })}
              >
                <Slider.Track>
                  <Slider.Range />
                </Slider.Track>
                <Slider.Thumb aria-label="Sound volume" />
              </Slider>
            </div>
            {presets.length > 0 ? (
              <PresetPicker className="max-md:-mx-5 max-md:w-auto max-md:max-w-none max-md:px-4" />
            ) : (
              <p className="text-muted-foreground text-sm max-md:text-base">
                No saved mixes yet.{' '}
                <Link
                  href="/sound"
                  className="text-foreground inline-flex items-center underline underline-offset-4 max-md:min-h-11"
                >
                  Make one in Sound
                </Link>
              </p>
            )}
          </div>
          <Today className="max-md:order-3 max-md:min-h-11 md:ms-auto" />
        </footer>
      )}
    </div>
  );
}
