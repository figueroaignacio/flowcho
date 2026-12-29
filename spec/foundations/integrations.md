---
title: Integrations
description: Who Flowcho connects with, and what is exchanged
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# Integrations

| INT | Provider | Used for | Used by |
|---|---|---|---|
| `INT-01` | Supabase, local | Accounts and sessions of [`ENT-01`](domain/session.md) | . |

| Field | Says |
|---|---|
| Credential | A local publishable key, in `.env.local`. No hosted project yet (`Q-08`) |
| Module | [`account`](../modules/account/prd.md) |
| Personal data | Email, a hashed password, and when, how long and with what sound a person focused |
| If it fails | The app goes on; what is not sent is tried again each minute |
| If it repeats | The start of a session is its identity: sending it twice changes nothing |
