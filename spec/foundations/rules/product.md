---
title: Product Rules
description: What always holds in every module of Flowcho
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# Product Rules

## RULE-01 · The app works whole without an account [#rule-01]

Timer, sounds, modes, settings, this week and the last 12 weeks need no account. An account adds the year, the
best hours and the copy of the sessions. **Asking for an email before the first session is one more thing between a person and their work.**

## RULE-02 · The browser is written first [#rule-02]

A session is stored in the browser and sent to the account after
([keeper.ts](../../../src/features/account/keeper.ts)). **The timer cannot depend on the network.**

## RULE-03 · A session belongs to one person [#rule-03]

Each stored session carries its owner, so two people on one computer never mix
([ownership.ts](../../../src/features/workspace/ownership.ts)), and the database checks it again
([`SEC-01`](../security-policy.md#sec-01)). **When and how someone works is theirs.**

## RULE-04 · Nothing pretends to work [#rule-04]

A control does what it says. A value that is an example says so, as the week on the landing does.
**One fake control makes the rest suspect.**

## RULE-05 · A session is moments in time, never a count [#rule-05]

The clock is worked out from when each stretch started
([session.ts](../../../src/features/workspace/session.ts)). **A reload or a sleeping laptop cannot lose it.**
