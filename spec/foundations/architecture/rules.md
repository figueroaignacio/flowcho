---
title: Architecture Rules
description: How this project is built, and the rules each stage keeps
owner: figueroaignacio
version: "1.1"
updated: "2026-12-29"
source: spec/foundations/architecture/task-steps.md@1.0
---

Layers, conventions and patterns, why each exists, and what must not be touched
([`ENT-02`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/domain/foundation.md)).

| Convention | Why |
|---|---|
| Next.js is read from `node_modules/next/dist/docs/` before writing | This version differs from what an agent remembers ([AGENTS.md](../../../AGENTS.md)) |
| A piece of NachUI is used before a new one is written | One look, one behavior |
| Logic lives in plain `.ts` files with a `.test.ts` beside; screens only draw | It is tested without a browser |
| A new migration is added; one already applied is never edited | People's sessions are there |

## Additional Rules

What this project decided, and the stage that has to keep it, besides OpenPEDD's own steps
([`ARCH-38`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/task-steps.md#additional-rules)). Every stage reads its own first: `pedd rules <stage>`.

| Column | Holds |
|---|---|
| Rule | Its name; linked to `rules/<rule>.md` when a row does not explain it |
| Stage | One or more: `specify`, `architect`, `design`, `build-tests`, `build` (each task), `verify`, `publish`, `measure` |
| Applies to | `every`, `screen`, `write`, `action`, `data`, `service`, `job`, or a word of your own |
| Leaves | What can be seen to be met |
| Proved by | A test, a look; or a script alone, `pnpm rule:<rule>`, kept in `scripts/rules/` and named in `package.json`: `--prove` runs it |

| Rule | Stage | Applies to | Leaves | Proved by | Decided in |
|---|---|---|---|---|---|
| The code checks pass | build | every | No type, lint or test error, and a build | `pnpm check-types`, `pnpm lint`, `pnpm test`, `pnpm build` | [Delivery Pipeline](../delivery-pipeline.md) |

## Steps switched off

| Step | Why |
|---|---|
