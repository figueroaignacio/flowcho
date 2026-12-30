---
title: Quality Standards
description: How well Flowcho must perform, and how that is measured
owner: figueroaignacio
version: "0.2"
updated: "2026-12-30"
---

# Quality Standards

The numbers are the framework's defaults, and nobody confirmed them yet (`Q-04`).

| NFR | Quality | The system shall | Measured by | Today |
|---|---|---|---|---|
| `NFR-SYS-01` | performance | Show the main content in 2.5 s and answer each action in 0.2 s, at the 75th percentile | A monitor in production | Not measured: not deployed |
| `NFR-SYS-02` | accessibility | Meet WCAG 2.2 AA with keyboard and screen reader | axe on every screen, and a keyboard walk | Not measured with axe |
| `NFR-SYS-03` | accessibility | Hold every moving picture still when the person asks for less motion | A look with reduced motion on | Seen on the landing |
| `NFR-SYS-04` | availability | Run a whole session with no network; only music needs one | A session with the network off | [`RULE-02`](rules/product.md#rule-02); no automated test |
