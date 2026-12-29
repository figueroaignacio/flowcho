---
title: Screen map
description: The product as its users find it — section, screen, module, tabs, permission, and where each role lands; the modules are cut from it
owner: figueroaignacio
version: "0.3"
updated: "2026-12-29"
source: spec/foundations/architecture/screens.md@1.2
---

# Screen map

Drawn before any PRD, walked with each role, and clicked by the client on a prototype of the shell
([`ARCH-30`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/screens.md)).
**One screen, one module; one tab, one PRD** ([`RULE-54`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/rules/definition.md#rule-54)).
`pedd check` crosses it with the modules. A product with no screens deletes this file.

## Screens

| Section | Screen | Module | Tabs | Permission |
|---|---|---|---|---|
| Outside | `/` | landing | | Anyone |
| Outside | `/start` | landing | | Anyone signed out |
| Outside | `/sign-in` | account | | Anyone signed out |
| Outside | `/sign-up` | account | | Anyone signed out |
| App | `/focus` | focus | | Run a session |
| App | `/sound` | sound | | Mix sounds |
| App | `/modes` | modes | | Edit a mode |
| App | `/statistics` | statistics | | Run a session |
| App | `/settings` | settings | | Change a setting |
| App | `/account` | account | | See kept sessions |

## Landing

| Role | Lands on | Its day |
|---|---|---|
| Visitor | `/start` | Chooses a mode, starts, looks back at the end of the week |
| Account holder | `/focus` | The same, on any device |

## Purpose

| Screen | Role | Opens it to | Reached from |
|---|---|---|---|
| `/` | Visitor | See what Flowcho is | A link |
| `/start` | Visitor | Choose between an account and none | `/` |
| `/sign-in` | Visitor | Open their account | `/`, `/sign-up` |
| `/sign-up` | Visitor | Create one | `/start`, `/sign-in` |
| `/focus` | Visitor | Start and finish a session | The sidebar |
| `/sound` | Visitor | Change what is playing | The sidebar |
| `/modes` | Visitor | Fit a mode to their work | The sidebar |
| `/statistics` | Visitor | See the week and the last 12 | The sidebar |
| `/settings` | Visitor | Change how the app behaves | The sidebar |
| `/account` | Account holder | See the year and the best hours | The foot of the sidebar; on a phone, Settings and Statistics |
