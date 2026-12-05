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
| 2026-12-05 | Initiative resolves after your action: your move or hit lands first, then the cost fills every bar | You can dodge with the same move that sets enemies off | |
| 2026-12-05 | Acting resets a bar to 0. A mid-turn actor can refill and act again in the same round; bars carry over between rounds; "acted this round" resets each round | Follows issue #3 literally; expensive turns get punished twice | |
| 2026-12-05 | Simultaneous fills act in board order: top row first, then left to right | Issue #3 rule; covered by a test | |
| 2026-12-05 | Bar sizes: Soldier 4, Archer 5, General 5, Chariot 6. Costs: Pawn 1, Knight 2, King 2, Bishop 3, Rook 3, Queen 5 | A queen sets off most enemies; a pawn never does on its own | |
| 2026-12-05 | Selecting a form rings the enemies it would set off; you get a red ring when standing on a hit square | Makes the timing decision readable without a tooltip | |
| 2026-12-05 | Greedy no-dodge bot: 131/200 wins with initiative (110 without). Not a difficulty signal for humans; needs a real playtest | Playtest marker | |
| 2026-12-05 | Initiative UI checked at 390×844 touch and 1280×800; no desktop-only features | CLAUDE.md mobile rule | |
| 2026-12-05 | `version: "0.2"` in `ddgd.json`; hub `/ddgd-version.js` shows tiny "Title v0.2" bottom-right while playing. Checked at 1440×900 and 390×844 touch: no sideways scroll, no overlap | Dan: version every game. Rule: live 1.0, wip/with repo 0.2, other 0.1 | |
| 2026-12-05 | Status set to live; shots block uses key presses (1, Esc, 2) to select forms | Clicks timed out on some random deals; keys can't. Hub capture has no seed | Dan |
| 2026-12-05 | Back to wip: off the carousel, page still deployed for dev and the board. Rework raised as #13 (Into the Breach meets Shotgun King) | Dan unhappy with visuals, level look, pool, telegraphs, loop, readability | #13 |
