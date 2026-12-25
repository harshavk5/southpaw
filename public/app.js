'use strict';
const $ = s => document.querySelector(s), stage = $('#stage'), cv = $('#c'), g = cv.getContext('2d');
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('southpaw:' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('southpaw:' + k, JSON.stringify(v)); } catch { /* private mode: play on without saving */ } }
};
const OPTIONS = {reach: ['Short', 'Medium', 'Long'], pace: ['Gentle', 'Normal'], sound: ['On', 'Off'], buzz: ['On', 'Off']};
const set = {reach: 1, pace: 1, sound: 0, buzz: 0, ...store.get('settings', {})};
let game = null, Game = null, state = 'home', ptr = null, last = 0, locked = 0, audio = null;

/* ---------- Sound ---------- */
function wake() { if (set.sound) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch { /* no audio */ } }
function tone(f, len, type = 'sine', vol = .16, to = f, at = 0) {
  if (!audio || set.sound) return; const t = audio.currentTime + at, o = audio.createOscillator(), v = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + len);
}
const sounds = {
  good: n => { tone(523, .14); tone(784, .2, 'sine', .16, 784, .08); if (n > 1) tone(1047, .28, 'sine', .16, 1047, .16); },
  bad: () => tone(190, .3, 'triangle', .22, 90), hop: () => tone(300, .14, 'triangle', .12, 560), click: () => { tone(1500, .04, 'square', .07); tone(900, .05, 'square', .06, 900, .06); }, slide: () => tone(520, .16, 'sine', .08, 330),
  bell: i => { const f = [330, 440, 554, 659][i]; tone(f, .5, 'sine', .2); tone(f * 2, .3, 'sine', .06); }
};

/* ---------- What a game can ask for ---------- */
const env = {
  W: 0, H: 0, get reach() { return Math.min([165, 212, 255][set.reach], env.H * .46, env.W * .72); }, get pace() { return set.pace ? 1 : .62; },
  play: (s, n) => sounds[s](n), buzz: ms => { if (!set.buzz && navigator.vibrate) navigator.vibrate(ms); },
  hud(a, b) { if ($('#score').textContent !== String(a)) $('#score').textContent = a; if ($('#side').innerText !== b) $('#side').innerText = b; },
  load: (k, d) => store.get(Game.id + ':' + k, d), save: (k, v) => store.set(Game.id + ':' + k, v), say: t => { $('#live').textContent = t; },
  best(n) { const old = store.get(Game.id + ':best', 0); if (n > old) store.set(Game.id + ':best', n); return n > old; },
  over(n, why) { if (state !== 'play') return; const old = store.get(Game.id + ':best', 0), top = env.best(n) || (game.score === old && n > 0 && Game.id === 'echo');
    show('panel', `${n} ${n === 1 ? 'point' : 'points'}`, `${why} ${top ? 'That’s your best so far.' : `Your best is ${Math.max(old, n)}.`}`, [['Play again', () => play(Game)], ['All games', home, 1]]); }
};

/* ---------- Screens ---------- */
function only(...ids) { for (const id of ['home', 'settings', 'panel', 'hud', 'hint', 'pause', 'tools']) $('#' + id).hidden = !ids.includes(id); }
function show(st, title, text, buttons) {
  state = st; ptr = null; only('panel'); $('#ptitle').textContent = title; $('#ptext').textContent = text;
  locked = performance.now() + 450; // a thumb already on the way down shouldn't press a new button
  $('#pbuttons').replaceChildren(...buttons.map(([label, fn, quiet]) => { const b = document.createElement('button'); b.className = quiet ? 'go quiet' : 'go'; b.textContent = label; b.onclick = () => { if (performance.now() > locked) { wake(); fn(); } }; return b; }));
  $('#pbuttons').firstChild.focus({preventScroll: true});
}
function home() { game = null; state = 'home'; only('home'); rings(); blank(); }
function play(G) {
  Game = G; game = new G(env); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (G.intro && !store.get(G.id + ':seen', false)) { show('intro', G.title, G.intro, [['Start', () => { store.set(G.id + ':seen', true); resume(); }], ['All games', home, 1]]); return; }
  state = G.hint ? 'ready' : 'play'; $('#hint').textContent = G.hint; controls(); if (G.hint) $('#hint').hidden = false;
  game.update(0);
}
function controls() { $('#pause').classList.toggle('corner', !!game.tools || env.H < 480); only('hud', 'pause', ...(game.tools ? ['tools'] : [])); $('#hint').hidden = state !== 'ready'; }
function resume() { state = 'play'; last = performance.now(); controls(); }
function pause() { if ((state !== 'play' && state !== 'ready') || !game) return; ptr = null; game.cancel?.();
  show('paused', 'Paused', Game.intro || Game.hint, [['Keep playing', resume], ['Start over', () => play(Game), 1], ['All games', home, 1]]); if (game.tools) $('#pbuttons').children[1].remove(); }

/* The home screen: each game is a ring around the point your thumb pivots on. */
const NS = 'http://www.w3.org/2000/svg', el = (n, a, ...kids) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
function rings() {
  const outer = Math.min(env.W * .97, env.H * .6), core = outer * .18, w = (outer - core) / GAMES.length, svg = $('#rings');
  svg.setAttribute('width', outer); svg.setAttribute('height', outer); svg.setAttribute('viewBox', `0 0 ${outer} ${outer}`); svg.replaceChildren();
  const arc = r => `M0 ${outer - r}A${r} ${r} 0 0 1 ${r} ${outer}`, colours = ['#ffd84d', '#4fd0c6', '#ff6b8f', '#c3a2ff', '#8fc1ff', '#ff8a3d'];
  const item = (label, fn, ...kids) => { const n = el('g', {role: 'button', tabindex: 0, 'aria-label': label}, ...kids); const run = () => { wake(); fn(); }; n.onclick = run; n.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } }; svg.append(n); };
  [...GAMES.keys()].reverse().forEach(i => {
    const G = GAMES[i], r1 = core + w * (i + 1), r0 = core + w * i + 5, best = store.get(G.id + ':best', 0), mid = (r0 + r1) / 2, id = 'tp' + i, note = best ? (G.id === 'slippery' ? `level ${best + 1}` : `best ${best}`) : G.gesture.toLowerCase();
    const size = Math.min(w * .5, mid * .27), sub = Math.max(11, Math.min(15, w * .29)), tp = (dy, txt, cls, fs) => { const t = el('text', {class: cls, dy, 'font-size': fs, 'text-anchor': 'middle'}); const p = el('textPath', {href: '#' + id, startOffset: '50%'}); p.textContent = txt; t.append(p); return t; };
    item(`${G.title}. ${G.gesture} to play. ${best ? note : ''}`, () => play(G),
      el('path', {class: 'band', d: `M0 ${outer - r1}A${r1} ${r1} 0 0 1 ${r1} ${outer}H${r0}A${r0} ${r0} 0 0 0 0 ${outer - r0}Z`, fill: colours[i]}), el('path', {id, d: arc(mid), fill: 'none'}),
      tp(size * .1, G.title, 'name', size), tp(size * .1 + sub, note, 'best', sub));
  });
  const c = core * .42, y = outer - core * .4;
  item('Settings', settings, el('path', {class: 'band', d: `M0 ${outer}V${outer - core}A${core} ${core} 0 0 1 ${core} ${outer}Z`, fill: '#f3eeff'}),
    el('path', {d: `M${c - 13} ${y - 8}h26M${c - 13} ${y + 6}h26`, stroke: '#1a1338', 'stroke-width': 4, 'stroke-linecap': 'round'}), el('circle', {cx: c + 5, cy: y - 8, r: 6, fill: '#1a1338'}), el('circle', {cx: c - 5, cy: y + 6, r: 6, fill: '#1a1338'}));
}
function settings() { state = 'settings'; only('settings'); paint(); }
function paint() {
  document.querySelectorAll('.opt').forEach(b => { b.querySelector('b').textContent = OPTIONS[b.dataset.set][set[b.dataset.set]]; });
  $('#arc').style.width = $('#arc').style.height = env.reach + 34 + 'px';
  $('#pause').style.bottom = `calc(${env.reach + 62}px + env(safe-area-inset-bottom))`;
}
document.querySelectorAll('.opt').forEach(b => b.onclick = () => { const k = b.dataset.set; set[k] = (set[k] + 1) % OPTIONS[k].length; store.set('settings', set); paint(); wake(); if (k === 'sound') tone(523, .15); if (k === 'buzz') env.buzz(30); });
document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => ({home, undo: () => game.undo(), restart: () => game.restart()})[b.dataset.act]());
$('#pause').onclick = pause;

/* ---------- One thumb at a time ---------- */
const at = e => { const r = stage.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button,g') || !game || (state !== 'play' && state !== 'ready')) return;
  wake(); const p = at(e);
  if (p.x < 10 && e.pointerType === 'touch') return; // the palm wrapping round the phone's edge
  if (ptr !== null) return; // ignore a second touch while the thumb is down
  ptr = e.pointerId; try { stage.setPointerCapture(ptr); } catch { /* pointer already gone */ }
  if (state === 'ready') { state = 'play'; $('#hint').hidden = true; }
  game.down?.(p);
});
stage.addEventListener('pointermove', e => { if (e.pointerId === ptr && state === 'play') game.move?.(at(e)); });
stage.addEventListener('pointerup', e => { if (e.pointerId === ptr) { ptr = null; if (state === 'play') game.up?.(at(e)); } });
stage.addEventListener('pointercancel', e => { if (e.pointerId === ptr) { ptr = null; game?.cancel?.(); } });
// Stops scrolling, zooming and, where the browser allows, the left-edge "back" swipe during play.
stage.addEventListener('touchstart', e => { if (game && !e.target.closest('button,g')) e.preventDefault(); }, {passive: false});
document.addEventListener('contextmenu', e => e.preventDefault());

const KEYS = {w: 'up', a: 'left', s: 'down', d: 'right', ' ': 'act', z: 'undo', 1: 'one', 2: 'two', 3: 'three', 4: 'four', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};
const onKey = down => e => {
  if (e.key === 'Escape' && down) { state === 'paused' ? resume() : pause(); return; }
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || !game || (state !== 'play' && state !== 'ready') || e.target.closest?.('button')) return;
  e.preventDefault(); wake(); if (state === 'ready') { state = 'play'; $('#hint').hidden = true; }
  if (k === 'act' ? !e.repeat : down) game.key?.(k, down);
};
addEventListener('keydown', onKey(true)); addEventListener('keyup', onKey(false));

/* ---------- Loop ---------- */
let dpr = 1;
function blank() { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2b2250'; g.fillRect(0, 0, cv.width, cv.height); }
function size() {
  dpr = Math.min(2, devicePixelRatio || 1); env.W = stage.clientWidth; env.H = stage.clientHeight;
  cv.width = env.W * dpr; cv.height = env.H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); paint();
  if (state === 'home') { rings(); blank(); } else if (game) game.draw(g);
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (game && (state === 'play' || state === 'ready')) { if (state === 'play') game.update(dt); if (game) { g.setTransform(dpr, 0, 0, dpr, 0, 0); game.draw(g); } }
  requestAnimationFrame(frame);
}
addEventListener('resize', size);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
size(); home(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
