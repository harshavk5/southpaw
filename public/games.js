'use strict';
/* Each game uses one gesture and never needs a precise spot on the screen,
   so a thumb, a knuckle or a finger on a phone lying flat all work. */
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const C = {night:'#2b2250', ink:'#1a1338', paper:'#f3eeff', tangerine:'#ff8a3d', rose:'#ff6b8f', lemon:'#ffd84d', aqua:'#4fd0c6'};
const disc = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };

/* ---------- Slide: Lighthouse ---------- */
class Lighthouse {
  constructor(e) { this.e = e; this.a = Math.PI / 4; this.want = this.a; this.boats = []; this.lamps = 3; this.t = 0; this.next = .4; this.fx = []; this.score = 0; }
  get rocks() { return this.e.reach + 34; }
  get half() { return .15 - Math.min(.04, this.score * .0012); }
  aim(p) { this.want = clamp(Math.atan2(this.e.H - p.y, Math.max(1, p.x)), .06, 1.51); }
  down(p) { this.aim(p); }
  move(p) { this.aim(p); }
  key(k) { if (k === 'up') this.want = clamp(this.want + .12, .06, 1.51); if (k === 'down') this.want = clamp(this.want - .12, .06, 1.51); }
  update(dt) {
    const e = this.e, pace = e.pace, far = Math.hypot(e.W, e.H);
    this.t += dt; this.a += (this.want - this.a) * Math.min(1, dt * 14);
    if ((this.next -= dt * pace) <= 0) {
      // Start each boat just off screen along its own bearing.
      const a = rnd(.16, 1.42), edge = Math.min(e.W / Math.cos(a), e.H * .86 / Math.sin(a)), big = this.score > 8 && Math.random() < .25;
      this.boats.push({a, r: Math.max(edge + 24, this.rocks + 150), lit: 0, need: big ? 1.5 : .75, big, s: rnd(.9, 1.15), away: 0});
      this.next = Math.max(.95, 2.7 - this.score * .045);
    }
    const speed = (26 + Math.min(34, this.score * .8)) * pace;
    let together = 0;
    for (const b of this.boats) {
      const inBeam = Math.abs(b.a - this.a) < this.half + (b.big ? .05 : .03);
      if (b.away) { b.r += dt * 170; b.away += dt; continue; }
      if (inBeam) b.lit += dt;
      b.r -= dt * speed * b.s * (b.big ? .7 : 1) * (inBeam ? .35 : 1);
      if (b.lit >= b.need) { b.away = .01; together++; }
      else if (b.r < this.rocks) { b.dead = true; this.lamps--; this.fx.push({x: this.x(b), y: this.y(b), t: 0, bad: 1}); e.play('bad'); e.buzz(60); }
    }
    if (together) { this.score += together > 1 ? together * 2 : 1; e.play('good', together); e.buzz(12); }
    this.boats = this.boats.filter(b => !b.dead && b.r < far + 60);
    this.fx = this.fx.filter(f => (f.t += dt) < .7);
    e.hud(this.score, 'Lamps ' + this.lamps);
    if (this.lamps <= 0) e.over(this.score, 'Three boats hit the rocks.');
  }
  x(b) { return Math.cos(b.a) * b.r; }
  y(b) { return this.e.H - Math.sin(b.a) * b.r; }
  draw(g) {
    const {W, H} = this.e, far = Math.hypot(W, H);
    g.fillStyle = '#173f57'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#205069'; g.lineWidth = 3;
    for (let r = this.rocks + 60; r < far; r += 62) { g.beginPath(); g.arc(0, H, r + Math.sin(this.t * .8 + r) * 4, -Math.PI / 2, 0); g.stroke(); }
    const beam = g.createRadialGradient(0, H, 30, 0, H, far);
    beam.addColorStop(0, 'rgba(255,216,77,.95)'); beam.addColorStop(1, 'rgba(255,216,77,.12)');
    g.fillStyle = beam; g.beginPath(); g.moveTo(0, H); g.arc(0, H, far, -this.a - this.half, -this.a + this.half); g.fill();
    for (const b of this.boats) {
      const x = this.x(b), y = this.y(b), s = b.big ? 1.55 : 1, k = clamp(b.lit / b.need, 0, 1);
      g.save(); g.translate(x, y); g.scale(s * (b.away ? 1 : -1), s);
      g.fillStyle = b.away ? C.aqua : C.paper; g.beginPath(); g.moveTo(-2, -20); g.lineTo(-2, -3); g.lineTo(13, -3); g.fill();
      g.fillStyle = b.away ? C.aqua : C.rose; g.beginPath(); g.moveTo(-15, 0); g.lineTo(16, 0); g.lineTo(9, 9); g.lineTo(-9, 9); g.fill();
      g.restore();
      if (!b.away && k > 0) { g.strokeStyle = C.lemon; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 4, 25 * s, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); }
    }
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(0, H);
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI / 2, r = this.rocks - (i % 2 ? 6 : 20); g.lineTo(Math.cos(a) * r, H - Math.sin(a) * r); }
    g.fill();
    // Beam again over the rocks, so the aim stays visible past the thumb.
    g.fillStyle = 'rgba(255,216,77,.55)'; g.beginPath(); g.moveTo(0, H); g.arc(0, H, this.rocks - 14, -this.a - this.half, -this.a + this.half); g.fill();
    disc(g, 0, H, 40, C.paper); disc(g, 0, H, 26, C.tangerine);
    for (const f of this.fx) { g.globalAlpha = 1 - f.t / .7; g.strokeStyle = C.rose; g.lineWidth = 6; g.beginPath(); g.arc(f.x, f.y, 14 + f.t * 60, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  }
}
Object.assign(Lighthouse, {id:'lighthouse', title:'Lighthouse', gesture:'Slide', hint:'Slide your thumb to aim the light. Keep it on each boat until its ring fills, before the boat reaches the rocks.'});

/* ---------- Hold: Lily Leap ---------- */
class Lily {
  constructor(e) {
    this.e = e; this.pads = [{x: 0, w: 46, amp: 0}]; this.cam = 0; this.i = 0; this.score = 0; this.dry = 3; this.hold = null; this.jump = null; this.t = 0; this.fx = [];
    while (this.pads.length < 5) this.grow();
  }
  get max() { return Math.min(this.e.W - 90, 300); }
  grow() {
    const n = this.pads.length, last = this.pads[n - 1], w = Math.max(24, 46 - n * .9);
    this.pads.push({x: last.x + rnd(90, Math.max(130, this.max - 34)), w, amp: n > 10 ? Math.min(22, (n - 10) * 2) : 0, ph: rnd(0, TAU)});
  }
  px(p) { return p.x + Math.sin(this.t * 1.1 * this.e.pace + (p.ph || 0)) * p.amp; }
  // Power swings out and back, so holding too long never ruins a jump.
  get power() { const c = this.hold * (.62 + Math.min(.4, this.score * .012)) * this.e.pace % 2; return 40 + (c > 1 ? 2 - c : c) * (this.max - 40); }
  down() { if (!this.jump && this.hold === null) this.hold = 0; }
  up() {
    if (this.hold === null) return;
    const from = this.px(this.pads[this.i]);
    this.jump = {from, d: this.power, t: 0}; this.hold = null; this.e.play('hop');
  }
  cancel() { this.hold = null; }
  key(k, isDown) { if (k === 'act') isDown ? this.down() : this.up(); }
  update(dt) {
    const e = this.e; this.t += dt;
    if (this.hold !== null) this.hold += dt;
    if (this.jump && (this.jump.t += dt / .42) >= 1) {
      const land = this.jump.from + this.jump.d, hit = this.pads.findIndex((p, i) => i > this.i && Math.abs(this.px(p) - land) <= p.w);
      if (hit > 0) {
        const exact = Math.abs(this.px(this.pads[hit]) - land) < 11;
        this.score += (hit - this.i) + (exact ? 1 : 0); this.i = hit;
        this.fx.push({x: land, t: 0, text: exact ? 'Middle! +2' : ''}); e.play('good', exact ? 2 : 1); e.buzz(exact ? 25 : 10);
        while (this.pads.length < this.i + 5) this.grow();
      } else { this.dry--; this.fx.push({x: land, t: 0, bad: 1}); e.play('bad'); e.buzz(60); }
      this.jump = null;
    }
    this.cam += (this.pads[this.i].x - this.cam) * Math.min(1, dt * 6);
    this.fx = this.fx.filter(f => (f.t += dt) < .8);
    e.hud(this.score, 'Splashes left ' + Math.max(0, this.dry));
    if (this.dry <= 0) e.over(this.score, 'The frog has gone for a towel.');
  }
  draw(g) {
    const {W, H} = this.e, y = Math.max(150, H - this.e.reach - 190), ox = 62 - this.cam;
    g.fillStyle = '#3d56a6'; g.fillRect(0, 0, W, y - 70);
    g.fillStyle = '#2f8f8a'; g.fillRect(0, y - 70, W, H);
    g.fillStyle = '#3c9d95'; for (let i = 0; i < 9; i++) { const x = ((i * 97 - this.cam * .5) % (W + 120) + W + 120) % (W + 120) - 60; g.fillRect(x, y - 40 + (i * 53) % 260, 46, 5); }
    for (let i = 0; i < this.pads.length; i++) {
      const p = this.pads[i], x = this.px(p) + ox; if (x < -80 || x > W + 80) continue;
      g.fillStyle = '#1f6b62'; g.beginPath(); g.ellipse(x, y + 7, p.w, 13, 0, 0, TAU); g.fill();
      g.fillStyle = '#b4e35a'; g.beginPath(); g.ellipse(x, y, p.w, 13, 0, 0, TAU); g.fill();
      g.fillStyle = C.rose; g.beginPath(); g.ellipse(x, y, 11, 4, 0, 0, TAU); g.fill();
    }
    let fx = this.px(this.pads[this.i]) + ox, fy = y - 4, sq = 1;
    if (this.jump) { const k = this.jump.t; fx = this.jump.from + this.jump.d * k + ox; fy = y - 4 - Math.sin(k * Math.PI) * (50 + this.jump.d * .28); sq = 1.12; }
    if (this.hold !== null) {
      sq = .8; const d = this.power;
      for (let k = .12; k < 1; k += .11) disc(g, fx + d * k, y - 4 - Math.sin(k * Math.PI) * (50 + d * .28), 4, C.paper);
      g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(fx + d, y - 34); g.lineTo(fx + d, y - 10); g.stroke();
      g.fillStyle = C.ink; g.beginPath(); g.moveTo(fx + d - 9, y - 16); g.lineTo(fx + d + 9, y - 16); g.lineTo(fx + d, y - 3); g.fill();
    }
    g.save(); g.translate(fx, fy); g.scale(2 - sq, sq);
    g.fillStyle = C.tangerine; g.beginPath(); g.ellipse(0, -13, 20, 15, 0, 0, TAU); g.fill();
    disc(g, 1, -28, 7.5, C.tangerine); disc(g, 14, -26, 7.5, C.tangerine); disc(g, 3, -29, 4.4, C.paper); disc(g, 16, -27, 4.4, C.paper); disc(g, 4.4, -29, 2.2, C.ink); disc(g, 17.4, -27, 2.2, C.ink);
    g.fillStyle = '#d9641c'; g.beginPath(); g.ellipse(-12, -3, 11, 5, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(12, -2, 8, 4, 0, 0, TAU); g.fill();
    g.restore();
    for (const f of this.fx) {
      const x = f.x + ox; g.globalAlpha = 1 - f.t / .8;
      if (f.bad) { g.strokeStyle = C.paper; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y + 4, 14 + f.t * 50, 5 + f.t * 16, 0, 0, TAU); g.stroke(); }
      else if (f.text) { g.fillStyle = C.lemon; g.font = '800 24px Baloo,system-ui'; g.textAlign = 'center'; g.fillText(f.text, clamp(x, 70, W - 70), y - 74 - f.t * 26); }
      g.globalAlpha = 1;
    }
  }
}
Object.assign(Lily, {id:'lily', title:'Lily Leap', gesture:'Hold', hint:'Hold anywhere to stretch the jump. Let go when the arrow is over a lily pad.'});

/* ---------- Swipe: Slippery ---------- */
const DIRS = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
function slide(rocks, n, p, d) { let [x, y] = p; for (;;) { const a = x + d[0], b = y + d[1]; if (a < 0 || b < 0 || a >= n || b >= n || rocks.has(b * n + a)) return [x, y]; x = a; y = b; } }
function solve(rocks, n, start) {
  const dist = new Map([[start[1] * n + start[0], 0]]), q = [start];
  for (let i = 0; i < q.length; i++) for (const d of Object.values(DIRS)) { const e = slide(rocks, n, q[i], d), k = e[1] * n + e[0]; if (!dist.has(k)) { dist.set(k, dist.get(q[i][1] * n + q[i][0]) + 1); q.push(e); } }
  return dist;
}
function makeLevel(level) {
  const n = level < 4 ? 6 : level < 12 ? 7 : 8, want = Math.min(3 + Math.floor(level / 3), 9);
  let s = (level * 7919 + 17) >>> 0, best = null; // the same level number is always the same puzzle
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let tries = 0; tries < 900; tries++) {
    const rocks = new Set(), count = Math.floor(n * n * (.14 + r() * .1));
    while (rocks.size < count) rocks.add(Math.floor(r() * n * n));
    const k = Math.floor(r() * n * n); if (rocks.has(k)) continue;
    const start = [k % n, Math.floor(k / n)];
    for (const [cell, moves] of solve(rocks, n, start)) if (moves > 0 && moves <= want && (!best || moves > best.par)) best = {n, rocks, start, goal: [cell % n, Math.floor(cell / n)], par: moves};
    if (best && best.par === want) break;
  }
  return best;
}
class Slippery {
  constructor(e) { this.e = e; this.level = e.load('level', 1); this.tools = true; this.open(); }
  open() { this.L = makeLevel(this.level); this.p = this.L.start; this.at = [...this.p]; this.past = []; this.won = 0; this.moves = 0; }
  undo() { if (this.past.length && !this.won) { this.p = this.past.pop(); this.moves--; this.e.play('hop'); } }
  restart() { if (!this.won) { this.p = this.L.start; this.past = []; this.moves = 0; this.e.play('hop'); } }
  down(p) { this.s = p; }
  move(p) {
    if (!this.s) return; const dx = p.x - this.s.x, dy = p.y - this.s.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    this.s = null; this.go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  }
  up() { this.s = null; }
  cancel() { this.s = null; }
  key(k) { if (DIRS[k]) this.go(k); if (k === 'undo') this.undo(); }
  go(d) {
    if (this.won || Math.hypot(this.at[0] - this.p[0], this.at[1] - this.p[1]) > .5) return;
    const to = slide(this.L.rocks, this.L.n, this.p, DIRS[d]);
    if (to[0] === this.p[0] && to[1] === this.p[1]) { this.e.buzz(8); return; }
    this.past.push(this.p); this.p = to; this.moves++; this.e.play('slide');
    if (to[0] === this.L.goal[0] && to[1] === this.L.goal[1]) this.won = .01;
  }
  update(dt) {
    const k = 1 - Math.exp(-dt * 16); this.at[0] += (this.p[0] - this.at[0]) * k; this.at[1] += (this.p[1] - this.at[1]) * k;
    if (this.won) {
      if (this.won < .02) { this.e.play('good', 2); this.e.buzz(25); this.e.say(this.moves <= this.L.par ? 'Solved in the fewest moves.' : 'Solved.'); }
      if ((this.won += dt) > 1.1) { this.level++; this.e.save('level', this.level); this.e.best(this.level - 1); this.open(); }
    }
    this.e.hud(this.level, `Moves ${this.moves}\nFewest ${this.L.par}`);
  }
  draw(g) {
    const {W, H} = this.e, n = this.L.n, room = H - 96 - 110, s = Math.floor(Math.min(W - 32, room) / n), ox = (W - s * n) / 2, oy = 100 + Math.max(0, Math.min(60, (room - s * n) / 2)), c = (v, o) => o + v * s + s / 2;
    g.fillStyle = '#5b4bb0'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d6ecff'; g.beginPath(); g.roundRect(ox - 8, oy - 8, s * n + 16, s * n + 16, 18); g.fill();
    g.strokeStyle = '#bcdcf6'; g.lineWidth = 2; g.beginPath(); for (let i = 1; i < n; i++) { g.moveTo(ox + i * s, oy); g.lineTo(ox + i * s, oy + n * s); g.moveTo(ox, oy + i * s); g.lineTo(ox + n * s, oy + i * s); } g.stroke();
    for (const k of this.L.rocks) { const x = ox + (k % n) * s, y = oy + Math.floor(k / n) * s; g.fillStyle = '#3a2d78'; g.beginPath(); g.moveTo(x + s * .1, y + s * .9); g.lineTo(x + s * .2, y + s * .3); g.lineTo(x + s * .55, y + s * .1); g.lineTo(x + s * .88, y + s * .38); g.lineTo(x + s * .92, y + s * .9); g.fill(); g.fillStyle = '#6a59c4'; g.beginPath(); g.moveTo(x + s * .2, y + s * .3); g.lineTo(x + s * .55, y + s * .1); g.lineTo(x + s * .5, y + s * .5); g.fill(); }
    const gx = c(this.L.goal[0], ox), gy = c(this.L.goal[1], oy);
    disc(g, gx, gy, s * .4, '#173f57'); disc(g, gx, gy + s * .04, s * .31, '#2c7ea1');
    // Penguin
    const x = c(this.at[0], ox), y = c(this.at[1], oy), z = s * (this.won ? Math.max(0, 1 - this.won * 1.6) : 1);
    g.save(); g.translate(x, y); g.scale(z / 48, z / 48);
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, 0, 16, 20, 0, 0, TAU); g.fill();
    g.fillStyle = C.paper; g.beginPath(); g.ellipse(0, 4, 10, 14, 0, 0, TAU); g.fill();
    disc(g, -5, -7, 3.4, C.paper); disc(g, 5, -7, 3.4, C.paper); disc(g, -5, -7, 1.7, C.ink); disc(g, 5, -7, 1.7, C.ink);
    g.fillStyle = C.tangerine; g.beginPath(); g.moveTo(-4, -3); g.lineTo(4, -3); g.lineTo(0, 3); g.fill();
    g.restore();
    if (this.won) { g.fillStyle = C.paper; g.font = '800 30px Baloo,system-ui'; g.textAlign = 'left'; g.fillText(this.moves <= this.L.par ? 'Fewest moves!' : 'Splash!', ox, oy + s * n + 46); }
  }
}
Object.assign(Slippery, {id:'slippery', title:'Slippery', gesture:'Swipe', hint:'', intro:'Swipe anywhere. The penguin slides until something stops it. Get it to stop on the water hole. No timer, so think as long as you like.'});

/* ---------- Tap: Echo ---------- */
class Echo {
  constructor(e) {
    this.e = e; this.seq = []; this.lives = 3; this.score = 0; this.lit = -1; this.litT = 0; this.wait = .7; this.mode = 'show'; this.k = 0; this.add();
    this.bells = [{c: C.lemon, s: 'circle', n: 0}, {c: C.aqua, s: 'square', n: 1}, {c: C.rose, s: 'triangle', n: 2}, {c: C.tangerine, s: 'star', n: 3}];
  }
  add() { let v; do v = Math.floor(Math.random() * 4); while (this.seq.length > 1 && v === this.seq.at(-1) && v === this.seq.at(-2)); this.seq.push(v); }
  pos(i) { const e = this.e, r = e.reach * .94, a = (80 - i * 23.3) * Math.PI / 180; return {x: 26 + Math.cos(a) * r, y: e.H - 34 - Math.sin(a) * r}; }
  get size() { return this.e.reach * .165; }
  ring(i, len) { this.lit = i; this.litT = len; this.e.play('bell', i); }
  down(p) {
    if (this.mode !== 'play') return;
    let hit = -1, best = 1e9; for (let i = 0; i < 4; i++) { const b = this.pos(i), d = Math.hypot(p.x - b.x, p.y - b.y); if (d < best) { best = d; hit = i; } }
    if (best < this.size * 1.5) this.press(hit);
  }
  key(k) { const i = ['one', 'two', 'three', 'four'].indexOf(k); if (i >= 0 && this.mode === 'play') this.press(i); }
  press(i) {
    this.ring(i, .25); this.e.buzz(10);
    if (this.seq[this.k] !== i) { this.lives--; this.e.play('bad'); this.e.buzz(60); this.k = 0; this.mode = 'show'; this.wait = 1.1; this.wrong = 1; if (this.lives <= 0) this.mode = 'end'; return; }
    if (++this.k === this.seq.length) { this.score = this.seq.length; this.e.best(this.score); this.add(); this.k = 0; this.mode = 'show'; this.wait = .9; }
  }
  update(dt) {
    if ((this.litT -= dt) <= 0) this.lit = -1;
    if (this.wrong) this.wrong = Math.max(0, this.wrong - dt);
    if (this.mode === 'show' && (this.wait -= dt * this.e.pace) <= 0) {
      if (this.k < this.seq.length) { const step = Math.max(.34, .62 - this.seq.length * .015); this.ring(this.seq[this.k++], step * .7 / this.e.pace); this.wait = step; }
      else { this.k = 0; this.mode = 'play'; }
    }
    this.e.hud(this.score, 'Tries ' + this.lives);
    if (this.mode === 'end') this.e.over(this.score, `The tune was ${this.seq.length} notes long.`);
  }
  shape(g, s, x, y, r) {
    g.beginPath();
    if (s === 'circle') g.arc(x, y, r * .8, 0, TAU);
    else if (s === 'square') g.rect(x - r * .7, y - r * .7, r * 1.4, r * 1.4);
    else if (s === 'triangle') { g.moveTo(x, y - r); g.lineTo(x + r * .95, y + r * .7); g.lineTo(x - r * .95, y + r * .7); g.closePath(); }
    else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.fill();
  }
  draw(g) {
    const {W, H, reach} = this.e; g.fillStyle = this.wrong ? '#5a2350' : C.night; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#43367a'; g.lineWidth = 10; g.beginPath(); g.arc(26, H - 34, reach * .94, -Math.PI / 2, 0); g.stroke();
    this.bells.forEach((b, i) => {
      const p = this.pos(i), on = this.lit === i, r = this.size * (on ? 1.16 : 1);
      if (on) { g.globalAlpha = .3; disc(g, p.x, p.y, r * 1.45, b.c); g.globalAlpha = 1; }
      disc(g, p.x, p.y, r, on ? C.paper : b.c); g.fillStyle = C.ink; this.shape(g, b.s, p.x, p.y, r * .5);
    });
    g.fillStyle = C.paper; g.textAlign = 'left'; g.font = '800 34px Baloo,system-ui'; g.fillText(this.wrong ? 'Not quite. Watch again' : this.mode === 'play' ? 'Your turn' : 'Watch', 24, H * .3);
    for (let i = 0; i < this.seq.length; i++) disc(g, 32 + (i % 14) * 24, H * .3 + 28 + Math.floor(i / 14) * 24, 7, this.mode === 'play' && i < this.k ? C.lemon : '#5a4a9c');
    // Big copy of the current note, clear of the thumb.
    if (this.lit >= 0) { g.fillStyle = this.bells[this.lit].c; this.shape(g, this.bells[this.lit].s, W - 64, H * .3 - 12, 34); }
  }
}
Object.assign(Echo, {id:'echo', title:'Echo', gesture:'Tap', hint:'', intro:'Watch the bells ring, then tap them back in the same order. The tune grows by one note each round. Take as long as you need.'});

/* ---------- Aim: Kite Day ---------- */
class Kites {
  constructor(e) { this.e = e; this.t = 0; this.score = 0; this.roll = 1; this.got = 0; this.film = 12; this.sky = []; this.next = 0; this.held = false; this.photo = null; this.news = 0;
    this.x = this.tx = e.W / 2; this.y = this.ty = (this.top + this.low) / 2; for (let i = 0; i < 5; i++) { this.spawn(); this.sky.at(-1).y = rnd(this.top, this.low); } }
  get top() { return 118; } get low() { return this.e.H - this.e.reach - 74; }
  get need() { return 12 + this.roll * 8; } get fw() { return Math.max(88, 118 - this.roll * 5); } get fh() { return this.fw * .8; }
  spawn() {
    const {W} = this.e, k = Math.random(), kind = k < .14 ? 'crow' : k < .28 ? 'gold' : 'kite', side = Math.random() < .5 ? -1 : 1;
    if (kind === 'crow') this.sky.push({kind, x: side < 0 ? -30 : W + 30, y: rnd(this.top, this.low - 30), vx: -side * rnd(48, 74), vy: 0, ph: rnd(0, TAU)});
    else this.sky.push({kind, x: rnd(20, W - 20), y: this.low + 60, vx: rnd(-16, 16), vy: -rnd(26, 38) * (kind === 'gold' ? 1.7 : 1) * (1 + this.roll * .05), ph: rnd(0, TAU), c: [C.rose, C.aqua, C.paper, '#9d7bff'][Math.floor(rnd(0, 4))]});
  }
  px(k) { return k.kind === 'crow' ? k.x : k.x + Math.sin(this.t * 1.3 + k.ph) * 22; }
  py(k) { return k.y + Math.sin(this.t * (k.kind === 'crow' ? 3 : 1.9) + k.ph) * 7; }
  // The thumb's small corner of the screen stands for the whole sky, so nothing is out of reach.
  aim(p) { const {W, H, reach} = this.e; this.tx = clamp((p.x - 24) / (reach - 14), 0, 1) * W; this.ty = this.top + clamp((p.y - (H - reach - 14)) / (reach - 14), 0, 1) * (this.low - this.top); }
  down(p) { this.held = true; this.aim(p); } move(p) { this.aim(p); }
  up() { if (this.held) { this.held = false; this.snap(); } }
  cancel() { this.held = false; }
  key(k, isDown) { const s = 34; if (k === 'act' && isDown) this.snap(); if (k === 'left') this.tx -= s; if (k === 'right') this.tx += s; if (k === 'up') this.ty -= s; if (k === 'down') this.ty += s; this.tx = clamp(this.tx, 0, this.e.W); this.ty = clamp(this.ty, this.top, this.low); }
  snap() {
    if (this.film <= 0 || (this.photo && this.photo.t < .25)) return;
    this.film--; const inside = this.sky.filter(k => Math.abs(this.px(k) - this.x) < this.fw / 2 && Math.abs(this.py(k) - this.y) < this.fh / 2), crow = inside.some(k => k.kind === 'crow'), kites = inside.filter(k => k.kind !== 'crow');
    const pts = crow ? 0 : kites.reduce((n, k) => n + (k.kind === 'gold' ? 3 : 1), 0) * kites.length;
    this.got += pts; this.score += pts;
    this.photo = {t: 0, pts, crow, items: inside.map(k => ({...k, dx: this.px(k) - this.x, dy: this.py(k) - this.y}))};
    this.e.play('click'); if (pts) this.e.play('good', kites.length); this.e.buzz(pts ? 18 : 8);
  }
  update(dt) {
    const e = this.e, d = dt * e.pace; this.t += d; this.x += (this.tx - this.x) * Math.min(1, dt * 16); this.y += (this.ty - this.y) * Math.min(1, dt * 16);
    if (this.photo) this.photo.t += dt; this.news = Math.max(0, this.news - dt);
    for (const k of this.sky) { k.x += k.vx * d; k.y += k.vy * d; }
    this.sky = this.sky.filter(k => k.y > this.top - 70 && k.x > -50 && k.x < e.W + 50);
    if ((this.next -= d) <= 0) { this.spawn(); this.next = rnd(.7, 1.25); }
    e.hud(this.score, `Film ${this.film}\nRoll ${this.roll}: ${this.got} of ${this.need}`);
    if (this.film <= 0 && this.photo.t > 1) {
      if (this.got >= this.need) { this.roll++; this.film = 12; this.got = 0; this.news = 2; e.play('good', 3); }
      else e.over(this.score, `You needed ${this.need} on that roll and got ${this.got}.`);
    }
  }
  item(g, k, x, y) {
    g.save(); g.translate(x, y);
    if (k.kind === 'crow') {
      const f = Math.sin(this.t * 9 + k.ph) * 9; g.scale(k.vx > 0 ? 1 : -1, 1); g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, 0, 13, 6, 0, 0, TAU); g.fill(); disc(g, 12, -4, 5.5, C.ink);
      g.beginPath(); g.moveTo(-6, -2); g.lineTo(-12, -14 - f); g.lineTo(6, -2); g.fill(); g.beginPath(); g.moveTo(-12, 0); g.lineTo(-23, -5); g.lineTo(-22, 5); g.fill();
      g.fillStyle = C.lemon; g.beginPath(); g.moveTo(16, -6); g.lineTo(24, -3); g.lineTo(16, -2); g.fill(); disc(g, 13, -5, 1.6, C.paper);
    } else {
      const c = k.kind === 'gold' ? C.lemon : k.c; g.rotate(Math.sin(this.t * 1.3 + k.ph) * .25);
      g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 19); g.quadraticCurveTo(9, 30, 0, 40); g.quadraticCurveTo(-8, 49, 1, 58); g.stroke();
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -21); g.lineTo(18, -1); g.lineTo(0, 20); g.lineTo(-18, -1); g.fill();
      g.fillStyle = 'rgba(26,19,56,.28)'; g.beginPath(); g.moveTo(0, -21); g.lineTo(18, -1); g.lineTo(0, -1); g.lineTo(0, 20); g.lineTo(-18, -1); g.lineTo(0, -1); g.fill();
      if (k.kind === 'gold') disc(g, 0, -1, 5, C.tangerine);
    }
    g.restore();
  }
  draw(g) {
    const {W, H, reach} = this.e, s = g.createLinearGradient(0, 0, 0, this.low + 60); s.addColorStop(0, '#2c4a8f'); s.addColorStop(.62, '#c2608a'); s.addColorStop(1, '#ffa45c');
    g.fillStyle = s; g.fillRect(0, 0, W, H); disc(g, W * .74, this.low - 6, 44, '#ffd9a0');
    for (const k of this.sky) this.item(g, k, this.px(k), this.py(k));
    const base = this.low + 26; g.fillStyle = C.ink; g.fillRect(0, base + 26, W, H);
    for (let i = 0, x = 0; x < W; i++) { const w = 42 + (i * 37) % 40, h = 12 + (i * 53) % 46; g.fillRect(x, base + 30 - h, w, h + 4); if (i % 3 === 1) { g.fillRect(x + 8, base + 14 - h, 18, 18); } if (i % 3 === 2) g.fillRect(x + w / 2, base + 8 - h, 3, 24); x += w; }
    g.fillStyle = '#33285f'; g.beginPath(); g.roundRect(12, H - reach - 26, reach + 12, reach + 14, 26); g.fill();
    disc(g, 24 + this.tx / W * (reach - 14), H - reach - 14 + (this.ty - this.top) / (this.low - this.top) * (reach - 14), this.held ? 26 : 18, this.held ? C.lemon : '#6a59c4');
    const w = this.fw, h = this.fh, x = this.x, y = this.y, q = 17; g.strokeStyle = C.paper; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + a * w / 2, Y = y + b * h / 2; g.moveTo(X - a * q, Y); g.lineTo(X, Y); g.lineTo(X, Y - b * q); } g.stroke(); disc(g, x, y, 3, C.paper);
    if (this.photo && this.photo.t < 1.5) {
      const p = this.photo; if (p.t < .12) { g.fillStyle = `rgba(255,255,255,${.7 - p.t * 5.8})`; g.fillRect(0, 0, W, H); }
      const pw = Math.min(118, W - reach - 44), ph = pw * .8, X = W - pw - 14, Y = H - ph - 74 + Math.max(0, .15 - p.t) * 300;
      g.save(); g.translate(X, Y); g.rotate(.04); g.fillStyle = C.paper; g.fillRect(-7, -7, pw + 14, ph + 42); g.beginPath(); g.rect(0, 0, pw, ph); g.save(); g.clip(); g.fillStyle = '#c2608a'; g.fillRect(0, 0, pw, ph);
      g.translate(pw / 2, ph / 2); g.scale(pw / this.fw, pw / this.fw); for (const k of p.items) this.item(g, k, k.dx, k.dy); g.restore();
      g.fillStyle = C.ink; g.font = '800 19px Baloo,system-ui'; g.textAlign = 'left'; g.fillText(p.crow ? 'Crow!' : p.pts ? '+' + p.pts : 'Just sky', 2, ph + 24); g.restore();
    }
    if (this.news) { g.fillStyle = C.lemon; g.font = '800 34px Baloo,system-ui'; g.textAlign = 'left'; g.fillText('New roll of film!', 22, 158); }
  }
}
Object.assign(Kites, {id:'kites', title:'Kite Day', gesture:'Aim', hint:'Move your thumb in the panel to aim the camera. Let go to take the photo. More kites in one shot score more, but a crow spoils it.'});

/* ---------- Hop: Wire Goat ---------- */
class Goat {
  constructor(e) { this.e = e; this.t = 0; this.score = 0; this.lives = 3; this.d = 0; this.h = 0; this.v = 0; this.held = false; this.hold = 0; this.want = 0; this.safe = 0; this.obs = []; this.at = 420; this.fx = []; while (this.obs.length < 6) this.grow(); }
  get speed() { return 150 + Math.min(130, this.score * 1.6); }
  grow() {
    const k = Math.random(), kind = this.score < 4 && this.obs.length < 3 ? 'pigeon' : k < .42 ? 'pigeon' : k < .74 ? 'pots' : 'lamp';
    this.obs.push({kind, x: this.at}); if (Math.random() < .45) this.obs.push({kind: 'flower', x: this.at + (kind === 'lamp' ? this.speed * .85 : 0), h: kind === 'lamp' ? 34 : 92});
    this.at += this.speed * rnd(1.45, 2.1) + (kind === 'lamp' ? this.speed * .4 : 0);
  }
  down() { this.held = true; this.want = .13; }
  up() { this.held = false; } cancel() { this.held = false; }
  key(k, isDown) { if (k === 'act') isDown ? this.down() : this.up(); }
  update(dt0) {
    const e = this.e, dt = dt0 * e.pace; this.t += dt; this.d += this.speed * dt; this.safe = Math.max(0, this.safe - dt); this.want -= dt;
    if (this.want > 0 && this.h === 0) { this.v = 500; this.hold = 0; this.want = 0; this.h = .01; e.play('hop'); }
    if (this.h > 0) {
      const light = this.held && this.v > 0 && this.hold < .3; this.hold += dt; this.h += this.v * dt; this.v -= (light ? 900 : 1900) * dt;
      if (this.h <= 0) { this.h = 0; this.v = 0; }
    }
    for (const o of this.obs) {
      const gap = o.x - this.d;
      if (o.kind === 'flower') { if (!o.done && Math.abs(gap) < 28 && this.h < o.h + 14 && this.h + 62 > o.h - 14) { o.done = 1; this.score += 2; e.play('good', 1); this.fx.push({h: o.h, t: 0, text: '+2'}); } continue; }
      const wide = {pigeon: 8, pots: 9, lamp: 10}[o.kind], hit = o.kind === 'lamp' ? this.h + 58 > 70 : this.h < (o.kind === 'pigeon' ? 16 : 60);
      if (Math.abs(gap) < wide + 8 && hit && !this.safe && !o.hit) { o.hit = 1; this.lives--; this.safe = 1.3; e.play('bad'); e.buzz(60); }
      if (gap < -30 && !o.past) { o.past = 1; if (!o.hit) this.score++; }
    }
    this.obs = this.obs.filter(o => o.x > this.d - 160 && !(o.kind === 'flower' && o.done)); while (this.obs.length < 7) this.grow();
    this.fx = this.fx.filter(f => (f.t += dt) < .7); e.hud(this.score, 'Lives ' + Math.max(0, this.lives));
    if (this.lives <= 0) e.over(this.score, 'The goat has climbed down for a snack.');
  }
  draw(g) {
    const {W, H, reach} = this.e, gx = W * .27, base = Math.max(210, H - reach - 130), wire = x => base + Math.sin((x + this.d) * .006) * 7, D = this.d;
    g.fillStyle = '#123c4a'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) disc(g, (i * 71 + 20) % W, 40 + (i * 97) % (base - 60), 1.7, '#7fc4c4');
    // Fairground far below: tents and strings of bulbs
    const ground = base + 120; for (let i = -1; i < 5; i++) { const x = i * 150 - (D * .18) % 150, h = 84; g.fillStyle = i % 2 ? '#1d5a66' : '#1a5060'; g.beginPath(); g.moveTo(x, ground); g.lineTo(x + 12, ground - 40); g.lineTo(x + 62, ground - h); g.lineTo(x + 112, ground - 40); g.lineTo(x + 124, ground); g.fill(); disc(g, x + 62, ground - h - 4, 4, C.tangerine); }
    g.fillStyle = '#0d2d39'; g.fillRect(0, ground, W, H);
    for (let i = 0; i < 14; i++) { const x = ((i * 46 - D * .4) % (W + 60) + W + 60) % (W + 60) - 30; disc(g, x, ground + 18 + Math.sin(i * 1.7) * 7, 4, i % 2 ? C.lemon : C.rose); }
    g.strokeStyle = C.paper; g.lineWidth = 4; g.beginPath(); for (let x = -5; x <= W + 10; x += 12) g.lineTo(x, wire(x)); g.stroke();
    for (const o of this.obs) {
      const x = o.x - D + gx, y = wire(x); if (x < -40 || x > W + 40) continue;
      if (o.kind === 'pigeon') { g.fillStyle = '#b9c3e0'; g.beginPath(); g.ellipse(x, y - 11, 13, 9, -.2, 0, TAU); g.fill(); disc(g, x - 9, y - 20, 6, '#8d9ac4'); disc(g, x - 11, y - 21, 1.8, C.ink); g.fillStyle = C.tangerine; g.beginPath(); g.moveTo(x - 14, y - 21); g.lineTo(x - 21, y - 18); g.lineTo(x - 14, y - 17); g.fill(); }
      else if (o.kind === 'pots') { for (const [dy, c] of [[0, '#d9641c'], [21, C.tangerine], [42, '#d9641c']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y - 11 - dy, 13, 11, 0, 0, TAU); g.fill(); g.fillRect(x - 8, y - 25 - dy, 16, 5); } }
      else if (o.kind === 'lamp') { g.strokeStyle = '#4a7f8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 260); g.lineTo(x, y - 112); g.stroke(); disc(g, x, y - 92, 34, 'rgba(255,216,77,.18)'); g.fillStyle = C.lemon; g.beginPath(); g.moveTo(x - 9, y - 114); g.lineTo(x + 9, y - 114); g.lineTo(x + 16, y - 90); g.lineTo(x + 8, y - 71); g.lineTo(x - 8, y - 71); g.lineTo(x - 16, y - 90); g.fill(); }
      else { for (let i = 0; i < 7; i++) disc(g, x + Math.cos(i * TAU / 7 + this.t) * 8, y - o.h + Math.sin(i * TAU / 7 + this.t) * 8, 5.5, C.tangerine); disc(g, x, y - o.h, 5, C.lemon); }
    }
    if (!(this.safe && Math.floor(this.safe * 12) % 2)) {
      const y = wire(gx) - this.h; g.save(); g.translate(gx, y); g.rotate(this.h ? -.1 : Math.sin(this.t * 5) * .05);
      g.strokeStyle = C.aqua; g.lineWidth = 4; g.beginPath(); g.arc(0, -13, 12, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 3; i++) { const a = D * .08 + i * TAU / 6; g.moveTo(Math.cos(a) * 11, -13 + Math.sin(a) * 11); g.lineTo(-Math.cos(a) * 11, -13 - Math.sin(a) * 11); } g.stroke();
      g.lineWidth = 4; g.strokeStyle = C.paper; g.beginPath(); g.moveTo(0, -13); g.lineTo(0, -32); g.stroke();
      const a = D * .08; g.strokeStyle = '#d8cfee'; g.lineWidth = 5; g.lineCap = 'round'; for (const s of [0, Math.PI]) { g.beginPath(); g.moveTo(3, -33); g.lineTo(Math.cos(a + s) * 6 + 5, -21); g.lineTo(Math.cos(a + s) * 6, -13 + Math.sin(a + s) * 6); g.stroke(); }
      g.fillStyle = C.paper; g.beginPath(); g.ellipse(-1, -40, 18, 11, -.15, 0, TAU); g.fill(); g.beginPath(); g.ellipse(16, -52, 9, 7.5, .3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(9, -46, 7, 9, .4, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(17, -46); g.lineTo(23, -46); g.lineTo(18, -36); g.fill(); g.strokeStyle = C.tangerine; g.lineWidth = 4; g.beginPath(); g.moveTo(12, -58); g.quadraticCurveTo(8, -68, 0, -66); g.stroke();
      disc(g, 18, -54, 2.1, C.ink); g.fillStyle = C.rose; g.beginPath(); g.moveTo(6, -40); g.lineTo(15, -44); g.lineTo(13, -34); g.fill(); g.restore();
    }
    g.fillStyle = C.lemon; g.font = '800 24px Baloo,system-ui'; g.textAlign = 'center'; for (const f of this.fx) { g.globalAlpha = 1 - f.t / .7; g.fillText(f.text, gx + 34, wire(gx) - f.h - 20 - f.t * 30); g.globalAlpha = 1; }
  }
}
Object.assign(Goat, {id:'goat', title:'Wire Goat', gesture:'Hop', hint:'Tap anywhere to hop over pigeons. Hold for a bigger hop over the pots. Stay down under the lanterns.'});

const GAMES = [Echo, Slippery, Lily, Goat, Kites, Lighthouse];
if (typeof module !== 'undefined') module.exports = {makeLevel, slide, solve, DIRS, Goat};
