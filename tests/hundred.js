// Checks the sums, puzzles and parsers against known answers. Run: node tests/hundred.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const c = vm.createContext({console, assert, document: {querySelector() {}}, window: {}, localStorage: {getItem() { return null; }, setItem() {}}});
for (const f of ['core', 'life', 'ops', 'media', 'play']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/hundred', f + '.js'), 'utf8'), c, {filename: f});
vm.runInContext(`
const near = (a, b, t, m) => assert(Math.abs(a - b) <= t, m + ': ' + a + ' is not near ' + b), eq = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
for (let i = 1; i <= 100; i++) assert(TOOLS[i], 'missing ' + i);
eq(addM('2026-01-31', 1), '2026-02-28'); eq(addM('2024-02-29', 12), '2025-02-28'); eq(addD('2026-12-31', 1), '2027-01-01'); eq(gap('2026-12-25', '2027-01-04'), 10);
eq(hms(3725), '1:02:05'); eq(secs('1:45:00'), 6300); eq(rs(1234567), '₹12,34,567');
const L = loan(5000000, 8.5, 240); near(L.emi, 43391, 1, 'EMI'); eq(L.months, 240); near(L.interest, 43391.16 * 240 - 5000000, 5, 'interest'); const M = loan(5000000, 8.5, 240, 5000); assert(M.months < 240 && M.interest < L.interest); near(loan(120000, 0, 12).emi, 10000, .01, 'no-interest loan');
const iso8 = d => iso(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()), from = new Date(2026, 11, 25, 20, 0);
eq(cronNext('30 2 * * 1-5', from, 2).map(iso8), ['2026-12-28 02:30', '2026-12-29 02:30']); eq(cronNext('0 0 13 * 5', from, 2).map(iso8), ['2027-01-01 00:00', '2027-01-08 00:00']); eq(cronNext('*/20 * * * *', from, 2).map(iso8), ['2026-12-25 20:20', '2026-12-25 20:40']); eq(cronNext('0 0 29 2 *', from, 1).map(iso8), ['2028-02-29 00:00']); eq(cronNext('61 * * * *', from), null); eq(cronNext('0 0 31 2 *', from), []);
const S = sunTimes('2026-06-21', 51.48, 0)(-.833); near(S[0], 223, 3, 'Greenwich sunrise 03:43 UTC'); near(S[1], 1221, 3, 'Greenwich sunset 20:21 UTC');
const H = sunTimes('2026-12-25', 17.385, 78.487)(-.833); near(H[0] + 330, 6 * 60 + 42, 4, 'Hyderabad sunrise'); near(H[1] + 330, 17 * 60 + 47, 4, 'Hyderabad sunset');
near(moonAge(Date.UTC(2025, 2, 14, 6, 55)), 14.77, .8, 'full moon of 14 Mar 2025'); const nm = moonAge(Date.UTC(2024, 3, 8, 18, 21)); assert(nm < .8 || nm > 28.7, 'new moon of 8 Apr 2024');
eq(terraform('resource "a" "x" {}\\nresource "b" "y" { v = a.x.id }\\nresource "c" "z" { v = b.y.id }').map(n => n.level), [0, 1, 2]);
eq(shellLint('#!/bin/bash\\nset -euo pipefail\\necho ok\\n').length, 0); assert(shellLint('rm -rf $X/').some(f => /variable/.test(f[1]))); eq(k8s('kind: Service\\nmetadata:\\n  name: a').length, 0); eq(playbook(TOOLS[18].text.demo).map(t => t.warn.length), [0, 1, 1, 0]);
eq(logKey('2026-12-25T20:14:01 ERROR id 17 from 10.0.0.9'), 'ERROR id <n> from <ip>');
const fixes = [['journalctl -u web', 'sudo truncate -s 0 /var/log/web/debug.log', 'sudo systemctl restart web'], ['ss -tlnp', 'sudo kill 4312', 'sudo systemctl start api'], ['ls -l /backup', 'sudo chown -R backup:backup /backup', 'sudo systemctl start backup'], ['cat /etc/resolv.conf', 'echo nameserver 1.1.1.1 | sudo tee /etc/resolv.conf']];
LABS.forEach((l, i) => { const s = l.init(); assert(!l.ok(s)); labRun(l, s, fixes[i].at(-1)); if (i < 3) assert(!l.ok(s), 'lab ' + i + ' skipped the cause'); const t = l.init(); fixes[i].forEach(k => labRun(l, t, k)); assert(l.ok(t), 'lab ' + i + ' cannot be fixed'); });
for (let d = 20260101; d < 20260101 + 400; d++) { const {g, sol} = lights(d); assert(g.some(Boolean)); sol.forEach(i => press(g, i)); assert(!g.some(Boolean), 'lights ' + d); }
for (let k = 0; k < 40; k++) { const open = maze(9, 12), seen = new Set(['0,0']), q = [[0, 0]]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (open(x, y, a, b) && !seen.has([x + a, y + b].join())) { seen.add([x + a, y + b].join()); q.push([x + a, y + b]); } } eq(seen.size, 108); }
eq(chainOk('tiger', ['apple', 'eat']), ''); assert(chainOk('tiger', ['tiger', 'rat', 'tiger'])); assert(chainOk('dog', ['apple'])); assert(bingoWon([...Array(25)].map((_, i) => i % 6 === 0))); assert(!bingoWon([...Array(25)].map((_, i) => i < 4)));
const st = parseStory(ONCALL); eq(st.bad, []); const reach = new Set([st.first]), todo = [st.first]; while (todo.length) for (const [, n] of st.o[todo.pop()].go) if (!reach.has(n)) { reach.add(n); todo.push(n); } eq(reach.size, Object.keys(st.o).length);
const tick = (bph, spd, noise) => { const sr = 44100, x = new Float32Array(sr * 20), T = 3600 / bph / (1 + spd / 86400); for (let i = 0; i < x.length; i++) x[i] = (Math.random() - .5) * noise; for (let t = .1, k = 0; t < 19.9; t += T, k++) { const a = Math.round((t + (k % 2 ? .0006 : 0)) * sr); for (let j = 0; j < 260; j++) x[a + j] += Math.sin(j * .9) * Math.exp(-j / 60) * (k % 2 ? .8 : 1); } return tickRate(x, sr); };
for (const [b, s] of [[28800, 0], [28800, 12], [21600, -25], [18000, 40], [36000, 6]]) { const r = tick(b, s, .05); eq(r.bph, b); near(r.rate, s, 6, 'timegrapher at ' + b); } const quiet = tickRate(Float32Array.from({length: 882000}, () => Math.random() - .5), 44100); assert(quiet === null, 'noise read as a watch');
const cal = calendar([{on: '2026-12-31', text: 'A, b', every: 12}]); assert(/DTSTART;VALUE=DATE:20261231/.test(cal) && cal.includes('SUMMARY:A\\\\, b') && /INTERVAL=12/.test(cal));
console.log('All checks passed');
`, c, {filename: 'checks'});
