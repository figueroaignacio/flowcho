---
title: Sound
description: Eight sounds, a level each, and saved mixes
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
status: draft
---

# Sound

Someone sets what they want to hear. It serves [`PRC-02`](../../foundations/business-map/processes.md) with [`ENT-03`](../../foundations/domain/sound.md) and [`ENT-04`](../../foundations/domain/mix.md), in [sound-screen.tsx](../../../src/features/sound/sound-screen.tsx).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** playing music or a person's own files.

## Flows

### F1 · Mix sounds

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | Hear the room they need |
| Preconditions | None |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Picks a saved mix or moves a level |
| 2 | System | Eases to the new level |
| 3 | Visitor | Saves it with a name |
| 4 | System | Keeps the mix in this browser |

Ends in success: the mix plays and is in the list.

#### Exception 2a · The browser blocks sound until a click

| Step | Role | Does |
|---|---|---|
| 2a1 | System | Says so, and starts at the next click |

Returns to step 2.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-SND-01` | Keep every sound of a mix between 0 and 100 | F1 | `FR-SND-01.AC1` | draft |
| `FR-SND-02` | Save, replace and delete a mix | F1 | `FR-SND-02.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-SND-01.AC1` | A stored mix with a level of 400 | It is read | The level is 100 | [storage.test.ts](../../../src/features/workspace/storage.test.ts) |
| `FR-SND-02.AC1` | A changed mix | The person saves it with a name | It is in the list, and picked | No automated test |

## Actions

| Action |
|---|
| Mix sounds |
