---
title: Glossary
description: What each thing is called, and the names no longer used
owner: figueroaignacio
version: "1.2"
updated: "2026-12-29"
source: spec/foundations/glossary.md
---

Every name used in the product, with the one way to write it, in code and on screen. Definitions live
in the domain; this page only names ([`RULE-01`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-01)).

`Name` is the name in code, in English. Each locale of `locales` in `workspace.yaml` has a column,
headed by its code, with what a person reads on screen; one left empty shows the name
([`DEC-33`](https://github.com/openpedd/openpedd-framework/blob/main/spec/decisions/DEC-33-names-per-locale.md)).
Add a column when you add a locale, for example `es`.

| Name | Is | Defined in | en |
|---|---|---|---|
| Flowcho | The product | [Business Context](business/business-context.md) | Flowcho |
| Session | One stretch of work | [`ENT-01`](domain/session.md) | Session |
| Mode | A way of working | [`ENT-02`](domain/mode.md) | Mode |
| Sound | One of the eight | [`ENT-03`](domain/sound.md) | Sound |
| Mix | A level for each sound | [`ENT-04`](domain/mix.md) | Mix |
| Preset | A mix with a name | [`ENT-04`](domain/mix.md) | Saved mix |

## Names no longer used

| Old name | Now | Applies to |
|---|---|---|
| Momentum | Flowcho | Everything a person sees. It stays in the browser's storage keys, the session cookie and the local Supabase project, so nobody loses their sessions ([`DEC-03`](../decisions/DEC-03-old-storage-names-stay.md)) |
