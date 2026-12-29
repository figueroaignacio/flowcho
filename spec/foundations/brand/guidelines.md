---
title: Brand Guidelines
description: How a product's Brand Guidelines are written — what the brand is and how it is used anywhere, part by part, where each value lives and the tool that checks it
owner: figueroaignacio
version: "1.2"
updated: "2026-12-29"
source: spec/foundations/brand/guidelines.md@1.1
---

# Brand Guidelines

**The Brand Guidelines hold what the brand is and how it is used anywhere**: in the product, on the
site, in an email, on a slide or on paper ([`ENT-02`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/domain/foundation.md)). How screens are made
of it is the [Brand System](README.md); how the product speaks, `Voice & Tone`. **The brand starts
from the product**: its promise and traits come from the `Business`, never invented beside it
([`DEC-45`](https://github.com/openpedd/openpedd-framework/blob/main/spec/decisions/DEC-45-brand-identity.md)). Written by `/brand`
([the brand](https://github.com/openpedd/openpedd-framework/blob/main/spec/modules/design/brand.md)).

## Promise

*Find your flow. Stay in it.* For people who do long blocks of concentrated work, a timer and a sound mixer that
ask for nothing else ([Business Context](../business/business-context.md#problem)).

## Traits

Proposed from the Business Context and from what the screens do; not confirmed yet.

| Trait | Means | Does not mean | On screen | In words | In behavior |
|---|---|---|---|---|---|
| Quiet | One thing at a time | Empty, vague | Neutrals, one action per screen | Short sentences, no exclamation marks | The interface leaves while you work |
| Steady | It is there, whatever happens | Rigid | Even spacing, tabular numbers | Says what happened and what to do | A session survives a reload and a lost network |
| Honest | It shows what there is | Blunt | Examples are labelled | No promise it cannot keep | No control that does nothing |

## Not this

Streaks and badges; gradients and glow; the wellness look (lotus, moon, sunrise); a stopwatch or a brain as a logo.

## Logo

One thread that starts restless and ends still. It serves *Quiet* ([`DEC-04`](../../decisions/DEC-04-the-logo-is-settle.md)).

| Version | Use | File |
|---|---|---|
| Mark | From 20 px | [mark.svg](../../../brand/logo/mark.svg); in the app, [mark.tsx](../../../src/features/workspace/mark.tsx) |
| Small cut, one curve less | Under 20 px | [mark-small.svg](../../../brand/logo/mark-small.svg) |

| Rule | Value |
|---|---|
| Color | One: ink `#171717` on light, paper `#f0ece4` on dark |
| Clear space | A quarter of its width on each side |
| With the name | On its left; the name in Hanken Grotesk, semibold |
| Never | Stretched, rotated, mirrored, in two colors, with a gradient or a glow |

## Digital identity

| Piece | File |
|---|---|
| Tab | [icon.svg](../../../src/app/icon.svg), which follows light and dark, and [favicon.ico](../../../src/app/favicon.ico) |
| Phone | [apple-icon.png](../../../src/app/apple-icon.png) and [manifest.ts](../../../src/app/manifest.ts) |
| Share image | [opengraph-image.png](../../../src/app/opengraph-image.png) |

## Still to do

A person searches the name and the mark in the registers. Neither was done yet.

## What they declare

| Part | Declares | Lives in | Checked by |
|---|---|---|---|
| **Promise and traits** | The promise in one sentence; three to five traits, each with what it means and does not, and the visual, content and interaction decision it leads to; the tone on NN/g's four dimensions, handed to `Voice & Tone`; anti-references. Each cites the `Business` it comes from | This folder | `brand-judge` |
| **Name** | Its spelling, how it is used in a sentence, what may not be built from it; the registers searched and what was found | This folder; the `Glossary` | `scan-brand`: the name's other spellings |
| **Logo** | Its idea in one sentence and the trait it serves; its versions (primary, symbol, wordmark; for light, dark, one color; a cut for 16 px when the mark needs one), the unit its clear space is measured in, its minimum size in px and mm, the backgrounds each version may sit on, its misuse | `packages/brand/logo/`, `logo.json` | `brand-check`: a vector master (no live text, image or filter), files, contrast on each background, minimum size; `logo-sheet`: 16 px, one color, reversed, beside the competitors, looked at |
| **Color** | The brand palette, each color with its role and how much of a surface it takes; the exact values, and CMYK or Pantone when the product prints; **for each brand color, the UI step that holds it, and the ratio when it fails as a UI color** | `packages/brand/tokens/` | `brand-check`: each brand color is a step of a UI ramp; `token-contrast` |
| **Type** | The brand's and the interface's families, their roles (display, text, mono), each one's license, source and whether it is self-hosted | `packages/brand/fonts.json` | `brand-check`: every font file listed, its license read from the file |
| **Imagery** | Photography, illustration, icon style, graphic devices: what each shows, how it is made, examples and counter-examples | This folder, examples in `packages/brand/examples/` | `brand-judge` |
| **Motion character** | How the brand moves, within [`RULE-35`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/interface.md#rule-35); what may be more expressive outside the product | This folder | `scan-styles` |
| **Digital identity** | Favicons, app icons and the manifest, `theme-color`, the share image template, the logo in email (and in dark mode) | `packages/brand/icons/`, the share image's code | `brand-check`: sizes, opacity, the maskable apart; `scan-brand`: every page's head |
| **Applications** | The rules of each place the brand appears: the site, emails, documents, slides, social posts, print | This folder; the pieces in their own tool (the marketing rule) | `brand-judge` |
| **Partners** | How others use the brand: lockups, prominence, the press kit | This folder, its page | — |
| **Governance** | Who holds it, how an exception is asked, what changed | Frontmatter, `packages/brand`'s changelog | Review |

A part that does not apply is `n/a`, with why.

## How they are written

| Rule | Why |
|---|---|
| Each visual decision names the trait it serves | A choice nobody can trace back is taste, and drifts |
| Values live in `packages/brand` and are linked; `packages/ui`'s tokens reference the brand's | Two copies of a value drift ([`RULE-01`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-01)) |
| `DESIGN.md`, in Google's format, is written from the tokens for the tools that read it; `brand-check` fails when it differs | One source, several readers ([`MKT-34`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/market/brand-tools.md)) |
| The manual a person reads is a page built from `packages/brand`, with its downloads | A PDF copy of the values goes stale the day after |
| An agent never declares a name clear to register nor a font licensed: it lists what it found, and a person decides | Both are legal acts |
| Budget: 2,000 tokens per file; a file per part beyond it | [`RULE-04`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/writing.md#rule-04) |

## `logo.json` [#logo-json]

No format surveyed says how a logo is used, so OpenPEDD keeps its own:

```json
{ "unit": "the height of the symbol", "clearSpace": 1, "minimum": { "px": 24, "mm": 8 },
  "versions": [
    { "name": "primary", "file": "logo/primary.svg", "on": ["{color.brand.paper}", "#ffffff"] },
    { "name": "primary-dark", "file": "logo/primary-dark.svg", "on": ["{color.brand.ink}"] }],
  "misuse": ["stretched", "recolored", "on a photograph without its plate", "rotated"] }
```

`on` takes a reference to a brand token or a color. A version passes when its strongest color reaches
3:1 on each background it is allowed on; a color under 1.5:1 is reported, since it disappears.
