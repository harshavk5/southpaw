'use strict';
/* Eight board games that share one frame: the board is scaled to fit, and touches anywhere count. */
function board(id, title, gesture, hint, W, H, bg, make) {
  class Board {
    constructor(e) { this.e = e; this.b = make(e); }
    get fit() { const {W: w, H: hh} = this.e, s = Math.min(w / W, (hh - 162) / H); return {s, x: (w - W * s) / 2, y: 88 + (hh - 162 - H * s) / 2}; }
    at(p) { const f = this.fit; return [(p.x - f.x) / f.s, (p.y - f.y) / f.s]; }
    down(p) { this.b.tap?.(...this.at(p)); } move(p) { this.b.drag?.(...this.at(p)); } up() { this.b.up?.(); } cancel() { this.b.stop ? this.b.stop() : this.b.up?.(); }
    key(k, d) { if (k === 'act') d ? this.b.tap?.(W / 2, H / 2, true) : this.b.up?.(); else if (d) this.b.dir?.(k); }
    update(dt) { this.b.tick(dt * this.e.pace); }
    draw(g) { const f = this.fit; g.fillStyle = bg; g.fillRect(0, 0, this.e.W, this.e.H); g.save(); g.translate(f.x, f.y); g.scale(f.s, f.s); g.beginPath(); g.rect(0, 0, W, H); g.clip(); this.b.draw(g); g.restore(); }
  }
  return Object.assign(Board, {id, title, gesture, hint, corner: true});
}
const lerpTo = (a, b, k) => a + (b - a) * Math.min(1, k);

const Pinball = board('pinball', 'Thumb Pinball', 'Tap', 'Tap anywhere to flip both flippers. Hold to keep them up. You get three balls.', 400, 640, C.ink, e => {
  const W = 400, H = 640, B = [[120, 180, 30], [280, 180, 30], [200, 280, 34], [90, 350, 18], [310, 350, 18]]; let b, s = 0, left = 3, f = 0, hold = false; const fresh = () => b = {x: rnd(150, 250), y: 50, vx: rnd(-60, 60), vy: 0}; fresh();
  const seg = (x1, y1, x2, y2, kick) => { const dx = x2 - x1, dy = y2 - y1, k = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy), 0, 1), px = x1 + dx * k, py = y1 + dy * k, nx = b.x - px, ny = b.y - py, d = Math.hypot(nx, ny) || 1; if (d >= 15) return; const vn = (b.vx * nx + b.vy * ny) / d; b.x = px + nx / d * 15; b.y = py + ny / d * 15; if (vn < 0) { b.vx -= 1.5 * vn * nx / d; b.vy -= 1.5 * vn * ny / d; } if (kick && ny < 0) { b.vy -= 520 * k + 120; b.vx += (x1 < 200 ? 1 : -1) * 70; } };
  const flips = () => { const a = .42 - f * .9; return [[95, 545, 95 + Math.cos(a) * 82, 545 + Math.sin(a) * 82], [305, 545, 305 - Math.cos(a) * 82, 545 + Math.sin(a) * 82]]; };
  return {tap() { hold = true; e.play('click'); }, up() { hold = false; }, tick(dt) {
    for (let i = 0; i < 5 && left > 0; i++) { const t = dt / 5, o = f; f = clamp(f + (hold ? 14 : -14) * t, 0, 1); b.vy += 620 * t; b.vx = clamp(b.vx, -700, 700); b.vy = clamp(b.vy, -860, 860); b.x += b.vx * t; b.y += b.vy * t; if (b.x < 20 || b.x > W - 20) { b.x = clamp(b.x, 20, W - 20); b.vx *= -.8; } if (b.y < 20) { b.y = 20; b.vy *= -.8; }
      for (const [x, y, r] of B) { const d = Math.hypot(b.x - x, b.y - y); if (d < r + 10) { const nx = (b.x - x) / d, ny = (b.y - y) / d, v = Math.min(0, b.vx * nx + b.vy * ny); b.x = x + nx * (r + 10); b.y = y + ny * (r + 10); b.vx += nx * (260 - v * 1.6); b.vy += ny * (260 - v * 1.6); s += r > 20 ? 10 : 25; e.play('hop'); e.buzz(6); } }
      seg(8, 480, 95, 545); seg(W - 8, 480, 305, 545); flips().forEach(p => seg(...p, f > o)); if (b.y > H + 20) { left--; fresh(); e.play('bad'); e.buzz(50); } }
    e.hud(s, 'Balls ' + left); if (left <= 0) e.over(s, 'That was the last ball.');
  }, draw(g) { B.forEach(([x, y, r]) => { disc(g, x, y, r, C.rose); disc(g, x, y, r * .55, C.lemon); }); g.lineCap = 'round'; g.strokeStyle = '#5b4bb0'; g.lineWidth = 10; g.beginPath(); g.moveTo(8, 480); g.lineTo(95, 545); g.moveTo(W - 8, 480); g.lineTo(305, 545); g.stroke(); g.strokeStyle = C.aqua; g.lineWidth = 14; flips().forEach(p => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); }); disc(g, b.x, b.y, 10, C.paper); }};
});

function maze(w, h, r = Math.random) {
  const c = Array.from({length: w * h}, () => ({r: 1, d: 1, seen: 0})), st = [0]; c[0].seen = 1;
  while (st.length) { const i = st.at(-1), x = i % w, y = Math.floor(i / w), n = Object.values(DIRS).map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < w && b < h && !c[b * w + a].seen); if (!n.length) { st.pop(); continue; } const [a, b] = n[Math.floor(r() * n.length)], j = b * w + a; if (a > x) c[i].r = 0; if (a < x) c[j].r = 0; if (b > y) c[i].d = 0; if (b < y) c[j].d = 0; c[j].seen = 1; st.push(j); }
  return (x, y, dx, dy) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < w && Y < h && (dx ? !c[y * w + Math.min(x, X)].r : !c[Math.min(y, Y) * w + x].d); };
}
const Maze = board('maze', 'Marble Maze', 'Swipe', 'Swipe anywhere. The marble rolls to the next turning. Reach the gold corner, with no timer.', 400, 532, '#2f6f78', e => {
  const w = 9, H = 12, S = 44; let open, x, y, ax, ay, n, st, won = 0, lv = e.load('level', 1); const fresh = () => { open = maze(w, H); x = y = ax = ay = n = won = 0; }; fresh();
  const go = (dx, dy) => { if (won) return; let k = 0; while (open(x, y, dx, dy)) { x += dx; y += dy; k++; if ((x === w - 1 && y === H - 1) || (dx ? open(x, y, 0, 1) || open(x, y, 0, -1) : open(x, y, 1, 0) || open(x, y, -1, 0))) break; } if (k) { n++; e.play('slide'); } if (x === w - 1 && y === H - 1) { won = .8; e.play('good', 2); e.buzz(25); e.best(lv); e.save('level', ++lv); } };
  return {tap(a, b, key) { if (!key) st = [a, b]; }, drag(a, b) { if (!st) return; const dx = a - st[0], dy = b - st[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) > 26) { st = [a, b]; Math.abs(dx) > Math.abs(dy) ? go(Math.sign(dx), 0) : go(0, Math.sign(dy)); } }, up() { st = null; }, dir(k) { if (DIRS[k]) go(...DIRS[k]); }, tick(dt) { ax = lerpTo(ax, x, dt * 14); ay = lerpTo(ay, y, dt * 14); if (won && (won -= dt) <= 0) fresh(); e.hud(won ? lv - 1 : lv, 'Moves ' + n); },
    draw(g) { g.fillStyle = '#d6f3ee'; g.fillRect(0, 0, 400, 532); g.fillStyle = C.lemon; g.fillRect((w - 1) * S + 8, (H - 1) * S + 8, S - 12, S - 12); g.strokeStyle = C.ink; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.rect(2, 2, w * S, H * S); for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) { if (i < w - 1 && !open(i, j, 1, 0)) { g.moveTo((i + 1) * S + 2, j * S + 2); g.lineTo((i + 1) * S + 2, (j + 1) * S + 2); } if (j < H - 1 && !open(i, j, 0, 1)) { g.moveTo(i * S + 2, (j + 1) * S + 2); g.lineTo((i + 1) * S + 2, (j + 1) * S + 2); } } g.stroke(); disc(g, ax * S + S / 2 + 2, ay * S + S / 2 + 2, 13, C.rose); }};
});

const HOLES = [{from: [200, 540], cup: [200, 90], walls: []}, {from: [80, 540], cup: [320, 90], walls: [[0, 300, 240, 30]]}, {from: [200, 540], cup: [200, 80], walls: [[130, 220, 140, 30], [40, 380, 110, 26], [250, 380, 110, 26]]}, {from: [340, 540], cup: [60, 90], walls: [[120, 160, 30, 300], [250, 200, 30, 440]]}, {from: [60, 540], cup: [60, 80], walls: [[0, 300, 300, 26], [200, 160, 26, 140]]}, {from: [200, 560], cup: [200, 300], walls: [[120, 210, 160, 22], [120, 210, 22, 170], [258, 210, 22, 170]]}];
// Moves the ball a little. Returns true when it drops in the cup.
function putt(hole, b, v, t) {
  for (const a of [0, 1]) { b[a] += v[a] * t; const lim = a ? 640 : 400; if (b[a] < 12 || b[a] > lim - 12) { b[a] = clamp(b[a], 12, lim - 12); v[a] *= -.8; } for (const [x, y, w, h] of hole.walls) if (b[0] > x - 9 && b[0] < x + w + 9 && b[1] > y - 9 && b[1] < y + h + 9) { b[a] -= v[a] * t; v[a] *= -.8; } }
  const sp = Math.hypot(...v), q = sp < 9 ? 0 : Math.exp(-1.25 * t); v[0] *= q; v[1] *= q; return Math.hypot(b[0] - hole.cup[0], b[1] - hole.cup[1]) < 15 && sp < 420;
}
const Golf = board('golf', 'Pocket Golf', 'Pull', 'Pull back from anywhere and let go. Pull further to hit harder. Six holes, and fewer shots is better.', 400, 640, '#2c5f45', e => {
  let k = 0, b = [...HOLES[0].from], v = [0, 0], aim = null, sh = 0, tot = 0;
  return {tap(x, y, key) { if (!key && !v[0] && !v[1]) aim = [x, y, x, y]; }, drag(x, y) { if (aim) { aim[2] = x; aim[3] = y; } }, stop() { aim = null; }, up() { if (!aim) return; const dx = aim[0] - aim[2], dy = aim[1] - aim[3], m = Math.hypot(dx, dy); aim = null; if (m > 12) { const p = Math.min(m, 190) * 4.2 / m; v = [dx * p, dy * p]; sh++; e.play('hop'); } },
    tick(dt) { for (let i = 0; i < 6 && (v[0] || v[1]); i++) if (putt(HOLES[k], b, v, dt / 6)) { tot += sh; sh = 0; v = [0, 0]; e.play('good', 2); e.buzz(25); if (++k === HOLES.length) { k--; e.hud(tot, 'Hole 6 of 6'); return e.over(tot, 'Round finished.', {low: true, unit: 'shot'}); } b = [...HOLES[k].from]; } e.hud(tot + sh, `Hole ${k + 1} of ${HOLES.length}`); },
    draw(g) { const h = HOLES[k]; g.fillStyle = '#58ad78'; g.fillRect(0, 0, 400, 640); g.fillStyle = '#4fa06d'; for (let i = 0; i < 8; i += 2) g.fillRect(0, i * 80, 400, 80); disc(g, ...h.cup, 14, C.ink); g.strokeStyle = C.paper; g.lineWidth = 3; g.beginPath(); g.moveTo(...h.cup); g.lineTo(h.cup[0], h.cup[1] - 52); g.stroke(); g.fillStyle = C.rose; g.beginPath(); g.moveTo(h.cup[0], h.cup[1] - 52); g.lineTo(h.cup[0] + 28, h.cup[1] - 43); g.lineTo(h.cup[0], h.cup[1] - 34); g.fill(); g.fillStyle = '#2c5f45'; h.walls.forEach(r => { g.beginPath(); g.roundRect(...r, 8); g.fill(); }); if (aim) { const dx = aim[0] - aim[2], dy = aim[1] - aim[3], q = Math.min(1, 190 / (Math.hypot(dx, dy) || 1)) * .8; for (let i = 1; i < 8; i++) disc(g, b[0] + dx * q * i / 7, b[1] + dy * q * i / 7, 5, C.lemon); } disc(g, ...b, 9, C.paper); }};
});

const Trains = board('trains', 'Train Switch', 'Tap', 'Tap high, middle or low, anywhere across the screen, to set the track. Send each train to its own letter.', 440, 640, '#3f3278', e => {
  const K = [C.rose, C.lemon, C.aqua], Y = [110, 320, 530]; let tr = [], sw = 1, next = 0, s = 0, miss = 0; const pos = t => t.p < 170 ? [t.p, 320] : t.p < 290 ? [t.p, 320 + (Y[t.to] - 320) * (t.p - 170) / 120] : [t.p, Y[t.to]], set = n => { sw = clamp(n, 0, 2); e.play('click'); };
  return {tap(x, y, key) { set(key ? (sw + 1) % 3 : y < 215 ? 0 : y < 425 ? 1 : 2); }, dir(k) { if (k === 'up') set(sw - 1); if (k === 'down') set(sw + 1); }, tick(dt) { if ((next -= dt) <= 0) { tr.push({p: -30, c: Math.floor(rnd(0, 3)), to: null}); next = Math.max(1.15, 2.6 - s * .05); } for (const t of tr) { t.p += dt * (85 + Math.min(110, s * 2.4)); if (t.p >= 168 && t.to === null) t.to = sw; if (t.p > 400) { t.d = 1; if (t.to === t.c) { s++; e.play('good', 1); } else { miss++; e.play('bad'); e.buzz(60); } } } tr = tr.filter(t => !t.d); e.hud(s, 'Mistakes left ' + Math.max(0, 3 - miss)); if (miss >= 3) e.over(s, 'Three trains went the wrong way.'); },
    draw(g) { g.lineCap = g.lineJoin = 'round'; for (const i of [...[0, 1, 2].filter(q => q !== sw), sw]) { g.strokeStyle = i === sw ? C.paper : '#6a59c4'; g.lineWidth = i === sw ? 12 : 7; g.beginPath(); g.moveTo(-10, 320); g.lineTo(170, 320); g.lineTo(290, Y[i]); g.lineTo(390, Y[i]); g.stroke(); } g.textAlign = 'center'; for (const i of [0, 1, 2]) { g.fillStyle = K[i]; g.beginPath(); g.roundRect(384, Y[i] - 46, 70, 92, 12); g.fill(); g.fillStyle = C.ink; g.font = '800 34px Baloo,system-ui'; g.fillText('ABC'[i], 414, Y[i] + 12); } for (const t of tr) { const [x, y] = pos(t); g.fillStyle = K[t.c]; g.beginPath(); g.roundRect(x - 28, y - 19, 56, 38, 11); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); g.fillStyle = C.ink; g.font = '800 25px Baloo,system-ui'; g.fillText('ABC'[t.c], x, y + 9); } }};
});

const Tabla = board('tabla', 'Tabla Tap', 'Tap', 'Tap the big drum on the left or the small one beside it, just as each note reaches its line.', 400, 600, '#4a2045', e => {
  // Both drums sit on the left half, so the thumb never has to cross the phone.
  const P = [0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1], X = [82, 218], LINE = 470; let n = [], t = 0, i = 0, s = 0, run = 0, miss = 0, lit = [0, 0];
  return {tap(x, y, key) { const d = key && n[0] ? n[0].d : x < 150 ? 0 : 1; lit[d] = .15; e.play('tabla', d); e.buzz(8); const k = n.findIndex(q => q.d === d && Math.abs(q.y - LINE) < 56); if (k >= 0) { run++; s += (Math.abs(n[k].y - LINE) < 20 ? 3 : 1) * (1 + Math.floor(run / 10)); n.splice(k, 1); } else run = 0; }, tick(dt) { t += dt; const beat = Math.max(.32, .58 - s * .0008); if (t >= beat) { t -= beat; n.push({d: P[i++ % 16], y: -30}); } n.forEach(q => q.y += dt * 260); const late = n.filter(q => q.y > LINE + 60).length; if (late) { miss += late; run = 0; n = n.filter(q => q.y <= LINE + 60); } lit = lit.map(v => Math.max(0, v - dt)); e.hud(s, `In a row ${run}\nMisses left ${Math.max(0, 10 - miss)}`); if (miss >= 10) e.over(s, 'The tabla player has stopped to stare at you.'); },
    draw(g) { g.fillStyle = '#5c2b56'; g.fillRect(0, 0, 150, 600); g.fillStyle = '#54264e'; g.fillRect(150, 0, 136, 600); [[X[0], 58], [X[1], 44]].forEach(([x, r], d) => { disc(g, x, LINE, r + (lit[d] ? 6 : 0), d ? C.lemon : C.rose); disc(g, x, LINE, r * .8, C.paper); disc(g, x, LINE, r * .36, C.ink); }); n.forEach(q => { const r = q.d ? 24 : 32; disc(g, X[q.d], q.y, r, q.d ? C.lemon : C.rose); disc(g, X[q.d], q.y, r * .4, C.ink); }); }};
});

const Fishing = board('fishing', 'Lazy Fishing', 'Hold', 'Hold to lower the hook, let go to reel it in. Big fish score more. Three old boots and you go home.', 400, 620, '#1c5a7a', e => {
  const fresh = () => { const l = Math.random() < .5; return {x: l ? -40 : 440, y: rnd(180, 570), v: (l ? 1 : -1) * rnd(40, 110), boot: Math.random() < .25, big: Math.random() < .2, c: [C.rose, C.lemon, C.tangerine, C.aqua][Math.floor(rnd(0, 4))]}; }; let hook = 110, hold = false, f = Array.from({length: 6}, () => ({...fresh(), x: rnd(0, 400)})), got = null, s = 0, boots = 0, t = 0;
  return {tap() { hold = true; }, up() { hold = false; }, tick(dt) { t += dt; hook = clamp(hook + (hold && !got ? 190 : -230) * dt, 110, 590); f.forEach(q => { if (q !== got) q.x += q.v * dt; else { q.x = 200; q.y = hook + 14; } }); if (!got) { const k = f.find(q => Math.abs(q.x - 200) < 26 && Math.abs(q.y - hook) < 20); if (k && hook > 130) { got = k; e.play('hop'); e.buzz(12); } } else if (hook <= 112) { if (got.boot) { boots++; e.play('bad'); e.buzz(50); } else { s += got.big ? 5 : 2; e.play('good', got.big ? 2 : 1); } f = f.map(q => q === got ? fresh() : q); got = null; } f = f.map(q => q !== got && (q.x < -60 || q.x > 460) ? fresh() : q); e.hud(s, `Boots ${boots} of 3`); if (boots >= 3) e.over(s, 'Three boots. You could open a shop.'); },
    draw(g) { g.fillStyle = '#ffc58a'; g.fillRect(0, 0, 400, 110); g.fillStyle = '#1c5a7a'; g.fillRect(0, 110, 400, 520); g.fillStyle = '#226a8d'; for (let i = 0; i < 5; i++) g.fillRect(0, 170 + i * 90, 400, 34); g.fillStyle = C.rose; g.beginPath(); g.moveTo(130, 86); g.lineTo(270, 86); g.lineTo(245, 118); g.lineTo(155, 118); g.fill(); g.strokeStyle = C.paper; g.lineWidth = 3; g.beginPath(); g.moveTo(200, 60); g.lineTo(200, hook); g.arc(193, hook, 7, 0, Math.PI); g.stroke(); for (const q of f) { g.save(); g.translate(q.x, q.y); g.scale(q.v < 0 ? -1 : 1, 1); if (q.boot) { g.fillStyle = C.ink; g.beginPath(); g.roundRect(-10, -18, 15, 28, 4); g.fill(); g.beginPath(); g.roundRect(-10, 0, 29, 13, 5); g.fill(); } else { const z = q.big ? 1.7 : 1.1; g.scale(z, z); g.fillStyle = q.c; g.beginPath(); g.ellipse(0, 0, 18, 10, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-14, 0); g.lineTo(-28, -9 + Math.sin(t * 8) * 2); g.lineTo(-28, 9); g.fill(); disc(g, 9, -2, 2.4, C.ink); } g.restore(); } }};
});

const Idli = board('idli', 'Idli Stack', 'Tap', 'Tap to drop each idli on the stack. Whatever hangs over the edge is lost. A perfect drop gives a little back.', 400, 600, '#24716c', e => {
  let st = [{x: 100, w: 200}], m = {x: 0, w: 200, d: 1}, view = 0;
  return {tap() { const t = st.at(-1), a = Math.max(t.x, m.x), b = Math.min(t.x + t.w, m.x + m.w); if (b - a <= 4) { e.play('bad'); e.buzz(60); return e.over(st.length - 1, 'Breakfast is on the floor.'); } const ok = Math.abs(m.x - t.x) < 6, n = ok ? {x: t.x, w: Math.min(200, t.w + 6)} : {x: a, w: b - a}; st.push(n); e.play(ok ? 'good' : 'hop', 1); e.buzz(ok ? 20 : 8); m = {x: st.length % 2 ? 0 : 400 - n.w, w: n.w, d: st.length % 2 ? 1 : -1}; }, tick(dt) { m.x += m.d * (150 + Math.min(200, st.length * 7)) * dt; if (m.x < 0 || m.x + m.w > 400) { m.x = clamp(m.x, 0, 400 - m.w); m.d *= -1; } view = lerpTo(view, Math.max(0, st.length - 11) * 34, dt * 8); e.hud(st.length - 1, `Width ${Math.round(st.at(-1).w / 2)}%`); },
    draw(g) { const D = (q, i, c) => { const y = 540 - i * 34 + view; if (y > 620) return; g.fillStyle = c; g.beginPath(); g.roundRect(q.x, y, q.w, 32, 15); g.fill(); g.fillStyle = 'rgba(26,19,56,.13)'; if (q.w > 34) g.fillRect(q.x + 12, y + 21, q.w - 24, 4); }; g.fillStyle = C.ink; g.beginPath(); g.roundRect(40, 574 + view, 320, 12, 6); g.fill(); st.forEach((q, i) => D(q, i, i % 2 ? '#fffdf5' : '#f1e8cf')); D(m, st.length, C.lemon); }};
});

function press(l, i) { const x = i % 5; [i, x > 0 ? i - 1 : -1, x < 4 ? i + 1 : -1, i - 5, i + 5].forEach(k => { if (k >= 0 && k < 25) l[k] = !l[k]; }); }
function lamps(seed) { let s = seed; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, l = Array(25).fill(false), sol = []; for (let i = 0; i < 25; i++) if (r() < .32) { sol.push(i); press(l, i); } if (!l.some(Boolean)) { press(l, 12); sol.push(12); } return {l, sol}; }
const dayNo = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const Lamps = board('lamps', 'Lamps Out', 'Tap', 'Turn every lamp off. Tapping one flips its neighbours too. There’s a new puzzle each day, and no timer.', 400, 560, '#3a2a63', e => {
  // The grid sits low and to the left, where the thumb is.
  const S = 66, OX = 8, OY = 220, d = dayNo(); let {l} = lamps(d * 7919 % 1e6 + 1), n = 0, cur = 12, won = 0; const at = (x, y) => { const a = Math.floor((x - OX) / S), b = Math.floor((y - OY) / S); return a >= 0 && a < 5 && b >= 0 && b < 5 ? b * 5 + a : -1; }, hit = i => { if (won) return; press(l, i); n++; e.play('bell', l[i] ? 2 : 0); e.buzz(8); if (!l.some(Boolean)) { won = .7; e.play('good', 3); } };
  return {tap(x, y, key) { const i = key ? cur : at(x, y); if (i >= 0) hit(i); }, dir(k) { const v = DIRS[k]; if (v) { const x = clamp(cur % 5 + v[0], 0, 4), y = clamp(Math.floor(cur / 5) + v[1], 0, 4); cur = y * 5 + x; this.keys = 1; } }, tick(dt) { e.hud(n, `Lamps on ${l.filter(Boolean).length}`); if (won && (won -= dt) <= 0) { won = 0; const s = e.load('streak', {last: 0, run: 0}); if (s.last !== d) { s.run = s.last === d - 1 ? s.run + 1 : 1; s.last = d; e.save('streak', s); } e.over(s.run, `Solved in ${n} taps. Come back tomorrow for the next one.`, {unit: 'day', tail: ' in a row'}); } },
    draw(g) { for (let i = 0; i < 25; i++) { const x = OX + (i % 5) * S + S / 2, y = OY + Math.floor(i / 5) * S + S / 2; if (l[i]) { g.globalAlpha = .25; disc(g, x, y, 34, C.lemon); g.globalAlpha = 1; } disc(g, x, y, 25, l[i] ? C.lemon : '#251a45'); disc(g, x, y, 10, l[i] ? '#fff6cf' : '#3a2a63'); if (this.keys && i === cur) { g.strokeStyle = C.paper; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.stroke(); } } }};
});

/* ---------- Games made of words. They fill a sheet with big buttons low on the left. ---------- */
const WORDS = 'apple eagle elephant tiger river rocket table energy yellow window water rabbit train night tree engine echo orange east trumpet tomato onion nest tower rain needle ladder ring garden number road dragon note empty yard door radio oven nine island dawn noodle early yoga arrow wheel lemon net thunder royal light tent idea anchor rope pencil lion north hill lake kite elbow whale ear moon novel leaf forest test truck kettle earth hammer rust tunnel lock key yak king goat toast sugar rose engineer salt tea art urban unit violin zebra army xylophone quilt jungle camel box fox cup plum bulb club web guitar hip sheep path fish hat'.split(' ');
const chainOk = (w, used) => !/^[a-z]{3,}$/.test(w) ? 'Use one word of three letters or more.' : used.includes(w) ? 'That one’s been used.' : used.at(-1).at(-1) !== w[0] ? `It has to start with ${used.at(-1).at(-1).toUpperCase()}.` : '';
const any = a => a[Math.floor(Math.random() * a.length)], mix = a => [...a].map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const Chain = {id: 'chain', title: 'Word Chain', gesture: 'Type', open(ui) { const used = [any(WORDS)], turn = m => ui({title: used.at(-1), text: m || `Now a word that starts with ${used.at(-1).at(-1).toUpperCase()}. ${used.length > 1 ? `${used.length} words so far.` : 'It trusts you on spelling.'}`, input: w => { w = w.trim().toLowerCase(); const bad = chainOk(w, used); if (bad) return turn(bad); used.push(w); ui.play('hop'); const r = WORDS.filter(x => !used.includes(x) && x[0] === w.at(-1)); if (!r.length) { ui.best(used.length); ui.play('good', 3); return ui({title: 'You win', text: `It couldn’t follow “${w}”. ${used.length} words in all.`, go: [['Play again', () => Chain.open(ui)]]}); } used.push(any(r)); turn(); }}); turn(); }};
const TRIVIA = [['Which planet has the shortest day?', 'Jupiter', 'Mars', 'Venus'], ['Which Indian state has the longest coastline?', 'Gujarat', 'Tamil Nadu', 'Kerala'], ['What gas do plants take in to make food?', 'Carbon dioxide', 'Oxygen', 'Nitrogen'], ['How many bits are in a byte?', '8', '16', '4'], ['Which is the largest ocean?', 'Pacific', 'Atlantic', 'Indian'], ['What does a barometer measure?', 'Air pressure', 'Humidity', 'Wind speed'], ['Which metal is liquid at room temperature?', 'Mercury', 'Lead', 'Tin'], ['How many strings does a standard violin have?', '4', '6', '5'], ['Which river flows through Hyderabad?', 'Musi', 'Krishna', 'Godavari'], ['What’s the hardest natural material?', 'Diamond', 'Granite', 'Quartz'], ['Which blood cells fight infection?', 'White', 'Red', 'Platelets'], ['How long is a marathon?', '42.195 km', '40 km', '45.5 km'], ['Which of these is a prime number?', '29', '27', '21'], ['Which language has the most native speakers?', 'Mandarin Chinese', 'English', 'Hindi'], ['How many hearts does an octopus have?', '3', '1', '8'], ['Which is the smallest prime number?', '2', '1', '3']];
const Quiz = {id: 'quiz', title: 'Pass the Phone', gesture: 'Tap', open(ui) { const Q = mix(TRIVIA).slice(0, 10), sc = [0, 0]; let i = 0; const ask = () => { if (i === Q.length) return ui({title: sc[0] === sc[1] ? 'A draw' : `Player ${sc[0] > sc[1] ? 1 : 2} wins`, text: `${sc[0]} to ${sc[1]}.`, go: [['Rematch', () => Quiz.open(ui)]]}); const p = i % 2, [q, ...a] = Q[i]; ui({title: `Player ${p + 1}`, text: q, note: `Question ${i + 1} of ${Q.length}. Score ${sc[0]} to ${sc[1]}.`, go: mix(a).map(x => [x, () => { const ok = x === a[0]; sc[p] += ok; i++; ui.play(ok ? 'good' : 'bad', 1); ui({title: ok ? 'Correct' : 'Not quite', text: ok ? `It’s ${a[0]}.` : `The answer is ${a[0]}.`, go: [[i < Q.length ? `Pass to player ${i % 2 + 1}` : 'See who won', ask]]}); }])}); }; ask(); }};
/* Story format: "# scene", then text, then "- choice > scene". A line starting ENDING: closes it. */
const ONCALL = `# wake
3:07 AM. Your phone buzzes across the nightstand like it has somewhere to be. "CRITICAL: checkout error rate 41%."
You have been asleep for ninety-four minutes. A personal best this week.
- Open the laptop and look > look
- Restart checkout from your phone, half asleep > restart
- Post in the incident channel first > channel
# restart
You restart it. Errors drop to zero. You feel like a god for four minutes.
Then they come back, and the logs that would have explained why went with the old process.
- Admit it in the channel and start properly > channel
- Restart it again. It worked once > again
# again
You restart it eleven times. By 5 AM you are no longer an engineer. You are a cron job with feelings.
In the morning somebody writes a script that does what you did. It is four lines long. They name it after you.
ENDING: The human cron job.
# channel
"Looking at checkout errors. Next update in 15 minutes." It takes nine seconds to type and buys you a quarter of an hour in which nobody asks for an update.
- Check what changed tonight > changed
- Dive into the database. It is always the database > db
# look
Graphs. So many graphs. Forty-one panels, and thirty-nine were built for a reorganisation that no longer exists. The two that matter: errors up at 2:58, connections flat at exactly 100.
- Exactly 100 is suspicious. Follow that > pool
- Tell the channel before going further > channel
# db
You spend forty minutes on a slow query that has been slow since the last World Cup. It is innocent. The database looks at you the way a cat looks at a closed door.
- Step back. What changed tonight? > changed
- Add a bigger database > bigger
# bigger
The bigger database takes thirty-five minutes to come up and has the same limit of 100 connections, because you copied the config. Of course you copied the config.
- Fine. What changed tonight? > changed
# changed
One deploy, at 2:55. The message says "tiny fix, safe". You feel a chill older than language.
It opens a connection per request and, in a bold stylistic choice, never closes them.
- Roll it back > rollback
- Fix the bug live. It is one line > live
# pool
The connection pool is full. Something is taking connections and not giving them back. At 2:55 there was a deploy labelled "tiny fix, safe".
- Roll it back > rollback
- Raise the limit to 1000 and go to bed > thousand
# thousand
It holds. You sleep. At 6:40 it reaches 1000 and takes the database down with it, along with billing, login, and the coffee machine that somebody put on the network.
ENDING: Technically, you did reduce the number of alerts.
# live
You fix the line. You also, at 3:51 AM, delete a bracket. Checkout is now down in a completely new way, which you are told is called learning.
- Roll everything back, including your pride > rollback
# rollback
Two minutes. Errors fall to zero. You wait ten more, because you have been hurt before. They stay there.
- Close the laptop. Heroes sleep > hero
- Write four lines while you still remember > notes
# hero
You sleep. In the review nobody can say what happened, so the action item is "be more careful". The same deploy goes out on Thursday.
ENDING: See you Thursday.
# notes
What happened, when, what fixed it, and one question: why could a connection leak reach production at 3 AM with nobody watching?
- In the review, ask who wrote the bad deploy > blame
- In the review, ask what would have caught it > guard
# blame
It was the new person. They go quiet, and stay quiet. In March they spot something odd before a release and decide not to mention it.
ENDING: The outage in March.
# guard
A test that counts open connections. A canary that takes 5% of traffic for ten minutes. An alert at 80 rather than at 100. No names in the document at all.
Four months later the same bug ships again. The canary catches it at 2:58 AM and rolls it back by itself. Your phone does not ring. You find out at breakfast.
ENDING: The best on-call story is the one you slept through.`;
function parseStory(s) { const o = {}; let c = null; s.split('\n').forEach(l => { const a = l.match(/^#\s*(\S+)/), b = l.match(/^-\s*(.+?)\s*>\s*(\S+)\s*$/); if (a) c = o[a[1]] = {t: [], go: []}; else if (b) c.go.push([b[1], b[2]]); else if (/^ENDING:/.test(l)) c.end = l.slice(7).trim(); else if (l.trim()) c.t.push(l.trim()); }); return o; }
const Night = {id: 'night', title: '3 AM', gesture: 'Choose', open(ui) { const s = parseStory(ONCALL), ends = Object.values(s).filter(c => c.end).length, go = k => { const c = s[k]; if (!c.end) return ui({title: '', text: c.t.join('\n\n'), go: c.go.map(([t, n]) => [t, () => { ui.play('click'); go(n); }])}); const seen = ui.load('ends', []); if (!seen.includes(k)) { seen.push(k); ui.save('ends', seen); } ui.best(seen.length); ui({title: c.end, text: c.t.join('\n\n'), note: `You’ve found ${seen.length} of ${ends} endings.`, go: [['Wake up again', () => go('wake')]]}); }; go('wake'); }};

/* The menu, from the middle outwards. Icons are drawn on a 48 by 48 grid. */
const MENU = [
  [Lighthouse, '#ff8a3d', '<path d="M19 42l3-24h8l3 24z"/><path d="M20 10h12v7H20z"/><path d="M30 12l15-6v15zM22 12L7 6v15z" opacity=".5"/>'],
  [Kites, '#8fc1ff', '<path d="M24 5l12 14-12 15-12-15z"/><path d="M24 34c5 3-4 5 1 10" fill="none" stroke="#1a1338" stroke-width="3"/>'],
  [Goat, '#c3a2ff', '<circle cx="24" cy="33" r="10" fill="none" stroke="#1a1338" stroke-width="4"/><path d="M24 33V19M17 19h14" stroke="#1a1338" stroke-width="4"/><path d="M20 16c-8 0-9-8-5-11M28 16c8 0 9-8 5-11" fill="none" stroke="#1a1338" stroke-width="4"/>'],
  [Lily, '#ff6b8f', '<path d="M24 26L42 18A19 13 0 1 1 33 15z"/><circle cx="17" cy="15" r="5"/><circle cx="27" cy="12" r="5"/>'],
  [Slippery, '#4fd0c6', '<ellipse cx="24" cy="26" rx="13" ry="17"/><ellipse cx="24" cy="30" rx="8" ry="11" fill="#f3eeff"/><path d="M20 19h8l-4 6z" fill="#ff8a3d"/><path d="M12 42h9M27 42h9" stroke="#1a1338" stroke-width="4"/>'],
  [Echo, '#ffd84d', '<path d="M24 6c9 0 12 7 12 15 0 7 2 10 5 13H7c3-3 5-6 5-13 0-8 3-15 12-15z"/><circle cx="24" cy="39" r="5"/>'],
  [Pinball, '#7ee0a1', '<circle cx="24" cy="15" r="9"/><path d="M6 32l14 8M42 32l-14 8" stroke="#1a1338" stroke-width="7"/>'],
  [Golf, '#b4e35a', '<path d="M20 6l18 8-18 8z"/><path d="M20 6v32" stroke="#1a1338" stroke-width="4"/><ellipse cx="22" cy="40" rx="14" ry="4"/>'],
  [Fishing, '#6fd6ff', '<path d="M6 24c8-13 21-13 28 0-7 13-20 13-28 0z"/><path d="M32 24l11-9v18z"/><circle cx="15" cy="21" r="2.5" fill="#f3eeff"/>'],
  [Trains, '#ffb3c7', '<rect x="10" y="7" width="28" height="28" rx="8"/><rect x="15" y="13" width="18" height="9" rx="2" fill="#f3eeff"/><circle cx="17" cy="29" r="2.5" fill="#f3eeff"/><circle cx="31" cy="29" r="2.5" fill="#f3eeff"/><path d="M15 36l-5 7M33 36l5 7" stroke="#1a1338" stroke-width="4"/>'],
  [Tabla, '#ffa8e0', '<path d="M9 17h30l-4 23H13z"/><ellipse cx="24" cy="16" rx="16" ry="7" fill="#f3eeff"/><ellipse cx="24" cy="16" rx="6" ry="3"/>'],
  [Idli, '#ffe9b0', '<rect x="8" y="32" width="32" height="9" rx="4.5"/><rect x="11" y="21" width="26" height="9" rx="4.5"/><rect x="17" y="10" width="20" height="9" rx="4.5"/>'],
  [Maze, '#9fe8d8', '<path d="M8 8h32v32H16V16h16v16h-8v-8" fill="none" stroke="#1a1338" stroke-width="5"/>'],
  [Lamps, '#ffcf6b', '<path d="M24 5a13 13 0 0 1 7 24v5H17v-5a13 13 0 0 1 7-24z"/><path d="M18 38h12M20 43h8" stroke="#1a1338" stroke-width="3.5"/>'],
  [Night, '#b8b4ff', '<path d="M30 6a18 18 0 1 0 12 26A15 15 0 0 1 30 6z"/><path d="M33 9h9l-9 10h9" fill="none" stroke="#1a1338" stroke-width="3.5"/>'],
  [Quiz, '#ff9f80', '<path d="M16 17c0-12 17-11 17 0 0 7-9 7-9 14" fill="none" stroke="#1a1338" stroke-width="6"/><circle cx="24" cy="40" r="4"/>'],
  [Chain, '#c9f07a', '<rect x="5" y="16" width="22" height="16" rx="8" fill="none" stroke="#1a1338" stroke-width="5"/><rect x="21" y="16" width="22" height="16" rx="8" fill="none" stroke="#1a1338" stroke-width="5"/>'],
];
if (typeof module !== 'undefined') module.exports = {maze, lamps, press, HOLES, putt, chainOk, parseStory, ONCALL, MENU, TRIVIA};
