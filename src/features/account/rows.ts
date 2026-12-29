import type { ModeId } from '../workspace/data';
import { type LogEntry, type Playing, toPlaying } from '../workspace/session.ts';

/** A session as the database has it. Its owner is whoever asks. */
export interface SessionRow {
  started_at: number;
  mode: ModeId;
  seconds: number;
  pauses: number;
  sound: Playing | null;
}

const MODES: unknown[] = ['deep', 'creative', 'light'] satisfies ModeId[];
const LONGEST = 604_800;
const isWhole = (value: unknown, from: number, to: number): value is number =>
  Number.isSafeInteger(value) && (value as number) >= from && (value as number) <= to;

/** Keeps the entries that make sense, so a bad one does not hold back the rest. */
export function toRows(sent: unknown): SessionRow[] {
  if (!Array.isArray(sent)) return [];
  const rows = new Map<number, SessionRow>();
  for (const entry of sent as unknown[]) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { id, modeId, seconds, pauses, sound } = entry as Record<string, unknown>;
    if (!isWhole(id, 1, Number.MAX_SAFE_INTEGER) || !MODES.includes(modeId)) continue;
    if (!isWhole(seconds, 60, LONGEST) || !isWhole(pauses, 0, 100_000)) continue;
    const mode = modeId as ModeId;
    rows.set(id, { started_at: id, mode, seconds, pauses, sound: toPlaying(sound) ?? null });
  }
  return [...rows.values()];
}

export function toEntry({ started_at, mode, seconds, pauses, sound }: SessionRow): LogEntry {
  return { id: started_at, modeId: mode, seconds, pauses, ...(sound && { sound }) };
}
