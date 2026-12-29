---
title: Security Policy
description: How people get in, and what protects each row
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# Security Policy

## Authentication

| Access point | How one identifies | What one receives | How it is taken away |
|---|---|---|---|
| UI | Email and password, 8 characters or more | A session in cookies, renewed on each visit ([proxy.ts](../../src/proxy.ts)) | Signing out, on this browser only |

A lost password cannot be recovered yet (`RSK-02`). There is no second factor (`Q-05`).

## Tables

| Table | Protected by | Roles | Rule | Owner |
|---|---|---|---|---|
| sessions | Row level security ([migration](../../supabase/migrations/20261229000636_sessions.sql)) | Account holder | `auth.uid() = user_id` to see, add, change and erase | person (user_id) |

## Rules

### SEC-01 · The database checks whose each session is [#sec-01]

The server connects as the signed-in person, never with a key that skips the policies
([supabase.ts](../../src/features/account/supabase.ts)). It is the second barrier of
[`RULE-03`](rules/product.md#rule-03).

### SEC-02 · A request says which account it is for [#sec-02]

`/api/sessions` refuses with 409 when another tab signed in as someone else
([sessions.ts](../../src/features/account/sessions.ts)), so the sessions of [`ENT-01`](domain/session.md) never land in another account.
