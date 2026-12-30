---
title: Roles and Permissions
description: Who uses Flowcho, and what each one may do
owner: figueroaignacio
version: "0.2"
updated: "2026-12-30"
---

# Roles and Permissions

## Roles

| Role | Answers for | Held in |
|---|---|---|
| Visitor | Their own time, in this browser | everywhere |
| Account holder | Their own sessions, on every device | everywhere |

## Permissions

*Own* is the sessions they did. Everything a visitor does stays in their browser
([store.ts](../../src/features/workspace/store.ts)).

| Action | Visitor | Account holder | Acts on |
|---|---|---|---|
| Run a session | yes | yes | — |
| Mix sounds | yes | yes | — |
| Play a playlist | yes | yes | — |
| Edit a mode | yes | yes | — |
| Change a setting | yes | yes | — |
| See kept sessions | no | own | sessions |
| Keep a session | no | own | sessions |
| Erase kept sessions | no | own | sessions |

Erasing is delicate. It asks to confirm, and it does not ask for the password again (`Q-05`).
