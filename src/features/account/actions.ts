'use server';

import { cookies } from 'next/headers';
import { type AccountAnswer, type AccountMode, check, explain, readCredentials } from './account';
import { connect, isSessionCookie } from './supabase';

async function openSession() {
  const store = await cookies();
  return connect({
    getAll: () => store.getAll(),
    setAll: (list) => {
      for (const { name, value, options } of list) store.set(name, value, options);
    },
  });
}

async function enter(mode: AccountMode, form: FormData): Promise<AccountAnswer> {
  const credentials = readCredentials(Object.fromEntries(form));
  const errors = check(credentials, mode);
  if (errors) return { entered: false, errors };

  const { auth } = await openSession();
  const { data, error } =
    mode === 'sign-up'
      ? await auth.signUp(credentials)
      : await auth.signInWithPassword(credentials);
  if (error) return explain(error, mode);
  // With email confirmation turned on, a new account has no session until the link is opened.
  if (!data.session) return explain({ code: 'email_not_confirmed' }, mode);
  return { entered: true };
}

export async function signIn(form: FormData) {
  return enter('sign-in', form);
}

export async function signUp(form: FormData) {
  return enter('sign-up', form);
}

/** Signs out of this browser only. */
export async function signOut() {
  const { auth } = await openSession();
  const { error } = await auth.signOut({ scope: 'local' });
  if (!error) return;
  // Supabase is out of reach: the browser still forgets the session.
  const store = await cookies();
  for (const { name } of store.getAll().filter(isSessionCookie)) store.delete(name);
}
