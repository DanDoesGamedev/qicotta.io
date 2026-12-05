// DOM view and input. All rules live in rules.js; content lives in data/*.json.
import { newRun, targets, play, cede, pickDraft, formById, enemyDef, enemyAt, isBossRoom, wouldTrigger } from './rules.js';

const load = f => fetch(`data/${f}.json`).then(r => r.json());
const [forms, enemies, pools, worlds, t] = await Promise.all(['forms', 'enemies', 'pools', 'worlds', 'tunables'].map(load));
const data = { forms, enemies, pools, worlds };

const css = document.documentElement.style;
css.setProperty('--bg', t.background);
css.setProperty('--accent', t.accent);
css.setProperty('--n', t.board_size);
css.setProperty('--morph', `${t.morph_ms}ms`);

const $ = id => document.getElementById(id);
const boardEl = $('board'), handEl = $('hand'), overlay = $('overlay'), info = $('info');
const TEXT = '︎'; // keep chess glyphs as text, not emoji, on phones
const ARROWS = { '0,-1': '↑', '1,-1': '↗', '1,0': '→', '1,1': '↘', '0,1': '↓', '-1,1': '↙', '-1,0': '←', '-1,-1': '↖' };

let s, sel = null, lastForm, lastHearts, note = '';

function start(seed) {
  s = newRun(data, t, seed);
  sel = null; lastForm = null; lastHearts = s.hearts; note = '';
  render();
}

const has = (list, x, y) => list.some(q => q.x === x && q.y === y);

function intentBadge(e) {
  const it = e.intent;
  if (it.type === 'attack') return ['attack', '!'];
  if (it.type === 'move') return ['move', ARROWS[`${Math.sign(it.to.x - e.x)},${Math.sign(it.to.y - e.y)}`] ?? '•'];
  return ['wait', '·'];
}

function describe(e) {
  const def = enemyDef(s, e);
  const what = e.intent.type === 'attack' ? 'attacks the red squares' : e.intent.type === 'move' ? 'moves to the dashed square' : 'waits';
  return `${def.name} · ${e.hp} HP · ${def.text} Bar ${e.init}/${def.speed}. Next: ${what}.`;
}

function render() {
  const n = t.board_size;
  const formId = sel !== null ? s.hand[sel] : null;
  const tg = formId ? targets(s, formId) : { moves: [], attacks: [] };
  const triggers = formId ? wouldTrigger(s, formId) : [];
  const danger = [], dest = [];
  for (const e of s.enemies) {
    if (e.intent.type === 'attack') danger.push(...e.intent.squares);
    if (e.intent.type === 'move') dest.push(e.intent.to);
  }

  // Header
  $('room').textContent = isBossRoom(s) ? `${s.world.name} · Boss` : `${s.world.name} · Room ${s.room + 1}/${s.world.rooms.length}`;
  const hearts = $('hearts');
  hearts.textContent = '♥'.repeat(Math.max(0, s.hearts)) + '♡'.repeat(Math.max(0, t.hearts - s.hearts));
  hearts.setAttribute('aria-label', `${s.hearts} of ${t.hearts} hearts`);
  if (s.hearts < lastHearts) { hearts.classList.remove('hurt'); void hearts.offsetWidth; hearts.classList.add('hurt'); }
  lastHearts = s.hearts;

  // Board
  const cells = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const b = document.createElement('button');
    b.className = `cell ${(x + y) % 2 ? 'dark' : 'light'}`;
    if (has(danger, x, y)) b.classList.add('danger');
    if (has(dest, x, y)) b.classList.add('dest');
    if (has(tg.moves, x, y)) b.classList.add('can-move');
    if (has(tg.attacks, x, y)) b.classList.add('can-hit');
    let label = `${'abcdef'[x] ?? x}${n - y}`;
    if (s.player.x === x && s.player.y === y) {
      const p = document.createElement('span');
      const f = s.player.form ? formById(s, s.player.form) : null;
      p.className = 'piece player';
      p.textContent = (f ? f.glyph : '◆') + TEXT;
      if (s.player.form !== lastForm) p.classList.add('morph');
      if (has(danger, x, y)) p.classList.add('in-danger');
      b.append(p);
      label += `, you${f ? ` (${f.name})` : ''}`;
    }
    const e = enemyAt(s, x, y);
    if (e) {
      const def = enemyDef(s, e), [kind, sym] = intentBadge(e);
      const p = document.createElement('span');
      const fill = Math.min(100, Math.round(e.init / def.speed * 100));
      p.className = `piece enemy${def.boss ? ' boss' : ''}${triggers.includes(e.uid) ? ' will-act' : ''}`;
      p.innerHTML = `${def.glyph}<span class="hp">${'<i></i>'.repeat(e.hp)}</span><span class="intent ${kind}">${sym}</span>`
        + `<span class="bar" title="Initiative ${e.init}/${def.speed}"><b style="width:${fill}%"></b></span>`;
      b.append(p);
      label += `, ${def.name} ${e.hp} HP, initiative ${e.init} of ${def.speed}${triggers.includes(e.uid) ? ', acts if you play this' : ''}`;
    }
    if (has(danger, x, y)) label += ', danger';
    b.setAttribute('aria-label', label);
    b.onclick = () => tapCell(x, y);
    cells.push(b);
  }
  boardEl.replaceChildren(...cells);
  lastForm = s.player.form;

  // Hand
  handEl.replaceChildren(...s.hand.map((id, i) => {
    const f = formById(s, id), opts = targets(s, id);
    const c = document.createElement('button');
    c.className = 'card' + (opts.moves.length + opts.attacks.length ? '' : ' dead');
    c.setAttribute('aria-pressed', String(sel === i));
    c.innerHTML = `<span class="g">${f.glyph}${TEXT}</span><span class="nm">${i + 1}. ${f.name}</span><span class="cost">Cost ${f.cost}</span><span class="tx">${f.text}</span>`;
    c.onclick = () => { sel = sel === i ? null : i; note = ''; render(); };
    return c;
  }));

  // Message line: the latest new rule event, or a hint about the selection
  info.textContent = note || (formId && !tg.moves.length && !tg.attacks.length ? `${formById(s, formId).name} has nowhere to go.` : s.log.at(-1) ?? '');

  renderOverlay();
}

function renderOverlay() {
  if (s.phase === 'play') { overlay.hidden = true; return; }
  overlay.hidden = false;
  const panel = document.createElement('div');
  panel.className = 'panel';
  if (s.phase === 'draft') {
    panel.innerHTML = `<h2>Room clear</h2><p>Add one form to your pool. Pool: ${s.pool.length} forms.</p>`;
    const row = document.createElement('div');
    row.className = 'offers';
    for (const id of s.offers) {
      const f = formById(s, id), c = document.createElement('button');
      c.className = 'card';
      c.innerHTML = `<span class="g">${f.glyph}${TEXT}</span><span class="nm">${f.name}</span><span class="cost">Cost ${f.cost}</span><span class="tx">${f.text}</span>`;
      c.onclick = () => { pickDraft(s, id); sel = null; render(); };
      row.append(c);
    }
    const skip = button('Skip', () => { pickDraft(s, null); sel = null; render(); });
    panel.append(row, skip);
  } else {
    const won = s.phase === 'won';
    panel.innerHTML = `<h2>${won ? 'The dog reaches its master' : 'Your statue crumbles'}</h2>
      <p>${won ? 'You cleared the Jungle Outskirts.' : `Fell in ${isBossRoom(s) ? 'the boss room' : `room ${s.room + 1}`}.`} Seed ${s.seed}.</p>`;
    panel.append(button('New run', () => start(randomSeed()), true));
  }
  overlay.replaceChildren(panel);
  overlay.querySelector('button')?.focus();
}

function button(text, onclick, primary = false) {
  const b = document.createElement('button');
  b.className = `btn${primary ? ' primary' : ''}`;
  b.textContent = text;
  b.onclick = onclick;
  return b;
}

function tapCell(x, y) {
  note = '';
  if (sel !== null && play(s, sel, x, y)) { sel = null; render(); return; }
  const e = enemyAt(s, x, y);
  if (e) note = describe(e);
  else if (sel !== null) sel = null;
  render();
}

$('cede').onclick = () => { cede(s); sel = null; note = ''; render(); };
addEventListener('keydown', ev => {
  if (s.phase !== 'play') return;
  const k = Number(ev.key);
  if (k >= 1 && k <= s.hand.length) { sel = sel === k - 1 ? null : k - 1; render(); }
  else if (ev.key === 'c' || ev.key === 'C') $('cede').click();
  else if (ev.key === 'Escape') { sel = null; render(); }
});

const randomSeed = () => (Math.random() * 2 ** 31) >>> 0;
start(Number(new URLSearchParams(location.search).get('seed')) || randomSeed());
