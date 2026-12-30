'use client';

import { Button } from '@/components/button';
import { PlayIcon } from '@/components/icons/play';
import { Slider } from '@/components/slider';
import { ToggleGroup } from '@/components/toggle-group';
import { cn } from '@/lib/cn';
import { formatClock, formatMinutes, musicOf, sum } from '../workspace/data';
import { type Playlist, type PlaylistId, PLAYLISTS } from '../workspace/playlists';
import { useWorkspace } from '../workspace/workspace';
import { playTrack } from './engine';
import { useMusicFailed, usePlace } from './use-engine';

const lengthOf = ({ tracks }: Playlist) =>
  formatMinutes(sum(tracks.map(({ seconds }) => seconds)) / 60);

function Tracks({ playlist }: { playlist: Playlist }) {
  const { mix, setLayer, listen } = useWorkspace();
  const place = usePlace(playlist.id);
  const failed = useMusicFailed();
  const { tracks, name } = playlist;
  const jump = (index: number) => {
    playTrack(playlist.id, index);
    listen(true);
  };

  return (
    <section aria-labelledby="playlist-name" className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <h2 id="playlist-name" className="text-xl font-semibold tracking-[-0.02em]">
          {name}
        </h2>
        <div className="flex items-center gap-5 max-md:w-full">
          <Slider
            variant="plain"
            className="h-11 w-32 max-md:flex-1"
            min={1}
            value={[mix[playlist.id].level]}
            onValueChange={([level = 1]) => {
              setLayer(playlist.id, { level });
              listen(true);
            }}
            getAriaValueText={(value) => `${value}%`}
          >
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumb aria-label={`${name} level`} />
          </Slider>
          <Button
            variant="outline"
            className="max-md:h-11"
            onClick={() => jump((place + 1) % tracks.length)}
          >
            Next track
          </Button>
        </div>
      </div>
      <p role="status" className={cn('text-muted-foreground text-base', !failed && 'sr-only')}>
        {failed
          ? 'The music could not load. Check your connection and pick a track.'
          : `On ${tracks[place]!.title}`}
      </p>
      <ol className="-mx-3 flex flex-col">
        {tracks.map((track, index) => {
          const current = index === place;
          return (
            <li key={track.file}>
              <button
                type="button"
                aria-current={current || undefined}
                onClick={() => jump(index)}
                className="hover:bg-hover focus-visible:ring-ring flex min-h-14 w-full cursor-pointer items-center gap-4 rounded-md px-3 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
              >
                <span
                  aria-hidden="true"
                  className="text-muted-foreground grid w-5 shrink-0 place-items-center text-sm tabular-nums"
                >
                  {current ? <PlayIcon size={16} className="text-foreground" /> : index + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      'truncate text-base',
                      current ? 'font-medium' : 'text-muted-strong',
                    )}
                  >
                    {track.title}
                  </span>
                  <span className="text-muted-foreground truncate text-sm">{track.by}</span>
                </span>
                <span className="text-muted-foreground shrink-0 text-sm tabular-nums">
                  {formatClock(track.seconds)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Playlists() {
  const { mix, pickPlaylist, listen } = useWorkspace();
  const playlist = musicOf(mix);

  return (
    <div className="grid flex-1 content-start items-start gap-8 md:grid-cols-[17rem_minmax(0,1fr)] md:gap-16">
      <ToggleGroup
        type="single"
        orientation="vertical"
        aria-label="Playlist"
        value={playlist?.id ?? ''}
        onValueChange={(id) => {
          pickPlaylist((id || null) as PlaylistId | null);
          if (id) listen(true);
        }}
        className="w-full gap-1 bg-transparent p-0 inset-shadow-none"
      >
        {PLAYLISTS.map((entry) => (
          <ToggleGroup.Item
            key={entry.id}
            value={entry.id}
            className={cn(
              'data-[state=on]:bg-selected dark:data-[state=on]:bg-selected h-auto flex-col items-stretch gap-1 rounded-md px-4 py-3.5 text-start whitespace-normal data-[state=on]:shadow-none',
              entry.id !== playlist?.id && 'text-muted-strong',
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
      {playlist ? (
        <Tracks playlist={playlist} />
      ) : (
        <p className="text-muted-foreground max-w-sm text-base text-pretty md:pt-3.5">
          Pick a playlist to hear it on its own or with your sounds. Pick it again to turn it off.
        </p>
      )}
    </div>
  );
}
