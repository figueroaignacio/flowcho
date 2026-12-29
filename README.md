# Flowcho

A quiet timer and a sound mixer for deep work. Everything runs in the browser and works without an account.

## Start

```bash
pnpm install
pnpm dev
```

Then open http://localhost:3000.

## Accounts

Accounts are optional and use a local [Supabase](https://supabase.com/docs/guides/local-development) with email and password. It needs Docker.

1. `pnpm db:start` starts it. The first time it downloads the images, which takes a few minutes.
2. Copy `.env.example` to `.env.local` and paste the `PUBLISHABLE_KEY` it prints.
3. Restart `pnpm dev`.

| What                         | Where                  |
| ---------------------------- | ---------------------- |
| API                          | http://127.0.0.1:55321 |
| Studio, to see who signed up | http://127.0.0.1:55323 |
| Emails it would have sent    | http://127.0.0.1:55324 |

`pnpm db:stop` stops it and keeps the accounts. The ports start at 55320 so it can run next to other Supabase projects.

### What an account keeps

Sessions: when each one started, its mode, minutes, pauses and what was playing. Mixes, modes and settings stay in the browser.

- The browser is always written first, so the timer works offline. `src/features/account/keeper.ts` sends what is new and asks for the rest.
- Signing up or in takes the sessions of that browser along. Signing out sends what is left, then removes them from the browser.
- The table and its row level security are in `supabase/migrations`. Each person can only read and change their own rows.

After pulling new migrations, `pnpm db:migrate` applies them and keeps the data.

### Before going live

- Turn on `auth.email.enable_confirmations` in `supabase/config.jsonc`, with a real SMTP server. Without it anyone can sign up with an email that is not theirs. The forms already say what to do when an email needs confirming.
- Add a way to reset a password. There is none yet.
- Sign-ins come from the Next.js server, so Supabase counts them all as one address for its rate limit. Forward the visitor's address or raise `auth.rate_limit.sign_in_sign_ups`.

## Checks

```bash
pnpm check-types
pnpm lint
pnpm test
pnpm build
pnpm check   # links and sizes of the spec
```

## Spec

What Flowcho is, what it does and what was decided is in [`spec/`](spec/README.md), in the format of [OpenPEDD](https://github.com/openpedd/openpedd-framework). What is still open is in [`spec/open/questions.md`](spec/open/questions.md).
