// Qicotta rules. Pure functions over one state object: no DOM, so tests run in Node.
// Content comes from data/*.json. Every number comes from data or tunables.

const CARD = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIAG = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
// Direction sets, named in data as move.dirs / attack.dirs. "up" is the top of the board.
export const DIRS = {
  cardinal: CARD,
  diagonal: DIAG,
  all: [...CARD, ...DIAG],
  knight: [[1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2]],
  up: [[0, -1]],
  up_diag: [[-1, -1], [1, -1]],
};

// Seeded RNG (mulberry32), so the same seed replays the same run.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const byId = (list, id) => list.find(r => r.id === id);
export const formById = (s, id) => byId(s.data.forms, id);
export const enemyDef = (s, e) => byId(s.data.enemies, e.id);

function shuffle(s, a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(s.rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function weighted(s, table) {
  const entries = Object.entries(table);
  let r = s.rand() * entries.reduce((n, [, w]) => n + w, 0);
  for (const [id, w] of entries) if ((r -= w) < 0) return id;
  return entries[entries.length - 1][0];
}

const say = (s, msg) => { s.log.push(msg); if (s.log.length > 30) s.log.shift(); };
const same = (a, b) => a.x === b.x && a.y === b.y;
const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.t.board_size && y < s.t.board_size;
export const enemyAt = (s, x, y) => s.enemies.find(e => e.x === x && e.y === y);
const playerAt = (s, x, y) => s.player.x === x && s.player.y === y;
const occupied = (s, x, y, ignorePlayer) => (!ignorePlayer && playerAt(s, x, y)) || !!enemyAt(s, x, y);
export const boardOrder = list => [...list].sort((a, b) => a.y - b.y || a.x - b.x);
const lexLess = (a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k]; return false; };
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// Squares along one direction, k = 1..range.
// Slide patterns stop at the first occupied square (it is included, flagged occ). Jump patterns ignore blockers.
function ray(s, x, y, [dx, dy], pat, ignorePlayer = false) {
  const out = [];
  for (let k = 1; k <= pat.range; k++) {
    const nx = x + dx * k, ny = y + dy * k;
    if (!inside(s, nx, ny)) break;
    const occ = occupied(s, nx, ny, ignorePlayer);
    out.push({ x: nx, y: ny, occ });
    if (occ && pat.slide) break;
  }
  return out;
}

// ---------- Run and room setup ----------

export function newRun(data, t, seed, poolId = 'default') {
  const s = {
    data, t, seed, rand: makeRng(seed),
    world: data.worlds[0], room: 0, hearts: t.hearts,
    player: { x: 0, y: 0, form: null },
    pool: [...byId(data.pools, poolId).forms],
    draw: [], discard: [], hand: [],
    enemies: [], reward: [], offers: [],
    phase: 'play', round: 1, uidSeq: 0, log: [], events: [],
  };
  startRoom(s);
  return s;
}

export const isBossRoom = s => s.room >= s.world.rooms.length;

export function spawn(s, id, x, y) {
  const def = byId(s.data.enemies, id);
  const e = { uid: ++s.uidSeq, id, hp: def.hp, x, y, init: 0, acted: false, intent: { type: 'wait' } };
  s.enemies.push(e);
  return e;
}

function startRoom(s) {
  const w = s.world, n = s.t.board_size, cx = Math.floor((n - 1) / 2);
  s.enemies = []; s.reward = []; s.offers = [];
  s.player.x = cx; s.player.y = n - 1;
  s.draw = shuffle(s, [...s.pool]); s.discard = []; s.hand = [];
  const free = [];
  for (let y = 0; y < s.t.spawn_rows; y++) for (let x = 0; x < n; x++) free.push({ x, y });
  shuffle(s, free);
  if (isBossRoom(s)) {
    const top = free.splice(free.findIndex(q => q.x === cx && q.y === 0), 1)[0];
    spawn(s, w.boss, top.x, top.y);
    for (const id of w.boss_escort) { const q = free.pop(); spawn(s, id, q.x, q.y); }
    say(s, `The ${byId(s.data.enemies, w.boss).name} wakes.`);
  } else {
    for (let i = 0; i < w.rooms[s.room]; i++) { const q = free.pop(); spawn(s, weighted(s, w.enemy_table), q.x, q.y); }
    say(s, `Room ${s.room + 1} of ${w.rooms.length}.`);
  }
  planAll(s);
  s.phase = 'play'; s.round = 1;
  startRound(s);
}

function startRound(s) {
  for (let i = 0; i < s.t.hand_size; i++) {
    if (!s.draw.length) { s.draw = shuffle(s, s.discard); s.discard = []; }
    if (!s.draw.length) break;
    s.hand.push(s.draw.pop());
  }
}

// ---------- Player ----------

export function targets(s, formId) {
  const f = formById(s, formId), { x, y } = s.player;
  const moves = [], attacks = [];
  for (const d of DIRS[f.move.dirs]) for (const q of ray(s, x, y, d, f.move)) if (!q.occ) moves.push({ x: q.x, y: q.y });
  for (const d of DIRS[f.attack.dirs]) for (const q of ray(s, x, y, d, f.attack)) if (enemyAt(s, q.x, q.y)) attacks.push({ x: q.x, y: q.y });
  return { moves, attacks };
}

// Play hand[handIndex] at (x, y). Returns false if that isn't a legal target.
export function play(s, handIndex, x, y) {
  if (s.phase !== 'play') return false;
  const id = s.hand[handIndex];
  if (!id) return false;
  const f = formById(s, id), tg = targets(s, id), at = { x, y };
  const isMove = tg.moves.some(q => same(q, at)), isHit = tg.attacks.some(q => same(q, at));
  if (!isMove && !isHit) return false;

  s.hand.splice(handIndex, 1);
  s.discard.push(id);
  s.player.form = id;
  if (isMove) {
    s.player.x = x; s.player.y = y;
    say(s, `${f.name} moves.`);
  } else {
    // Hit-or-capture: you only take the square if the hit destroys.
    const e = enemyAt(s, x, y), def = enemyDef(s, e);
    e.hp -= f.attack.dmg;
    if (e.hp <= 0) {
      s.enemies = s.enemies.filter(o => o !== e);
      s.reward.push(def.draft_form);
      s.player.x = x; s.player.y = y;
      say(s, `${f.name} captures the ${def.name}.`);
    } else {
      say(s, `${f.name} hits the ${def.name}. ${e.hp} HP left.`);
    }
  }
  if (checkClear(s)) return true;

  // Initiative: the form's cost fills every enemy's bar. A full bar acts now (board order, top-left first).
  for (const e of s.enemies) e.init += f.cost;
  for (const e of boardOrder(s.enemies.filter(e => e.init >= enemyDef(s, e).speed))) {
    act(s, e);
    if (s.phase !== 'play') return true;
  }

  if (!s.hand.length) endTurn(s);
  return true;
}

// What playing this form would do to each bar: uids of enemies it would set off.
export function wouldTrigger(s, formId) {
  const cost = formById(s, formId).cost;
  return s.enemies.filter(e => e.init + cost >= enemyDef(s, e).speed).map(e => e.uid);
}

export function cede(s) {
  if (s.phase === 'play') endTurn(s);
}

function endTurn(s) {
  s.discard.push(...s.hand);
  s.hand = [];
  for (const e of boardOrder(s.enemies.filter(e => !e.acted))) {
    act(s, e);
    if (s.phase !== 'play') return;
  }
  for (const e of s.enemies) e.acted = false;
  s.round++;
  startRound(s);
}

function checkClear(s) {
  if (s.enemies.length) return false;
  if (isBossRoom(s)) { s.phase = 'won'; say(s, 'The temple is quiet. You win.'); return true; }
  const uniq = shuffle(s, [...new Set(s.reward)]).slice(0, s.t.draft_choices);
  const fill = shuffle(s, s.world.base_forms.filter(id => !uniq.includes(id)));
  s.offers = [...uniq, ...fill].slice(0, s.t.draft_choices);
  s.phase = 'draft';
  say(s, 'Room clear. Choose a form.');
  return true;
}

// Add a drafted form (or null to skip) and go to the next room.
export function pickDraft(s, id) {
  if (s.phase !== 'draft') return false;
  if (id && s.offers.includes(id)) s.pool.push(id);
  s.room++;
  startRoom(s);
  return true;
}

// ---------- Enemies ----------

// First attack direction whose line reaches the player. The line runs through the player to its
// full range, so stepping back along it doesn't dodge (Into the Breach style).
function reach(s, e, def) {
  for (const d of DIRS[def.attack.dirs]) {
    const r = ray(s, e.x, e.y, d, def.attack, true);
    if (r.some(q => playerAt(s, q.x, q.y))) return r.filter(q => !enemyAt(s, q.x, q.y)).map(({ x, y }) => ({ x, y }));
  }
  return null;
}

// Lock an intent: attack squares, or a move. Telegraphs show it; it doesn't change until the enemy acts.
export function plan(s, e) {
  const def = enemyDef(s, e);
  const squares = reach(s, e, def);
  if (squares) { e.intent = { type: 'attack', squares }; return; }
  const reserved = s.enemies.filter(o => o !== e && o.intent.type === 'move').map(o => o.intent.to);
  const ox = e.x, oy = e.y;
  let best = null;
  for (const d of DIRS[def.move.dirs]) {
    const r = ray(s, ox, oy, d, def.move);
    r.forEach((q, i) => {
      if (q.occ || reserved.some(p => same(p, q))) return;
      e.x = q.x; e.y = q.y;
      const linesUp = !!reach(s, e, def);
      e.x = ox; e.y = oy;
      // Prefer squares that line up an attack, then closer to the player, then shorter moves.
      const score = [linesUp ? 0 : 1, cheb(q, s.player), i];
      if (!best || lexLess(score, best.score)) {
        best = { score, to: { x: q.x, y: q.y }, path: r.slice(0, i + 1).map(({ x, y }) => ({ x, y })) };
      }
    });
  }
  e.intent = best ? { type: 'move', to: best.to, path: best.path } : { type: 'wait' };
}

export function planAll(s) {
  for (const e of s.enemies) e.intent = { type: 'wait' };
  for (const e of boardOrder(s.enemies)) plan(s, e);
}

function act(s, e) {
  const def = enemyDef(s, e), it = e.intent;
  s.events.push({ type: 'act', uid: e.uid });
  if (it.type === 'attack') {
    if (it.squares.some(q => playerAt(s, q.x, q.y))) {
      s.hearts -= def.attack.dmg;
      s.events.push({ type: 'hurt' });
      say(s, `The ${def.name} hits you.`);
      if (s.hearts <= 0) { s.phase = 'lost'; say(s, 'Your statue crumbles.'); }
    }
  } else if (it.type === 'move') {
    let to = null;
    if (def.move.slide) { for (const q of it.path) { if (occupied(s, q.x, q.y)) break; to = q; } }
    else if (!occupied(s, it.to.x, it.to.y)) to = it.to;
    if (to) { e.x = to.x; e.y = to.y; }
  }
  e.acted = true;
  e.init = 0;
  plan(s, e);
}
