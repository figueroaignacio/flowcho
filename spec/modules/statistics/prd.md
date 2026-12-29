---
title: Statistics
description: This week and the last 12, from the sessions of this browser
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
status: draft
---

# Statistics

Someone looks back. It serves [`PRC-03`](../../foundations/business-map/processes.md) and reads [`ENT-01`](../../foundations/domain/session.md), in [statistics-screen.tsx](../../../src/features/statistics/statistics-screen.tsx).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** scores, streaks and comparing people.

## Flows

### F1 · Look at the week

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | Know when and how much they focused |
| Preconditions | None |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Opens Statistics |
| 2 | System | Shows the week by hour, and the last 12 weeks |

Ends in success: they know how the week went.

#### Alternative 2a · There is no session yet

| Step | Role | Does |
|---|---|---|
| 2a1 | System | Says so, and offers to start one |

Ends in success: they know what will show up here.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-STA-01` | Put each session on the day and hour it was done | F1 | `FR-STA-01.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-STA-01.AC1` | Sessions on several days | The week is shown | Each one is on its day | [history.test.ts](../../../src/features/workspace/history.test.ts) |

## Actions

| Action |
|---|
| Run a session |
