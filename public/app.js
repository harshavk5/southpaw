'use strict';
const $ = s => document.querySelector(s), stage = $('#stage'), cv = $('#c'), g = cv.getContext('2d');
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('southpaw:' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('southpaw:' + k, JSON.stringify(v)); } catch { /* private mode: play on without saving */ } }
};
const OPTIONS = {reach: ['Short', 'Medium', 'Long'], pace: ['Gentle', 'Normal'], sound: ['On', 'Off'], buzz: ['On', 'Off'], roast: ['On', 'Off']};
const set = {reach: 1, pace: 1, sound: 0, buzz: 0, roast: 0, ...store.get('settings', {})};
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
  tabla: d => d ? (tone(760, .12, 'triangle', .22, 690), tone(1520, .06, 'sine', .06)) : tone(118, .34, 'sine', .4, 64),
  bell: i => { const f = [330, 440, 554, 659][i]; tone(f, .5, 'sine', .2); tone(f * 2, .3, 'sine', .06); }
};

/* ---------- Roasts: one for every life lost ---------- */
let burning = 0, rested = 0; const jab = () => (Game?.coder && Math.random() < .75 ? roastSh : roast)();
function burn() { if (set.roast || state !== 'play') return; const b = $('#burn'); b.textContent = jab(); b.hidden = false; b.className = Game.corner || env.H < 480 ? 'low-burn' : ''; if (!calm.matches) b.animate([{transform: 'scale(.7) rotate(-4deg)'}, {transform: 'scale(1.06) rotate(1deg)', offset: .6}, {transform: 'none'}], 240); clearTimeout(burning); burning = setTimeout(() => b.hidden = true, 3200); }
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- What a game can ask for ---------- */
const env = {
  W: 0, H: 0, get reach() { return Math.min([165, 212, 255][set.reach], env.H * .46, env.W * .72); }, get pace() { return set.pace ? 1 : .62; },
  play: (s, n) => { sounds[s](n); if (s === 'bad') burn(); }, buzz: ms => { if (!set.buzz && navigator.vibrate) navigator.vibrate(ms); },
  hud(a, b) { if ($('#score').textContent !== String(a)) { $('#score').textContent = a; $('#score').classList.toggle('wide', String(a).length > 6); } if ($('#side').innerText !== b) $('#side').innerText = b; },
  load: (k, d) => store.get(Game.id + ':' + k, d), save: (k, v) => store.set(Game.id + ':' + k, v), say: t => { $('#live').textContent = t; },
  best(n) { const old = store.get(Game.id + ':best', 0); if (n > old) store.set(Game.id + ':best', n); return n > old; },
  over(n, why, o = {}) { if (state !== 'play') return;
    if (o.unit) { const k = Game.id + ':best', was = store.get(k, null), better = was === null || (o.low ? n < was : n > was), b = better ? n : was, say = x => `${x} ${o.unit}${x === 1 ? '' : 's'}${o.tail || ''}`; if (better) store.set(k, n); return show('panel', say(n), `${why} ${better ? 'That’s your best so far.' : `Your best is ${say(b)}.`}`, [['Play again', () => play(Game)], ['All games', home, 1]]); } const old = store.get(Game.id + ':best', 0), top = env.best(n) || (game.score === old && n > 0 && Game.id === 'echo');
    const short = old - n + 1, close = !top && n > 0 && short <= Math.max(3, old * .2);
    show('panel', `${n} ${n === 1 ? 'point' : 'points'}`, `${why} ${top ? 'That’s your best so far. Don’t let it go to your head.' : `Your best is ${old}.${close ? ` ${short} more and you had it.` : ''}`}`, [['Play again', () => play(Game, true)], ['Something else', surprise, 1], ['All games', home, 1]]); const hours = Math.floor((performance.now() + 9e5) / 36e5); if (hours > rested) { rested = hours; $('#pjab').textContent = 'You’ve been here about ' + (hours > 1 ? hours + ' hours' : 'an hour') + '. Your chai is cold and your eyes are dry. The game will wait.'; $('#pjab').hidden = false; } else if (!top && !set.roast) { $('#pjab').textContent = jab(); $('#pjab').hidden = false; } }
};

/* ---------- Screens ---------- */
function only(...ids) { for (const id of ['home', 'sheet', 'settings', 'panel', 'hud', 'hint', 'pause', 'tools', 'burn']) $('#' + id).hidden = !ids.includes(id); }
function show(st, title, text, buttons) {
  state = st; ptr = null; clearTimeout(burning); only('panel'); $('#pjab').hidden = true; $('#ptitle').textContent = title; $('#ptext').textContent = text;
  locked = performance.now() + 450; // a thumb already on the way down shouldn't press a new button
  $('#pbuttons').replaceChildren(...buttons.map(([label, fn, quiet]) => { const b = document.createElement('button'); b.className = quiet ? 'go quiet' : 'go'; b.textContent = label; b.onclick = () => { if (performance.now() > locked) { wake(); fn(); } }; return b; }));
  $('#pbuttons').firstChild.focus({preventScroll: true});
}
function home() { clearTimeout(burning); game = null; state = 'home'; only('home'); pan.born = performance.now(); pan.near = -1; pan.vx = pan.vy = 0; paintMenu(); honey(0, performance.now()); blank(); }
function play(G, again) {
  Game = G; game = new G(env); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (G.intro && !store.get(G.id + ':seen', false)) { show('intro', G.title, G.intro, [['Start', () => { store.set(G.id + ':seen', true); resume(); }], ['All games', home, 1]]); return; }
  const played = store.get('played', []); if (!played.includes(G.id)) store.set('played', [...played, G.id]);
  state = G.hint && !again ? 'ready' : 'play'; $('#hint').textContent = G.hint; controls(); $('#hint').hidden = state !== 'ready';
  game.update(0);
}
function controls() { $('#pause').classList.toggle('corner', !!game.tools || !!Game.corner || env.H < 480); only('hud', 'pause', ...(game.tools ? ['tools'] : [])); $('#hint').hidden = state !== 'ready'; }
function resume() { state = 'play'; last = performance.now(); controls(); }
function pause() { if ((state !== 'play' && state !== 'ready') || !game) return; ptr = null; game.cancel?.();
  show('paused', 'Paused', Game.intro || Game.hint, [['Keep playing', resume], ['Start over', () => { if (Game.saved) store.set(Game.id + ':run', null); play(Game); }, 1], ['All games', home, 1]]); if (game.tools || Game.forever) $('#pbuttons').children[1].remove(); }

/* The home screen: a honeycomb of bubbles. Drag to move it; whatever is under the middle swells. */
const HEX = (() => { const out = [[0, 0]]; for (let k = 1; out.length < MENU.length; k++) { let q = 0, r = -k; for (const [a, b] of [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]) for (let i = 0; i < k; i++) { out.push([q, r]); q += a; r += b; } } return out.slice(0, MENU.length); })();
const pan = {x: 0, y: 0, vx: 0, vy: 0, to: null, born: 0, near: -1}; let grab = null, launching = false, group = store.get('group', 'All');
// Which hexagon each game sits in. With all of them showing, the classics take the middle and each group gets its own slice.
let slot = [], rim = 1;
function arrange() {
  const on = MENU.map((m, i) => i).filter(i => group === 'All' || MENU[i][3] === group), spots = HEX.slice(0, on.length); slot = MENU.map(() => null);
  if (group === 'All') { const mid = on.filter(i => ['Marathon', 'Classics'].includes(MENU[i][3])).length; on.sort((a, b) => (MENU[b][3] === 'Marathon') - (MENU[a][3] === 'Marathon')); const ang = ([q, r]) => Math.atan2(r, q + r / 2); spots.push(...spots.splice(mid).sort((a, b) => ang(a) - ang(b))); }
  on.forEach((i, k) => slot[i] = [...spots[k], k]); rim = Math.max(...spots.map(([q, r]) => Math.hypot(q + r / 2, r * .87)));
}
arrange();
const bubbles = MENU.map(([G, c, icon], i) => { const b = document.createElement('button'); b.className = 'bub'; b.style.setProperty('--c', c); b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${icon}</svg>`; const n = document.createElement('span'); n.textContent = G.title; b.append(n);
  b.onclick = () => { if (!b.dragged) launch(i); }; b.onfocus = () => { if (b.matches(':focus-visible')) { const p = cell(i); pan.to = [-p[0], -p[1]]; } }; $('#field').append(b); return b; });
const step = () => Math.min(116, env.W * .285), cell = i => [step() * (slot[i][0] + slot[i][1] / 2), step() * .87 * slot[i][1]], limit = () => step() * Math.max(1, rim);
const focal = () => [env.W * .47, env.H < 480 ? env.H * .56 : env.H * .6];
function place(i, now) { // where a bubble sits, and how big it is
  const [cx, cy] = cell(i), x = cx + pan.x, y = cy + pan.y, d = Math.hypot(x / (env.W * .62), y / (env.H * .36)), k = clamp(d, 0, 1.5), size = Math.max(.24, 1.16 - .62 * k * k), pull = 1 - .2 * Math.max(0, k - .45), f = focal(), grow = calm.matches ? 1 : clamp((now - pan.born - Math.min(24, slot[i][2]) * 20) / 320, 0, 1), pop = grow === 1 ? 1 : 1 + 2.2 * (grow - 1) ** 3 + 1.2 * (grow - 1) ** 2;
  return {x: f[0] + x * pull, y: f[1] + y * pull, s: size * Math.max(0, pop) * step() / 116, d};
}
function info(G) { const best = store.get(G.id + ':best', 0); if (G.saved && store.get(G.id + ':run', null) || G.forever && store.get(G.id + ':save', null)) return 'Saved. Tap to carry on'; const to = G.gesture === 'Pull' ? 'Pull and let go' : `${G.gesture} to play`; if (!best) return to; return `${to}. ` + ({slippery: `You’re on level ${best + 1}`, maze: `You’re on maze ${best + 1}`, golf: `Best round ${best} shots`, night: `${best} of 5 endings found`, lamps: `Longest streak ${best} ${best === 1 ? 'day' : 'days'}`, chain: `Longest chain ${best} words`, chai: `${best} ${best === 1 ? 'star' : 'stars'} earned`, bore: `Deepest ${best} m`, bhoot: `Best ${best}`, deck: `Best ${best} incidents`}[G.id] || `Best ${best}`); }
function honey(dt, now) {
  if (pan.to) { const k = calm.matches ? 1 : Math.min(1, dt * 9); pan.x += (pan.to[0] - pan.x) * k; pan.y += (pan.to[1] - pan.y) * k; pan.vx = pan.vy = 0; if (Math.hypot(pan.to[0] - pan.x, pan.to[1] - pan.y) < .5) pan.to = null; }
  else if (!grab?.moved) { pan.x += pan.vx * dt; pan.y += pan.vy * dt; const q = Math.exp(-dt * 4.2); pan.vx *= q; pan.vy *= q; const lim = limit(), r = Math.hypot(pan.x, pan.y); if (r > lim) { const k = Math.min(1, dt * 9) * (1 - lim / r); pan.x -= pan.x * k; pan.y -= pan.y * k; }
    if (!grab && Math.hypot(pan.vx, pan.vy) < 34) { let b = null, m = 1e9; bubbles.forEach((_, i) => { if (!slot[i]) return; const p = cell(i), d = Math.hypot(p[0] + pan.x, p[1] + pan.y); if (d < m) { m = d; b = p; } }); pan.x += (-b[0] - pan.x) * Math.min(1, dt * 7); pan.y += (-b[1] - pan.y) * Math.min(1, dt * 7); } }
  let near = 0, least = 9; bubbles.forEach((b, i) => { if (!slot[i]) { b.style.visibility = 'hidden'; return; } const p = place(i, now), out = p.y < -70 || p.y > env.H + 70 || p.x < -70 || p.x > env.W + 70; b.style.visibility = out ? 'hidden' : ''; if (out) return; b.style.opacity = env.H > 480 ? clamp((p.y - 188) / 46, 0, 1) : clamp((p.y - 78) / 26, 0, 1); if (p.d < least) { least = p.d; near = i; } b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${p.s.toFixed(3)})`; b.style.zIndex = Math.round(100 - p.d * 40); b.lastChild.style.opacity = clamp((p.s * 116 / step() - .62) * 6, 0, 1); });
  if (near !== pan.near) { if (pan.near >= 0 && grab?.moved) { env.buzz(5); sounds.click && tone(640, .03, 'sine', .04); } pan.near = near; const [G, c] = MENU[near]; $('#pickname').textContent = G.title; $('#pickname').style.setProperty('--c', c); $('#pickinfo').textContent = info(G); }
}
$('#field').addEventListener('pointerdown', e => { if (launching || grab) return; grab = {id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false}; pan.vx = pan.vy = 0; pan.to = null; bubbles.forEach(b => b.dragged = false); });
addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) < 9) return; if (!grab.moved) { grab.moved = true; grab.x = e.clientX; grab.y = e.clientY; bubbles.forEach(b => b.dragged = true); }
  const now = performance.now(), dt = Math.max(.004, (now - grab.t) / 1000), dx = e.clientX - grab.x, dy = e.clientY - grab.y, r = Math.hypot(pan.x, pan.y), lim = limit(), soft = r > lim ? .4 : 1; pan.x += dx * soft; pan.y += dy * soft; pan.vx = pan.vx * .6 + dx / dt * .4; pan.vy = pan.vy * .6 + dy / dt * .4; grab.x = e.clientX; grab.y = e.clientY; grab.t = now; });
const letGo = e => { if (!grab || e.pointerId !== grab.id) return; if (performance.now() - grab.t > 90 || !grab.moved) pan.vx = pan.vy = 0; const m = 1500, v = Math.hypot(pan.vx, pan.vy); if (v > m) { pan.vx *= m / v; pan.vy *= m / v; } grab = null; };
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
// The chosen bubble grows until it fills the screen, then the game is there behind it.
function launch(i) {
  if (launching) return; wake(); const [G, c] = MENU[i], start = () => G.open ? words(G) : play(G); store.set('last', G.id); if (calm.matches) return start();
  launching = true; const p = place(i, performance.now()), z = $('#zoom'), far = Math.hypot(Math.max(p.x, env.W - p.x), Math.max(p.y, env.H - p.y)) / 50 + .5, at = s => `translate(${p.x}px,${p.y}px) scale(${s})`; z.style.background = c; z.style.visibility = 'visible'; env.buzz(12); tone(330, .22, 'sine', .1, 660);
  z.animate([{transform: at(p.s)}, {transform: at(far)}], {duration: 330, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards'}).finished.then(() => { launching = false; start(); return z.animate([{opacity: 1}, {opacity: 0}], {duration: 220}).finished; }).finally(() => { launching = false; z.style.visibility = 'hidden'; z.getAnimations().forEach(a => a.cancel()); });
}
function surprise() { const p = store.get('played', []), all = MENU.map((_, i) => i).filter(i => MENU[i][0] !== Game && (group === 'All' || MENU[i][3] === group)), fresh = all.filter(i => !p.includes(MENU[i][0].id)), i = any(fresh.length ? fresh : all); if (!slot[i]) return; const c = cell(i); pan.x = -c[0]; pan.y = -c[1]; pan.to = null; if (state !== 'home') home(); launch(i); }
function paintMenu() { const n = slot.filter(Boolean).length; $('#group').textContent = `${group} ${n}`; $('#tally').textContent = `${store.get('played', []).filter(id => MENU.some(m => m[0].id === id)).length} of ${MENU.length} tried`; }
$('#group').onclick = () => { wake(); group = GROUPS[(GROUPS.indexOf(group) + 1) % GROUPS.length]; store.set('group', group); arrange(); Object.assign(pan, {x: 0, y: 0, vx: 0, vy: 0, to: null, near: -1, born: performance.now()}); paintMenu(); tone(520, .08, 'sine', .08); };
$('#dice').onclick = () => { if (!launching) surprise(); };
function words(G) { // games made of text and buttons
  Game = G; game = null; state = 'words'; only('sheet'); const ui = v => { const sheet = $('#sheet'); locked = performance.now() + 250; $('#stitle').textContent = v.title; $('#stitle').hidden = !v.title; $('#stext').textContent = v.text; $('#snote').textContent = v.note || ''; $('#snote').hidden = !v.note; $('#sform').hidden = !v.input; $('#sform').onsubmit = e => { e.preventDefault(); const w = $('#sword').value; $('#sword').value = ''; v.input(w); };
    $('#sgo').replaceChildren(...[...(v.go || []), ['All games', home, 1]].map(([t, fn, quiet]) => { const b = document.createElement('button'); b.className = quiet ? 'go quiet' : 'go'; b.textContent = t; b.onclick = () => { if (performance.now() > locked) { wake(); fn(); } }; return b; })); sheet.scrollTop = 0; if (v.input) $('#sword').focus({preventScroll: true}); };
  Object.assign(ui, {play: env.play, best: env.best, load: env.load, save: env.save}); G.open(ui);
}
function settings() { state = 'settings'; only('settings'); paint(); }
function paint() {
  document.querySelectorAll('.opt').forEach(b => { b.querySelector('b').textContent = OPTIONS[b.dataset.set][set[b.dataset.set]]; });
  $('#arc').style.width = $('#arc').style.height = env.reach + 34 + 'px';
  $('#pause').style.bottom = `calc(${env.reach + 62}px + env(safe-area-inset-bottom))`;
}
document.querySelectorAll('.opt').forEach(b => b.onclick = () => { const k = b.dataset.set; set[k] = (set[k] + 1) % OPTIONS[k].length; store.set('settings', set); paint(); wake(); if (k === 'sound') tone(523, .15); if (k === 'buzz') env.buzz(30); });
document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => ({home, settings, undo: () => game.undo(), restart: () => game.restart()})[b.dataset.act]());
$('#pause').onclick = pause;

/* ---------- One thumb at a time ---------- */
const at = e => { const r = stage.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || !game || (state !== 'play' && state !== 'ready')) return;
  wake(); const p = at(e);
  if (p.x < 10 && e.pointerType === 'touch') return; // the palm wrapping round the phone's edge
  if (ptr !== null) return; // ignore a second touch while the thumb is down
  ptr = e.pointerId; try { stage.setPointerCapture(ptr); } catch { /* pointer already gone */ }
  if (state === 'ready') { state = 'play'; $('#hint').hidden = true; if (Game.wait) return; }
  game.down?.(p);
});
stage.addEventListener('pointermove', e => { if (e.pointerId === ptr && state === 'play') game.move?.(at(e)); });
stage.addEventListener('pointerup', e => { if (e.pointerId === ptr) { ptr = null; if (state === 'play') game.up?.(at(e)); } });
stage.addEventListener('pointercancel', e => { if (e.pointerId === ptr) { ptr = null; game?.cancel?.(); } });
// Stops scrolling, zooming and, where the browser allows, the left-edge "back" swipe during play.
stage.addEventListener('touchstart', e => { if (game && !e.target.closest('button')) e.preventDefault(); }, {passive: false});
document.addEventListener('contextmenu', e => e.preventDefault());

const KEYS = {w: 'up', a: 'left', s: 'down', d: 'right', ' ': 'act', z: 'undo', 1: 'one', 2: 'two', 3: 'three', 4: 'four', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};
const onKey = down => e => {
  if (e.key === 'Escape' && down) { state === 'paused' ? resume() : pause(); return; }
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || !game || (state !== 'play' && state !== 'ready') || e.target.closest?.('button')) return;
  e.preventDefault(); wake(); if (state === 'ready') { state = 'play'; $('#hint').hidden = true; if (Game.wait) return; }
  if (k === 'act' ? !e.repeat : down) game.key?.(k, down);
};
addEventListener('keydown', onKey(true)); addEventListener('keyup', onKey(false));

/* ---------- Loop ---------- */
let dpr = 1;
function blank() { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2b2250'; g.fillRect(0, 0, cv.width, cv.height); }
function size() {
  dpr = Math.min(2, devicePixelRatio || 1); env.W = stage.clientWidth; env.H = stage.clientHeight;
  cv.width = env.W * dpr; cv.height = env.H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); paint();
  if (state === 'home') { pan.near = -1; blank(); } else if (game) game.draw(g);
}
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .05); last = now;
  if (state === 'home') honey(dt, now);
  if (game && (state === 'play' || state === 'ready')) { if (state === 'play') game.update(dt); if (game) { g.setTransform(dpr, 0, 0, dpr, 0, 0); game.draw(g); } }
  requestAnimationFrame(frame);
}
addEventListener('resize', size);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const lastPlayed = MENU.findIndex(m => m[0].id === store.get('last', '')); if (GROUPS.indexOf(group) < 0) { group = 'All'; arrange(); } if (lastPlayed > 0 && slot[lastPlayed]) { size(); const p = cell(lastPlayed); pan.x = -p[0]; pan.y = -p[1]; }
size(); home(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
