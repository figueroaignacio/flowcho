import {
  AudioWaveform,
  AudioLines,
  Activity,
  CloudRain,
  Coffee,
  type LucideIcon,
  Trees,
  Waves,
  Wind,
} from 'lucide-react';
import { type PlaylistId, PLAYLISTS } from './playlists.ts';

export type SoundId = 'brown' | 'white' | 'pink' | 'rain' | 'forest' | 'ocean' | 'wind' | 'cafe';
export type Layer = { level: number; muted: boolean };
/** A playlist is one more layer. Only one is heard at a time. */
export type LayerId = SoundId | PlaylistId;
export type Mix = Record<LayerId, Layer>;
export type Preset = { id: string; name: string; mix: Mix };

export const SOUNDS: { id: SoundId; name: string; short: string; icon: LucideIcon }[] = [
  { id: 'brown', name: 'Brown noise', short: 'Brown', icon: AudioWaveform },
  { id: 'white', name: 'White noise', short: 'White', icon: AudioLines },
  { id: 'pink', name: 'Pink noise', short: 'Pink', icon: Activity },
  { id: 'rain', name: 'Rain', short: 'Rain', icon: CloudRain },
  { id: 'forest', name: 'Forest', short: 'Forest', icon: Trees },
  { id: 'ocean', name: 'Ocean', short: 'Ocean', icon: Waves },
  { id: 'wind', name: 'Wind', short: 'Wind', icon: Wind },
  { id: 'cafe', name: 'Café', short: 'Café', icon: Coffee },
];

const LAYERS: { id: LayerId; name: string }[] = [...SOUNDS, ...PLAYLISTS];

export function createMix(levels: Partial<Record<LayerId, number>> = {}): Mix {
  return Object.fromEntries(
    LAYERS.map(({ id }) => [id, { level: levels[id] ?? 0, muted: false }]),
  ) as Mix;
}

export const PRESETS: Preset[] = [
  { id: 'rain-room', name: 'Rain room', mix: createMix({ brown: 40, rain: 65, wind: 20 }) },
  { id: 'deep-hum', name: 'Deep hum', mix: createMix({ brown: 70, pink: 30 }) },
  { id: 'corner-cafe', name: 'Corner café', mix: createMix({ brown: 20, rain: 25, cafe: 60 }) },
];

const sameLayers = (layers: { id: LayerId }[], a: Mix, b: Mix) =>
  layers.every(({ id }) => a[id].level === b[id].level && a[id].muted === b[id].muted);
export const sameMix = (a: Mix, b: Mix) => sameLayers(LAYERS, a, b);

export const isAudible = ({ level, muted }: Layer) => level > 0 && !muted;
export const audibleCount = (mix: Mix) => LAYERS.filter(({ id }) => isAudible(mix[id])).length;
export const musicOf = (mix: Mix) => PLAYLISTS.find(({ id }) => isAudible(mix[id])) ?? null;

/** Turns one playlist on, at the level of the one before it, or all of them off. */
export function withPlaylist(mix: Mix, id: PlaylistId | null): Mix {
  const before = musicOf(mix);
  const level = before ? mix[before.id].level : 60;
  const music = PLAYLISTS.map((entry) => [
    entry.id,
    { level: entry.id === id ? level : 0, muted: false },
  ]);
  return { ...mix, ...Object.fromEntries(music) };
}

/** "Brown noise, rain, classical" */
export function describeMix(mix: Mix) {
  const names = LAYERS.filter(({ id }) => isAudible(mix[id])).map(({ name }, index) =>
    index === 0 ? name : name.toLowerCase(),
  );
  return names.join(', ') || 'No sound';
}

/** What to call the mix in use, and what sets it apart: "Deep hum" and "Classical". */
export function nameMix(mix: Mix, preset: Preset | null): { name: string; note: string | null } {
  const music = musicOf(mix)?.name ?? null;
  if (preset) {
    if (sameMix(preset.mix, mix)) return { name: preset.name, note: null };
    const onlyMusic = sameLayers(SOUNDS, preset.mix, mix) && !musicOf(preset.mix);
    return { name: preset.name, note: (onlyMusic && music) || 'edited' };
  }
  if (SOUNDS.some(({ id }) => isAudible(mix[id]))) return { name: 'Unsaved mix', note: music };
  return { name: music ?? 'No mix', note: null };
}

export type ModeId = 'deep' | 'creative' | 'light';
export type Mode = {
  id: ModeId;
  name: string;
  summary: string;
  description: string;
  open: boolean;
  minutes: number;
  breakMinutes: number;
  presetId: string;
  hideInterface: boolean;
  fadeOut: boolean;
  autoBreak: boolean;
};

export const MODES: Mode[] = [
  {
    id: 'deep',
    name: 'Deep work',
    summary: 'One hard thing, nothing else on screen.',
    description: 'For the work that needs all of you. Low sound, one long block, no interface.',
    open: false,
    minutes: 90,
    breakMinutes: 15,
    presetId: 'deep-hum',
    hideInterface: true,
    fadeOut: true,
    autoBreak: false,
  },
  {
    id: 'creative',
    name: 'Creative',
    summary: 'Room for a tangent. Stops when you do.',
    description: 'For sketching, writing and thinking out loud. The timer counts up and waits.',
    open: true,
    minutes: 60,
    breakMinutes: 10,
    presetId: 'rain-room',
    hideInterface: true,
    fadeOut: true,
    autoBreak: false,
  },
  {
    id: 'light',
    name: 'Light work',
    summary: 'Email, admin and small tasks.',
    description: 'For the things that only need a little of you. Short blocks with company.',
    open: false,
    minutes: 25,
    breakMinutes: 5,
    presetId: 'corner-cafe',
    hideInterface: false,
    fadeOut: false,
    autoBreak: true,
  },
];

export type Block = { start: number; minutes: number; mode: ModeId };
export type Day = { label: string; name: string; sessions: Block[]; ahead?: boolean };

/** An example week, for the landing and for people with no sessions yet. */
export const WEEK: Day[] = [
  {
    label: 'Mon',
    name: 'Monday',
    sessions: [
      { start: 9.2, minutes: 90, mode: 'deep' },
      { start: 14, minutes: 52, mode: 'creative' },
    ],
  },
  {
    label: 'Tue',
    name: 'Tuesday',
    sessions: [
      { start: 8.75, minutes: 90, mode: 'deep' },
      { start: 11, minutes: 80, mode: 'creative' },
      { start: 14.5, minutes: 50, mode: 'deep' },
      { start: 16.5, minutes: 25, mode: 'light' },
    ],
  },
  { label: 'Wed', name: 'Wednesday', sessions: [{ start: 9.5, minutes: 46, mode: 'deep' }] },
  {
    label: 'Thu',
    name: 'Thursday',
    sessions: [
      { start: 8.5, minutes: 85, mode: 'deep' },
      { start: 11.25, minutes: 50, mode: 'creative' },
    ],
  },
  { label: 'Fri', name: 'Friday', sessions: [], ahead: true },
  { label: 'Sat', name: 'Saturday', sessions: [], ahead: true },
  { label: 'Sun', name: 'Sunday', sessions: [], ahead: true },
];

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
export const dayMinutes = (day: Day) => sum(day.sessions.map((session) => session.minutes));
export const WEEK_MINUTES = sum(WEEK.map(dayMinutes));

export const LAST_WEEK_SAME_POINT = 518;

export const WEEKS: { minutes: number; days: number }[] = [
  { minutes: 312, days: 3 },
  { minutes: 505, days: 4 },
  { minutes: 640, days: 5 },
  { minutes: 598, days: 5 },
  { minutes: 215, days: 2 },
  { minutes: 702, days: 6 },
  { minutes: 688, days: 5 },
  { minutes: 730, days: 5 },
  { minutes: 455, days: 4 },
  { minutes: 764, days: 6 },
  { minutes: 716, days: 5 },
  { minutes: WEEK_MINUTES, days: WEEK.filter((day) => day.sessions.length > 0).length },
];

export function formatMinutes(total: number) {
  const minutes = Math.round(total);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h\u00a0${rest}m`;
}

export function formatClock(seconds: number) {
  const whole = Math.max(0, Math.round(seconds));
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(Math.floor(whole / 60))}:${two(whole % 60)}`;
}

export function formatHour(hour: number) {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60) % 24}:${String(minutes % 60).padStart(2, '0')}`;
}
