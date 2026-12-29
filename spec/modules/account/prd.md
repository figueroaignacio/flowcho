---
title: Account
description: Keep the sessions with an email and a password, and see the year
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
status: draft
---

# Account

Someone wants their sessions on every device. It serves [`PRC-04`](../../foundations/business-map/processes.md) and [`PRC-03`](../../foundations/business-map/processes.md), keeps [`ENT-01`](../../foundations/domain/session.md), and is built in [account.ts](../../../src/features/account/account.ts).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** signing in with another provider, and keeping mixes, modes or settings in the account.

## Flows

### F1 · Create an account

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | Their sessions are kept |
| Preconditions | Signed out |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Writes an email and a password |
| 2 | System | Creates the account and opens the session |
| 3 | System | Sends the sessions of this browser |

Ends in success: the account has every session.

#### Exception 2a · The email already has an account

| Step | Role | Does |
|---|---|---|
| 2a1 | System | Says so, and offers to sign in |

Ends in failure: nothing is created.

#### Exception 3a · There is no network

| Step | Role | Does |
|---|---|---|
| 3a1 | System | Keeps them here and tries again each minute |

Returns to step 3.

### F2 · Look at the year

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | See their best hours and their months |
| Preconditions | Signed in |
| Primary actor | Account holder |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Account holder | Opens Account |
| 2 | System | Shows the year, the months and the best hours |

Ends in success: they know when they focus best.

### F3 · Sign out

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | Leave this computer |
| Preconditions | Signed in |
| Primary actor | Account holder |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Account holder | Signs out |
| 2 | System | Sends what is left, then removes their sessions from this browser |

Ends in success: nothing of theirs that the account has stays here.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-ACC-01` | Explain what is wrong with an email or a password | F1 | `FR-ACC-01.AC1` | draft |
| `FR-ACC-02` | Take the sessions of this browser along | F1 | `FR-ACC-02.AC1` | draft |
| `FR-ACC-03` | Show the year and the best hours | F2 | `FR-ACC-03.AC1` | draft |
| `FR-ACC-04` | Never remove a session the account does not have | F3 | `FR-ACC-04.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-ACC-01.AC1` | A password of 5 characters | They create the account | It says to use at least 8 | [account.test.ts](../../../src/features/account/account.test.ts) |
| `FR-ACC-02.AC1` | Sessions with no owner | Someone signs in | They become theirs | [ownership.test.ts](../../../src/features/workspace/ownership.test.ts) |
| `FR-ACC-03.AC1` | A year of sessions | They open Account | Each one is on its day | [year.test.ts](../../../src/features/account/year.test.ts) |
| `FR-ACC-04.AC1` | A session not sent yet | They sign out | It stays in this browser | [ownership.test.ts](../../../src/features/workspace/ownership.test.ts) |

## Actions

| Action |
|---|
| See kept sessions |
| Keep a session |
| Erase kept sessions |
