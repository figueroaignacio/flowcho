export type AccountMode = 'sign-in' | 'sign-up';

export const MIN_PASSWORD = 8;
/** Supabase hashes with bcrypt, which reads 72 bytes and no more. */
const MAX_PASSWORD_BYTES = 72;

export interface Credentials {
  email: string;
  password: string;
}

export type AccountErrors = {
  email?: string;
  password?: string;
  /** Not about one field: the network, too many tries. */
  form?: string;
};

export type AccountAnswer =
  | { entered: true }
  | { entered: false; errors: AccountErrors; taken?: boolean };

export function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function readCredentials(data: Record<string, unknown>): Credentials {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  return { email: text(data.email).trim(), password: text(data.password) };
}

/** The same check in the form and on the server. Null when there is nothing to fix. */
export function check({ email, password }: Credentials, mode: AccountMode): AccountErrors | null {
  const errors: AccountErrors = {};
  if (!email) errors.email = 'Enter your email.';
  else if (!looksLikeEmail(email)) errors.email = 'Enter an email like ana@example.com';

  if (!password) {
    errors.password = mode === 'sign-up' ? 'Choose a password.' : 'Enter your password.';
  } else if (mode === 'sign-up' && password.length < MIN_PASSWORD) {
    errors.password = `That password is too short. Use at least ${MIN_PASSWORD} characters.`;
  } else if (mode === 'sign-up' && new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    errors.password = `That password is too long. Use up to ${MAX_PASSWORD_BYTES} characters.`;
  }
  return errors.email || errors.password ? errors : null;
}

/** What Supabase said, in words that help. */
export function explain(
  error: { code?: string; status?: number },
  mode: AccountMode,
): AccountAnswer & { entered: false } {
  const say = (errors: AccountErrors, taken?: boolean) => ({
    entered: false as const,
    errors,
    ...(taken && { taken }),
  });

  switch (error.code) {
    case 'invalid_credentials':
      return say({ password: 'That email and password do not match. Check both and try again.' });
    case 'user_already_exists':
    case 'email_exists':
      return say({ email: 'This email already has an account.' }, true);
    case 'email_address_invalid':
    case 'validation_failed':
      return say({ email: 'That email was not accepted. Check it for typos.' });
    case 'weak_password':
      return say({ password: 'That password is easy to guess. Choose another one.' });
    case 'email_not_confirmed':
      return say({ form: 'Confirm your email first. The link is in your inbox.' });
    case 'signup_disabled':
    case 'email_provider_disabled':
      return say({ form: 'New accounts are closed for now. You can use Momentum without one.' });
    case 'over_request_rate_limit':
      return say({ form: 'Too many tries. Wait 5 minutes and try again.' });
  }
  if (error.status === 429) {
    return say({ form: 'Too many tries. Wait 5 minutes and try again.' });
  }
  return say({
    form:
      mode === 'sign-up'
        ? "Couldn't create the account. Check your connection and try again."
        : "Couldn't sign you in. Check your connection and try again.",
  });
}
