---
title: Settings
description: Theme, sound, timer, notices and data
owner: figueroaignacio
version: "0.2"
updated: "2026-12-29"
status: draft
---

# Settings

Someone changes how the app behaves. It serves [`OBJ-01`](../../foundations/business/business-context.md#objectives), in [settings-screen.tsx](../../../src/features/settings/settings-screen.tsx).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** settings per device or per account.

## Flows

### F1 · Change a setting

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | The app behaves as they like |
| Preconditions | None |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Changes a setting |
| 2 | System | Applies it at once and keeps it in this browser |

Ends in success: it holds on the next visit.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-SET-01` | Keep each valid setting and the default for the rest | F1 | `FR-SET-01.AC1` | draft |
| `FR-SET-02` | Keep the sidebar open or closed, as it was left in this browser; closed the first time | F1 | `FR-SET-02.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-SET-01.AC1` | A stored theme that does not exist | It is read | The theme is dark and the others stay | [storage.test.ts](../../../src/features/workspace/storage.test.ts) |
| `FR-SET-02.AC1` | A sidebar left open | The app opens again | It is open; with nothing stored, or something else, it is closed | [storage.test.ts](../../../src/features/workspace/storage.test.ts) |

## Actions

| Action |
|---|
| Change a setting |
