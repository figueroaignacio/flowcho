---
title: Business Context
description: Why Flowcho exists, for whom, how far it goes and what limits it
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# Business Context

## Problem [#problem]

Tools for focus ask for attention themselves: accounts, feeds, streaks and busy screens. Someone who wants
to start a block of deep work needs a timer and a steady sound, and nothing else asking for them.

**Promise:** *Find your flow. Stay in it.* **Principle:** *Less stimulation. More intention. Better work.*
Both are on the landing ([hero.tsx](../../../src/features/landing/hero.tsx), [landing.tsx](../../../src/features/landing/landing.tsx)).

## Audience [#audience]

People who do long blocks of concentrated work at a computer. The interface is in English. Who they are more
precisely, and in how many languages, is `Q-01`.

## Stakeholders

| Who | Interest | Decides |
|---|---|---|
| figueroaignacio | Builds and owns the product | Yes |
| People who focus with it | A tool that stays out of the way | No |

## Objectives [#objectives]

None has a number yet: nothing is measured today and the product is not deployed. Their targets are `Q-02`.

| OBJ | Objective | Metric | Target | By | Measured by |
|---|---|---|---|---|---|
| `OBJ-01` | Starting a session takes no thought | `Q-02` | `Q-02` | `Q-02` | `Q-02` |
| `OBJ-02` | A session that starts is kept, whatever happens to the tab | `Q-02` | `Q-02` | `Q-02` | `Q-02` |
| `OBJ-03` | People find out when they focus best | `Q-02` | `Q-02` | `Q-02` | `Q-02` |

## Constraints

| Constraint | Kind | Comes from |
|---|---|---|
| Built with NachUI, which is a dependency and is not modified from here | technology | The brief |
| No control that looks as if it works and does nothing | other | The brief |
| The app works whole without an account | other | [`RULE-01`](../rules/product.md#rule-01) |

## Out of scope

| Left out | Goes to |
|---|---|
| Streaks, badges and rankings | Nowhere: they add stimulation |
| Sharing sessions with other people | Nowhere |
| Payments and plans | `Q-03` |
