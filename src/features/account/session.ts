import 'server-only';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { connect, isSessionCookie } from './supabase';

export type Account =
  | { status: 'signed-in'; id: string; email: string }
  | { status: 'signed-out' }
  /** There is a session, but Supabase could not be asked about it. */
  | { status: 'unknown' };

/** Who is signed in. Reads cookies, so call it under Suspense. */
export async function getAccount(): Promise<Account> {
  const store = await cookies();
  if (!store.getAll().some(isSessionCookie)) return { status: 'signed-out' };
  // A session is only good until some minute, so it is never worked out ahead of the visit.
  await io();
  // The proxy already renewed the session and wrote its cookies. Pages can only read them.
  const supabase = connect({ getAll: () => store.getAll(), setAll: () => {} });
  const { data, error } = await supabase.auth.getClaims();
  if (data?.claims.email) {
    return { status: 'signed-in', id: data.claims.sub, email: data.claims.email };
  }
  return { status: isAuthRetryableFetchError(error) ? 'unknown' : 'signed-out' };
}
