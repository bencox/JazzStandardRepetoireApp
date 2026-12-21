/* Repertoire: keep your jazz repertoire and compare it with your bandmates.
   Everything is stored on this device (localStorage). Nothing is sent to a server.
   Lists are shared by sending a link or code (e.g. over WhatsApp). */
'use strict';

// ---------------------------------------------------------------- basics
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STORE = 'repertoire.v1';
const APP_URL = location.origin + location.pathname;
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const ICONS = {
  back: 'M15 18l-6-6 6-6', chevron: 'M9 6l6 6-6 6', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-3.5-3.5', menu: 'M4 7h16M4 12h16M4 17h16',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z',
  friends: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M21 19v-1a4 4 0 0 0-3-3.9M15.5 4.1a3 3 0 0 1 0 5.8',
  gig: 'M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13',
  pdf: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M8 13h8M8 17h5',
  backup: 'M12 3v12M7 10l5 5 5-5M4 19h16',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0',
  palette: 'M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1.4-1.1-1.6-1.1-2.7 0-.9.7-1.5 1.6-1.5H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2M7.5 12.5h.01M9.5 8h.01M14.5 7.5h.01',
  settings: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4',
  phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  close: 'M6 6l12 12M18 6L6 18',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01',
};
function icon(name, size = 20, sw = 2) {
  if (name === 'half') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="${sw}"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
}

// ---------------------------------------------------------------- music
const NOTES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NIDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11 };
function transpose(k, s) {
  if (!k) return '–';
  const m = /^([A-G][b#]?)(-?)$/.exec(k);
  if (!m || NIDX[m[1]] === undefined) return k;
  const n = NOTES[(NIDX[m[1]] + s + 120) % 12];
  return m[2] ? ({ Db: 'C#', Gb: 'F#', Ab: 'G#' }[n] || n) + 'm' : n;
}
const KEY_OPTIONS = [...NOTES.map((n) => [n, n + ' major']), ...NOTES.map((n) => [n + '-', transpose(n + '-', 0).replace(/m$/, '') + ' minor'])];
const INSTRUMENTS = [
  ['Piano', 0], ['Guitar', 0], ['Double bass', 0], ['Electric bass', 0], ['Drums', 0], ['Vocals', 0], ['Trombone', 0],
  ['Vibraphone', 0], ['Flute', 0], ['Violin', 0], ['Organ', 0], ['Trumpet (Bb)', 2], ['Flugelhorn (Bb)', 2],
  ['Tenor sax (Bb)', 2], ['Soprano sax (Bb)', 2], ['Clarinet (Bb)', 2], ['Alto sax (Eb)', 9], ['Baritone sax (Eb)', 9], ['French horn (F)', 7],
];
const semisFor = (inst) => (INSTRUMENTS.find((i) => i[0] === inst) || [0, 0])[1];

// ---------------------------------------------------------------- library
function norm(t) {
  return String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/\(.*?\)/g, '').trim().replace(/^(the|a) /, '').replace(/[^a-z0-9]/g, '');
}
const LIB = (window.TUNES || []).map(([t, c, k, s], i) => ({ t, c, k, s: s || '', i }));
const LIBIDX = {};
LIB.forEach((x) => { const n = norm(x.t); if (!(n in LIBIDX)) LIBIDX[n] = x.i; });
const sortKey = (t) => t.toLowerCase().replace(/^(the |a |')/, '');
const byTitle = (a, b) => sortKey(a.t).localeCompare(sortKey(b.t));

const LISTS = [
  { key: 'half', title: 'Half known', sub: 'Studied and practised, still needs a lead sheet' },
  { key: 'known', title: 'Known', sub: 'From memory, classic keys, no hesitation' },
  { key: 'asp', title: 'Aspirational', sub: 'In the works: studied, not yet gig-ready' },
];
const listTitle = (k) => LISTS.find((l) => l.key === k).title;
const ACCENTS = [['#E3A857', 'Brass'], ['#5FC4B8', 'Teal'], ['#E58FA0', 'Rose'], ['#8FB4F0', 'Blue']];
const FCOLOURS = ['#8FB4F0', '#5FC4B8', '#E58FA0', '#C7A6F0', '#B7D98B', '#E3A857'];
function colourFor(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return FCOLOURS[h % FCOLOURS.length]; }
function initials(n) { return (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'; }
function avatar(name, colour, size = 46, fg = 'var(--on)') {
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${colour};color:${fg};font-size:${Math.round(size * 0.34)}px" aria-hidden="true">${esc(initials(name))}</span>`;
}
function ago(ts) {
  if (!ts) return 'never';
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 14) return d + ' days ago';
  if (d < 60) return Math.round(d / 7) + ' weeks ago';
  return Math.round(d / 30) + ' months ago';
}
const fmtDate = (ts) => new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// ---------------------------------------------------------------- state
function rid() { const a = new Uint8Array(8); crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''); }
function fresh() {
  return {
    v: 1, me: { id: rid(), name: '', inst: 'Piano' }, tunes: [], friends: [], groups: [], sets: [],
    prefs: { sort: 'title', composer: true, transpose: true, accent: '#E3A857', density: 'comfy', home: 'known', shareHalf: true },
    lastBackup: null, created: Date.now(),
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(STORE)); } catch { S = null; }
if (!S || S.v !== 1) S = fresh();
S.prefs = { ...fresh().prefs, ...S.prefs };
S.groups = S.groups || [];
S.sets = S.sets || [];
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(S)); }
  catch { toast('Could not save. Is storage full?'); }
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const ui = {
  screen: S.me.name ? 'lists' : 'welcome', params: {}, stack: [],
  tab: Math.max(0, LISTS.findIndex((l) => l.key === S.prefs.home)),
  q: '', sheet: null, gig: [], friendsTab: 'friends', sendBack: null, tour: null, pdf: { known: true, half: true, asp: false }, draft: null, importData: null,
};

const semis = () => (S.prefs.transpose ? semisFor(S.me.inst) : 0);
const shown = (k) => transpose(k, semis());
const findMine = (title) => S.tunes.find((x) => norm(x.t) === norm(title));

function sortTunes(arr) {
  const a = [...arr];
  if (S.prefs.sort === 'added') return a.sort((x, y) => (y.added || 0) - (x.added || 0));
  if (S.prefs.sort === 'composer') return a.sort((x, y) => (x.c || '~').localeCompare(y.c || '~') || byTitle(x, y));
  return a.sort(byTitle);
}

function putTune(tune, list, quiet) {
  const mine = findMine(tune.t);
  if (mine) {
    if (mine.list === list) return;
    mine.list = list;
  } else {
    S.tunes.push({ t: tune.t.trim().slice(0, 120), c: (tune.c || '').slice(0, 120), k: tune.k || '', s: tune.s || '', custom: !!tune.custom, list, added: Date.now() });
  }
  save();
  if (!quiet) toast('Added to ' + listTitle(list));
}
function removeTune(title) {
  S.tunes = S.tunes.filter((x) => norm(x.t) !== norm(title));
  save();
  toast('Removed ' + title);
}

// ---------------------------------------------------------------- toast & navigation
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2200);
}

const MAIN = ['lists', 'menu', 'welcome', 'friends'];
function go(screen, params = {}) {
  if (!MAIN.includes(screen)) { ui.stack.push({ screen: ui.screen, params: ui.params }); history.pushState({ d: ui.stack.length }, ''); }
  else ui.stack = [];
  ui.screen = screen; ui.params = params; ui.sheet = null;
  render(true);
}
function back() {
  if (ui.stack.length) history.back();
  else go('menu');
}
window.addEventListener('popstate', () => {
  const prev = ui.stack.pop();
  if (prev) { ui.screen = prev.screen; ui.params = prev.params; ui.sheet = null; render(true); }
});

// ---------------------------------------------------------------- share links
// A share link carries your name, instrument, Known and Half known lists (never Aspirational).
// Library tunes are sent as their position in tunes.js; custom tunes are sent in full.
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str); let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
// Share codes, version 2: packed bytes instead of text, about half the length.
//   version(2) · my id (8 bytes) · day · instrument · name · Known · Half known · custom tunes · friends I have
// Library tunes are sent as their position in tunes.js, as gaps between sorted positions.
// Version 1 links (the older, longer JSON ones) are still accepted.
const KEYCODES = KEY_OPTIONS.map((x) => x[0]);
function bytesToB64url(bytes) {
  let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function writer() {
  const out = [];
  const W = {
    out,
    u8: (n) => out.push(n & 255),
    vint: (n) => { n = Math.max(0, Math.floor(n)); while (n >= 128) { out.push((n & 127) | 128); n = Math.floor(n / 128); } out.push(n); },
    text: (s, max) => { const b = new TextEncoder().encode(String(s || '').slice(0, max)); W.vint(b.length); b.forEach(W.u8); },
    hex: (h, n) => { for (let i = 0; i < n; i++) W.u8(parseInt(String(h).slice(i * 2, i * 2 + 2), 16) || 0); },
    list: (arr) => { arr.sort((a, b) => a - b); W.vint(arr.length); let prev = -1; arr.forEach((n) => { W.vint(n - prev - 1); prev = n; }); },
  };
  return W;
}
// One player: id · time · instrument · name · Known · Half known · custom tunes [· personal keys]
const effKey = (x) => x.mk || x.k;
function writePerson(W, p) {
  const k = [], h = [], c = [], mk = [];
  p.tunes.forEach((x) => {
    if (x.list !== 'known' && x.list !== 'half') return;
    const idx = x.custom ? undefined : LIBIDX[norm(x.t)];
    if (idx !== undefined) { (x.list === 'known' ? k : h).push(idx); if (x.mk && x.mk !== LIB[idx].k) mk.push([idx, x.mk]); }
    else c.push([x.t, x.c || '', effKey(x) || '', x.list === 'known' ? 1 : 0]);
  });
  W.hex(p.id, 8);
  W.vint((p.updated || Date.now()) / 60000); // minutes
  const ii = INSTRUMENTS.findIndex((x) => x[0] === p.inst);
  W.u8(ii < 0 ? 255 : ii); if (ii < 0) W.text(p.inst, 60);
  W.text(p.name, 80);
  W.list(k); W.list(h);
  W.vint(c.length);
  c.forEach(([title, comp, key, known]) => { W.u8(known); const ki = KEYCODES.indexOf(key); W.u8(ki < 0 ? 255 : ki); W.text(title, 120); W.text(comp, 120); });
  W.vint(mk.length);
  mk.forEach(([idx, key]) => { W.vint(idx); W.u8(Math.max(0, KEYCODES.indexOf(key))); });
}
const meAsPerson = () => ({ id: S.me.id, name: S.me.name, inst: S.me.inst, updated: Date.now(),
  tunes: S.tunes.filter((x) => x.list === 'known' || (x.list === 'half' && S.prefs.shareHalf)) });
const joinedGroups = () => S.groups.filter((g) => groupJoined(g).includes(S.me.id));
function makeShareCode() {
  const W = writer();
  W.u8(6);
  writePerson(W, meAsPerson());
  const r = S.friends.slice(0, 80); W.vint(r.length); r.forEach((f) => W.hex(f.id, 3));
  const gs = joinedGroups().slice(0, 30); W.vint(gs.length); gs.forEach((g) => W.hex(g.id, 6));
  return bytesToB64url(W.out);
}
// A group link carries the group and the lists of every member who has joined. People the admin
// has invited but who haven't joined yet travel as names only: their lists aren't passed on.
const groupJoined = (g) => g.joined || g.members;
function makeGroupCode(g) {
  const W = writer();
  W.u8(5);
  W.hex(g.id, 6); W.text(g.name, 60); W.hex(g.admin, 8); W.vint(Date.now() / 60000);
  const joined = groupJoined(g);
  const people = g.members.map((id) => {
    if (id === S.me.id) return meAsPerson();
    const f = S.friends.find((x) => x.id === id);
    const info = (g.info || {})[id];
    return f || (info ? { id, name: info.name, inst: info.inst, tunes: [], updated: 0 } : null);
  }).filter(Boolean);
  W.vint(people.length);
  people.forEach((p) => { const j = joined.includes(p.id); W.u8(j ? 1 : 0); writePerson(W, j ? p : { ...p, tunes: [] }); });
  return bytesToB64url(W.out);
}
const groupLink = (g) => APP_URL + '#f=' + makeGroupCode(g);
const shareLink = () => APP_URL + '#f=' + makeShareCode();

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
function reader(bytes) {
  let i = 0;
  const R = {
    u8: () => { if (i >= bytes.length) throw new Error('short'); return bytes[i++]; },
    vint: () => { let n = 0, mul = 1, b; do { b = R.u8(); n += (b & 127) * mul; mul *= 128; if (mul > 2 ** 35) throw new Error('bad'); } while (b & 128); return n; },
    text: (max) => { const len = R.vint(); if (len > 400 || i + len > bytes.length) throw new Error('bad'); const s = new TextDecoder().decode(bytes.slice(i, i + len)); i += len; return s.slice(0, max); },
    hex: (n) => { let s = ''; for (let j = 0; j < n; j++) s += R.u8().toString(16).padStart(2, '0'); return s; },
    list: () => { const n = R.vint(); if (n > 3000) throw new Error('many'); const a = []; let prev = -1; for (let j = 0; j < n; j++) { prev = prev + R.vint() + 1; a.push(prev); } return a; },
  };
  return R;
}
function readPerson(R, unit = 60000, withKeys = false) {
  const id = R.hex(8);
  const when = R.vint() * unit;
  const ii = R.u8(); const inst = ii === 255 ? R.text(60) : (INSTRUMENTS[ii] || ['Unknown'])[0];
  const name = R.text(80);
  const k = R.list(), h = R.list();
  const tunes = [];
  const byIdx = {};
  k.filter((n) => LIB[n]).forEach((n) => { byIdx[n] = { t: LIB[n].t, c: LIB[n].c, k: LIB[n].k, list: 'known' }; tunes.push(byIdx[n]); });
  h.filter((n) => LIB[n]).forEach((n) => { byIdx[n] = { t: LIB[n].t, c: LIB[n].c, k: LIB[n].k, list: 'half' }; tunes.push(byIdx[n]); });
  const nc = R.vint(); if (nc > 1000) throw new Error('many');
  for (let j = 0; j < nc; j++) {
    const known = R.u8(); const ki = R.u8(); const title = R.text(120); const comp = R.text(120);
    if (title) tunes.push({ t: title, c: comp, k: KEYCODES[ki] || '', list: known ? 'known' : 'half', custom: true });
  }
  if (withKeys) {
    const nk = R.vint(); if (nk > 3000) throw new Error('many');
    for (let j = 0; j < nk; j++) { const idx = R.vint(); const key = KEYCODES[R.u8()]; if (byIdx[idx] && key) byIdx[idx].mk = key; }
  }
  return { id, name: name || 'Unnamed player', inst, updated: when, tunes };
}
function parseV2(bytes) {
  const R = reader(bytes);
  const v = R.u8(); if (v !== 2 && v !== 4 && v !== 6) return null;
  const p = readPerson(R, v === 2 ? 86400000 : 60000, v === 6);
  const nr = R.vint(); if (nr > 500) throw new Error('many');
  const mine = S.me.id.slice(0, 6); let hasMe = false;
  for (let j = 0; j < nr; j++) if (R.hex(3) === mine) hasMe = true;
  const groups = [];
  if (v === 6) { const ng = R.vint(); if (ng > 100) throw new Error('many'); for (let j = 0; j < ng; j++) groups.push(R.hex(6)); }
  return { ...p, hasMe, groups };
}
function parseV3(bytes) {
  const R = reader(bytes);
  const v = R.u8(); if (v !== 3 && v !== 5) return null;
  const id = R.hex(6), name = R.text(60) || 'Band', admin = R.hex(8), updated = R.vint() * 60000;
  const n = R.vint(); if (n > 40) throw new Error('many');
  const members = [];
  for (let j = 0; j < n; j++) { const joined = v === 5 ? R.u8() === 1 : true; members.push({ ...readPerson(R, 60000, v === 5), joined }); }
  return { kind: 'group', group: { id, name, admin, updated }, members };
}
function parseV1(code) {
  let p;
  try { p = JSON.parse(b64urlDecode(code)); } catch { return null; }
  if (!p || p.a !== 'rep' || p.v !== 1 || typeof p.i !== 'string') return null;
  const ids = (v) => (typeof v === 'string' && v ? v.split('.').slice(0, 3000).map((x) => parseInt(x, 36)).filter((n) => Number.isInteger(n) && LIB[n]) : []);
  const tunes = [];
  ids(p.k).forEach((n) => tunes.push({ t: LIB[n].t, c: LIB[n].c, k: LIB[n].k, list: 'known' }));
  ids(p.h).forEach((n) => tunes.push({ t: LIB[n].t, c: LIB[n].c, k: LIB[n].k, list: 'half' }));
  (Array.isArray(p.c) ? p.c.slice(0, 1000) : []).forEach((x) => {
    if (Array.isArray(x) && str(x[0], 120)) tunes.push({ t: str(x[0], 120), c: str(x[1], 120), k: str(x[2], 4), list: x[3] ? 'known' : 'half', custom: true });
  });
  const hasMe = Array.isArray(p.r) && p.r.some((x) => x === S.me.id);
  return { id: str(p.i, 32), name: str(p.n, 80) || 'Unnamed player', inst: str(p.p, 60), updated: Number(p.d) || Date.now(), tunes, hasMe };
}
const SHARE_RE = /#(?:f|add)=([A-Za-z0-9_-]+)/;
function shareCodeFrom(text) {
  const s = String(text || '').trim();
  const m = SHARE_RE.exec(s);
  return m ? m[1] : (/^[A-Za-z0-9_-]{10,}$/.test(s) ? s : null);
}
function parseShare(text) {
  const code = shareCodeFrom(text);
  if (!code) return null;
  try {
    const bytes = b64urlToBytes(code);
    if (bytes[0] === 2 || bytes[0] === 4 || bytes[0] === 6) return parseV2(bytes);
    if (bytes[0] === 3 || bytes[0] === 5) return parseV3(bytes);
  } catch { return null; }
  return parseV1(code);
}

async function shareMyLists() {
  if (!S.me.name) { toast('Add your name in Settings first'); return; }
  const link = shareLink();
  const text = `${S.me.name}'s tunes on Repertoire:`;
  if (navigator.share) {
    try { await navigator.share({ title: 'My repertoire', text, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  await copyText(text + '\n' + link, 'Link copied. Paste it into WhatsApp.');
}
async function copyText(t, msg) {
  try { await navigator.clipboard.writeText(t); toast(msg || 'Copied'); }
  catch {
    const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(msg || 'Copied'); } catch { toast('Could not copy'); }
    ta.remove();
  }
}

function checkHash() {
  const m = SHARE_RE.exec(location.hash);
  if (!m) return;
  const data = parseShare(location.hash);
  history.replaceState(null, '', APP_URL);
  if (!data) { toast('That link didn\'t work. Ask for it again.'); return; }
  ui.importData = data; ui.importCode = m[1];
  if (IS_IOS && !isStandalone() && data.id !== S.me.id) { ui.iosHelp = true; renderSheet(); return; }
  if (!S.me.name || ui.tour !== null) return; // finish welcome / tour first, then show the import
  go(importScreen());
}
window.addEventListener('hashchange', checkHash);

const isDirect = (f) => f.direct !== false;
function groupsJoinedBy(data) {
  return S.groups.filter((g) => g.members.includes(data.id) && (data.groups || []).includes(g.id));
}
function addFriend(data) {
  if (data.id === S.me.id) { toast('That\'s your own link'); return null; }
  const { hasMe, groups, ...rest } = data;
  let f = S.friends.find((x) => x.id === data.id);
  const isNew = !f;
  const viaGroups = groupsJoinedBy(data);
  viaGroups.forEach((g) => { g.joined = [...new Set([...groupJoined(g), data.id])]; });
  const groupOnly = (f && !isDirect(f)) || (!f && viaGroups.length > 0);
  if (f) Object.assign(f, rest, { received: Date.now() });
  else { f = { ...rest, received: Date.now(), sentAt: null, direct: !groupOnly }; S.friends.push(f); }
  if (hasMe && !f.sentAt) f.sentAt = data.updated;
  save();
  return { f, isNew, hasMe, wasGroupOnly: groupOnly, viaGroups };
}

// Joining or updating a group from its link. Members you haven't added yourself are kept
// as group members (not in your Friends list). Older lists never overwrite newer ones.
function importGroup(data) {
  const g0 = data.group;
  const ids = data.members.map((m) => m.id);
  const joined = data.members.filter((m) => m.joined).map((m) => m.id);
  const meIn = joined.includes(S.me.id);
  data.members.forEach((m) => {
    if (m.id === S.me.id || !m.joined) return;
    const f = S.friends.find((x) => x.id === m.id);
    if (!f) S.friends.push({ ...m, received: Date.now(), sentAt: meIn ? g0.updated : null, direct: false });
    else {
      if (m.updated > (f.updated || 0)) Object.assign(f, { name: m.name, inst: m.inst, updated: m.updated, tunes: m.tunes, received: Date.now() });
      if (meIn && !f.sentAt) f.sentAt = g0.updated;
    }
    delete S.friends.find((x) => x.id === m.id).joined;
  });
  const info = {}; data.members.forEach((m) => { info[m.id] = { name: m.name, inst: m.inst }; });
  let g = S.groups.find((x) => x.id === g0.id);
  if (g) {
    const mineJoined = groupJoined(g).includes(S.me.id);
    if (g0.updated >= (g.updated || 0)) Object.assign(g, { name: g0.name, admin: g0.admin, members: ids, updated: g0.updated, info });
    g.joined = [...new Set([...joined, ...(g.joined || []).filter((id) => ids.includes(id)), ...(mineJoined && ids.includes(S.me.id) ? [S.me.id] : [])])];
  } else { g = { id: g0.id, name: g0.name, admin: g0.admin, members: ids, joined, updated: g0.updated, info }; S.groups.push(g); }
  save();
  return g;
}
const groupPeople = (g) => groupJoined(g).filter((id) => id !== S.me.id && g.members.includes(id)).map((id) => S.friends.find((f) => f.id === id)).filter(Boolean);
const groupInvited = (g) => g.members.filter((id) => !groupJoined(g).includes(id) && id !== S.me.id)
  .map((id) => ({ id, name: ((S.friends.find((f) => f.id === id) || (g.info || {})[id]) || { name: 'Someone' }).name }));
const importScreen = () => (ui.importData && ui.importData.kind === 'group' ? 'importGroup' : 'import');

async function shareGroup(g) {
  const link = groupLink(g);
  const text = `${g.name} on Repertoire. Tap to see everyone's tunes:`;
  if (navigator.share) {
    try { await navigator.share({ title: g.name, text, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  await copyText(text + '\n' + link, 'Copied. Paste it into the WhatsApp group.');
}

// Send my lists to one particular friend (so it's reciprocal) and remember that I did.
async function sendTo(id) {
  const f = S.friends.find((x) => x.id === id);
  if (!f) return;
  const link = shareLink();
  const text = `Hi ${f.name.split(' ')[0]}, here are my tunes back:`;
  let done = false;
  if (navigator.share) {
    try { await navigator.share({ title: 'My repertoire', text, url: link }); done = true; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  if (!done) { await copyText(text + '\n' + link, `Copied. Paste it into WhatsApp to ${f.name.split(' ')[0]}.`); done = true; }
  f.sentAt = Date.now(); save();
  ui.sendBack = null; render();
}

// ---------------------------------------------------------------- files: backup and PDF
async function deliverFile(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const today = () => new Date().toISOString().slice(0, 10);

function tuneLines(rows) { return rows.map((x) => `• ${x.t} (${shown(effKey(x))})`).join('\n'); }
async function shareText(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await copyText(text, 'Copied. Paste it into WhatsApp.');
}
async function backupNow() {
  const data = { app: 'repertoire', type: 'backup', v: 1, saved: Date.now(), data: S };
  await deliverFile(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }), `repertoire-backup-${today()}.json`);
  S.lastBackup = Date.now(); save(); render();
}
function restoreFrom(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let b;
    try { b = JSON.parse(reader.result); } catch { toast('That file isn\'t a Repertoire backup'); return; }
    if (!b || b.app !== 'repertoire' || b.type !== 'backup' || !b.data || b.data.v !== 1 || !Array.isArray(b.data.tunes)) {
      toast('That file isn\'t a Repertoire backup'); return;
    }
    const n = b.data.tunes.length, f = (b.data.friends || []).length;
    if (!confirm(`Restore backup from ${fmtDate(b.saved)}?\n\n${n} tunes and ${f} friends.\nThis replaces everything currently in the app.`)) return;
    S = { ...fresh(), ...b.data, prefs: { ...fresh().prefs, ...b.data.prefs } };
    save(); applyPrefs(); toast('Backup restored'); go('lists');
  };
  reader.readAsText(file);
}

function makePdf(title, sub, sections) {
  if (!window.jspdf) { toast('PDF tool still loading, try again'); return null; }
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, L = 16, R = W - 16; let y = 20; let page = 1;
  const safe = (t) => String(t).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '');
  const footer = () => { doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(140); doc.text(`Repertoire · ${fmtDate(Date.now())} · page ${page}`, W / 2, 289, { align: 'center' }); };
  const newPage = () => { footer(); doc.addPage(); page++; y = 18; };
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(20); doc.text(safe(title), L, y); y += 7;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(100); doc.text(safe(sub), L, y); y += 9;
  sections.forEach((sec) => {
    if (y > 262) newPage();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(20);
    doc.text(safe(`${sec.heading} (${sec.rows.length})`), L, y);
    if (sec.note) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(110); doc.text(safe(sec.note), R, y, { align: 'right' }); }
    y += 2;
    doc.setDrawColor(200); doc.line(L, y, R, y); y += 5.5;
    if (!sec.rows.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(10); doc.setTextColor(120); doc.text('None', L, y); y += 8; return; }
    sec.rows.forEach(([t, c, k, note]) => {
      if (y > 280) newPage();
      doc.setDrawColor(150); doc.rect(L, y - 3.2, 3.4, 3.4);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(20);
      doc.text(doc.splitTextToSize(safe(t), 92)[0], L + 6, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110);
      doc.text(doc.splitTextToSize(safe(note || c), 64)[0], L + 100, y);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(20);
      doc.text(safe(k), R, y, { align: 'right' });
      y += 6.4;
    });
    y += 5;
  });
  footer();
  return doc.output('blob');
}
const keyNote = () => (semis() ? `Keys for ${S.me.inst}` : 'Concert keys');
const fileSafe = (s) => String(s).replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '-') || 'list';

async function pdfMyLists() {
  const chosen = ['known', 'half', 'asp'].map((k) => LISTS.find((l) => l.key === k)).filter((l) => ui.pdf[l.key]);
  if (!chosen.length) { toast('Choose at least one list'); return; }
  const blob = makePdf(S.me.name ? `${S.me.name}'s repertoire` : 'My repertoire', `${S.me.inst} · ${keyNote()}`,
    chosen.map((l) => ({ heading: l.title, note: l.sub, rows: sortTunes(S.tunes.filter((x) => x.list === l.key)).map((x) => [x.t, x.c, shown(effKey(x))]) })));
  if (blob) await deliverFile(blob, `${fileSafe(S.me.name)}-repertoire-${today()}.pdf`);
}
async function pdfFriend(f) {
  const rows = (l) => sortTunes(f.tunes.filter((x) => x.list === l)).map((x) => [x.t, x.c, shown(effKey(x))]);
  const blob = makePdf(`${f.name}'s repertoire`, `${f.inst} · lists from ${fmtDate(f.updated)} · ${keyNote()} (yours)`,
    [{ heading: 'Known', rows: rows('known') }, { heading: 'Half known', rows: rows('half') }]);
  if (blob) await deliverFile(blob, `${fileSafe(f.name)}-repertoire-${today()}.pdf`);
}
function dropGroup(id, msg) {
  if (!confirm(msg)) return;
  S.groups = S.groups.filter((g) => g.id !== id);
  // forget group-only people who aren't in any other group
  S.friends = S.friends.filter((f) => isDirect(f) || S.groups.some((g) => g.members.includes(f.id)));
  ui.gig = ui.gig.filter((x) => S.friends.some((f) => f.id === x));
  save(); ui.friendsTab = 'groups'; go('friends');
}
async function pdfGig(res, names, title = 'Gig tunes') {
  const blob = makePdf(title, `With ${names} · ${keyNote()}`, [
    { heading: 'Everyone knows', rows: res.all.map((x) => [x.t, x.c, shown(effKey(x))]) },
    { heading: 'Workable', rows: res.work.map((x) => [x.t, x.c, shown(effKey(x)), x.who]) },
  ]);
  if (blob) await deliverFile(blob, `${fileSafe(title)}-${today()}.pdf`);
}

// ---------------------------------------------------------------- gig planner logic
const firstName = (n) => String(n || '').split(' ')[0];
// Compare repertoire between friends (by id) and, if includeMe, you.
//   all:   on everyone's Known list
//   work:  everyone has it on Known or Half known, but not all on Known
//   learn: everyone else knows it, you don't yet (you're on Known/Half for neither)
function gigResult(ids, includeMe = true) {
  const people = S.friends.filter((f) => ids.includes(f.id));
  const parts = [];
  if (includeMe) parts.push({ name: 'you', me: true, map: new Map(S.tunes.filter((x) => x.list !== 'asp').map((x) => [norm(x.t), x])) });
  people.forEach((f) => parts.push({ name: firstName(f.name), map: new Map(f.tunes.map((x) => [norm(x.t), x])) }));
  const empty = { all: [], work: [], learn: [] };
  if (parts.length < 2) return empty;
  const keyNotes = (n, mine) => parts.filter((p) => !p.me).map((p) => { const x = p.map.get(n); return x && x.mk && x.mk !== effKey(mine) ? `${p.name} plays it in ${transpose(x.mk, semis())}` : ''; }).filter(Boolean);
  const all = [], work = [];
  for (const [n, x] of parts[0].map) {
    const entries = parts.map((p) => p.map.get(n));
    if (entries.some((e) => !e)) continue;
    const notes = keyNotes(n, x);
    if (entries.every((e) => e.list === 'known')) { all.push({ ...x, who: notes.join(' · ') }); continue; }
    const shaky = parts.filter((p, i) => entries[i].list === 'half').map((p) => p.name);
    work.push({ ...x, who: ['Half known by ' + shaky.join(', '), ...notes].join(' · ') });
  }
  const learn = [];
  if (includeMe && people.length) {
    const others = parts.slice(1);
    for (const [n, x] of others[0].map) {
      if (parts[0].map.has(n)) continue;
      if (others.every((p) => (p.map.get(n) || {}).list === 'known')) {
        const lib = LIBIDX[n] !== undefined ? LIB[LIBIDX[n]] : null;
        const onAsp = S.tunes.some((m) => m.list === 'asp' && norm(m.t) === n);
        learn.push({ t: lib ? lib.t : x.t, c: lib ? lib.c : x.c, k: lib ? lib.k : x.k, s: lib ? lib.s : '', custom: !lib, onAsp });
      }
    }
  }
  return { all: sortTunes(all), work: sortTunes(work), learn: sortTunes(learn) };
}

// ---------------------------------------------------------------- UI pieces
const hdr = (title, right = '') => `<div class="hdr"><button class="round" data-act="back" aria-label="Back">${icon('back', 20, 2.2)}</button><h1>${esc(title)}</h1>${right}</div>`;
function tuneRow(x, opts = {}) {
  const tag = opts.button ? 'button' : 'div';
  const attrs = opts.button ? ` data-act="openTune" data-t="${esc(x.t)}"` : '';
  const sub = opts.sub !== undefined ? opts.sub : (S.prefs.composer ? x.c : '');
  return `<${tag} class="tune"${attrs}>${opts.dot ? `<span class="dot" style="background:${opts.dot}"></span>` : ''}<span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="tt ellipsis">${esc(x.t)}</span>${sub ? `<span class="small ellipsis">${esc(sub)}</span>` : ''}</span>${x.custom && opts.button ? '<span class="tag">Custom</span>' : ''}${x.mk && x.mk !== x.k && opts.button ? '<span class="tag">My key</span>' : ''}<span class="key">${esc(shown(effKey(x)))}</span></${tag}>`;
}
const mrow = (ic, label, desc, act, data = '') => `<button class="mrow" data-act="${act}" ${data}>${ic ? `<span class="micon">${icon(ic, 18)}</span>` : ''}<span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="t">${esc(label)}</span>${desc ? `<span class="small">${esc(desc)}</span>` : ''}</span><span style="color:var(--dim)">${icon('chevron', 16, 2.2)}</span></button>`;
const toggle = (label, desc, on, act) => `<div class="mrow"><span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="t">${esc(label)}</span><span class="small">${esc(desc)}</span></span><button class="switch" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="${act}"><span></span></button></div>`;
const seg = (opts, val, act) => `<div class="seg">${opts.map(([v, l]) => `<button class="${v === val ? 'on' : ''}" aria-pressed="${v === val}" data-act="${act}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`;
const instSelect = (val, act = 'setInst') => `<select class="in" data-change="${act}" aria-label="Instrument">${INSTRUMENTS.map(([n]) => `<option ${n === val ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;

// ---------------------------------------------------------------- screens
const SCREENS = {};

SCREENS.welcome = () => `<div class="scroll welcome">
  <div style="height:36px"></div>
  <img src="logo.svg" alt="" width="54" height="90" style="align-self:flex-start">
  <h1 class="display" style="font-size:44px;line-height:1">Know what the band knows.</h1>
  ${staff()}
  <p class="p">Your tunes, your bandmates' tunes, and what you can all play. Stored on this phone only.</p>
  <label class="f">Your name<input class="in" id="wName" autocomplete="name" maxlength="80" placeholder="e.g. Alex"></label>
  <label class="f">Instrument (sets your keys)${instSelect(S.me.inst, 'setInstWelcome')}</label>
  <button class="btn" data-act="welcomeDone">Start</button>
  <button class="btn ghost" data-act="pickRestore">Restore from a backup</button>
</div>`;

// Five staff lines; the three lists are note heads on it (filled = current).
function staff(active) {
  const notes = active === undefined ? '' : `<img src="logo.svg" alt="" style="position:absolute;left:2px;top:-9px;height:42px;width:25px">` + LISTS.map((l, i) => `<span class="note ${i === active ? 'on' : ''}" style="left:${40 + i * 30}px;top:${[13, 7.5, 1.5][i]}px"></span>`).join('');
  return `<div class="staff" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i>${notes}</div>`;
}

SCREENS.lists = () => {
  const cur = LISTS[ui.tab];
  const count = S.tunes.filter((x) => x.list === cur.key).length;
  return `<div class="lhead">
    <div class="row between"><span class="wordmark row" style="gap:8px"><img src="logo.svg" alt="" width="15" height="25">REPERTOIRE</span><button data-act="nav" data-s="settings" aria-label="Settings">${avatar(S.me.name, 'var(--raised)', 34, 'var(--text)')}</button></div>
    <div class="row between" style="align-items:flex-end;gap:10px">
      <h1 id="lt" class="display" style="font-size:46px;line-height:.95">${esc(cur.title)}</h1>
      <span class="row" style="gap:8px"><button class="round" data-act="toggleFilter" aria-label="Search my lists" aria-pressed="${!!ui.filterOpen}">${icon('search', 18, 2.2)}</button><button class="btn small" data-act="nav" data-s="explore">${icon('plus', 16, 2.4)}Add tune</button></span>
    </div>
    ${staff(ui.tab)}
    <p class="small" id="ls"><span class="def">${esc(cur.sub)}</span> · ${count} ${count === 1 ? 'tune' : 'tunes'}</p>
    ${ui.filterOpen ? `<input class="in" id="lf" type="search" value="${esc(ui.lf || '')}" placeholder="Filter: title, composer, style" aria-label="Filter my lists" autocomplete="off" style="min-height:42px">` : ''}
  </div>
  <div class="track" id="track">${panelsHtml()}</div>`;
};

function panelsHtml() {
  const q = ui.filterOpen ? (ui.lf || '').trim().toLowerCase() : '';
  return LISTS.map((l) => {
    let rows = sortTunes(S.tunes.filter((x) => x.list === l.key));
    if (q) rows = rows.filter((x) => [x.t, x.c, x.s].some((v) => (v || '').toLowerCase().includes(q)));
    return `<section class="panel" aria-label="${l.title}">${rows.length ? rows.map((x) => tuneRow(x, { button: true })).join('') : `<p class="empty">${q ? 'No matches.' : 'Nothing here yet.<br>Tap Add tune to start.'}</p>`}</section>`;
  }).join('');
}
function exploreResults() {
  const q = ui.q.trim().toLowerCase();
  const sem = semis();
  const res = q ? LIB.filter((x) => x.t.toLowerCase().includes(q) || x.c.toLowerCase().includes(q) || x.s.toLowerCase().includes(q) || x.k.toLowerCase() === q || transpose(x.k, sem).toLowerCase() === q) : LIB;
  const shownRes = res.slice(0, 80);
  const head = `<div class="row between"><span class="small">${q ? `${res.length} ${res.length === 1 ? 'match' : 'matches'}` : `${LIB.length} tunes`}${res.length > 80 ? ' · first 80' : ''}</span><button data-act="nav" data-s="custom" style="color:var(--acc);font-weight:600;font-size:14px;padding:8px 0">+ Custom tune</button></div>`;
  if (!res.length) {
    return head + `<div class="card pad" style="margin-top:12px"><p style="color:var(--soft)">Not in the library.</p><button class="btn" data-act="customFromQuery">Add as custom tune</button></div>`;
  }
  return head + shownRes.map((x) => {
    const mine = findMine(x.t);
    return `<div class="xrow">
      <div class="row" style="align-items:baseline;gap:10px"><span class="tt grow">${esc(x.t)}</span><span class="keytext">${esc(shown(x.k))}</span></div>
      <span class="small" style="margin-top:-4px">${esc([x.c, x.s].filter(Boolean).join(' · '))}</span>
      <div class="pills">${['known', 'half', 'asp'].map((k) => { const on = mine && mine.list === k; return `<button class="pill ${on ? 'on' : ''}" aria-pressed="${!!on}" data-act="libPut" data-i="${x.i}" data-l="${k}">${on ? '✓ ' : ''}${listTitle(k)}</button>`; }).join('')}</div>
    </div>`;
  }).join('');
}
SCREENS.explore = () => `<div class="scroll" style="gap:12px">
  ${hdr('Explore')}
  <label class="row in" style="border-radius:14px;gap:10px"><span style="color:var(--muted)">${icon('search', 18, 2.2)}</span><input id="q" type="search" value="${esc(ui.q)}" placeholder="Title, composer, key or style" aria-label="Search tunes" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--text);font-size:16px;min-height:46px"></label>
  <div id="results">${exploreResults()}</div>
</div>`;

const listPicker = (val, act) => `<div class="pills">${LISTS.map((l) => `<button class="pill ${val === l.key ? 'on' : ''}" style="flex:1;min-height:44px;border-radius:12px;font-size:13px;padding:0 6px" aria-pressed="${val === l.key}" data-act="${act}" data-l="${l.key}">${l.title}</button>`).join('')}</div>`;
SCREENS.custom = () => {
  const d = ui.draft || (ui.draft = { t: ui.params.t || '', c: '', k: 'C', list: 'known' });
  return `<div class="scroll">
  ${hdr('Custom tune')}
  <label class="f">Tune name<input class="in" id="dT" maxlength="120" value="${esc(d.t)}" placeholder="e.g. Tuesday Blues"></label>
  <label class="f">Composer<input class="in" id="dC" maxlength="120" value="${esc(d.c)}" placeholder="Optional"></label>
  <label class="f">Usual key (concert)<select class="in" data-change="draftKey">${KEY_OPTIONS.map(([v, l]) => `<option value="${v}" ${v === d.k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <span class="lbl">Add to</span>
  ${listPicker(d.list, 'draftList')}
  <p class="small def">${esc(LISTS.find((l) => l.key === d.list).sub)}</p>
  <button class="btn" data-act="saveCustom">Add tune</button>
</div>`;
};

SCREENS.menu = () => {
  const n = (k) => S.tunes.filter((x) => x.list === k).length;
  const stale = !S.lastBackup || Date.now() - S.lastBackup > 30 * 86400000;
  return `<div class="scroll">
  <h1 class="display" style="margin:0 4px">Menu</h1>
  <button class="row card pad" data-act="nav" data-s="settings" style="flex-direction:row;gap:14px;text-align:left">${avatar(S.me.name, 'var(--acc)', 48)}<span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="tt">${esc(S.me.name || 'You')}</span><span class="small">${esc(S.me.inst)} · ${n('known')} known · ${n('half')} half · ${n('asp')} aspirational</span></span></button>
  <div class="card">
    ${mrow('search', 'Explore', `${LIB.length} tunes`, 'nav', 'data-s="explore"')}
    ${mrow('plus', 'Custom tune', 'Originals and anything missing', 'nav', 'data-s="custom"')}
  </div>
  <div class="card">
    ${mrow('backup', 'Back up and restore', S.lastBackup ? `Last backup ${ago(S.lastBackup)}${stale ? ': due another' : ''}` : 'Not backed up yet', 'nav', 'data-s="backup"')}
    ${mrow('pdf', 'Print or share', 'PDF or text for WhatsApp', 'nav', 'data-s="pdf"')}
  </div>
  <div class="card">
    ${mrow('settings', 'Settings', 'Name, instrument, keys, sorting', 'nav', 'data-s="settings"')}
    ${mrow('palette', 'Customise', 'Colour, density, start list', 'nav', 'data-s="customise"')}
  </div>
  <div class="card">
    ${mrow('help', 'Help', '', 'nav', 'data-s="help"')}
    ${mrow('star', 'Take the tour', '', 'startTour')}
    ${mrow('phone', 'Install on your phone', '', 'nav', 'data-s="install"')}
  </div>
</div>`;
};

function personCard(f, extra = '') {
  const k = f.tunes.filter((x) => x.list === 'known').length, h = f.tunes.filter((x) => x.list === 'half').length;
  return `<button class="row card pad" data-act="nav" data-s="friend" data-id="${esc(f.id)}" style="flex-direction:row;gap:14px;text-align:left">${avatar(f.name, colourFor(f.id))}<span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="tt">${esc(f.name)}</span><span class="small">${esc(f.inst)} · ${k} known · ${h} half</span><span class="tiny">Updated ${ago(f.updated)}${extra}</span></span><span style="color:var(--dim)">${icon('chevron', 16)}</span></button>`;
}
function friendsList() {
  const direct = S.friends.filter(isDirect);
  const waiting = direct.filter((f) => !f.sentAt);
  return `
  <div class="btns"><button class="btn" data-act="shareMine">${icon('share', 18)}Share my lists</button><button class="btn outline" data-act="nav" data-s="addfriend">${icon('plus', 18)}Add friend</button></div>
  ${waiting.length ? `<div class="card pad" style="gap:10px"><span class="t">They don't have yours yet</span>
    ${waiting.map((f) => `<div class="row">${avatar(f.name, colourFor(f.id), 36)}<span class="grow t ellipsis">${esc(f.name)}</span><button class="btn small" data-act="sendTo" data-id="${esc(f.id)}">Send</button></div>`).join('')}</div>` : ''}
  ${direct.length ? '' : '<p class="p">No friends yet. Share your lists, then tap the link a bandmate sends back.</p>'}
  ${[...direct].sort((a, b) => a.name.localeCompare(b.name)).map((f) => personCard(f)).join('')}`;
}
function groupsList() {
  const gs = [...(S.groups || [])].sort((a, b) => a.name.localeCompare(b.name));
  return `
  <button class="btn" data-act="newGroup">${icon('plus', 18)}New group</button>
  ${gs.length ? '' : '<p class="p">A group is a band: everyone in it sees everyone\'s Known and Half known tunes. Make one and send its link to your WhatsApp group.</p>'}
  ${gs.map((g) => {
    const people = groupPeople(g);
    const common = gigResult(people.map((f) => f.id), g.members.includes(S.me.id)).all.length;
    const stack = people.slice(0, 5).map((f, i) => `<span style="margin-left:${i ? -6 : 0}px;border-radius:50%;box-shadow:0 0 0 2px var(--surface)">${avatar(f.name, colourFor(f.id), 30)}</span>`).join('');
    return `<button class="card pad" data-act="nav" data-s="group" data-id="${esc(g.id)}" style="text-align:left;gap:10px">
      <span class="row between"><span class="tt" style="font-size:20px">${esc(g.name)}</span><span style="color:var(--dim)">${icon('chevron', 16)}</span></span>
      <span class="row" style="gap:10px"><span class="row" style="gap:0">${stack}</span><span class="small">${g.members.length} ${g.members.length === 1 ? 'member' : 'members'} · ${common} ${common === 1 ? 'tune' : 'tunes'} in common</span></span>
      <span class="tiny">${g.admin === S.me.id ? 'You run this group' : `Run by ${esc(adminName(g))}`}</span>
    </button>`;
  }).join('')}`;
}
const adminName = (g) => (g.admin === S.me.id ? 'you' : (S.friends.find((f) => f.id === g.admin) || { name: 'someone' }).name);
function gigPlanner() {
  ui.gig = ui.gig.filter((id) => S.friends.some((f) => f.id === id));
  const res = gigResult(ui.gig);
  const people = [...S.friends].sort((a, b) => a.name.localeCompare(b.name));
  const chips = people.map((f) => { const on = ui.gig.includes(f.id); return `<button class="pill ${on ? 'on' : ''}" style="min-height:38px;padding:0 14px;font-size:13px" aria-pressed="${on}" data-act="gigToggle" data-id="${esc(f.id)}">${on ? '✓ ' : ''}${esc(f.name.split(' ')[0])} · ${esc(f.inst.replace(/ \(.*\)/, ''))}</button>`; }).join('');
  const groupChips = (S.groups || []).map((g) => `<button class="pill" style="min-height:38px;padding:0 14px;font-size:13px;border-style:dashed" data-act="gigGroup" data-id="${esc(g.id)}">${esc(g.name)}</button>`).join('');
  return `
  <p class="p">Who's on the gig?</p>
  ${people.length ? `<div class="pills" style="gap:8px">${chips}</div>` : '<p class="p">Add friends or join a group first.</p>'}
  ${groupChips ? `<div class="pills" style="gap:8px"><span class="tiny" style="align-self:center">Whole group:</span>${groupChips}</div>` : ''}
  ${commonTunes(res, ui.gig.length ? '' : 'Pick at least one person.')}
  ${ui.gig.length ? compareActions('gig') + `<button class="btn ghost" data-act="pdfGig">${icon('pdf', 18)}Save as PDF</button>` : ''}
  ${(S.sets || []).length ? `<h2>Saved set lists</h2><div class="card">${[...S.sets].sort((a, b) => b.created - a.created).map((s) => mrow('', s.name, `${s.items.length} tunes · ${fmtDate(s.created)}`, 'openSet', `data-id="${esc(s.id)}"`)).join('')}</div>` : ''}`;
}
function commonTunes(res, emptyMsg) {
  if (emptyMsg) return `<p class="empty" style="margin:8px 0">${emptyMsg}</p>`;
  return `
    <h2>Everyone knows · ${res.all.length}</h2>
    <div class="card">${res.all.length ? res.all.map((x) => tuneRow(x, { sub: x.who || '' })).join('') : '<p class="small" style="padding:14px 0">None yet.</p>'}</div>
    <h2>Workable · ${res.work.length}</h2>
    <div class="card">${res.work.length ? res.work.map((x) => tuneRow(x, { sub: x.who })).join('') : '<p class="small" style="padding:14px 0">None.</p>'}</div>
    ${res.learn.length ? `<h2>Learn next · ${res.learn.length}</h2>
    <p class="small" style="margin-top:-6px">Everyone else knows these.</p>
    <div class="card">${res.learn.slice(0, 30).map((x) => `<div class="tune"><span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="tt ellipsis">${esc(x.t)}</span><span class="small ellipsis">${esc(x.c)}</span></span>${x.onAsp ? '<span class="tag">Aspirational</span>' : `<button class="pill" data-act="learnAdd" data-t="${esc(x.t)}" data-c="${esc(x.c)}" data-k="${esc(x.k)}" data-cu="${x.custom ? 1 : ''}">+ Aspirational</button>`}</div>`).join('')}</div>` : ''}
    <p class="tiny">${esc(keyNote())}.</p>`;
}
const compareActions = (src) => `<div class="btns"><button class="btn" data-act="newSet" data-src="${src}">${icon('gig', 18)}Set list</button><button class="btn outline" data-act="shareCommon" data-src="${src}">${icon('share', 18)}Text</button></div>`;
SCREENS.friends = () => {
  const n = S.friends.filter(isDirect).length, g = (S.groups || []).length;
  return `<div class="scroll">
  <h1 class="display" style="margin:0 4px">Friends</h1>
  ${seg([['friends', `Friends${n ? ' · ' + n : ''}`], ['groups', `Groups${g ? ' · ' + g : ''}`], ['gig', 'Gig planner']], ui.friendsTab, 'friendsTab')}
  ${ui.friendsTab === 'gig' ? gigPlanner() : ui.friendsTab === 'groups' ? groupsList() : friendsList()}
</div>`;
};

SCREENS.group = () => {
  const g = S.groups.find((x) => x.id === ui.params.id);
  if (!g) return `<div class="scroll">${hdr('Group')}<p class="p">This group isn't here any more.</p></div>`;
  const people = groupPeople(g);
  const invited = groupInvited(g);
  const isAdmin = g.admin === S.me.id;
  const meMember = g.members.includes(S.me.id);
  const meJoined = groupJoined(g).includes(S.me.id);
  const res = gigResult(people.map((f) => f.id), meMember);
  return `<div class="scroll">
  ${hdr('')}
  <h1 class="display" style="font-size:38px;line-height:1">${esc(g.name)}</h1>
  <p class="small">${isAdmin ? 'You run this group' : `Run by ${esc(adminName(g))}`} · updated ${ago(g.updated)}</p>
  ${meMember && !meJoined ? `<div class="card pad"><span class="t">You've been added</span><p class="small">Join to share your Known and Half known lists with this group.</p><button class="btn" data-act="joinGroup" data-id="${esc(g.id)}">Join</button></div>` : ''}
  <div class="pills" style="gap:8px">
    ${meJoined ? `<span class="pill on" style="display:inline-flex;align-items:center">You</span>` : ''}
    ${people.map((f) => `<button class="pill" style="display:inline-flex;align-items:center;gap:6px;padding-left:4px" data-act="nav" data-s="friend" data-id="${esc(f.id)}">${avatar(f.name, colourFor(f.id), 26)}${esc(firstName(f.name))}${f.id === g.admin ? ' · admin' : ''}</button>`).join('')}
    ${invited.map((m) => `<span class="pill" style="display:inline-flex;align-items:center;border-style:dashed;color:var(--muted)">${esc(firstName(m.name))} · invited</span>`).join('')}
  </div>
  ${people.length ? commonTunes(res) + compareActions('group') : '<p class="empty">No one else has joined yet.</p>'}
  ${isAdmin ? `<button class="btn ${people.length ? 'outline' : ''}" data-act="shareGroup" data-id="${esc(g.id)}">${icon('share', 18)}Send group link</button>
    <button class="btn ghost" data-act="editGroup" data-id="${esc(g.id)}">Edit group</button>`
    : meJoined ? `<button class="btn outline" data-act="shareToGroup" data-id="${esc(g.id)}">${icon('share', 18)}Send my latest lists</button>` : ''}
  ${people.length ? `<button class="btn ghost" data-act="pdfGroup" data-id="${esc(g.id)}">${icon('pdf', 18)}Save as PDF</button>` : ''}
  <button class="btn danger" data-act="${isAdmin ? 'deleteGroup' : 'leaveGroup'}" data-id="${esc(g.id)}">${isAdmin ? 'Delete group' : 'Leave group'}</button>
  <p class="tiny">${isAdmin ? 'Invited people appear once they join and send their link. Send the group link again after changes.' : 'Only members who join share their lists.'}</p>
</div>`;
};

SCREENS.groupEdit = () => {
  const d = ui.gdraft;
  if (!d) return `<div class="scroll">${hdr('Group')}</div>`;
  const people = [...S.friends].sort((a, b) => a.name.localeCompare(b.name));
  return `<div class="scroll">
  ${hdr(d.id ? 'Edit group' : 'New group')}
  <label class="f">Group name<input class="in" id="gName" maxlength="60" value="${esc(d.name)}" placeholder="e.g. Tuesday Trio"></label>
  <span class="lbl">Members</span>
  ${people.length ? `<div class="pills" style="gap:8px">${people.map((f) => { const on = d.members.includes(f.id); return `<button class="pill ${on ? 'on' : ''}" style="min-height:40px;padding:0 14px;font-size:13px" aria-pressed="${on}" data-act="gMember" data-id="${esc(f.id)}">${on ? '✓ ' : ''}${esc(f.name)}</button>`; }).join('')}</div>`
    : '<p class="p">Add friends first: members come from people whose lists you have.</p>'}
  <p class="tiny">They'll be invited. Their lists are only shared once they join.</p>
  <button class="btn" data-act="saveGroup">${d.id ? 'Save' : 'Create group'}</button>
</div>`;
};

SCREENS.importGroup = () => {
  const d = ui.importData;
  if (!d || d.kind !== 'group') return `<div class="scroll">${hdr('Group')}<p class="p">Nothing to add.</p></div>`;
  const existing = S.groups.find((g) => g.id === d.group.id);
  const admin = d.members.find((m) => m.id === d.group.admin);
  const meListed = d.members.some((m) => m.id === S.me.id);
  const alreadyJoined = existing && groupJoined(existing).includes(S.me.id);
  return `<div class="scroll">
  ${hdr('Group')}
  <h1 class="display" style="font-size:36px;line-height:1">${esc(d.group.name)}</h1>
  <p class="small">Run by ${esc(d.group.admin === S.me.id ? 'you' : (admin ? admin.name : 'someone'))} · sent ${fmtDate(d.group.updated)}</p>
  <div class="card">${d.members.map((m) => `<div class="mrow">${avatar(m.name, colourFor(m.id), 36)}<span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="t">${esc(m.id === S.me.id ? 'You' : m.name)}</span><span class="small">${esc(m.inst)} · ${m.joined ? m.tunes.filter((x) => x.list === 'known').length + ' known' : 'invited'}</span></span></div>`).join('')}</div>
  ${meListed && !alreadyJoined ? '<p class="small" style="color:var(--soft)">Joining shares your Known and Half known lists with this group.</p>' : ''}
  ${!meListed ? '<p class="tiny">You\'re not a member, but you can see the group.</p>' : ''}
  <button class="btn" data-act="confirmGroup" data-join="${meListed && !alreadyJoined ? 1 : ''}">${meListed && !alreadyJoined ? 'Join group' : existing ? 'Update group' : 'Save group'}</button>
  ${meListed && !alreadyJoined ? '<button class="btn ghost" data-act="confirmGroup">Just look for now</button>' : ''}
  ${!isStandalone() && IS_IOS ? `<p class="tiny">Using the home-screen app? <button data-act="copyImport" style="color:var(--acc);font-weight:600">Copy link</button>, open the app, then Friends › Add friend › Paste.</p>` : ''}
  <button class="btn ghost" data-act="cancelImport">Cancel</button>
</div>`;
};

SCREENS.set = () => {
  const s = ui.setDraft;
  if (!s) return `<div class="scroll">${hdr('Set list')}</div>`;
  const inSet = new Set(s.items.map((x) => norm(x.t)));
  const pool = s.pool.filter((x) => !inSet.has(norm(x.t)));
  return `<div class="scroll">
  ${hdr('Set list')}
  <label class="f">Name<input class="in" id="setName" maxlength="60" value="${esc(s.name)}"></label>
  ${s.with ? `<p class="small">With ${esc(s.with)}</p>` : ''}
  <h2>Set · ${s.items.length}</h2>
  <div class="card">${s.items.length ? s.items.map((x, i) => `<div class="tune"><span class="display" style="width:22px;color:var(--muted);font-size:17px">${i + 1}</span><span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="tt ellipsis">${esc(x.t)}</span>${x.who ? `<span class="small ellipsis">${esc(x.who)}</span>` : ''}</span><span class="keytext" style="font-size:15px">${esc(shown(effKey(x)))}</span>
    <span class="row" style="gap:2px"><button class="round" style="width:34px;height:34px" aria-label="Move ${esc(x.t)} up" data-act="setMove" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'}>${icon('back', 16, 2.2).replace('<svg', '<svg style="transform:rotate(90deg)"')}</button><button class="round" style="width:34px;height:34px" aria-label="Move ${esc(x.t)} down" data-act="setMove" data-i="${i}" data-d="1" ${i < s.items.length - 1 ? '' : 'disabled'}>${icon('back', 16, 2.2).replace('<svg', '<svg style="transform:rotate(-90deg)"')}</button><button class="round" style="width:34px;height:34px" aria-label="Remove ${esc(x.t)}" data-act="setRemove" data-i="${i}">${icon('close', 15, 2.2)}</button></span></div>`).join('') : '<p class="small" style="padding:14px 0">Tap tunes below to add them.</p>'}</div>
  ${pool.length ? `<h2>Add</h2><div class="pills" style="gap:8px">${pool.map((x) => `<button class="pill" style="min-height:38px;padding:0 12px;font-size:13px" data-act="setAdd" data-t="${esc(x.t)}">+ ${esc(x.t)}</button>`).join('')}</div>` : ''}
  <div class="btns"><button class="btn" data-act="saveSet">Save</button><button class="btn outline" data-act="shareSet">${icon('share', 18)}Text</button></div>
  <button class="btn ghost" data-act="pdfSet">${icon('pdf', 18)}Save as PDF</button>
  ${s.id ? '<button class="btn danger" data-act="deleteSet">Delete set list</button>' : ''}
</div>`;
};

SCREENS.addfriend = () => `<div class="scroll">
  ${hdr('Add friend')}
  <div class="card pad"><span class="t">Paste a friend's or group's link</span>
    ${IS_IOS ? '<p class="small">Long-press the link in WhatsApp and copy it first.</p>' : ''}
    <label class="f" style="font-weight:400"><span class="sr">Link</span><textarea class="in" id="pasteCode" placeholder="Paste here" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Link"></textarea></label>
    <div class="btns"><button class="btn outline" data-act="pasteClipboard">Paste</button><button class="btn" data-act="usePasted">Add</button></div>
  </div>
  <div class="card pad"><span class="t">Send yours</span>
    <p class="small">Known${S.prefs.shareHalf ? ' and Half known' : ''} only. Aspirational stays private.</p>
    <button class="btn" data-act="shareMine">${icon('share', 18)}Share my lists</button>
  </div>
</div>`;

SCREENS.friend = () => {
  const f = S.friends.find((x) => x.id === ui.params.id);
  if (!f) return `<div class="scroll">${hdr('Friend')}<p class="p">Not saved any more.</p></div>`;
  const mine = new Set(S.tunes.filter((x) => x.list !== 'asp').map((x) => norm(x.t)));
  const rows = (l) => sortTunes(f.tunes.filter((x) => x.list === l));
  const block = (list) => (list.length ? list.map((x) => tuneRow(x, { dot: mine.has(norm(x.t)) ? 'var(--acc)' : 'var(--chip)' })).join('') : '<p class="small" style="padding:14px 0">Nothing shared.</p>');
  const k = rows('known'), h = rows('half');
  const old = Date.now() - f.updated > 60 * 86400000;
  const inGroups = (S.groups || []).filter((g) => g.members.includes(f.id));
  const first = esc(f.name.split(' ')[0]);
  return `<div class="scroll">
  ${hdr('')}
  <div class="row" style="gap:14px">${avatar(f.name, colourFor(f.id), 60)}<div style="display:flex;flex-direction:column;gap:4px"><h1 class="display" style="font-size:30px">${esc(f.name)}</h1><span class="small">${esc(f.inst)}${inGroups.length ? ' · ' + inGroups.map((g) => esc(g.name)).join(', ') : ''}</span></div></div>
  <p class="small" style="${old ? 'color:var(--danger)' : ''}">Lists from ${fmtDate(f.updated)}${old ? '. Ask for a fresh link.' : ''}</p>
  <div class="row small" style="gap:8px"><span class="dot" style="background:var(--acc)"></span>You know it too</div>
  <h2>Known · ${k.length}</h2><div class="card">${block(k)}</div>
  <h2>Half known · ${h.length}</h2><div class="card">${block(h)}</div>
  ${isDirect(f)
    ? `<button class="btn ${f.sentAt ? 'outline' : ''}" data-act="sendTo" data-id="${esc(f.id)}">${icon('share', 18)}${f.sentAt ? 'Send your latest lists' : `Send ${first} your lists`}</button>`
    : `<button class="btn" data-act="makeDirect" data-id="${esc(f.id)}">${icon('plus', 18)}Add ${first} as a friend</button>`}
  <button class="btn outline" data-act="pdfFriend" data-id="${esc(f.id)}">${icon('pdf', 18)}Save as PDF</button>
  ${isDirect(f) ? `<button class="btn danger" data-act="removeFriend" data-id="${esc(f.id)}">Remove ${first}</button>` : ''}
</div>`;
};

SCREENS.import = () => {
  const d = ui.importData;
  if (!d || d.kind === 'group') return `<div class="scroll">${hdr('Add friend')}<p class="p">Nothing to add.</p></div>`;
  const self = d.id === S.me.id;
  const existing = S.friends.find((f) => f.id === d.id);
  const k = d.tunes.filter((x) => x.list === 'known').length, h = d.tunes.filter((x) => x.list === 'half').length;
  return `<div class="scroll">
  ${hdr('Add friend')}
  <div class="card pad">
    <div class="row">${avatar(d.name, colourFor(d.id))}<span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="tt">${esc(d.name)}</span><span class="small">${esc(d.inst)}</span></span></div>
    <p class="small">${k} known · ${h} half known · sent ${fmtDate(d.updated)}</p>
    <p class="small" style="color:var(--soft)">${self ? 'This is your own link.' : existing ? 'Already saved: this updates their lists.' : ''}</p>
    ${self ? '' : `<button class="btn" data-act="confirmImport">${existing ? 'Update' : 'Add friend'}</button>`}
  </div>
  ${!isStandalone() && IS_IOS && !self ? `<p class="tiny">Using the home-screen app? <button data-act="copyImport" style="color:var(--acc);font-weight:600">Copy link</button>, open the app, then Friends › Add friend › Paste.</p>` : ''}
  <button class="btn ghost" data-act="cancelImport">Cancel</button>
</div>`;
};

SCREENS.backup = () => `<div class="scroll">
  ${hdr('Back up and restore')}
  <p class="p">Lists live on this phone only. A backup keeps them safe.</p>
  <div class="card pad"><span class="t">Back up</span>
    <p class="small">Everything in one small file: lists, friends, groups, settings. ${S.lastBackup ? `Last: ${fmtDate(S.lastBackup)}.` : 'Never backed up.'}</p>
    <button class="btn" data-act="backupNow">${icon('backup', 18)}Save backup file</button></div>
  <div class="card pad"><span class="t">Restore</span>
    <p class="small">Replaces everything in the app.</p>
    <button class="btn outline" data-act="pickRestore">Choose file</button></div>
</div>`;

SCREENS.pdf = () => `<div class="scroll">
  ${hdr('Print or share')}
  <p class="p">A4 PDF with tick boxes, or a plain list for WhatsApp.</p>
  <span class="lbl">Lists</span>
  <div class="pills">${['known', 'half', 'asp'].map((k) => LISTS.find((l) => l.key === k)).map((l) => `<button class="pill ${ui.pdf[l.key] ? 'on' : ''}" style="flex:1;min-height:44px;border-radius:12px;font-size:13px;padding:0 6px" aria-pressed="${!!ui.pdf[l.key]}" data-act="pdfToggle" data-l="${l.key}">${l.title}</button>`).join('')}</div>
  <p class="small">${esc(keyNote())}.</p>
  <div class="btns"><button class="btn" data-act="pdfMine">${icon('pdf', 18)}Make PDF</button><button class="btn outline" data-act="textMine">${icon('share', 18)}Text</button></div>
  <p class="tiny">Friends, groups and gigs have their own PDF buttons.</p>
</div>`;

SCREENS.settings = () => `<div class="scroll">
  ${hdr('Settings')}
  <label class="f">Your name<input class="in" id="sName" maxlength="80" value="${esc(S.me.name)}"></label>
  <label class="f">Instrument${instSelect(S.me.inst)}</label>
  ${semisFor(S.me.inst) ? `<p class="small">Autumn Leaves: concert ${transpose('G-', 0)}, yours ${transpose('G-', semisFor(S.me.inst))}.</p>` : ''}
  <span class="lbl">Sort by</span>
  ${seg([['title', 'Title'], ['composer', 'Composer'], ['added', 'Newest']], S.prefs.sort, 'setSort')}
  <div class="card">
    ${toggle('Keys for my instrument', 'Off shows concert keys', S.prefs.transpose, 'tgTranspose')}
    ${toggle('Show composers', 'Under each tune', S.prefs.composer, 'tgComposer')}
    ${toggle('Share Half known', 'Known is always shared', S.prefs.shareHalf, 'tgShareHalf')}
  </div>
  <div class="card">${mrow('lock', 'Privacy', '', 'nav', 'data-s="privacy"')}</div>
  <p class="tiny">${LIB.length} tunes · Repertoire 1.2</p>
</div>`;

SCREENS.customise = () => `<div class="scroll">
  ${hdr('Customise')}
  <span class="lbl">Accent</span>
  <div class="row" style="gap:14px">${ACCENTS.map(([c, n]) => `<button aria-label="${n}" aria-pressed="${S.prefs.accent === c}" data-act="setAccent" data-v="${c}" style="width:52px;height:52px;border-radius:50%;background:${c};border:3px solid ${S.prefs.accent === c ? 'var(--text)' : 'var(--bg)'}"></button>`).join('')}</div>
  <span class="lbl">Density</span>
  ${seg([['comfy', 'Comfortable'], ['compact', 'Compact']], S.prefs.density, 'setDensity')}
  <span class="lbl">Open on</span>
  ${seg(LISTS.map((l) => [l.key, l.title]), S.prefs.home, 'setHome')}
  <span class="lbl">Preview</span>
  <div class="card">${tuneRow({ t: 'Autumn Leaves', c: 'Joseph Kosma', k: 'G-' })}${tuneRow({ t: 'Solar', c: 'Miles Davis', k: 'C-' })}</div>
</div>`;

SCREENS.install = () => `<div class="scroll">
  ${hdr('Install')}
  <p class="p">Add Repertoire to your home screen: it opens like an app and works offline.</p>
  ${deferredInstall ? '<button class="btn" data-act="installNow">Install Repertoire</button>' : ''}
  <div class="card pad"><span class="t">iPhone</span><p class="small">Safari › Share › <b>Add to Home Screen</b>.</p></div>
  <div class="card pad"><span class="t">Android</span><p class="small">Chrome › ⋮ › <b>Install app</b>.</p></div>
  <p class="tiny">Updates arrive by themselves: tap Update when it appears. Lists are kept.</p>
</div>`;

const faq = (q, a) => `<details class="card" style="padding:14px 16px"><summary class="t" style="cursor:pointer">${q}</summary><div class="p" style="margin-top:10px;display:flex;flex-direction:column;gap:8px">${a}</div></details>`;
SCREENS.help = () => `<div class="scroll">
  ${hdr('Help')}
  ${faq('What do the lists mean?', LISTS.slice().sort((a, b) => ['known', 'half', 'asp'].indexOf(a.key) - ['known', 'half', 'asp'].indexOf(b.key)).map((l) => `<p><b>${l.title}:</b> ${esc(l.sub)}.</p>`).join(''))}
  ${faq('A link opened in Safari on my iPhone', '<p>Safari can\'t see the home-screen app\'s lists. Tap <b>Copy link</b> in the pop-up, open Repertoire, then Friends › Add friend › Paste.</p>')}
  ${faq('How do I share my lists?', '<p>Friends › <b>Share my lists</b>, then pick a WhatsApp chat. Aspirational is never shared.</p>')}
  ${faq('Do friends get me automatically?', '<p>No: send yours back. The app prompts you, and lists anyone still waiting at the top of Friends.</p>')}
  ${faq('How do groups work?', '<p>The admin makes a group and posts its link in the WhatsApp group. Each member taps it, joins, and posts their own link back. Only members who join share their lists. When your lists change, post your link again.</p>')}
  ${faq('I play a tune in a different key', '<p>Tap the tune and set <b>My key</b>. Your band sees it in comparisons.</p>')}
  ${faq('How do I make a set list?', '<p>In a group, or the gig planner, tap <b>Set list</b>. Add tunes, reorder, then share as text or PDF.</p>')}
  ${faq('Where is the gig planner?', '<p>Friends › <b>Gig planner</b>. Pick people, or a whole group. <b>Learn next</b> shows tunes everyone else knows.</p>')}
  ${faq('Will I lose my lists?', '<p>Not if you back up: Menu › Back up and restore.</p>')}
  ${faq('Why are the keys different?', '<p>They\'re shown for your instrument. Settings › Keys for my instrument.</p>')}
</div>`;

SCREENS.privacy = () => `<div class="scroll">
  ${hdr('Privacy')}
  <p class="p">No server, no accounts, no tracking. Everything stays on this phone.</p>
  <p class="p">Data only leaves when you send it: a share or group link (names, instruments, Known and Half known lists), a backup or a PDF. Aspirational is never shared.</p>
</div>`;

// ---------------------------------------------------------------- render
function renderBar() {
  if (ui.screen === 'welcome') { $('#barslot').innerHTML = ''; return; }
  const onLists = ui.screen === 'lists';
  const on = (i) => (onLists && ui.tab === i ? 'on' : '');
  const friendScreens = ['friends', 'friend', 'addfriend', 'import', 'importGroup', 'group', 'groupEdit', 'set'];
  const onFriends = friendScreens.includes(ui.screen);
  const waiting = S.friends.some((f) => isDirect(f) && !f.sentAt);
  $('#barslot').innerHTML = `<nav class="bar" aria-label="Main">
    <button class="${on(0)}" data-act="tab" data-i="0" aria-label="Half known list" aria-current="${!!on(0)}">${icon('half', 24)}Half known</button>
    <button class="bigwrap ${on(1)}" data-act="tab" data-i="1" aria-label="Known list" aria-current="${!!on(1)}"><span class="big">${icon('check', 28, 2.4)}</span>Known</button>
    <button class="${on(2)}" data-act="tab" data-i="2" aria-label="Aspirational list" aria-current="${!!on(2)}">${icon('star', 24)}Aspirational</button>
    <button class="${onFriends ? 'on' : ''}" data-act="nav" data-s="friends" aria-label="Friends${waiting ? ', some need your lists' : ''}" style="position:relative">${icon('friends', 24)}Friends${waiting ? '<span class="badge" aria-hidden="true"></span>' : ''}</button>
    <button class="${!onLists && !onFriends ? 'on' : ''}" data-act="nav" data-s="menu" aria-label="Menu">${icon('menu', 24)}Menu</button>
  </nav>`;
}
const TOUR = [
  { ic: 'check', t: 'Three lists', b: '<b>Known</b>: from memory, classic keys, no hesitation.<br><b>Half known</b>: studied and practised, still needs a lead sheet.<br><b>Aspirational</b>: in the works, not yet gig-ready.<br>Swipe between them.' },
  { ic: 'search', t: 'Explore', b: `Tap <b>Add tune</b> to search ${LIB.length} standards. One tap adds a tune to a list.` },
  { ic: 'friends', t: 'Friends and groups', b: '<b>Share my lists</b> on WhatsApp; tap a bandmate\'s link to add them. Make a <b>group</b> for your band and everyone sees everyone\'s tunes.' },
  { ic: 'gig', t: 'Gig planner', b: 'Pick who\'s playing and see what you can all play.' },
  { ic: 'backup', t: 'Keep it safe', b: 'Lists live on this phone. <b>Back up</b> now and then, and <b>print</b> a copy for the gig bag (both in Menu).' },
];
function tourSteps() {
  const steps = [...TOUR];
  if (IS_IOS && !isStandalone()) steps.push({ ic: 'phone', t: 'Home screen', b: 'Safari › Share › <b>Add to Home Screen</b>. Opens like an app, works offline.' });
  return steps;
}
function renderSheet() {
  if (ui.tour !== null && ui.tour !== undefined && !ui.iosHelp) {
    const steps = tourSteps(); const i = Math.min(ui.tour, steps.length - 1); const s = steps[i]; const last = i === steps.length - 1;
    $('#sheetslot').innerHTML = `<div class="sheetwrap" style="justify-content:center"><div class="backdrop" style="background:rgba(5,6,9,.8)"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tourT" style="border-radius:24px;margin:16px;padding:28px 22px 22px;gap:16px">
      <span class="tiny" style="text-align:center">${i + 1} of ${steps.length}</span>
      <span style="align-self:center;width:72px;height:72px;border-radius:50%;background:var(--raised);color:var(--acc);display:flex;align-items:center;justify-content:center">${s.ic === 'logo' ? '' : icon(s.ic, 34, 2)}</span>
      <h1 id="tourT" class="display" style="font-size:30px;text-align:center">${s.t}</h1>
      <p style="color:var(--soft);font-size:15px;line-height:1.6">${s.b}</p>
      <div class="dots" style="justify-content:center" aria-hidden="true">${steps.map((x, j) => `<span class="${j === i ? 'on' : ''}"></span>`).join('')}</div>
      <button class="btn" data-act="tourNext">${last ? 'Get started' : 'Next'}</button>
      ${last ? '' : '<button class="btn ghost" data-act="tourEnd">Skip</button>'}
    </div></div>`;
    $('#sheetslot .btn').focus();
    return;
  }
  const gp = ui.groupPrompt ? S.groups.find((g) => g.id === ui.groupPrompt) : null;
  if (gp) {
    $('#sheetslot').innerHTML = `<div class="sheetwrap"><button class="backdrop" data-act="groupPromptLater" aria-label="Close"></button>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="gpT"><span class="grab"></span>
      <span id="gpT" class="display" style="font-size:26px;line-height:1.15">You've joined ${esc(gp.name)}</span>
      <p class="p">Post your lists in the group chat so everyone has you.</p>
      <button class="btn" data-act="shareToGroup" data-id="${esc(gp.id)}">${icon('share', 18)}Send my lists to the group</button>
      <button class="btn ghost" data-act="groupPromptLater">Later</button>
    </div></div>`;
    return;
  }
  const sb = ui.sendBack ? S.friends.find((f) => f.id === ui.sendBack) : null;
  if (sb) {
    const first = esc(sb.name.split(' ')[0]);
    $('#sheetslot').innerHTML = `<div class="sheetwrap"><button class="backdrop" data-act="sendBackLater" aria-label="Close"></button>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sbT"><span class="grab"></span>
      <div class="row">${avatar(sb.name, colourFor(sb.id), 44)}<span id="sbT" class="grow display" style="font-size:24px;line-height:1.15">${first} added. Send yours back?</span></div>
      <p class="p">So ${first} has you too.</p>
      <button class="btn" data-act="sendTo" data-id="${esc(sb.id)}">${icon('share', 18)}Send my lists to ${first}</button>
      <button class="btn ghost" data-act="sendBackLater">Later</button>
    </div></div>`;
    return;
  }
  if (ui.iosHelp && ui.importData) {
    const d = ui.importData;
    const isG = d.kind === 'group';
    const who = isG ? d.group.name : d.name.split(' ')[0];
    $('#sheetslot').innerHTML = `<div class="sheetwrap"><div class="backdrop"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ihT" style="max-height:92vh;overflow-y:auto"><span class="grab"></span>
      <div class="row">${avatar(isG ? d.group.name : d.name, colourFor(isG ? d.group.id : d.id), 40)}<span id="ihT" class="grow display" style="font-size:24px;line-height:1.15">Open ${esc(who)} in the app</span></div>
      <p class="p">Safari can't see your home-screen app's lists. Three taps:</p>
      <ol style="margin:0;padding-left:22px;color:var(--soft);font-size:15px;line-height:1.7">
        <li><b style="color:var(--text)">Copy link</b> below</li>
        <li>Open <b style="color:var(--text)">Repertoire</b> from your home screen</li>
        <li>Friends › <b style="color:var(--text)">Add friend</b> › Paste › Add</li>
      </ol>
      <button class="btn" data-act="iosCopy">Copy link</button>
      <button class="btn outline" data-act="iosHere">No app yet? Use it here</button>
      <button class="btn ghost" data-act="iosInstall">Put it on my home screen</button>
    </div></div>`;
    return;
  }
  const x = ui.sheet ? findMine(ui.sheet) : null;
  if (!x) { $('#sheetslot').innerHTML = ''; return; }
  const std = x.k;
  $('#sheetslot').innerHTML = `<div class="sheetwrap"><button class="backdrop" data-act="closeSheet" aria-label="Close"></button>
  <div class="sheet" role="dialog" aria-label="${esc(x.t)}"><span class="grab"></span>
    <div class="row" style="align-items:flex-start"><div class="grow" style="display:flex;flex-direction:column;gap:4px"><span class="display" style="font-size:28px;line-height:1.1">${esc(x.t)}</span><span class="small">${esc([x.c, x.s].filter(Boolean).join(' · '))}</span></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end"><span class="keytext" style="font-size:26px">${esc(shown(effKey(x)))}</span><span class="tiny">${semis() ? 'concert ' + esc(transpose(effKey(x), 0)) : 'concert'}</span></div></div>
    <label class="f">My key<select class="in" data-change="setMyKey">${std ? `<option value="" ${!x.mk ? 'selected' : ''}>Standard (${esc(shown(std))})</option>` : ''}${KEY_OPTIONS.map(([v]) => `<option value="${v}" ${x.mk === v || (!std && !x.mk && v === 'C') ? 'selected' : ''}>${esc(shown(v))}${v === std ? ' (standard)' : ''}</option>`).join('')}</select></label>
    <span class="lbl">Move to</span>
    <div class="pills">${LISTS.map((l) => `<button class="pill ${x.list === l.key ? 'on' : ''}" style="flex:1;min-height:46px;border-radius:12px;font-size:13px" data-act="moveTune" data-l="${l.key}">${l.title}</button>`).join('')}</div>
    <button class="btn danger" data-act="removeTune">Remove from my lists</button>
  </div></div>`;
}
function render(resetScroll) {
  const el = $('#screen');
  el.innerHTML = (SCREENS[ui.screen] || SCREENS.lists)();
  renderBar(); renderSheet();
  if (ui.screen === 'lists') {
    const tr = $('#track');
    tr.scrollLeft = ui.tab * tr.clientWidth;
    let raf;
    tr.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!document.body.contains(tr)) return;
        const i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
        if (i !== ui.tab && i >= 0 && i < 3) { ui.tab = i; updateListHeader(); renderBar(); }
      });
    }, { passive: true });
  }
  if (resetScroll) { const sc = el.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
}
function updateListHeader() {
  if (!$('#lt')) return;
  const cur = LISTS[ui.tab]; const count = S.tunes.filter((x) => x.list === cur.key).length;
  $('#lt').textContent = cur.title;
  $('#ls').innerHTML = `<span class="def">${esc(cur.sub)}</span> · ${count} ${count === 1 ? 'tune' : 'tunes'}`;
  document.querySelectorAll('.staff .note').forEach((d, i) => d.classList.toggle('on', i === ui.tab));
}
function applyPrefs() {
  document.documentElement.style.setProperty('--acc', S.prefs.accent);
  document.documentElement.style.setProperty('--rowpad', S.prefs.density === 'compact' ? '9px' : '13px');
}

// ---------------------------------------------------------------- actions
const ACT = {
  back,
  nav: (d) => {
    if (d.s === 'custom') ui.draft = null;
    if (d.s === 'gig') { ui.friendsTab = 'gig'; go('friends'); return; }
    go(d.s, { id: d.id });
  },
  tab: (d) => {
    const i = Number(d.i);
    ui.tab = i;
    if (ui.screen !== 'lists') { go('lists'); return; }
    const tr = $('#track');
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    tr.scrollTo({ left: i * tr.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    updateListHeader(); renderBar();
  },
  welcomeDone: () => {
    const n = $('#wName').value.trim();
    if (!n) { toast('Enter your name first'); $('#wName').focus(); return; }
    S.me.name = n.slice(0, 80); save();
    go('lists');
    if (!S.tourDone) { ui.tour = 0; renderSheet(); } else if (ui.importData) go(importScreen());
  },
  openTune: (d) => { ui.sheet = d.t; renderSheet(); },
  closeSheet: () => { ui.sheet = null; renderSheet(); },
  moveTune: (d) => { putTune({ t: ui.sheet }, d.l); ui.sheet = null; render(); },
  removeTune: () => { removeTune(ui.sheet); ui.sheet = null; render(); },
  libPut: (d) => {
    const x = LIB[Number(d.i)]; const mine = findMine(x.t);
    if (mine && mine.list === d.l) removeTune(x.t); else putTune(x, d.l);
    $('#results').innerHTML = exploreResults();
  },
  customFromQuery: () => { ui.draft = null; go('custom', { t: ui.q.trim() }); },
  draftList: (d) => { ui.draft.list = d.l; readDraft(); render(); },
  saveCustom: () => {
    readDraft(); const d = ui.draft; const t = d.t.trim();
    if (!t) { toast('Give the tune a name first'); return; }
    const lib = LIBIDX[norm(t)] !== undefined ? LIB[LIBIDX[norm(t)]] : null;
    putTune(lib || { t, c: d.c.trim() || 'Custom', k: d.k, custom: true }, d.list);
    ui.tab = LISTS.findIndex((l) => l.key === d.list); ui.draft = null; go('lists');
  },
  shareMine: () => shareMyLists(),
  iosCopy: async () => {
    await copyText(APP_URL + '#f=' + (ui.importCode || ''), 'Link copied. Now open Repertoire from your home screen.');
    const b = document.querySelector('[data-act=iosCopy]'); if (b) b.textContent = '✓ Copied: now open the app';
  },
  iosHere: () => { ui.iosHelp = false; renderSheet(); if (S.me.name) go(importScreen()); },
  iosInstall: () => { ui.iosHelp = false; renderSheet(); if (S.me.name) go('install'); else toast('Enter your name first, then see Menu › Install on your phone'); },
  pasteClipboard: async () => {
    try { $('#pasteCode').value = await navigator.clipboard.readText(); } catch { toast('Long-press the box and choose Paste'); }
  },
  usePasted: () => {
    const v = $('#pasteCode').value; const data = parseShare(v);
    if (!data) { toast('That doesn\'t look like a Repertoire link'); return; }
    ui.importData = data; ui.importCode = shareCodeFrom(v); go(importScreen());
  },
  confirmImport: () => {
    const r = addFriend(ui.importData); if (!r) return;
    ui.importData = null; ui.friendsTab = 'friends';
    go('friends');
    const first = r.f.name.split(' ')[0];
    if (r.viaGroups && r.viaGroups.length) { toast(`${first} is in ${r.viaGroups.map((g) => g.name).join(', ')}`); return; }
    if (r.wasGroupOnly) { toast(`Updated ${first}'s lists`); return; }
    if (r.f.sentAt) toast(r.isNew ? `Added ${first}. They already have your lists.` : `Updated ${first}'s lists`);
    else { ui.sendBack = r.f.id; renderSheet(); }
  },
  sendTo: (d) => sendTo(d.id),
  confirmGroup: (d) => {
    const g = importGroup(ui.importData); ui.importData = null; ui.friendsTab = 'groups';
    go('friends'); go('group', { id: g.id });
    if (d.join) ACT.joinGroup({ id: g.id }); else toast(`${g.name} saved`);
  },
  joinGroup: (d) => {
    const g = S.groups.find((x) => x.id === d.id); if (!g) return;
    g.joined = [...new Set([...groupJoined(g), S.me.id])]; save(); render();
    ui.groupPrompt = g.id; renderSheet();
  },
  shareToGroup: (d) => {
    const g = S.groups.find((x) => x.id === d.id); if (!g) return;
    ui.groupPrompt = null; renderSheet();
    shareText(g.name, `My tunes for ${g.name}:\n${shareLink()}`);
  },
  groupPromptLater: () => { ui.groupPrompt = null; renderSheet(); },
  learnAdd: (d) => { putTune({ t: d.t, c: d.c, k: d.k, custom: !!d.cu }, 'asp'); render(); },
  newSet: (d) => {
    let res, who, title;
    if (d.src === 'group') {
      const g = S.groups.find((x) => x.id === ui.params.id); if (!g) return;
      const people = groupPeople(g); res = gigResult(people.map((f) => f.id), g.members.includes(S.me.id));
      who = people.map((f) => firstName(f.name)).join(', '); title = g.name;
    } else {
      res = gigResult(ui.gig); who = S.friends.filter((f) => ui.gig.includes(f.id)).map((f) => firstName(f.name)).join(', '); title = 'Gig';
    }
    ui.setDraft = { id: null, name: `${title} · ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, with: who, items: [], pool: [...res.all, ...res.work].map((x) => ({ t: x.t, c: x.c, k: x.k, mk: x.mk, who: x.who || '' })) };
    go('set');
  },
  shareCommon: (d) => {
    let res, title;
    if (d.src === 'group') { const g = S.groups.find((x) => x.id === ui.params.id); if (!g) return; res = gigResult(groupPeople(g).map((f) => f.id), g.members.includes(S.me.id)); title = g.name; }
    else { res = gigResult(ui.gig); title = 'With ' + S.friends.filter((f) => ui.gig.includes(f.id)).map((f) => firstName(f.name)).join(', '); }
    const txt = `${title} (${keyNote().toLowerCase()})\n\nEveryone knows:\n${tuneLines(res.all) || '–'}${res.work.length ? `\n\nWorkable:\n${tuneLines(res.work)}` : ''}`;
    shareText(title, txt);
  },
  openSet: (d) => { const s = S.sets.find((x) => x.id === d.id); if (!s) return; ui.setDraft = JSON.parse(JSON.stringify(s)); go('set'); },
  setAdd: (d) => { const s = ui.setDraft; const x = s.pool.find((p) => p.t === d.t); if (x) { s.items.push(x); render(); } },
  setRemove: (d) => { ui.setDraft.items.splice(Number(d.i), 1); render(); },
  setMove: (d) => {
    const a = ui.setDraft.items; const i = Number(d.i), j = i + Number(d.d);
    if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; render();
  },
  saveSet: () => {
    const s = ui.setDraft; s.name = (s.name || '').trim() || 'Set list';
    if (s.id) S.sets = S.sets.map((x) => (x.id === s.id ? JSON.parse(JSON.stringify(s)) : x));
    else { s.id = rid().slice(0, 10); s.created = Date.now(); S.sets.push(JSON.parse(JSON.stringify(s))); }
    save(); toast('Set list saved'); render();
  },
  shareSet: () => { const s = ui.setDraft; shareText(s.name, `${s.name}${s.with ? ` (with ${s.with})` : ''}\n${keyNote()}\n\n${s.items.map((x, i) => `${i + 1}. ${x.t} (${shown(effKey(x))})`).join('\n')}`); },
  pdfSet: async () => {
    const s = ui.setDraft;
    const blob = makePdf(s.name, `${s.with ? 'With ' + s.with + ' · ' : ''}${keyNote()}`, [{ heading: 'Set list', rows: s.items.map((x, i) => [`${i + 1}. ${x.t}`, x.c, shown(effKey(x))]) }]);
    if (blob) await deliverFile(blob, `${fileSafe(s.name)}.pdf`);
  },
  deleteSet: () => { const s = ui.setDraft; if (!s.id || !confirm('Delete this set list?')) return; S.sets = S.sets.filter((x) => x.id !== s.id); save(); back(); },
  textMine: () => {
    const chosen = ['known', 'half', 'asp'].map((k) => LISTS.find((l) => l.key === k)).filter((l) => ui.pdf[l.key]);
    shareText('My repertoire', `${S.me.name}'s repertoire (${keyNote().toLowerCase()})` + chosen.map((l) => `\n\n${l.title}:\n${tuneLines(sortTunes(S.tunes.filter((x) => x.list === l.key))) || '–'}`).join(''));
  },
  toggleFilter: () => { ui.filterOpen = !ui.filterOpen; if (!ui.filterOpen) ui.lf = ''; render(); if (ui.filterOpen) $('#lf').focus(); },
  newGroup: () => { ui.gdraft = { id: null, name: '', members: [] }; go('groupEdit'); },
  editGroup: (d) => {
    const g = S.groups.find((x) => x.id === d.id); if (!g) return;
    ui.gdraft = { id: g.id, name: g.name, members: g.members.filter((m) => m !== S.me.id) }; go('groupEdit');
  },
  gMember: (d) => {
    const m = ui.gdraft.members;
    ui.gdraft.members = m.includes(d.id) ? m.filter((x) => x !== d.id) : [...m, d.id];
    render();
  },
  saveGroup: () => {
    const d = ui.gdraft; const name = d.name.trim();
    if (!name) { toast('Give the group a name'); $('#gName').focus(); return; }
    let g;
    if (d.id) { g = S.groups.find((x) => x.id === d.id); g.name = name.slice(0, 60); g.members = [S.me.id, ...d.members]; g.joined = groupJoined(g).filter((id) => g.members.includes(id)); g.updated = Date.now(); }
    else { g = { id: rid().slice(0, 12), name: name.slice(0, 60), admin: S.me.id, members: [S.me.id, ...d.members], joined: [S.me.id], updated: Date.now() }; S.groups.push(g); }
    save(); ui.gdraft = null; ui.friendsTab = 'groups';
    go('friends'); go('group', { id: g.id });
    toast(d.id ? 'Saved. Send the group link again.' : 'Created. Now send the group link.');
  },
  shareGroup: (d) => { const g = S.groups.find((x) => x.id === d.id); if (g) shareGroup(g); },
  deleteGroup: (d) => dropGroup(d.id, 'Delete this group from your phone? Members keep their copies.'),
  leaveGroup: (d) => dropGroup(d.id, 'Leave this group? It\'s removed from your phone only.'),
  makeDirect: (d) => {
    const f = S.friends.find((x) => x.id === d.id); if (!f) return;
    f.direct = true; save(); render();
    if (!f.sentAt) { ui.sendBack = f.id; renderSheet(); } else toast(`${f.name.split(' ')[0]} added`);
  },
  gigGroup: (d) => { const g = S.groups.find((x) => x.id === d.id); if (g) { ui.gig = groupPeople(g).map((f) => f.id); render(); } },
  pdfGroup: (d) => { const g = S.groups.find((x) => x.id === d.id); if (g) pdfGig(gigResult(groupPeople(g).map((f) => f.id), g.members.includes(S.me.id)), groupPeople(g).map((f) => f.name).join(', '), g.name); },
  sendBackLater: () => { ui.sendBack = null; renderSheet(); renderBar(); toast('You can send it later from the Friends tab'); },
  friendsTab: (d) => { ui.friendsTab = d.v; render(); },
  startTour: () => { ui.tour = 0; renderSheet(); },
  tourNext: () => { const n = tourSteps().length; if (ui.tour + 1 >= n) ACT.tourEnd(); else { ui.tour++; renderSheet(); } },
  tourEnd: () => {
    ui.tour = null; S.tourDone = true; save(); renderSheet();
    if (ui.importData && !ui.iosHelp) go(importScreen());
  },
  cancelImport: () => { ui.importData = null; go('lists'); },
  copyImport: () => copyText(APP_URL + '#f=' + (ui.importCode || ''), 'Link copied'),
  removeFriend: (d) => {
    const f = S.friends.find((x) => x.id === d.id);
    if (!f || !confirm(`Remove ${f.name}?`)) return;
    if (S.groups.some((g) => g.members.includes(f.id))) f.direct = false; // still a group member
    else S.friends = S.friends.filter((x) => x.id !== d.id);
    save(); toast('Removed ' + f.name); back();
  },
  gigToggle: (d) => { ui.gig = ui.gig.includes(d.id) ? ui.gig.filter((x) => x !== d.id) : [...ui.gig, d.id]; render(); },
  pdfGig: () => pdfGig(gigResult(ui.gig), S.friends.filter((f) => ui.gig.includes(f.id)).map((f) => f.name).join(', ')),
  pdfFriend: (d) => { const f = S.friends.find((x) => x.id === d.id); if (f) pdfFriend(f); },
  pdfToggle: (d) => { ui.pdf[d.l] = !ui.pdf[d.l]; render(); },
  pdfMine: () => pdfMyLists(),
  backupNow: () => backupNow(),
  pickRestore: () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => { if (inp.files[0]) restoreFrom(inp.files[0]); };
    inp.click();
  },
  setSort: (d) => { S.prefs.sort = d.v; save(); render(); },
  tgTranspose: () => { S.prefs.transpose = !S.prefs.transpose; save(); render(); },
  tgComposer: () => { S.prefs.composer = !S.prefs.composer; save(); render(); },
  tgShareHalf: () => { S.prefs.shareHalf = !S.prefs.shareHalf; save(); render(); },
  setAccent: (d) => { S.prefs.accent = d.v; save(); applyPrefs(); render(); },
  setDensity: (d) => { S.prefs.density = d.v; save(); applyPrefs(); render(); },
  setHome: (d) => { S.prefs.home = d.v; save(); render(); },
  installNow: async () => { if (!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice.catch(() => {}); deferredInstall = null; render(); },
};
function readDraft() {
  if (!ui.draft) return;
  const t = $('#dT'), c = $('#dC');
  if (t) ui.draft.t = t.value; if (c) ui.draft.c = c.value;
}
const CHANGE = {
  setInst: (v) => { S.me.inst = v; save(); render(); },
  setInstWelcome: (v) => { S.me.inst = v; save(); },
  draftKey: (v) => { ui.draft.k = v; },
  setMyKey: (v) => { const x = findMine(ui.sheet); if (!x) return; x.mk = v && v !== x.k ? v : undefined; save(); render(); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el.dataset, el); }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el.value);
  if (e.target.id === 'sName') { S.me.name = e.target.value.trim().slice(0, 80) || S.me.name; save(); }
});
let qTimer;
document.addEventListener('input', (e) => {
  if (e.target.id === 'gName' && ui.gdraft) ui.gdraft.name = e.target.value;
  if (e.target.id === 'setName' && ui.setDraft) ui.setDraft.name = e.target.value;
  if (e.target.id === 'lf') { ui.lf = e.target.value; const tr = $('#track'); if (tr) { tr.innerHTML = panelsHtml(); tr.scrollLeft = ui.tab * tr.clientWidth; } }
  if (e.target.id === 'q') {
    ui.q = e.target.value; clearTimeout(qTimer);
    qTimer = setTimeout(() => { $('#results').innerHTML = exploreResults(); }, 120);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.sheet) { ui.sheet = null; renderSheet(); }
});
window.addEventListener('resize', () => { if (ui.screen === 'lists') { const tr = $('#track'); if (tr) tr.scrollLeft = ui.tab * tr.clientWidth; } });

// ---------------------------------------------------------------- install + updates
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; if (ui.screen === 'install') render(); });

let updating = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => {
      if (!w || !navigator.serviceWorker.controller) return;
      const b = $('#banner'); b.style.display = 'flex';
      $('#updateBtn').onclick = () => { updating = true; w.postMessage('skipWaiting'); b.style.display = 'none'; };
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  // Reload only when the person tapped Update, never on the very first visit
  // (that would lose a friend's link that's being opened).
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) { updating = false; location.reload(); } });
}

// ---------------------------------------------------------------- start
applyPrefs();
if (S.me.name && !S.tourDone) ui.tour = 0;
render();
checkHash();
