import type { LogEntry } from '../workspace/session';
import { unsaved } from '../workspace/ownership';
import { getState, keeping, subscribe } from '../workspace/store';

/** Keeps this browser and the account in step: sends what is new, then asks for the rest. */

const ENDPOINT = '/api/sessions';
const BATCH = 500;
/** Coming back to the tab after this long asks again. */
const FRESH = 5 * 60_000;
const RETRY = 60_000;

let account: string | null = null;
let queue: Promise<unknown> = Promise.resolve();
let askedAt = 0;
let retry: ReturnType<typeof setTimeout> | undefined;
let tried = new Set<number>();
let listening = false;

async function ask(owner: string, init?: RequestInit) {
  const response = await fetch(ENDPOINT, {
    ...init,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Account': owner },
  });
  if (!response.ok) throw new Error(`Sessions answered ${response.status}`);
  return response;
}

async function send(owner: string) {
  const waiting = unsaved(getState().entries, owner);
  tried = new Set(waiting.map(({ id }) => id));
  for (let from = 0; from < waiting.length; from += BATCH) {
    const batch = waiting.slice(from, from + BATCH);
    const response = await ask(owner, { method: 'PUT', body: JSON.stringify(batch) });
    const ids = (await response.json()) as number[];
    if (account === owner) keeping.sent(owner, new Set(ids));
  }
}

async function run() {
  const owner = account;
  if (!owner) return;
  clearTimeout(retry);
  try {
    await send(owner);
    if (Date.now() - askedAt < FRESH && getState().keeping === 'kept') return;
    const kept = (await (await ask(owner)).json()) as LogEntry[];
    if (account !== owner) return;
    askedAt = Date.now();
    keeping.received(owner, kept);
  } catch {
    if (account !== owner) return;
    keeping.failed();
    retry = setTimeout(() => void keep(), RETRY);
  }
}

/** One at a time, in order. Never rejects. */
export function keep() {
  queue = queue.then(run);
  return queue;
}

function listen() {
  if (listening) return;
  listening = true;
  subscribe(() => {
    if (account && unsaved(getState().entries, account).some(({ id }) => !tried.has(id))) {
      void keep();
    }
  });
  window.addEventListener('online', () => void keep());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void keep();
  });
}

/** The page says who is signed in, or null for nobody. */
export function follow(next: string | null) {
  if (next === account) return;
  account = next;
  askedAt = 0;
  tried = new Set();
  clearTimeout(retry);
  if (!next) return keeping.signOut();
  keeping.signIn(next);
  listen();
  void keep();
}

/**
 * Before signing out, the last sessions get a moment to leave, and no more than that.
 * Answers whether the account has them all.
 */
export async function handOver(leave: () => Promise<void>) {
  const owner = account;
  await Promise.race([keep(), new Promise((done) => setTimeout(done, 4000))]);
  await leave();
  follow(null);
  if (!owner) return true;
  keeping.forget(owner);
  return unsaved(getState().entries, owner).length === 0;
}

export async function eraseKept() {
  if (account) await ask(account, { method: 'DELETE' });
}
