'use strict';
/* Adds the new games to the menu. Icons are an emoji, or for the shell games a scrap of shell. */
const GROUPS = ['All', 'Marathon', 'Classics', 'Street', 'Arcade', 'School', 'Coders'];
MENU.forEach(m => m.push('Classics'));
const pic = (t, mono) => mono ? `<text x="24" y="${t.length > 3 ? 31 : 33}" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="800" font-size="${[0, 30, 25, 21, 17, 14][Math.min(5, t.length)]}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>` : `<text x="24" y="37" text-anchor="middle" font-size="36">${t}</text>`;
const ICONS = {
  Marathon: {survive: '🩴', chai: '🫖', bhoot: '👻', bore: '⛏️', ladoo: '🍡', deck: '🚨'},
  Street: {goti: '🔮', lagori: '🪨', gilli: '🏑', gully: '🏏', bookcric: '📖', stapu: '🦶', tyre: '🛞', gulel: '🥭', rope: '👧', statue: '👵', peek: '🙈', kabaddi: '😤', skim: '🌊', boat: '⛵', holi: '🎈', ladi: '🧨', carrom: '🎯', penfight: '🖊️', chairs: '🪑'},
  Arcade: {machhar: '🦟', antenna: '📡', cassette: '📼', cartridge: '🎮', nag: '🐍', deewar: '🧱', alarm: '⏰', paisa: '🐷', gobar: '💩', toffee: '🍬', auto: '🛺', cross: '🐔', aam: '🧺', panipuri: '🌶️', rassi: '💪', mela: '🎪', kuan: '🏍️', wheel: '🎡', terrace: '🪁', jhoola: '🐒', chipkali: '🦎', kathal: '🍈'},
  School: {trump: '🃏', pairs: '🍱', dabba: '✏️', zero: '❌', char: '🔴', snl: '🎲', chor: '🕵️', tables: '✖️', kirana: '🛒', spell: '🐝', ghadi: '🕰️', crows: '🐦', odd: '🧐', ulta: '🙃', teacher: '👩‍🏫', t9: '📱', fifteen: '🔢', tanki: '🚰', tiffin: '🥡', gola: '🍧', kolam: '🌺', jumble: '🔤', board: '🖍️', lock: '🧳', chalk: '🧹'},
  Coders: {print: 'echo', chmod: '755', exits: '$?', grepit: 'grep', quotes: '"$"', flags: '-rf', cronq: '*/5', blank: '&&', risky: 'rm', redir: '2>&1', loops: 'for', expand: '${}', facts: ':22', typos: 'sl', pipes: '|', lineup: '#!', bugs: '[ ]'}
};
const SHADES = {Marathon: ['#ffd84d', '#ffe27a', '#ffcf33', '#ffe99c'], Street: ['#ffa45c', '#ffb778', '#ff9147', '#ffc794'], Arcade: ['#ff8fb0', '#ffa6c1', '#f47ba1', '#ffbdd2'], School: ['#8fd9b6', '#a6e3c6', '#77cda5', '#bdecd6'], Coders: ['#9cc4ff', '#b3d2ff', '#84b4fb', '#c8dfff']};
/* Games where the first touch should only clear the instructions, not choose an answer. */
const CAREFUL = ['gobar', 'toffee', 'panipuri', 'peek', 'stapu', 'lagori'];
for (const [group, list] of Object.entries({Marathon: Long, Street, Arcade, School, Coders: ShellGames})) list.forEach((G, i) => { G.coder = group === 'Coders' || G.id === 'deck'; G.wait ||= group === 'Marathon' && G.gesture !== 'Slide' || group === 'School' && !['Swipe', 'Draw'].includes(G.gesture) || CAREFUL.includes(G.id); MENU.push([G, SHADES[group][(i * 3) % 4], pic(ICONS[group][G.id], group === 'Coders'), group]); });
if (typeof module !== 'undefined') Object.assign(module.exports, {ICONS, ROASTS, ROASTS_SH, Street, Arcade});
