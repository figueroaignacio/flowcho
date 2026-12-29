import { cn } from '@/lib/cn';
import { MixGlyph } from '../sound/mix-glyph';
import { WeekRhythm } from '../statistics/week-rhythm';
import { MODES, PRESETS, WEEK } from '../workspace/data';
import { Desk } from './desk';
import { Cradle } from './cradle';
import { Hero } from './hero';
import { OpenLink } from './open-link';
import { Picture } from './picture';

const FRAME = 'mx-auto w-full max-w-[82.5rem] px-5 md:px-15';

export function Landing({ account }: { account: React.ReactNode }) {
  return (
    <main className="overflow-x-clip">
      <Hero account={account} />

      <section className={cn(FRAME, 'flex flex-col gap-14 py-20 md:gap-16 md:py-30')}>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h2 className="text-[clamp(2.25rem,5vw,4.5rem)] leading-none font-semibold tracking-[-0.035em]">
            Mix the room you need
          </h2>
          <p className="text-muted-strong max-w-[25rem] text-[17px] leading-[1.55] text-pretty">
            8 sounds, one fader each. Move one and the room changes with it.
          </p>
        </div>
        <Desk />
      </section>

      <section className="bg-surface-muted">
        <div className={cn(FRAME, 'py-18 md:py-26')}>
          <h2 className="text-muted-foreground mb-6 text-[21px] font-medium">Three ways to work</h2>
          <ul>
            {MODES.map((mode) => (
              <li
                key={mode.id}
                className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-5 py-4 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-x-10 lg:grid-cols-[14rem_minmax(0,1.3fr)_minmax(0,1fr)_11rem] xl:grid-cols-[21rem_minmax(0,1.15fr)_minmax(0,1fr)_11rem]"
              >
                <Picture name={mode.id} className="h-24 max-lg:row-span-3 md:h-44 xl:h-60" />
                <h3 className="text-[clamp(2rem,4.6vw,4rem)] leading-[1.05] font-semibold tracking-[-0.03em]">
                  {mode.name}
                </h3>
                <p className="text-muted-foreground text-[17px] text-pretty">{mode.summary}</p>
                <p className="flex items-center gap-3.5 text-[17px] whitespace-nowrap tabular-nums lg:justify-end">
                  <MixGlyph
                    mix={PRESETS.find((preset) => preset.id === mode.presetId)!.mix}
                    className="h-5.5 gap-[3px] [&>span]:w-[3px]"
                  />
                  {mode.open ? 'Open ended' : `${mode.minutes} min`}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className={cn(
          FRAME,
          'grid items-center gap-x-20 gap-y-12 py-20 md:py-30 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]',
        )}
      >
        <div className="flex flex-col gap-4.5">
          <h2 className="text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-balance">
            See your week as it happened
          </h2>
          <p className="text-muted-strong max-w-[24rem] text-[17px] leading-[1.55] text-pretty">
            Every session sits on the hour you did it, so you find out when you focus best. The week
            here is an example.
          </p>
        </div>
        <WeekRhythm week={WEEK} />
      </section>

      <footer
        className={cn(
          FRAME,
          'grid items-center gap-x-16 gap-y-10 pt-8 pb-16 md:grid-cols-2 md:pb-24',
        )}
      >
        <Cradle className="md:order-2" />
        <div className="flex flex-col gap-9">
          <p className="text-[clamp(2rem,4.6vw,4rem)] leading-[1.06] font-semibold tracking-[-0.035em]">
            Less stimulation.
            <br />
            More intention.
            <br />
            Better work.
          </p>
          <div className="flex flex-col items-start gap-5 max-sm:w-full">
            <OpenLink className="h-12 px-7 text-[17px] max-sm:w-full">Open Momentum</OpenLink>
            <p className="text-muted-foreground text-[15px]">Use it without an account.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
