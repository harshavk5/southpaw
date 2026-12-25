// Runs every snippet from the shell games in real bash and compares. Run on Linux: node tests/shell.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), {spawnSync} = require('child_process');
const c = vm.createContext({console, module: {exports: {}}});
vm.runInContext(['games', 'more', 'kit', 'shell'].map(f => fs.readFileSync(path.join(__dirname, '../public', f + '.js'), 'utf8').replace("'use strict';", '')).join('\n'), c);
const m = c.module.exports, sh = s => spawnSync('bash', ['-c', s], {encoding: 'utf8', env: {PATH: process.env.PATH, LC_ALL: 'C'}, cwd: '/'}), out = s => sh(s).stdout.replace(/\n$/, '') || '(blank)'; let n = 0; const same = (a, b, w) => { n++; assert.strictEqual(String(a), String(b), w); };
for (const r of [...m.PRINTS, ...m.QUOTES]) { same(out(r[0]), r[1], r[0]); assert.strictEqual(new Set(r.slice(1, 4)).size, 3, r[0]); }
for (const [code, want] of m.EXITS) same(sh(code + '\necho "=$?"').stdout.split('=').pop().trim(), want, code);
for (const [re, ls] of m.GREPS) for (const l of ls) same(spawnSync('grep', ['-cE', re], {input: l + '\n', encoding: 'utf8'}).stdout.trim() === '1', new RegExp(re).test(l), re + ' on ' + l);
for (let i = 0; i < 60; i++) { const [code, want] = m.loopCase(); same(out(code).split('\n').length, want, code); const [x, [e, a]] = m.expandCase(); same(out(`x=${x}; echo ${e}`), a, e); }
for (let i = 0; i < 80; i++) { const L = m.pipeLevel(i % 14); same(out(`printf '%s\\n' ${L.l.join(' ')} | ${L.p.join(' | ')}`).split('\n').map(x => x.trim()).join(), L.want.join(), L.p.join(' | ')); assert(L.p.every(p => L.tiles.includes(p)) && L.tiles.length === 6 && L.p.length <= 4); }
fs.writeFileSync('/tmp/perm', ''); for (let i = 0; i < 40; i++) { const k = [0, 1, 2].map(() => Math.floor(Math.random() * 8)); same(out(`chmod ${k.join('')} /tmp/perm; stat -c %A /tmp/perm`).slice(1), k.map(m.bits).join(''), k.join('')); }
for (const [t, ls] of m.SCRIPTS) { n++; assert.strictEqual(spawnSync('bash', ['-n'], {input: ls.join('\n') + '\n'}).status, 0, t); assert.strictEqual(new Set(ls).size, ls.length); }
console.log(`${n} shell answers match real bash`);
