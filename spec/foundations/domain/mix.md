---
title: ENT-04 · Mix
description: What a mix is in Flowcho
owner: figueroaignacio
version: "0.2"
updated: "2026-12-30"
---

# ENT-04 · Mix

A level from 0 to 100 for each [`ENT-03`](sound.md), each one muted or not, with one playlist at most. A mix saved with a name is a preset;
three come with the app ([data.ts](../../../src/features/workspace/data.ts)). Kept in the browser.

**Kind:** strong · **Key:** id

## Fields

| Field | Type | What it holds |
|---|---|---|
| id, name | text | Only when it is saved |
| layers | [`ENT-03`](sound.md)[] | Level and mute of each sound |
