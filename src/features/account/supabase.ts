import 'server-only';
import { type CookieMethodsServer, createServerClient } from '@supabase/ssr';

/** Its own name: every local Supabase on this computer shares the cookies of localhost. */
const SESSION = 'momentum-session';

/** Without this cookie nobody is signed in, and there is nothing to ask Supabase. */
export function isSessionCookie({ name }: { name: string }) {
  return name.startsWith(SESSION);
}

export function connect(cookies: CookieMethodsServer) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Accounts need SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in .env.local. See "Accounts" in README.md.',
    );
  }
  return createServerClient(url, key, {
    cookies,
    // Only the server reads the session, so scripts on the page never get to see it.
    cookieOptions: { name: SESSION, httpOnly: true, secure: url.startsWith('https:') },
  });
}
