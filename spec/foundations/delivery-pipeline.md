---
title: Delivery Pipeline
description: Where Flowcho runs, and how a change gets there
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# Delivery Pipeline

| Environment | What for | Data |
|---|---|---|
| Local | Everything, today | Made up |
| Production | Not deployed. Where is `Q-08` | — |

A change reaches `main` after `tsc`, ESLint, the tests and the build pass
([code.yml](../../.github/workflows/code.yml)) and the spec passes its own checks
([pedd.yml](../../.github/workflows/pedd.yml)).

## Before real data

| Has to be true | Today |
|---|---|
| Emails are confirmed, with a real mail server | Off ([config.jsonc](../../supabase/config.jsonc)) |
| A lost password can be reset | Not built |
| Sign-in limits count each visitor, not the server | Not done |
| A copy of the database, and a restore tried | Not done |
| One person is told when it fails | Not decided |
