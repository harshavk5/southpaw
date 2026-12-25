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

const GAMES = [Echo, Slippery, Lily, Lighthouse];
if (typeof module !== 'undefined') module.exports = {makeLevel, slide, solve, DIRS};
