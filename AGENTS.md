<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- pedd -->
## OpenPEDD

This project's spec lives in `spec/`, written in [OpenPEDD](https://github.com/openpedd/openpedd-framework)'s
format. Read this before writing anything. It does not repeat the rules: it points to where each one
lives. How the spec is laid out is in [spec/README.md](spec/README.md).

### Before a stage

Run `pedd rules <stage>` (`specify`, `architect`, `design`, `build-tests`, `build`, `verify`, `publish`, `measure`): what this project
decided that stage must keep, from [Architecture Rules](spec/foundations/architecture/rules.md). It wins over the usual way. For a development,
`pedd rules <stage> DEV-nnn` writes it down, and it is settled before the next stage.

### Before writing

1. **Search the whole spec first.** If the thing already exists, reference it by ID; never define it twice ([`RULE-01`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-01)).
2. **Find where it goes**, top to bottom, and stop at the first match. Every kind of artifact, and how each is written, is in [Artifacts](spec/foundations/artifacts.md); the 19 items a product is defined with, in [the map of a definition](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/definition-map.md):

| If it is… | It goes in | ID |
|---|---|---|
| A contradiction with something already written | Stop and resolve it now. Never park it | `DEC-nn` if it closes a `Q` |
| What a concept *is*, used by two or more modules | `spec/foundations/domain/` | `ENT-nn` |
| A rule for every module or every document | `spec/foundations/rules/` | `RULE-nn` |
| How the product is built | `spec/foundations/architecture/` | `ARCH-nn` |
| What we decided about the product as a business: problem, audience, pricing, north star | `spec/foundations/business/` | `BIZ-nn` |
| What we measured outside: competitors, tools, studies, with a survey date | `spec/foundations/market/` | `MKT-nn` |
| What a module does | `spec/modules/<module>/prd.md` | `FR-<MOD>-nn` · `NFR-<MOD>-nn` |
| Something not decided yet | `spec/open/questions.md` | `Q-nn` |
| A loose idea | `spec/open/ideas.md` | — |
| A name, or a name no longer used | `spec/foundations/glossary.md` | — |

### The rules that are never negotiated

| Rule | Where |
|---|---|
| One thing, one place | [`RULE-01`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-01) |
| The body states what governs; history lives apart | [`RULE-02`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-02) |
| IDs are never recycled | [`RULE-03`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-03) |
| Token budgets per document | [`RULE-04`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-04) |
| Names in English, with the shape the code uses | [`RULE-05`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-05) |
| Structure goes in tables; a reason is said once | [`RULE-06`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-06) |
| Say what it does; negatives only in `Out of scope` and security | [`RULE-07`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-07) |
| A `Q` closes only with a new `DEC` | [`RULE-08`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-08) |
| A contradiction is resolved on the spot | [`RULE-09`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-09) |
| The spec changes only where a person sees each edit: listed in the PR's `Spec` section | [`RULE-10`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/cycle.md#rule-10) |
| **To a person, say what an item says, not its ID**: the ID only in parentheses | [`RULE-20`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/cycle.md#rule-20) |
| A claim about the current system cites the code that proves it | [`RULE-21`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/cycle.md#rule-21) |
| A check that did not run is reported as not run | [`RULE-22`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/cycle.md#rule-22) |
| Nothing stands alone: every item linked by ID to what it governs | [`RULE-27`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-27) |

### Language

Prose is in the language set in `workspace.yaml` (`language`); every name is in English
([`RULE-05`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-05)). Every text the product shows a person is an i18n key, with English as the
base locale ([`DEC-21`](https://github.com/openpedd/openpedd-framework/blob/main/spec/decisions/DEC-21-i18n-from-day-one.md)).

### Frontmatter

Every document starts with:

```yaml
---
title: <name>
description: <one line>
owner: <owner>
version: "1.2"
updated: "2026-12-29"
status: draft                 # spec/modules/ only; the states are in ENT-03
---
```

### History

A document's `version` goes up with each change to it; its history is git
([`DEC-49`](https://github.com/openpedd/openpedd-framework/blob/main/spec/decisions/DEC-49-lean-records.md)). The commit says what
changed; the why lives in the document.

### The monorepo

pnpm and Turborepo, always ([`ARCH-03`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/workspace.md#tooling)):
every package runs the same tasks (`dev`, `build`, `lint`, `check-types`, `test`) and the root runs
them through `turbo run`; a package is `@<project>/<folder>`, imported by its subpath `exports`,
never by a path into it; `ui` and `i18n` are read from their source, with no build; every `tsconfig`
and ESLint config extends the shared ones in `packages/`; a dependency two packages use takes its
version from the catalog (`catalog:`), a workspace one is `workspace:*`. Add a dependency where it is
used: `pnpm add <dep> --filter @<project>/<package>`.

### Checks

```bash
pnpm check             # every check: links, token budgets, the workspace's conventions
pnpm check:links       # relative links to a missing file or anchor
pnpm check:size        # token budget per document (RULE-04)
pnpm check:workspace   # the monorepo's conventions, each problem with its fix
pnpm lint && pnpm check-types && pnpm test   # the code, through turbo
pedd view              # every view of the spec as a map, once the CLI is installed
```

Run them before committing. `check:size` only warns: a budget is a guide, never a gate (DEC-49).
<!-- /pedd -->
