---
title: ENT-01 · Session
description: What a session is in Flowcho
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# ENT-01 · Session

One stretch of work or rest, from start to end. Focus of a minute or more is kept in the log; a break never is
([session.ts](../../../src/features/workspace/session.ts)). In the account it is the table `public.sessions`
([migration](../../../supabase/migrations/20261229000636_sessions.sql)).

**Kind:** strong · **Key:** started_at, user_id

## Fields

| Field | Type | What it holds |
|---|---|---|
| user_id | person | Whose it is. Empty while it is nobody's |
| started_at | number | When it started, in ms. Also its identity |
| mode | [`ENT-02`](mode.md) | The mode it ran in |
| seconds | number | Time focused, without the pauses |
| pauses | number | How many times it stopped |
| sound | [`ENT-04`](mix.md)? | What was playing when it ended |

## States

| State | Means |
|---|---|
| running | Time counts |
| paused | Time waits |
| done | It ended, and is kept if it lasted a minute |

## Transitions

| From | To | When |
|---|---|---|
| running | paused | Run a session [the person pauses, or an open one had no sign of life for 3 minutes] |
| paused | running | Run a session [the person resumes] |
| running | done | Run a session [the person finishes, or the plan is met] |
| paused | done | Run a session [the person finishes] |
