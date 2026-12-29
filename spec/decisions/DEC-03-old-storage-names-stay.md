---
title: DEC-03 · The old storage names stay
description: The old storage names stay
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# DEC-03 · The old storage names stay

**Date:** 2026-12-29

The product is Flowcho. The keys in the browser, the session cookie and the local Supabase project keep `momentum` ([storage.ts](../../src/features/workspace/storage.ts)), and hold [`ENT-01`](../foundations/domain/session.md).

**Why:** renaming them would lose the sessions and the settings people already have.
