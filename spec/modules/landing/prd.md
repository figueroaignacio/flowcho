---
title: Landing
description: What Flowcho is, and how to start
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
status: draft
---

# Landing

Someone arrives for the first time. It serves [`OBJ-01`](../../foundations/business/business-context.md#objectives), in [landing.tsx](../../../src/features/landing/landing.tsx) and [start-screen.tsx](../../../src/features/account/start-screen.tsx).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** prices, testimonials and numbers nobody measured.

## Flows

### F1 · Choose how to start

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | Be in the app in two clicks |
| Preconditions | Signed out |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Opens Flowcho |
| 2 | System | Shows what changes with and without an account |
| 3 | Visitor | Picks one |

Ends in success: they are in the app, or creating an account.

#### Alternative 2a · They are already signed in

| Step | Role | Does |
|---|---|---|
| 2a1 | System | Goes straight to Focus |

Ends in success: they are in the app.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-LAN-01` | Offer to start without an account first | F1 | `FR-LAN-01.AC1` | draft |
| `FR-LAN-02` | Show flat pictures when there is no WebGL | F1 | `FR-LAN-02.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-LAN-01.AC1` | Someone signed out | They open `/start` | The main button is to use it without an account | No automated test |
| `FR-LAN-02.AC1` | A browser with no WebGL | The landing opens | A flat picture is there | No automated test |

## Actions

| Action |
|---|
| Run a session |
