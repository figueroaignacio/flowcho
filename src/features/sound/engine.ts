import { isAudible, type Mix, musicOf, SOUNDS, type SoundId } from '../workspace/data';
import type { PlaylistId } from '../workspace/playlists';
import { createPlayer, placeOf, type Player, setPlace } from './player';
import type { Loop } from './synth.worker';

/** What should be heard right now. The engine works out how to get there. */
export type Program = {
  playing: boolean;
  mix: Mix;
  volume: number;
  /** Seconds to come up when it starts from silence. */
  fadeIn: number;
  /** When the last minute ends, in ms, or null to hold the level. */
  fadeOutBy: number | null;
};

const FADE_OUT = 60;
const MAKEUP = 2;
/** The recordings are softer than the noises at the same level. */
const MUSIC_MAKEUP = 1.5;
/** Ears are not linear, so half a fader should sound like half. */
const gainOf = (percent: number) => (percent / 100) ** 1.6;

type Voice = { gain: GainNode; source: AudioBufferSourceNode };
type Output = {
  context: AudioContext;
  /** Fades. */
  bus: GainNode;
  /** The volume setting. */
  master: GainNode;
};

let output: Output | null = null;
let program: Program | null = null;
let resting: ReturnType<typeof setTimeout> | undefined;
let blocked = false;
/** The `fadeOutBy` the bus is following, or undefined while it is closed. */
let shaped: number | null | undefined;
let player: Player | null = null;
let musicFailed = false;
const voices = new Map<SoundId, Voice>();
const loops = new Map<SoundId, Promise<AudioBuffer | null>>();
const making = new Set<SoundId>();
const listeners = new Set<() => void>();

function tell() {
  for (const listener of listeners) listener();
}

function setBlocked(next: boolean) {
  if (next === blocked) return;
  blocked = next;
  tell();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
/** True while sound should be playing but the browser wants a click first. */
export const isBlocked = () => blocked;
/** True while a sound is being made, the first time it is used. */
export const isMaking = (id: SoundId) => making.has(id);

/** The track a playlist is on. */
export const getPlace = (id: PlaylistId) => placeOf(id);
/** True when no track of the playlist could be read. */
export const isMusicFailed = () => musicFailed;

/** Always eases from the value in use, so a change of mind never clicks. */
function glide(param: AudioParam, value: number, seconds: number, from: number) {
  param.cancelScheduledValues(from);
  param.setTargetAtTime(value, from, Math.max(0.01, seconds / 4));
}

/** One worker for each sound, so a long one does not hold up the rest. */
function load(id: SoundId) {
  const known = loops.get(id);
  if (known) return known;
  const loop = new Promise<AudioBuffer | null>((resolve) => {
    const worker = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' });
    const settle = (result: AudioBuffer | null) => {
      worker.terminate();
      making.delete(id);
      // Forget a failure, so the next change asks again.
      if (!result) loops.delete(id);
      tell();
      resolve(result);
    };
    worker.onerror = () => settle(null);
    worker.onmessage = ({ data }: MessageEvent<Loop>) => {
      const result = new AudioBuffer({
        length: data.channels[0]!.length,
        numberOfChannels: data.channels.length,
        sampleRate: data.rate,
      });
      data.channels.forEach((channel, index) => result.copyToChannel(channel, index));
      settle(result);
    };
    worker.postMessage(id);
  });
  loops.set(id, loop);
  making.add(id);
  tell();
  return loop;
}

/** Makes the sounds of a mix ahead of time, so the session starts with them. */
export function prepare(mix: Mix) {
  for (const { id } of SOUNDS) if (isAudible(mix[id])) void load(id);
}

/** Null until the page has been touched: browsers keep it silent before that. */
function open(): Output | null {
  if (output) return output;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  // Tells iPhones this is the point of the page, so the silent switch does not mute it.
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  const context = new AudioContext({ latencyHint: 'playback' });
  const limiter = new DynamicsCompressorNode(context, { threshold: -6, knee: 6, ratio: 12 });
  const master = new GainNode(context, { gain: 0 });
  const bus = new GainNode(context, { gain: 0 });
  bus.connect(master).connect(limiter).connect(context.destination);
  output = { context, bus, master };
  context.onstatechange = () => {
    if (context.state === 'running') setBlocked(false);
    else if (program?.playing) wait();
  };
  return output;
}

function retry() {
  window.removeEventListener('pointerup', retry);
  window.removeEventListener('keydown', retry);
  if (program?.playing) perform(program);
}

function wait() {
  setBlocked(true);
  window.addEventListener('pointerup', retry);
  window.addEventListener('keydown', retry);
}

async function wake({ context }: Output) {
  clearTimeout(resting);
  if (context.state === 'running') return;
  await context.resume().catch(() => undefined);
}

function rest(seconds: number) {
  clearTimeout(resting);
  resting = setTimeout(() => {
    for (const id of [...voices.keys()]) silence(id, 0);
    player?.pause();
    void output?.context.suspend();
  }, seconds * 1000);
}

function silence(id: SoundId, seconds: number) {
  const voice = voices.get(id);
  if (!voice || !output) return;
  voices.delete(id);
  const now = output.context.currentTime;
  glide(voice.gain.gain, 0, seconds, now);
  voice.source.stop(now + seconds);
  voice.source.onended = () => voice.gain.disconnect();
}

async function sing(id: SoundId) {
  const buffer = await load(id);
  // The mix may have moved on while this one was being made.
  if (!buffer || !output || !program?.playing) return;
  if (!isAudible(program.mix[id]) || voices.has(id)) return;
  const { context, bus } = output;
  const source = new AudioBufferSourceNode(context, { buffer, loop: true });
  const gain = new GainNode(context, { gain: 0 });
  source.connect(gain).connect(bus);
  source.start(0, Math.random() * buffer.duration);
  voices.set(id, { gain, source });
  glide(gain.gain, gainOf(program.mix[id].level), 0.8, context.currentTime);
}

function dropPlayer(seconds: number) {
  if (!player || !output) return;
  glide(player.gain.gain, 0, seconds, output.context.currentTime);
  player.stop(seconds);
  player = null;
}

function playMusic({ mix }: Program, { context, bus }: Output) {
  const playlist = musicOf(mix);
  if (player && player.id !== playlist?.id) dropPlayer(0.6);
  if (!playlist) return;
  const fresh = !player;
  player ??= createPlayer(playlist.id, bus, {
    onTrack: tell,
    onPlaying() {
      musicFailed = false;
      tell();
    },
    onBlocked: wait,
    onFail() {
      musicFailed = true;
      dropPlayer(0);
      tell();
    },
  });
  player.play();
  const level = gainOf(mix[playlist.id].level) * MUSIC_MAKEUP;
  glide(player.gain.gain, level, fresh ? 0.8 : 0.15, context.currentTime);
}

/** Goes to a track. It is heard at once if its playlist is playing. */
export function playTrack(id: PlaylistId, index: number) {
  if (player?.id === id && program?.playing) player.jump(index);
  else {
    setPlace(id, index);
    if (player?.id === id) dropPlayer(0);
    if (program?.playing) perform(program);
  }
  tell();
}

function shape(next: Program, { context, bus }: Output, fresh: boolean) {
  const now = context.currentTime;
  shaped = next.fadeOutBy;
  glide(bus.gain, 1, fresh ? next.fadeIn : 0.8, now);
  if (next.fadeOutBy === null) return;
  const left = (next.fadeOutBy - Date.now()) / 1000;
  const fade = Math.min(FADE_OUT, Math.max(1, left));
  // Set on the audio clock, which keeps time when the tab is in the background.
  bus.gain.setTargetAtTime(0, now + Math.max(1, left - fade), fade / 4);
}

export function perform(next: Program) {
  program = next;
  if (!next.playing) {
    setBlocked(false);
    if (!output || shaped === undefined) return;
    shaped = undefined;
    glide(output.bus.gain, 0, 1.2, output.context.currentTime);
    rest(1.5);
    return;
  }

  const out = open();
  if (!out) return wait();
  // The audio clock stops with the context, so a fade set before that is off by now.
  const stopped = out.context.state !== 'running';
  void wake(out);
  glide(out.master.gain, gainOf(next.volume) * MAKEUP, 0.15, out.context.currentTime);
  if (stopped || shaped !== next.fadeOutBy) shape(next, out, shaped === undefined);
  for (const { id } of SOUNDS) {
    const voice = voices.get(id);
    if (!isAudible(next.mix[id])) silence(id, 0.6);
    else if (voice) {
      glide(voice.gain.gain, gainOf(next.mix[id].level), 0.15, out.context.currentTime);
    } else void sing(id);
  }
  playMusic(next, out);
}

/** 2 soft notes, a fifth apart. Follows the volume setting. */
export async function chime(volume: number) {
  const out = open();
  if (!out) return;
  await wake(out);
  const { context } = out;
  if (context.state !== 'running') return;
  const level = new GainNode(context, { gain: gainOf(volume) * MAKEUP * 0.2 });
  level.connect(context.destination);
  [523.25, 783.99].forEach((frequency, index) => {
    const start = context.currentTime + 0.05 + index * 0.42;
    for (const [partial, loud, ring] of [
      [1, 1, 2.6],
      [2, 0.22, 1.4],
      [3.01, 0.07, 0.7],
    ] as const) {
      const note = new OscillatorNode(context, { frequency: frequency * partial });
      const shape = new GainNode(context, { gain: 0 });
      shape.gain.setValueAtTime(0, start);
      shape.gain.linearRampToValueAtTime(loud, start + 0.012);
      shape.gain.setTargetAtTime(0, start + 0.012, ring / 5);
      note.connect(shape).connect(level);
      note.start(start);
      note.stop(start + ring * 1.4);
    }
  });
  if (!program?.playing) rest(5);
}
