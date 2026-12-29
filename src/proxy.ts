import { type NextRequest, NextResponse } from 'next/server';
import { connect, isSessionCookie } from '@/features/account/supabase';

const DOORS = ['/sign-in', '/sign-up', '/start'];

/** Keeps the session fresh. Pages cannot write cookies, so it happens before them. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!request.cookies.getAll().some(isSessionCookie)) return response;

  const supabase = connect({
    getAll: () => request.cookies.getAll(),
    setAll: (list, headers) => {
      for (const { name, value } of list) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of list) response.cookies.set(name, value, options);
      for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    },
  });
  const { data } = await supabase.auth.getClaims();

  if (data && request.method === 'GET' && DOORS.includes(request.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL('/focus', request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  // Everything but Next's own files and anything with an extension.
  matcher: ['/((?!_next/static|_next/image|.*\\.\\w+$).*)'],
};
