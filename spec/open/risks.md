---
title: Risks
description: What may stop the project: risks, assumptions, dependencies and issues
owner: figueroaignacio
version: "1.0"
updated: "2026-11-26"
source: spec/open/README.md
---

| RSK | Kind | What | If it happens | Probability | Impact | Owner | Response | Status |
|---|---|---|---|---|---|---|---|---|
| `RSK-01` | risk | Emails are not confirmed ([Delivery Pipeline](../foundations/delivery-pipeline.md)) | Anyone signs up with an email that is not theirs | high, once live | high | figueroaignacio | Turn it on with a real mail server | open |
| `RSK-02` | risk | A lost password cannot be reset ([Security Policy](../foundations/security-policy.md)) | The person loses their account | high, once live | high | figueroaignacio | Build it before going live | open |
| `RSK-03` | risk | Supabase counts every sign-in as one address | A few wrong tries block everyone | medium, once live | medium | figueroaignacio | Forward the visitor's address | open |
| `RSK-04` | risk | Settings, modes and mixes live only in the browser ([`ENT-04`](../foundations/domain/mix.md)) | Clearing the browser loses them | medium | low | figueroaignacio | Said on `/start` | accepted |
