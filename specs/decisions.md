# Decisions (append-only)

Newest at the bottom. Never edit an old entry; add a new one that supersedes it.

| Date | Decision | Why | Supersedes |
|---|---|---|---|
| 2026-12-04 | Repo created from the hub epic; design plan in `design.md` | Do-first shortlist (Dec 2026) | |
| 2026-12-04 | Renamed from Pawnbuilder; Qicotta rules (initiative, capture-to-draft, curses) are the core. Dicebuilder proposed to split back to the hub (pending Dan) | Lean into Qicotta's own hooks; Pawnbarian already covers cards-as-chess-moves | Pawnbuilder epic |
| 2026-12-05 | Canvas stub replaced by a 6x6 DOM grid; rules in `rules.js` (no DOM), view in `game.js` | Clicks, touch, focus and CSS morph come free; rules test in Node | |
| 2026-12-05 | Enemies: Clay Soldier → Pawn, Clay Archer → Bishop, Chariot → Rook; boss Terracotta General → Queen | Dan confirmed; each drafts into the matching chess form | |
| 2026-12-05 | Hit rule is Into the Breach: attack squares lock when the enemy plans, and line attacks run through you to full range | Dan confirmed; telegraphs you can dodge, but not by backing up the line | |
| 2026-12-05 | Enemy AI: prefer a square that lines up an attack, then closer to you, then a shorter move. Move targets are reserved so two enemies never pick one square | Simplest rule that makes archers and chariots line up | |
| 2026-12-05 | No `intent` field in enemies.json; the telegraph comes from the attack pattern | One source of truth | design §3 |
| 2026-12-05 | `rooms_per_world` tunable dropped; `worlds.json` `rooms` is enemy count per room and its length is the room count | Avoids two numbers for one thing | design §3 tunables |
| 2026-12-05 | Draft offers unique captured forms first, then fills to `draft_choices` from the world's `base_forms` | Design only covers an empty pool; this covers a pool smaller than 3 | |
| 2026-12-05 | "Play for ability only" waits for abilities (#4); a form with no target can't be played yet, cede instead | Nothing to trigger yet | |
| 2026-12-05 | Hearts carry over between rooms with no healing; heal comes with the shop/rest issue (#7) | Keep MVP to the listed rules | |
| 2026-12-05 | Directions are from your view: `up` means toward the top of the board | Pawn needs a direction | |
| 2026-12-05 | Seeded RNG; `?seed=N` in the URL replays a run | Needed for the map issue later; cheap now | |
| 2026-12-05 | Tests: `npm test` (node --test), run by the deploy workflow | Rules must stay testable | |
| 2026-12-05 | Baseline: a greedy bot that never dodges wins 110 of 200 seeds. Probably too easy; revisit after initiative | Playtest marker | |
| 2026-12-05 | Checked at 390×844 touch and 1280×800: no sideways scroll, all targets ≥44px. Keys 1–3, C and Esc are extras; no desktop-only features | CLAUDE.md mobile rule | |
