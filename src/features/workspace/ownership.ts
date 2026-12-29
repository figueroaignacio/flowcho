import type { LogEntry } from './session';

/**
 * Sessions are kept in this browser first. With an account they become the
 * account's: each one carries its owner, so 2 people on one computer never mix.
 */

/** What this browser may show. */
export const visible = (log: LogEntry[], account: string | null) =>
  account ? log.filter(({ owner }) => !owner || owner === account) : log;

/** What the account does not have yet. */
export const unsaved = (log: LogEntry[], account: string) =>
  log.filter((entry) => entry.owner === account && !entry.saved);

/** Someone signs in: sessions of nobody become theirs, and copies of anyone else's leave. */
export const claim = (log: LogEntry[], account: string) =>
  log
    .filter(({ owner, saved }) => !owner || owner === account || !saved)
    .map((entry) => (entry.owner ? entry : { ...entry, owner: account }));

/** The account has these now. */
export const confirm = (log: LogEntry[], account: string, ids: Set<number>) =>
  log.map((entry) =>
    entry.owner === account && ids.has(entry.id) ? { ...entry, saved: true as const } : entry,
  );

/** The account is right about what it has, and this browser about what it has not sent. */
export function receive(log: LogEntry[], account: string, kept: LogEntry[]) {
  const next = new Map(
    kept.map((entry) => [entry.id, { ...entry, owner: account, saved: true as const } as LogEntry]),
  );
  for (const entry of log) {
    if (entry.owner !== account || !entry.saved) next.set(entry.id, entry);
  }
  return [...next.values()].sort((a, b) => a.id - b.id);
}

/** Someone signs out: their sessions are in the account, so the copies here go. */
export const release = (log: LogEntry[], account: string) =>
  log.filter(({ owner, saved }) => owner !== account || !saved);
