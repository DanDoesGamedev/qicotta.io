import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newRun, targets, play, cede, pickDraft, spawn, planAll } from '../rules.js';

const load = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const data = { forms: load('forms'), enemies: load('enemies'), pools: load('pools'), worlds: load('worlds') };
const t = load('tunables');

// A run with an empty board, the player at (x, y) and a chosen hand.
function setup({ x = 2, y = 5, hand = [], enemies = [] } = {}) {
  const s = newRun(data, t, 1);
  s.enemies = [];
  s.player.x = x; s.player.y = y;
  s.hand = [...hand];
  for (const [id, ex, ey] of enemies) spawn(s, id, ex, ey);
  planAll(s);
  return s;
}
const has = (list, x, y) => list.some(q => q.x === x && q.y === y);

test('data: every reference points at a real row', () => {
  const forms = new Set(data.forms.map(f => f.id)), enemies = new Set(data.enemies.map(e => e.id));
  for (const e of data.enemies) assert.ok(forms.has(e.draft_form), e.id);
  for (const p of data.pools) for (const f of p.forms) assert.ok(forms.has(f), f);
  for (const w of data.worlds) {
    for (const id of [w.boss, ...w.boss_escort, ...Object.keys(w.enemy_table)]) assert.ok(enemies.has(id), id);
    for (const f of w.base_forms) assert.ok(forms.has(f), f);
  }
});

test('rook slides until blocked and only hits the first piece in a line', () => {
  const s = setup({ x: 2, y: 5, hand: ['rook'], enemies: [['soldier', 2, 2], ['soldier', 2, 0]] });
  const tg = targets(s, 'rook');
  assert.ok(has(tg.moves, 2, 3));
  assert.ok(!has(tg.moves, 2, 1), 'cannot slide through an enemy');
  assert.ok(has(tg.attacks, 2, 2));
  assert.ok(!has(tg.attacks, 2, 0), 'blocked by the nearer enemy');
});

test('knight jumps over pieces', () => {
  const s = setup({ x: 2, y: 5, hand: ['knight'], enemies: [['soldier', 2, 4], ['soldier', 3, 4]] });
  assert.ok(has(targets(s, 'knight').moves, 3, 3));
});

test('hit-or-capture: a hit that does not destroy leaves you in place', () => {
  const s = setup({ x: 2, y: 5, hand: ['rook', 'rook', 'pawn'], enemies: [['chariot', 2, 1], ['soldier', 5, 0]] });
  assert.ok(play(s, 0, 2, 1));
  assert.deepEqual([s.player.x, s.player.y], [2, 5]);
  assert.equal(s.enemies.find(e => e.id === 'chariot').hp, 1);
  assert.ok(play(s, 0, 2, 1));
  assert.deepEqual([s.player.x, s.player.y], [2, 1], 'capture moves you in');
  assert.deepEqual(s.reward, ['rook']);
  assert.equal(s.player.form, 'rook', 'the statue morphs into the played form');
});

test('telegraph is locked: step off the red square and the attack misses', () => {
  const s = setup({ x: 2, y: 5, hand: ['king'], enemies: [['soldier', 2, 4]] });
  assert.equal(s.enemies[0].intent.type, 'attack');
  assert.ok(play(s, 0, 1, 5)); // hand now empty, so the turn ends
  assert.equal(s.hearts, t.hearts);
});

test('telegraph is locked: stay on it and you lose a heart', () => {
  const s = setup({ x: 2, y: 5, hand: ['pawn'], enemies: [['soldier', 2, 4]] });
  cede(s);
  assert.equal(s.hearts, t.hearts - 1);
});

test('line attacks run through you, so backing up the line does not dodge', () => {
  const s = setup({ x: 2, y: 3, hand: ['king'], enemies: [['chariot', 2, 0]] });
  assert.ok(has(s.enemies[0].intent.squares, 2, 5));
  play(s, 0, 2, 4);
  assert.equal(s.hearts, t.hearts - 1);
});

test('room clear offers forms from what you destroyed, then the next room starts', () => {
  const s = setup({ x: 2, y: 5, hand: ['rook'], enemies: [['soldier', 2, 1]] });
  play(s, 0, 2, 1);
  assert.equal(s.phase, 'draft');
  assert.equal(s.offers[0] === 'pawn' || s.offers.includes('pawn'), true);
  assert.equal(s.offers.length, t.draft_choices);
  const before = s.pool.length;
  pickDraft(s, 'pawn');
  assert.equal(s.pool.length, before + 1);
  assert.equal(s.room, 1);
  assert.equal(s.phase, 'play');
  assert.equal(s.enemies.length, data.worlds[0].rooms[1]);
});

test('same seed, same run', () => {
  const a = newRun(data, t, 42), b = newRun(data, t, 42);
  assert.deepEqual(a.enemies, b.enemies);
  assert.deepEqual(a.hand, b.hand);
});

const acts = (s, e) => s.events.filter(v => v.type === 'act' && v.uid === e.uid).length;

test('initiative: a 1-cost pawn barely moves the bars', () => {
  const s = setup({ x: 2, y: 5, hand: ['pawn', 'king'], enemies: [['soldier', 5, 0]] });
  play(s, 0, 2, 4);
  assert.equal(s.enemies[0].init, 1);
  assert.equal(acts(s, s.enemies[0]), 0);
});

test('initiative: a queen sets an enemy off mid-turn, and it does not act again on cede', () => {
  const s = setup({ x: 2, y: 5, hand: ['queen', 'pawn'], enemies: [['soldier', 5, 0]] });
  const e = s.enemies[0];
  play(s, 0, 2, 3);
  assert.equal(acts(s, e), 1, 'acted mid-turn');
  assert.equal(e.init, 0, 'bar reset');
  assert.equal(s.hand.length, 1, 'your turn continues');
  cede(s);
  assert.equal(acts(s, e), 1, 'no second act at end of turn');
  assert.equal(e.acted, false, 'flags reset for the next round');
});

test('initiative: enemies that never filled their bar act when you cede', () => {
  const s = setup({ x: 2, y: 5, hand: ['pawn'], enemies: [['chariot', 5, 0]] });
  cede(s);
  assert.equal(acts(s, s.enemies[0]), 1);
});

test('initiative: simultaneous fills act in board order, top-left first', () => {
  const s = setup({ x: 2, y: 5, hand: ['queen', 'pawn'], enemies: [['soldier', 0, 1], ['soldier', 5, 0]] });
  const [lower, upper] = s.enemies;
  play(s, 0, 2, 3);
  assert.deepEqual(s.events.filter(v => v.type === 'act').map(v => v.uid), [upper.uid, lower.uid]);
});

// A greedy bot plays whole runs: catches crashes and stuck states.
function bot(seed) {
  const s = newRun(data, t, seed);
  for (let step = 0; step < 5000 && (s.phase === 'play' || s.phase === 'draft'); step++) {
    if (s.phase === 'draft') { pickDraft(s, s.offers[0]); continue; }
    let acted = false;
    for (let i = 0; i < s.hand.length && !acted; i++) {
      const tg = targets(s, s.hand[i]);
      const q = tg.attacks[0] ?? tg.moves[Math.floor(s.rand() * tg.moves.length)];
      if (q) acted = play(s, i, q.x, q.y);
    }
    if (!acted) cede(s);
  }
  return s;
}

test('bot runs always end in a win or a loss', () => {
  const ends = { won: 0, lost: 0 };
  for (let seed = 1; seed <= 200; seed++) {
    const s = bot(seed);
    assert.ok(s.phase === 'won' || s.phase === 'lost', `seed ${seed} stuck in ${s.phase}`);
    assert.ok(s.hearts <= t.hearts);
    ends[s.phase]++;
  }
  console.log('bot results over 200 seeds:', ends);
});
