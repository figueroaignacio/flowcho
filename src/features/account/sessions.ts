import 'server-only';
import { cookies } from 'next/headers';
import { type SessionRow, toEntry, toRows } from './rows';
import { connect, isSessionCookie } from './supabase';

/** What the API returns at most, set in supabase/config.jsonc. */
const PAGE = 1000;
const MOST = 1000;
const TABLE = 'sessions';

const answer = (status: number) => new Response(null, { status });

/** The database only shows people their own rows, so nothing here filters by account. */
async function open(request: Request) {
  const store = await cookies();
  if (!store.getAll().some(isSessionCookie)) return answer(401);
  const supabase = connect({ getAll: () => store.getAll(), setAll: () => {} });
  const { data } = await supabase.auth.getClaims();
  if (!data) return answer(401);
  // Someone else signed in from another tab: what this one sends is not theirs.
  if (request.headers.get('x-account') !== data.claims.sub) return answer(409);
  return supabase;
}

export async function readSessions(request: Request) {
  const supabase = await open(request);
  if (supabase instanceof Response) return supabase;
  const rows: SessionRow[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from(TABLE)
      .select('started_at, mode, seconds, pauses, sound')
      .order('started_at')
      .range(rows.length, rows.length + PAGE - 1)
      .overrideTypes<SessionRow[], { merge: false }>();
    if (error) return answer(502);
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  return Response.json(rows.map(toEntry), { headers: { 'Cache-Control': 'no-store' } });
}

/** Answers with the ids it saved. Sending the same session again changes nothing. */
export async function saveSessions(request: Request) {
  const supabase = await open(request);
  if (supabase instanceof Response) return supabase;
  const sent: unknown = await request.json().catch(() => null);
  if (!Array.isArray(sent) || sent.length > MOST) return answer(400);
  const rows = toRows(sent);
  if (rows.length > 0) {
    const { error } = await supabase.from(TABLE).upsert(rows, { onConflict: 'user_id,started_at' });
    if (error) return answer(502);
  }
  return Response.json(rows.map((row) => row.started_at));
}

export async function eraseSessions(request: Request) {
  const supabase = await open(request);
  if (supabase instanceof Response) return supabase;
  // The API refuses to delete without a filter. This one matches every row they have.
  const { error } = await supabase.from(TABLE).delete().gt('started_at', 0);
  return answer(error ? 502 : 204);
}
