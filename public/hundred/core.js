'use strict';
/* The shared kit. A tool is a tracker, a calculator, a text checker, a checklist, a picker or its own small page. */
const TOOLS = [];
const tool = (n, name, cat, about, spec) => { TOOLS[n] = {n, name, cat, about, ...spec}; };
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name); if (cls.length) e.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) { if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]); else if (k in e && k !== 'list') e[k] = props[k]; else e.setAttribute(k, props[k]); }
  e.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false).map(k => k.nodeType ? k : String(k))); return e;
}
const db = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('hundred:' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hundred:' + k, JSON.stringify(v)); return true; } catch { toast('Your browser is out of storage, so this was not saved.'); return false; } }
};
const list = n => db.get(n, []);
/* Dates */
const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date()), addD = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const d = day(s), t = new Date(d.getFullYear(), d.getMonth() + n, 1); t.setDate(Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return iso(t); };
const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5), nice = s => s ? day(s).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'}) : '';
const when = s => { const n = gap(today(), s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`; };
const nextFrom = (s, months) => { let i = 0, d = s; while (d < today()) d = addM(s, ++i * months); return d; };
const rs = n => (n < 0 ? '-' : '') + '₹' + Math.abs(n).toLocaleString('en-IN', {maximumFractionDigits: Math.abs(n) % 1 > .004 ? 2 : 0});
const hms = s => { s = Math.round(s); return (s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) : Math.floor(s / 60)) + ':' + pad(s % 60); };
const secs = t => { const p = String(t).trim().split(':').map(Number); return p.some(isNaN) || !p.length ? NaN : p.reduce((a, b) => a * 60 + b, 0); };
const sum = (a, f) => a.reduce((t, x) => t + (Number(f ? f(x) : x) || 0), 0), pick = a => a[Math.floor(Math.random() * a.length)], clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const daily = a => a[Math.floor(day(today()) / 864e5) % a.length];
let toastTimer; function toast(t, act, fn) { const e = document.querySelector('#toast'); e.replaceChildren(t, ...(act ? [h('button', {onclick: () => { e.hidden = true; fn(); }}, act)] : [])); e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => e.hidden = true, 5000); }
function download(name, data, type = 'text/plain') { const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type})), a = h('a', {href: url, download: name}); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 9e3); }
const copyBtn = get => h('button.soft', {onclick: async () => { try { await navigator.clipboard.writeText(get()); toast('Copied.'); } catch { toast('Copying was blocked. Select the text instead.'); } }}, 'Copy');
let leaving = []; const onLeave = f => leaving.push(f);

/* Fields: [key, label, type, {opt: optional, def, pick: [...], ph}] */
function field([k, label, type = 'text', o = {}], val) {
  const def = val ?? (typeof o.def === 'function' ? o.def() : o.def) ?? (type === 'date' && !o.opt ? today() : type === 'datetime' ? today() + 'T' + new Date().toTimeString().slice(0, 5) : '');
  const base = {name: k, required: !o.opt}; let i;
  if (o.pick) i = h('select', base, o.pick.map(p => h('option', {value: p, selected: String(p) === String(def)}, p)));
  else if (type === 'long') i = h('textarea', {...base, rows: o.rows || 3, value: def, placeholder: o.ph || ''});
  else i = h('input', {...base, type: {num: 'number', money: 'number', datetime: 'datetime-local'}[type] || type, value: def, placeholder: o.ph || ''}, );
  if (type === 'num' || type === 'money') { i.step = 'any'; i.inputMode = 'decimal'; }
  return h('label', label + (o.opt ? ' (optional)' : ''), i);
}
const read = (form, f) => Object.fromEntries(f.map(([k, , t]) => { const v = form.elements.namedItem(k).value.trim(); return [k, t === 'num' || t === 'money' ? (v === '' ? '' : Number(v)) : v]; }));

function track(t, el) {
  const {f, line, sum: total, sort, act} = t.track; let editing = null, shown = '';
  const form = h('form.card', {onsubmit: e => {
    e.preventDefault(); const v = read(form, f), rows = list(t.n); if (t.track.check) { const bad = t.track.check(v); if (bad) return toast(bad); }
    if (editing) { const i = rows.findIndex(r => r.id === editing); if (i >= 0) rows[i] = {...rows[i], ...v}; } else rows.push({id: Date.now() + Math.random(), ...v});
    if (db.set(t.n, rows)) { editing = null; build(); draw(); toast('Saved.'); }
  }});
  const build = v => { form.replaceChildren(...f.map(x => field(x, v?.[x[0]])), h('div.row', h('button', editing ? 'Save changes' : t.track.add || 'Add'), editing && h('button.soft', {type: 'button', onclick: () => { editing = null; build(); }}, 'Cancel'))); };
  const head = h('div.sum'), out = h('div'), find = h('input', {type: 'search', placeholder: 'Search this list', 'aria-label': 'Search this list', oninput: () => { shown = find.value.toLowerCase(); draw(); }});
  const draw = () => {
    const all = list(t.n), rows = [...all].sort(sort || ((a, b) => b.id - a.id)).filter(r => !shown || Object.values(r).join(' ').toLowerCase().includes(shown));
    head.replaceChildren(...[total ? total(all) : ''].flat().filter(Boolean).map(x => x.nodeType ? x : h('p', x))); find.hidden = all.length < 5;
    out.replaceChildren(...rows.map(r => { const [a, b] = line(r, all); return h('div.item', h('div.grow', h('b', a), b ? h('span', b) : null), act && h('button.soft', {onclick: () => { act.go(r); db.set(t.n, all); draw(); }}, act.name(r)),
      h('button.icon', {'aria-label': 'Edit ' + a, onclick: () => { editing = r.id; build(r); form.scrollIntoView({block: 'start', behavior: 'smooth'}); }}, '✎'),
      h('button.icon', {'aria-label': 'Delete ' + a, onclick: () => { db.set(t.n, list(t.n).filter(x => x.id !== r.id)); draw(); toast('Deleted.', 'Undo', () => { db.set(t.n, [...list(t.n), r]); draw(); }); }}, '×')); }),
      ...(all.length ? [] : [h('p.empty', t.track.empty || 'Nothing here yet. Add the first one above.')]));
  };
  build(); draw(); el.append(head, form, find, out);
}
function calc(t, el) {
  const out = h('div.result', {'aria-live': 'polite'}), form = h('form.card', {onsubmit: e => e.preventDefault(), oninput: () => run()}, t.calc.f.map(x => field(x)));
  const run = () => { const v = read(form, t.calc.f), miss = t.calc.f.some(([k, , , o]) => !o?.opt && v[k] === ''); let r; try { r = miss ? 'Fill in the boxes to see the answer.' : t.calc.out(v); } catch { r = 'Those numbers don’t work together. Check them.'; } show(out, r); };
  el.append(form, out); run();
}
function show(out, r) { out.replaceChildren(...[r].flat().map(x => x?.nodeType ? x : Array.isArray(x) ? x : h('p', x))); }
const table = rows => h('table', rows.map(r => h('tr', r.map((c, i) => h(i ? 'td' : 'th', c)))));
function text(t, el) {
  const out = h('div.result', {'aria-live': 'polite'}), box = h('textarea.code', {rows: 9, placeholder: t.text.ph, spellcheck: false, 'aria-label': t.text.ph});
  el.append(h('div.card', box, h('div.row', h('button', {onclick: () => box.value.trim() ? show(out, t.text.run(box.value)) : toast('Paste something first.')}, t.text.go || 'Check'), h('button.soft', {onclick: () => { box.value = t.text.demo; show(out, t.text.run(box.value)); }}, 'Try an example'))), out);
}
const issues = (found, ok) => found.length ? found.map(([where, msg, fix]) => h('div.item', h('div.grow', h('b', msg), h('span', [where, fix].filter(Boolean).join(': '))))) : ok;
function checklist(t, el) {
  const s = db.get(t.n, {items: t.check.map(x => [x, false])}), out = h('div'), box = h('input', {placeholder: 'Add your own', 'aria-label': 'Add your own'});
  const draw = () => { db.set(t.n, s); out.replaceChildren(h('p.sum', `${s.items.filter(x => x[1]).length} of ${s.items.length} done`), ...s.items.map((x, i) => h('label.tick', h('input', {type: 'checkbox', checked: x[1], onchange: e => { x[1] = e.target.checked; draw(); }}), h('span.grow', x[0]), h('button.icon', {'aria-label': 'Remove ' + x[0], onclick: e => { e.preventDefault(); s.items.splice(i, 1); draw(); }}, '×')))); };
  el.append(out, h('form.card', {onsubmit: e => { e.preventDefault(); if (box.value.trim()) { s.items.push([box.value.trim(), false]); box.value = ''; draw(); } }}, box, h('div.row', h('button', 'Add'), h('button.soft', {type: 'button', onclick: () => { s.items.forEach(x => x[1] = false); draw(); }}, 'Untick everything')))); draw();
}
function picker(t, el) { const out = h('p.big', t.pick.daily ? daily(t.pick.items) : pick(t.pick.items)); el.append(out, h('div.row', h('button', {onclick: () => { let n; do n = pick(t.pick.items); while (n === out.textContent); out.textContent = n; }}, t.pick.again || 'Another'), copyBtn(() => out.textContent))); }
function canvas(el, w, hgt, tools) { const c = h('canvas', {width: w, height: hgt}); el.append(c); return [c, c.getContext('2d')]; }
const photo = f => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('That file isn’t a photo this browser can open.')); }; i.src = u; });
const files = (label, go, o = {}) => h('label.drop', label, h('input', {type: 'file', multiple: !!o.many, accept: o.accept || 'image/*', onchange: async e => { try { if (e.target.files.length) await go([...e.target.files]); } catch (x) { toast(x.message || 'That file could not be read.'); } }}));
const cover = (g, i, x, y, w, hh) => { const s = Math.max(w / i.naturalWidth, hh / i.naturalHeight), a = w / s, b = hh / s; g.drawImage(i, (i.naturalWidth - a) / 2, (i.naturalHeight - b) / 2, a, b, x, y, w, hh); };
const savePng = (c, name) => c.toBlob(b => download(name, b));
function flash(cards) { // cards: [question, answer]
  let deck = [...cards].sort(() => Math.random() - .5), i = 0, right = 0; const box = h('div.card');
  const draw = () => { if (i >= deck.length) { box.replaceChildren(h('p.big', `${right} of ${deck.length}`), h('button', {onclick: () => { deck.sort(() => Math.random() - .5); i = right = 0; draw(); }}, 'Go again')); return; }
    const a = h('p.answer', {hidden: true}, deck[i][1]), row = h('div.row', h('button', {onclick: () => { a.hidden = false; row.replaceChildren(h('button', {onclick: () => { right++; i++; draw(); }}, 'I knew it'), h('button.soft', {onclick: () => { i++; draw(); }}, 'I didn’t')); }}, 'Show answer'));
    box.replaceChildren(h('p.sum', `Question ${i + 1} of ${deck.length}`), h('p.big', deck[i][0]), a, row); }; draw(); return box;
}
const say = (t, rate = 1) => { if (!('speechSynthesis' in window)) return toast('This browser can’t read aloud.'); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = rate; u.lang = 'en-IN'; speechSynthesis.speak(u); onLeave(() => speechSynthesis.cancel()); };
let ac; const beep = (f, len = .15, type = 'sine', vol = .2, to = f) => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(); o.stop(t + len); } catch { /* silent */ } };

/* Everything with a date, from every tool */
function dues(within = 9999) { const out = []; for (const t of TOOLS) if (t?.track?.due) for (const r of list(t.n)) { const d = t.track.due(r); if (d?.on && gap(today(), d.on) <= within) out.push({...d, t}); } return out.sort((a, b) => a.on < b.on ? -1 : 1); }
const icsText = s => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
function calendar(items) { const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hundred//EN', ...items.flatMap((d, i) => ['BEGIN:VEVENT', `UID:${stamp}-${i}@hundred`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d.on.replace(/-/g, '')}`, `SUMMARY:${icsText(d.text)}`, ...(d.every ? [`RRULE:FREQ=MONTHLY;INTERVAL=${d.every}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(d.text)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n'); }
