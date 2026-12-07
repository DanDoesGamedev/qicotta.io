# Qicotta

> Shapeshift a terracotta statue through an underworld temple. Every card is a chess-like form.

**[▶ Play in your browser](https://dandoesgamedev.github.io/qicotta.io/)** · [Hub](https://dandoesgamedev.github.io/) · [Roadmap & issues](https://github.com/DanDoesGamedev/qicotta.io/issues)

![Qicotta gameplay](docs/screenshot.jpg)

## How it works

- Play a form (bishop, king, knight...) and move like it.
- Every form costs energy that brings enemies closer to acting.
- Capture enemies to draft them into new forms.

Inspired by *Pawnbarian*, *Shotgun King* and *Slay the Spire*.

## At a glance

| | |
|---|---|
| **Status** | Work in progress (v0.2) |
| **Players** | Solo |
| **Stack** | Vanilla JS, DOM grid, JSON data |

## Development

| Need | Where |
|---|---|
| Design | `specs/design.md` |
| Decisions (append-only) | `specs/decisions.md` |
| Project rules for agents | `CLAUDE.md` |
| Run tests | `npm test` |
| Hub card | `ddgd.json` (synced hourly by the hub) |

Static site with no build step, deployed to GitHub Pages on push to `main`.

---
Part of [DanDoesGamedev](https://dandoesgamedev.github.io/) · Built from the [DDGD.io template](https://github.com/DanDoesGamedev/DDGD.io).
