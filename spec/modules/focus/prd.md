---
title: Focus
description: The timer: start, pause and finish a session
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
status: draft
---

# Focus

A person about to work picks a mode and starts. It serves [`PRC-01`](../../foundations/business-map/processes.md) and runs one [`ENT-01`](../../foundations/domain/session.md), with the screens in [focus-screen.tsx](../../../src/features/focus/focus-screen.tsx).

| Success metric | baseline | target | review date |
|---|---|---|---|
| `Q-02` | not measured | `Q-02` | `Q-02` |

**Out of scope:** planning tasks, and running two sessions at once.

## Flows

### F1 · Run a session

| Field | Says |
|---|---|
| Scope and level | Flowcho · user goal |
| Goal | Work for a while with the time looked after |
| Preconditions | None |
| Primary actor | Visitor |
| Secondary actors | None |

| Step | Role | Does |
|---|---|---|
| 1 | Visitor | Picks a mode and starts |
| 2 | System | Starts the clock and the sound, and hides the interface if the mode says so |
| 3 | Visitor | Works |
| 4 | System | Ends the session at its time, stores it, and offers the break |

Ends in success: the session is in the log.

#### Alternative 3a · The person pauses

| Step | Role | Does |
|---|---|---|
| 3a1 | Visitor | Pauses, and resumes later |
| 3a2 | System | Counts only the time that was not paused |

Returns to step 3.

#### Alternative 3b · The computer slept during an open session

| Step | Role | Does |
|---|---|---|
| 3b1 | System | Pauses at the last sign of life, and offers to count the time away |

Returns to step 3.

#### Exception 3c · The person finishes before a minute

| Step | Role | Does |
|---|---|---|
| 3c1 | System | Ends it without storing it |

Ends in failure: nothing is stored.

## Functional requirements

| ID | Requirement | Flows | Criteria | Status |
|---|---|---|---|---|
| `FR-FOC-01` | Count only the time that was not paused | F1 | `FR-FOC-01.AC1` | draft |
| `FR-FOC-02` | End a timed session on time even if nobody was looking | F1 | `FR-FOC-02.AC1` | draft |
| `FR-FOC-03` | Stop an open session after 3 minutes with no sign of life | F1 | `FR-FOC-03.AC1` | draft |
| `FR-FOC-04` | Store focus of a minute or more, and no break | F1 | `FR-FOC-04.AC1` | draft |
| `FR-FOC-05` | Play the sound in one tab only | F1 | `FR-FOC-05.AC1` | draft |

## Acceptance criteria

| ID | Given | When | Then | Proved by |
|---|---|---|---|---|
| `FR-FOC-01.AC1` | A session paused at 10 minutes | It resumes 30 minutes later and runs 5 more | It shows 15 minutes | [session.test.ts](../../../src/features/workspace/session.test.ts) |
| `FR-FOC-02.AC1` | A 90 minute session | The page is opened 5 hours later | It is done, with 90 minutes | [session.test.ts](../../../src/features/workspace/session.test.ts) |
| `FR-FOC-03.AC1` | An open session | The computer sleeps for an hour | It is paused at the last moment seen | [session.test.ts](../../../src/features/workspace/session.test.ts) |
| `FR-FOC-04.AC1` | A session of 59 seconds | It ends | Nothing is stored | [session.test.ts](../../../src/features/workspace/session.test.ts) |
| `FR-FOC-05.AC1` | Two open tabs | A session starts in one | Only that one sounds and gives the notice | No automated test |

## Actions

| Action |
|---|
| Run a session |
