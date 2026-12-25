'use strict';
const main = document.querySelector('#main'), CATS = ['Everything', 'Daily', 'Money', 'Home', 'Family', 'DevOps', 'Photo', 'Collections', 'Running', 'Games', 'Stories', 'Content', 'Fun'];
let cat = 'Everything', query = '';
function home() {
  document.title = 'Hundred'; const all = TOOLS.filter(Boolean), used = db.get('opened', []), rows = h('div.list'), board = h('nav.board', {'aria-label': 'All 100 by number'}), soon = dues(14);
  const hit = t => (cat === 'Everything' || t.cat === cat) && (!query || (t.name + ' ' + t.about + ' ' + t.cat).toLowerCase().includes(query));
  const draw = () => { board.replaceChildren(...all.map(t => h('a', {href: '#' + t.n, 'aria-label': `${t.n}, ${t.name}`, className: [used.includes(t.n) && 'used', !hit(t) && 'dim'].filter(Boolean).join(' ')}, t.n))); const m = all.filter(hit); rows.replaceChildren(...m.map(t => h('a.toolrow', {href: '#' + t.n}, h('b', t.n), h('span.grow', h('strong', t.name), h('span', t.about)))), ...(m.length ? [] : [h('p.empty', 'Nothing matches. Try a different word.')])); };
  const q = h('input', {type: 'search', placeholder: 'Search, for example “split” or “cron”', 'aria-label': 'Search tools', value: query, oninput: () => { query = q.value.toLowerCase().trim(); draw(); }}), c = h('select', {'aria-label': 'Category', onchange: () => { cat = c.value; draw(); }}, CATS.map(x => h('option', {value: x, selected: x === cat}, x)));
  main.replaceChildren(h('header.top', h('h1', 'Hundred'), h('p', 'A hundred small tools. Everything stays on this device.')), board, h('div.find', q, c), soon.length ? h('section.card', h('h2', 'Coming up'), soon.slice(0, 6).map(d => h('a.due', {href: '#' + d.t.n}, h('b', when(d.on)), d.text)), h('button.soft', {onclick: () => download('hundred.ics', calendar(dues().filter(d => d.on >= today())), 'text/calendar')}, 'Add all dates to my calendar')) : '', rows,
    h('footer', h('h2', 'Your data'), h('p', 'It lives only in this browser. Clearing site data erases it, so save a backup now and then.'), h('div.row', h('button.soft', {onclick: () => { const o = {}; for (const k of Object.keys(localStorage)) if (k.startsWith('hundred:')) o[k] = localStorage[k]; download(`hundred-${today()}.json`, JSON.stringify(o)); }}, 'Save a backup'), files('Restore a backup', async f => { let o; try { o = JSON.parse(await f[0].text()); if (typeof o !== 'object' || !Object.keys(o).every(k => k.startsWith('hundred:') && typeof o[k] === 'string')) throw 0; } catch { throw new Error('That isn’t a Hundred backup.'); } if (!confirm('Replace everything here with this backup?')) return; Object.keys(localStorage).filter(k => k.startsWith('hundred:')).forEach(k => localStorage.removeItem(k)); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); home(); toast('Restored.'); }, {accept: '.json,application/json'})), h('p', h('a', {href: '../'}, 'Play Southpaw, six games for one left hand'))));
  draw();
}
function openTool(t) {
  const o = db.get('opened', []); if (!o.includes(t.n)) db.set('opened', [...o, t.n]); document.title = `${t.name} · Hundred`; const el = h('div.tool');
  main.replaceChildren(h('header.head', h('a.back', {href: '#'}, 'All tools'), h('h1', h('span.num', t.n), t.name), h('p', t.about)), el);
  if (t.page) t.page(el); else if (t.track) track(t, el); else if (t.calc) calc(t, el); else if (t.text) text(t, el); else if (t.check) checklist(t, el); else if (t.pick) picker(t, el);
}
function route() { leaving.forEach(f => { try { f(); } catch { /* already stopped */ } }); leaving = []; const t = TOOLS[+location.hash.slice(1)]; t ? openTool(t) : home(); scrollTo(0, 0); }
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
