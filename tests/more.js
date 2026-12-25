// Checks the golf holes, mazes, lamp puzzles, word rules and story. Run: node tests/more.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const c = vm.createContext({console, assert, module: {exports: {}}});
vm.runInContext(['games', 'more'].map(f => fs.readFileSync(path.join(__dirname, '../public', f + '.js'), 'utf8').replace("'use strict';", '')).join('\n') + `
assert.strictEqual(MENU.length, 17); assert.strictEqual(new Set(MENU.map(m => m[0].id)).size, 17);
HOLES.forEach((h, n) => { // search for a way round, a few shots deep, at 60 frames a second
  let balls = [h.from], shots = 0, done = false; while (!done && shots < 4) { shots++; const next = []; for (const b0 of balls) for (let a = 0; a < 72 && !done; a++) for (const p of [200, 340, 480, 640, 798]) { const b = [...b0], v = [Math.cos(a * TAU / 72) * p, Math.sin(a * TAU / 72) * p]; for (let i = 0; i < 4000 && (v[0] || v[1]); i++) if (putt(h, b, v, 1 / 360)) { done = true; break; } if (done) break; assert(b.every(Number.isFinite)); assert(!h.walls.some(([x, y, w, k]) => b[0] > x && b[0] < x + w && b[1] > y && b[1] < y + k), 'ball inside a wall'); next.push(b); } balls = next.filter((_, i) => i % Math.ceil(next.length / 40) === 0); } assert(done, 'hole ' + (n + 1) + ' cannot be reached'); console.log('hole ' + (n + 1) + ' can be done in ' + shots); });
for (let k = 0; k < 60; k++) { const open = maze(9, 12), seen = new Set(['0,0']), q = [[0, 0]]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of Object.values(DIRS)) { const s = (x + a) + ',' + (y + b); if (open(x, y, a, b) && !seen.has(s)) { seen.add(s); q.push([x + a, y + b]); } } } assert.strictEqual(seen.size, 108); }
for (let d = 20000; d < 21000; d++) { const {l, sol} = lamps(d * 7919 % 1e6 + 1); assert(l.some(Boolean)); sol.forEach(i => press(l, i)); assert(!l.some(Boolean)); }
assert.strictEqual(chainOk('tiger', ['cat']), ''); assert(chainOk('dog', ['cat'])); assert(chainOk('cat', ['cat', 'tic', 'cat']));
const s = parseStory(ONCALL), seen = new Set(['wake']), q = ['wake']; while (q.length) { const c = s[q.pop()]; assert(!!c.end !== !!c.go.length); for (const [, n] of c.go) { assert(s[n], n); if (!seen.has(n)) { seen.add(n); q.push(n); } } } assert.strictEqual(seen.size, Object.keys(s).length); assert.strictEqual(Object.values(s).filter(c => c.end).length, 5);
TRIVIA.forEach(t => assert.strictEqual(new Set(t).size, 4));
console.log('All 17 games present; mazes, lamps, words and story are sound');`, c);
