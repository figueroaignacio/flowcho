---
title: ENT-02 · Mode
description: What a mode is in Flowcho
owner: figueroaignacio
version: "0.1"
updated: "2026-12-29"
---

# ENT-02 · Mode

A way of working, with its length, break and sound. There are three and their words come from the app; a person
changes the rest ([data.ts](../../../src/features/workspace/data.ts)). Kept in the browser.

**Kind:** strong · **Key:** id

## Fields

| Field | Type | What it holds |
|---|---|---|
| id | deep, creative or light | Which one |
| open | yes or no | Counts up with no end |
| minutes | number, 5 to 180 | Length of the block |
| breakMinutes | number, 5 to 60 | Length of the break |
| presetId | [`ENT-04`](mix.md) | The sound it starts with |
| hideInterface, fadeOut, autoBreak | yes or no | How the screen, the sound and the break behave |
