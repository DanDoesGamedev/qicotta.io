# Qicotta — Design

> **One line:** You are one shapeshifting terracotta statue. Each card in your pool is a *form* (rook, knight, ...). Play a form, move like it, smash telegraphed enemy pieces, and turn what you break into new forms.

| Status | Size | Players | Stack | Based on |
|---|---|---|---|---|
| Active | weekend (evening rough cut) | solo | Vanilla JS, DOM grid, JSON data | Pawnbarian, Shotgun King, Slay the Spire |

**Kill if:** after 5 runs you always take the same form and never think about which move to spend.

---

## 0. What changed from Pawnbuilder

| Pawnbuilder (old epic) | Qicotta (this doc) |
|---|---|
| Deck of chess-move cards | **Pool of forms**: your one piece *morphs* into whatever you play |
| Enemies all move after you | **Initiative**: every form you play costs energy that brings enemies closer to acting |
| Room clear → pick 1 of 3 random cards | **Capture to draft**: enemies you destroy join a reward pool; pick 1 of 3 from *that* |
| Generic chessboard | **Underworld temple**: terracotta pieces, foggy dark edges, lit board |
| Card mods | **Abilities + curses**: tier-2 abilities need a curse on the form (max 2 per form) |
| Dicebuilder as alt character | **Proposed: split back out** as its own hub idea (see §8) |
| Peasant/Noble character | Kept, as an **alternate starting pool** (Later) |

**Why lean into Qicotta:** Pawnbarian already exists. Its hook is *cards = chess moves*. Qicotta's hooks are the ones Pawnbarian doesn't have: initiative timing, capture-to-draft and the curse economy. All three are rules, not art, so they suit data + agent work.

## 1. Core loop

```mermaid
flowchart LR
  M[Map node] --> R[Room: 6x6 board]
  R --> T[Your turn: play forms]
  T --> E[Enemies act when initiative fills]
  E --> C{Room clear?}
  C -- no --> T
  C -- yes --> D[Draft: pick 1 of 3 from captured pieces]
  D --> S{Next node}
  S -- shop/rest --> H[Buy, remove, heal, craft]
  H --> M
  S -- room --> M
  S -- boss --> B[Boss room] --> W[Next world]
```

- **Hook:** spending forms is spending time. A cheap pawn move barely wakes the board; a queen move costs a lot of initiative.
- **Fail state:** hearts reach 0.
- **Win state:** beat the world's boss (MVP: 5 rooms then 1 boss).

## 2. Rules

### Your turn
- Draw **3 forms** from your pool (tunable `hand_size`).
- Play a form → your piece morphs into it → move or attack using its pattern.
- Each form has an **energy cost**. Playing it adds that cost to every enemy's initiative.
- You may **play a form for its ability only** (no move) — from the Pawnbuilder note.
- Turn ends when your hand is empty or you **cede**. Unplayed forms are discarded.
- Pool empty → shuffle discard back in.

### Initiative

```mermaid
sequenceDiagram
  participant P as You
  participant A as Enemy A (init 2/4)
  participant B as Enemy B (init 0/4)
  P->>A: play Knight (cost 2)
  Note over A: 4/4 → acts now
  A-->>P: attacks along telegraph
  P->>B: play Pawn (cost 1)
  Note over B: 3/4 → waits
  P->>P: cede turn
  B-->>P: every enemy left acts
```

- Every enemy has `initiative` (0 → its `speed` threshold).
- When an enemy fills its bar **mid-turn, it acts immediately**, then resets to 0.
- When you end the turn, every enemy that hasn't acted this round acts.
- Telegraphs (intent markers) show **what** an enemy will do and the bar shows **when**.

### Attacks and damage
- Low numbers, Slay the Spire scale: you have **3 hearts**; most enemies have 1–2 HP.
- **You can only capture if the hit destroys.** Otherwise you hit and stay where you are (from the Qicotta note).
- A destroyed enemy goes into the room's **reward pool**.

### Draft
- Room clear → draw **3** from the reward pool → add 1 to your pool as a new form.
- Empty reward pool (nothing destroyed) → fall back to the world's base forms.

### Edge cases
- Two enemies fill initiative on the same play → they act in board order (top-left first). Log it in decisions.
- A form with no legal move can still be played for its ability.

## 3. Content as data

| File | One row is | Key fields |
|---|---|---|
| `data/forms.json` | a form (your card) | `id`, `name`, `move`, `attack`, `cost`, `abilities[]`, `element` |
| `data/enemies.json` | an enemy piece | `id`, `hp`, `speed`, `move`, `attack`, `intent`, `draft_form` |
| `data/abilities.json` | an ability or curse | `id`, `tier`, `curse`, `hook` |
| `data/pools.json` | a starting pool | `id`, `forms[]` |
| `data/worlds.json` | a world | `id`, `rooms`, `enemy_table`, `boss` |

Movement uses **vectors + range**, so new pieces are data, not code:

```json
{ "id": "rook", "name": "Rook", "cost": 3,
  "move":   { "dirs": "cardinal", "range": 8, "slide": true },
  "attack": { "dirs": "cardinal", "range": 8, "dmg": 1 },
  "abilities": [], "element": null }
```

Starting pool (from the Pawnbuilder note): **8 pawn, 2 rook, 2 bishop, 2 knight, 1 queen, 1 king**.

### Tunables (`data/tunables.json`)

| Key | Meaning | Start |
|---|---|---|
| `board_size` | squares per side (the note says 5x5 won't work) | 6 |
| `hand_size` | forms drawn per turn | 3 |
| `hearts` | starting hearts | 3 |
| `draft_choices` | picks offered after a room | 3 |
| `rooms_per_world` | rooms before the boss | 5 |
| `morph_ms` | ghost-afterimage crossfade | 180 |

## 4. Look and feel

- **Pieces:** terracotta warriors, drawn as flat geometric silhouettes (CSS/SVG). The carved creature sits on the top two-thirds. No 3D.
- **Morph:** the old form fades into a ghostly afterimage while the new one fades in from the ghost as it moves. One CSS transition.
- **Board:** lit board, dark edges, fog background. Palette: clay, ochre, soot, jade.
- **Sound (later):** crunchy stone moves, heavy smashes on captures, a calm loop.
- **Story (one line on the title):** a shapeshifting dog journeying through an underworld temple to its long-dead master.

## 5. MVP (first build)

- [ ] 6x6 DOM grid; one player piece that morphs
- [ ] Starting pool from `pools.json`; hand of 3; cede button
- [ ] 3 enemy types with intent markers (all act at end of turn for now)
- [ ] Hit-or-capture rule, hearts, HP
- [ ] Capture-to-draft: pick 1 of 3 from destroyed pieces
- [ ] 5 rooms then a boss; win/lose screen

## 6. Roadmap

| Issue | Status |
|---|---|
| MVP | Active |
| Initiative bar | Active |
| Abilities: Light, Heavy, Echo, Shatter | Pending |
| First 3 extra enemy pieces | Pending |
| Slay the Spire-style map | Pending |
| Shop: buy, remove (cost rises as pool shrinks), heal | Pending |
| Terracotta look + morph afterimage | Pending |
| Elements: first 2 themes | Not planned |
| Curses and tier-2 abilities | Not planned |
| Relics | Not planned |
| Peasant/Noble starting pool | Not planned |

## 7. Inspiration

- **`qicotta_1.md` (2022):** the main source. Initiative, 6x6, terracotta, morphing, capture-to-draft, the ability list, curses, worlds, the dog story.
- **`pawnbuilder.md` (2022):** starting deck, "play for effect only", Peasant/Noble.
- **Ability bank (Qicotta note):** Intangibility, Echo, Final (curse), Shockwave, Shatter, Execute, Charm, Dragon splash/shield, Burn (curse), Detonation, Headhunter, Heavy (curse), Light, Erratic.
- **Elements (10 in the note):** Wood, Metal, Fire, Spirit, Stone, Earth, Blood, Bile, Air, Water. Each should have a distinct playstyle. Ship 2 first.
- **Worlds:** jungle outskirts → ruined temple → catacomb cities → elder temple.
- **Prior art:**
  - **Pawnbarian:** cards = chess moves, telegraphs. *Avoid* copying its card UI.
  - **Shotgun King:** "not everything moves at once". Initiative is our version of this.
  - **Slay the Spire:** map, shops, low numbers, remove-a-card.
  - **Into the Breach:** telegraphs you can exploit. Worth a look before designing enemy intents.

## 8. Open questions

- [ ] **Dicebuilder:** proposed **split back out** to the hub as its own idea (Status: Next). It changes the resource system (dice, not forms), so as an alt character it would double the rules surface. → **Dan confirms.**
- [ ] Does ceding early (saving initiative) need a reward, or is denying enemy turns enough? → playtest
- [ ] Hand persistence relic ("keep drawn forms between hands") vs base rule → playtest
- [ ] Crafting cost curve (each craft costs more) → after shop exists

---

Decisions go in [`decisions.md`](decisions.md) (append-only).
