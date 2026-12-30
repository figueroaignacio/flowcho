---
title: System Structure
description: The blocks Flowcho is made of, and how they connect
owner: figueroaignacio
version: "0.2"
updated: "2026-12-30"
---

# System Structure

## Blocks

| Block | Kind | Made with |
|---|---|---|
| Web app | One Next.js app: screens and one route | Next.js 16, React 19, Tailwind 4, NachUI ([package.json](../../../package.json)) |
| Browser store | State and log, in localStorage | [store.ts](../../../src/features/workspace/store.ts) |
| Sound engine | Web Audio, one worker per sound | [engine.ts](../../../src/features/sound/engine.ts) |
| Music | Opus files in `public/music`, streamed into the same engine | [player.ts](../../../src/features/sound/player.ts) |
| Pictures | three.js, on the landing and `/start` | [three/](../../../src/features/landing/three/index.ts) |
| Accounts and data | Supabase: Auth and Postgres | [config.jsonc](../../../supabase/config.jsonc) |

## Connections

| From | To | What for | How |
|---|---|---|---|
| Screens | Browser store | Everything a person does | Function calls |
| Browser store | `/api/sessions` | Keep and ask for sessions | `fetch`, with the account's id in `X-Account` ([keeper.ts](../../../src/features/account/keeper.ts)) |
| Web app, on the server | Supabase | Sign in, read, save and erase | supabase-js, as the signed-in person ([sessions.ts](../../../src/features/account/sessions.ts)) |

The browser never talks to Supabase directly.

## Folders

One folder per module in `src/features`. `workspace` is the shared core: data, session, store and shell.
`src/components` and `src/lib` are NachUI's copies.

**One circle to undo:** `workspace` imports `sound` ([runtime.ts](../../../src/features/workspace/runtime.ts))
while `sound` imports `workspace`. **One borrowed piece:** `account` takes the pictures of `/start` from inside
`landing` ([start-screen.tsx](../../../src/features/account/start-screen.tsx)). The proposal is in the
[roadmap](../../open/roadmap.md).

## Decisions

| # | Decision | Discarded, and why | Status | Date |
|---|---|---|---|---|
| 1 | Sounds are made in the browser; only music is files ([`DEC-05`](../../decisions/DEC-05-playlists-are-public-domain-recordings.md)) | Audio files: weight and licences | in use | 2026-12-29 |
| 2 | One app, no monorepo | `apps/` and `packages/`: one app has nobody to share with | open, `Q-06` | 2026-12-29 |
| 3 | SQL migrations, no ORM | Drizzle: there is one table | open, `Q-07` | 2026-12-29 |
