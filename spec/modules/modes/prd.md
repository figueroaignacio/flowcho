---
title: Modes
description: Three ways of working, each with its length, break and sound
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
status: draft
---

# Modes

Someone fits a mode to how they work. It serves [`PRC-05`](../../foundations/business-map/processes.md) with [`ENT-02`](../../foundations/domain/mode.md), in [modes-screen.tsx](../../../src/features/modes/modes-screen.tsx).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** creating a fourth mode.

## Flows

### F1 · Edit a mode

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | The mode starts the way they like |
| Preconditions | None |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Opens a mode and changes its length, break or sound |
| 2 | System | Keeps it in this browser |

Ends in success: the next session uses it.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-MOD-01` | Keep each valid change and ignore a broken one | F1 | `FR-MOD-01.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-MOD-01.AC1` | A stored mode with 45 minutes and a break of 900 | It is read | 45 minutes stay and the break is the default | [storage.test.ts](../../../src/features/workspace/storage.test.ts) |

## Actions

| Action |
|---|
| Edit a mode |
