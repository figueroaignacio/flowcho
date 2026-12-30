import { type PlaylistId, PLAYLISTS, trackUrl } from '../workspace/playlists';

/** Plays a playlist from start to end and round again, into the node it is given. */
export type Player = {
  id: PlaylistId;
  gain: GainNode;
  play: () => void;
  pause: () => void;
  jump: (index: number) => void;
  stop: (seconds: number) => void;
};

type Events = {
  onTrack: () => void;
  onPlaying: () => void;
  /** The browser wants a click first. */
  onBlocked: () => void;
  /** No track of the playlist could be read. */
  onFail: () => void;
};

const places = new Map<PlaylistId, number>();

const listOf = (id: PlaylistId) => PLAYLISTS.find((entry) => entry.id === id)!;

/** The track a playlist is on. The first is picked at random, so each day opens differently. */
export function placeOf(id: PlaylistId) {
  const place = places.get(id) ?? Math.floor(Math.random() * listOf(id).tracks.length);
  places.set(id, place);
  return place;
}

export const setPlace = (id: PlaylistId, index: number) => void places.set(id, index);

export function createPlayer(id: PlaylistId, out: AudioNode, events: Events): Player {
  const list = listOf(id);
  const context = out.context as AudioContext;
  const element = new Audio();
  const gain = new GainNode(context, { gain: 0 });
  new MediaElementAudioSourceNode(context, { mediaElement: element }).connect(gain).connect(out);
  let misses = 0;

  const play = () =>
    void element.play().catch((error: DOMException) => {
      if (error.name === 'NotAllowedError') events.onBlocked();
    });
  const jump = (index: number) => {
    setPlace(id, index);
    element.src = trackUrl(list, index);
    play();
    events.onTrack();
  };
  const next = () => jump((placeOf(id) + 1) % list.tracks.length);

  element.src = trackUrl(list, placeOf(id));
  element.onplaying = () => {
    misses = 0;
    events.onPlaying();
  };
  element.onended = next;
  element.onerror = () => {
    misses += 1;
    if (misses < list.tracks.length) next();
    else events.onFail();
  };

  return {
    id,
    gain,
    play: () => {
      if (element.paused) play();
    },
    pause: () => element.pause(),
    jump,
    stop(seconds) {
      element.onended = element.onerror = element.onplaying = null;
      setTimeout(() => {
        element.pause();
        element.removeAttribute('src');
        gain.disconnect();
      }, seconds * 1000);
    },
  };
}
