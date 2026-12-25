// Checks that Wire Goat is fair: how much room for error is there when timing each jump?
const {Goat} = require('../public/games.js');
const env = pace => ({W: 390, H: 780, reach: 212, pace, play() {}, buzz() {}, hud() {}, over() { this.done = true; }});

function survives(kind, score, press, hold) {
  const g = new Goat(env(1)); g.score = score; g.obs = [{kind, x: 300}]; g.grow = () => g.obs.push({kind: 'pigeon', x: 1e6});
  const start = 300 / g.speed - press;
  for (let t = 0; t < 300 / g.speed + 1; t += 1 / 120) {
    if (!g.sent && t >= start) { g.sent = t; g.down(); }
    if (g.held && t >= g.sent + hold) g.up();
    g.update(1 / 120);
  }
  return g.lives === 3;
}
for (const score of [0, 30, 100]) for (const [kind, hold, name] of [['pigeon', .06, 'tap over a pigeon'], ['pots', .35, 'hold over the pots']]) {
  let ok = 0; for (let p = 0; p < 1; p += .01) ok += survives(kind, score, p, hold);
  console.log(`score ${score}: ${name}, ${ok * 10} ms to get it right`);
  if (ok < 18) throw new Error('Too hard: the timing window is under 180 ms');
}
const quick = Array.from({length: 100}, (_, i) => survives('pots', 0, i / 100, .06)).filter(Boolean).length;
console.log(`a quick tap can clear the pots too, but only within ${quick * 10} ms`);
if (quick > 25) throw new Error('Holding should be clearly easier than tapping for the pots');

let worst = Infinity;
for (const pace of [1, .62]) for (let run = 0; run < 100; run++) {
  const e = env(pace), g = new Goat(e);
  for (let i = 0; i < 60 * 60 && !e.done; i++) {
    const n = g.obs.filter(o => o.kind !== 'flower' && o.x - g.d > -18).sort((a, b) => a.x - b.x)[0], t = (n.x - g.d) / g.speed;
    if (!g.h && ((n.kind === 'pigeon' && t < .26) || (n.kind === 'pots' && t < .4))) { g.down(); g.quick = n.kind === 'pigeon'; }
    if (g.held && g.h > 0 && (g.quick || g.v <= 0)) g.up();
    g.update(1 / 60);
  }
  worst = Math.min(worst, g.lives);
}
if (worst < 3) throw new Error('A steady player lost a life, so some obstacle layout is unfair');
console.log('200 one-minute runs without a single unfair hit');
