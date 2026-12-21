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
  return String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\(.*?\)/g, '').trim().replace(/^(the|a) /, '').replace(/[^a-z0-9]/g, '');
}
const LIB = (window.TUNES || []).map(([t, c, k, s], i) => ({ t, c, k, s: s || '', i }));
const LIBIDX = {};
LIB.forEach((x) => { const n = norm(x.t); if (!(n in LIBIDX)) LIBIDX[n] = x.i; });
const sortKey = (t) => t.toLowerCase().replace(/^(the |a |')/, '');
const byTitle = (a, b) => sortKey(a.t).localeCompare(sortKey(b.t));

const LISTS = [
  { key: 'half', title: 'Half known', sub: 'Tunes I half know' },
  { key: 'known', title: 'Known', sub: 'Tunes I know well' },
  { key: 'asp', title: 'Aspirational', sub: 'Tunes I want to learn' },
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
    v: 1, me: { id: rid(), name: '', inst: 'Piano' }, tunes: [], friends: [],
    prefs: { sort: 'title', composer: true, transpose: true, accent: '#E3A857', density: 'comfy', home: 'known', shareHalf: true },
    lastBackup: null, created: Date.now(),
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(STORE)); } catch { S = null; }
if (!S || S.v !== 1) S = fresh();
S.prefs = { ...fresh().prefs, ...S.prefs };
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
function makeShareCode() {
  const k = [], h = [], c = [];
  S.tunes.forEach((x) => {
    if (x.list === 'asp' || (x.list === 'half' && !S.prefs.shareHalf)) return;
    const idx = x.custom ? undefined : LIBIDX[norm(x.t)];
    if (idx !== undefined) (x.list === 'known' ? k : h).push(idx);
    else c.push([x.t, x.c || '', x.k || '', x.list === 'known' ? 1 : 0]);
  });
  const out = [];
  const u8 = (n) => out.push(n & 255);
  const vint = (n) => { n = Math.max(0, Math.floor(n)); while (n >= 128) { out.push((n & 127) | 128); n = Math.floor(n / 128); } out.push(n); };
  const text = (s, max) => { const b = new TextEncoder().encode(String(s || '').slice(0, max)); vint(b.length); b.forEach(u8); };
  const hexBytes = (hex, n) => { for (let i = 0; i < n; i++) u8(parseInt(String(hex).slice(i * 2, i * 2 + 2), 16) || 0); };
  const list = (arr) => { arr.sort((a, b) => a - b); vint(arr.length); let prev = -1; arr.forEach((n) => { vint(n - prev - 1); prev = n; }); };
  u8(2);
  hexBytes(S.me.id, 8);
  vint(Date.now() / 86400000);
  const ii = INSTRUMENTS.findIndex((x) => x[0] === S.me.inst);
  u8(ii < 0 ? 255 : ii); if (ii < 0) text(S.me.inst, 60);
  text(S.me.name, 80);
  list(k); list(h);
  vint(c.length);
  c.forEach(([title, comp, key, known]) => { u8(known); const ki = KEYCODES.indexOf(key); u8(ki < 0 ? 255 : ki); text(title, 120); text(comp, 120); });
  const r = S.friends.slice(0, 80); vint(r.length); r.forEach((f) => hexBytes(f.id, 3));
  return bytesToB64url(out);
}
const shareLink = () => APP_URL + '#f=' + makeShareCode();

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
function parseV2(bytes) {
  let i = 0;
  const u8 = () => { if (i >= bytes.length) throw new Error('short'); return bytes[i++]; };
  const vint = () => { let n = 0, mul = 1, b; do { b = u8(); n += (b & 127) * mul; mul *= 128; if (mul > 2 ** 35) throw new Error('bad'); } while (b & 128); return n; };
  const text = (max) => { const len = vint(); if (len > 400) throw new Error('long'); const s = new TextDecoder().decode(bytes.slice(i, i + len)); if (i + len > bytes.length) throw new Error('short'); i += len; return s.slice(0, max); };
  const hex = (n) => { let s = ''; for (let j = 0; j < n; j++) s += u8().toString(16).padStart(2, '0'); return s; };
  if (u8() !== 2) return null;
  const id = hex(8);
  const day = vint();
  const ii = u8(); const inst = ii === 255 ? text(60) : (INSTRUMENTS[ii] || ['Unknown'])[0];
  const name = text(80);
  const list = () => { const n = vint(); if (n > 3000) throw new Error('many'); const a = []; let prev = -1; for (let j = 0; j < n; j++) { prev = prev + vint() + 1; a.push(prev); } return a; };
  const k = list(), h = list();
  const tunes = [];
  k.filter((n) => LIB[n]).forEach((n) => tunes.push({ t: LIB[n].t, c: LIB[n].c, k: LIB[n].k, list: 'known' }));
  h.filter((n) => LIB[n]).forEach((n) => tunes.push({ t: LIB[n].t, c: LIB[n].c, k: LIB[n].k, list: 'half' }));
  const nc = vint(); if (nc > 1000) throw new Error('many');
  for (let j = 0; j < nc; j++) {
    const known = u8(); const ki = u8(); const title = text(120); const comp = text(120);
    if (title) tunes.push({ t: title, c: comp, k: KEYCODES[ki] || '', list: known ? 'known' : 'half', custom: true });
  }
  const nr = vint(); if (nr > 500) throw new Error('many');
  const mine = S.me.id.slice(0, 6); let hasMe = false;
  for (let j = 0; j < nr; j++) if (hex(3) === mine) hasMe = true;
  return { id, name: name || 'Unnamed player', inst, updated: day * 86400000, tunes, hasMe };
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
    if (bytes[0] === 2) return parseV2(bytes);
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
  go('import');
}
window.addEventListener('hashchange', checkHash);

function addFriend(data) {
  if (data.id === S.me.id) { toast('That\'s your own link'); return null; }
  const { hasMe, ...rest } = data;
  let f = S.friends.find((x) => x.id === data.id);
  const isNew = !f;
  if (f) Object.assign(f, rest, { received: Date.now() });
  else { f = { ...rest, received: Date.now(), sentAt: null }; S.friends.push(f); }
  if (hasMe && !f.sentAt) f.sentAt = data.updated;
  save();
  return { f, isNew, hasMe };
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
    doc.text(safe(`${sec.heading} (${sec.rows.length})`), L, y); y += 2;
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
    chosen.map((l) => ({ heading: l.title, rows: sortTunes(S.tunes.filter((x) => x.list === l.key)).map((x) => [x.t, x.c, shown(x.k)]) })));
  if (blob) await deliverFile(blob, `${fileSafe(S.me.name)}-repertoire-${today()}.pdf`);
}
async function pdfFriend(f) {
  const rows = (l) => sortTunes(f.tunes.filter((x) => x.list === l)).map((x) => [x.t, x.c, shown(x.k)]);
  const blob = makePdf(`${f.name}'s repertoire`, `${f.inst} · lists from ${fmtDate(f.updated)} · ${keyNote()} (yours)`,
    [{ heading: 'Known', rows: rows('known') }, { heading: 'Half known', rows: rows('half') }]);
  if (blob) await deliverFile(blob, `${fileSafe(f.name)}-repertoire-${today()}.pdf`);
}
async function pdfGig(res, names) {
  const blob = makePdf('Gig tunes', `With ${names} · ${keyNote()}`, [
    { heading: 'Everyone knows well', rows: res.all.map((x) => [x.t, x.c, shown(x.k)]) },
    { heading: 'Workable', rows: res.work.map((x) => [x.t, x.c, shown(x.k), x.who]) },
  ]);
  if (blob) await deliverFile(blob, `gig-tunes-${today()}.pdf`);
}

// ---------------------------------------------------------------- gig planner logic
function gigResult(ids) {
  const players = S.friends.filter((f) => ids.includes(f.id));
  if (!players.length) return { all: [], work: [] };
  const maps = players.map((f) => new Map(f.tunes.map((x) => [norm(x.t), x.list])));
  const all = [], work = [];
  S.tunes.filter((x) => x.list !== 'asp').forEach((x) => {
    const n = norm(x.t);
    const theirs = maps.map((m) => m.get(n));
    if (theirs.some((v) => !v)) return;
    if (x.list === 'known' && theirs.every((v) => v === 'known')) { all.push(x); return; }
    const shaky = players.filter((f, i) => theirs[i] === 'half').map((f) => f.name.split(' ')[0]);
    if (x.list === 'half') shaky.unshift('you');
    work.push({ ...x, who: 'Half known by ' + shaky.join(', ') });
  });
  return { all: sortTunes(all), work: sortTunes(work) };
}

// ---------------------------------------------------------------- UI pieces
const hdr = (title, right = '') => `<div class="hdr"><button class="round" data-act="back" aria-label="Back">${icon('back', 20, 2.2)}</button><h1>${esc(title)}</h1>${right}</div>`;
function tuneRow(x, opts = {}) {
  const tag = opts.button ? 'button' : 'div';
  const attrs = opts.button ? ` data-act="openTune" data-t="${esc(x.t)}"` : '';
  const sub = opts.sub !== undefined ? opts.sub : (S.prefs.composer ? x.c : '');
  return `<${tag} class="tune"${attrs}>${opts.dot ? `<span class="dot" style="background:${opts.dot}"></span>` : ''}<span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="tt ellipsis">${esc(x.t)}</span>${sub ? `<span class="small ellipsis">${esc(sub)}</span>` : ''}</span>${x.custom && opts.button ? '<span class="tag">Custom</span>' : ''}<span class="key">${esc(shown(x.k))}</span></${tag}>`;
}
const mrow = (ic, label, desc, act, data = '') => `<button class="mrow" data-act="${act}" ${data}>${ic ? `<span class="micon">${icon(ic, 18)}</span>` : ''}<span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="t">${esc(label)}</span>${desc ? `<span class="small">${esc(desc)}</span>` : ''}</span><span style="color:var(--dim)">${icon('chevron', 16, 2.2)}</span></button>`;
const toggle = (label, desc, on, act) => `<div class="mrow"><span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="t">${esc(label)}</span><span class="small">${esc(desc)}</span></span><button class="switch" role="switch" aria-checked="${on}" aria-label="${esc(label)}" data-act="${act}"><span></span></button></div>`;
const seg = (opts, val, act) => `<div class="seg">${opts.map(([v, l]) => `<button class="${v === val ? 'on' : ''}" aria-pressed="${v === val}" data-act="${act}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`;
const instSelect = (val, act = 'setInst') => `<select class="in" data-change="${act}" aria-label="Instrument">${INSTRUMENTS.map(([n]) => `<option ${n === val ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;

// ---------------------------------------------------------------- screens
const SCREENS = {};

SCREENS.welcome = () => `<div class="scroll">
  <div style="height:28px"></div>
  <span class="wordmark row" style="gap:8px"><img src="logo.svg" alt="" width="17" height="28">REPERTOIRE</span>
  <h1 style="font-size:32px;line-height:1.1">Know what the band knows.</h1>
  <p class="p">Keep the tunes you know, half know and want to learn, and compare them with your bandmates. Everything stays on this phone: there's no account and nothing is uploaded.</p>
  <label class="f">Your name<input class="in" id="wName" autocomplete="name" maxlength="80" placeholder="e.g. Alex"></label>
  <label class="f">Instrument (sets which key you see)${instSelect(S.me.inst, 'setInstWelcome')}</label>
  <button class="btn" data-act="welcomeDone">Start</button>
  <button class="btn ghost" data-act="pickRestore">I have a backup file</button>
  <p class="tiny" style="text-align:center">Tip: add Repertoire to your home screen so it opens like an app. Menu › Install on your phone explains how.</p>
</div>`;

SCREENS.lists = () => {
  const cur = LISTS[ui.tab];
  const count = S.tunes.filter((x) => x.list === cur.key).length;
  return `<div class="lhead">
    <div class="row between"><span class="wordmark row" style="gap:8px"><img src="logo.svg" alt="" width="17" height="28">REPERTOIRE</span><button data-act="nav" data-s="settings" aria-label="Settings">${avatar(S.me.name, '#2A2D38', 36, 'var(--text)')}</button></div>
    <div class="row between" style="align-items:flex-end">
      <div class="grow" style="display:flex;flex-direction:column;gap:4px"><h1 id="lt" style="font-size:34px">${esc(cur.title)}</h1><p class="small" id="ls" style="font-size:14px">${esc(cur.sub)} · ${count} ${count === 1 ? 'tune' : 'tunes'}</p></div>
      <button class="btn small" data-act="nav" data-s="explore">${icon('plus', 16, 2.4)}Add tune</button>
    </div>
    <div class="dots" aria-hidden="true">${LISTS.map((l, i) => `<span class="${i === ui.tab ? 'on' : ''}"></span>`).join('')}</div>
  </div>
  <div class="track" id="track">${LISTS.map((l) => {
    const rows = sortTunes(S.tunes.filter((x) => x.list === l.key));
    return `<section class="panel" aria-label="${l.title}">${rows.length ? rows.map((x) => tuneRow(x, { button: true })).join('') : '<p class="empty">Nothing here yet. Tap Add tune to search the standards or add your own.</p>'}</section>`;
  }).join('')}</div>`;
};

function exploreResults() {
  const q = ui.q.trim().toLowerCase();
  const sem = semis();
  const res = q ? LIB.filter((x) => x.t.toLowerCase().includes(q) || x.c.toLowerCase().includes(q) || x.s.toLowerCase().includes(q) || x.k.toLowerCase() === q || transpose(x.k, sem).toLowerCase() === q) : LIB;
  const shownRes = res.slice(0, 80);
  const head = `<div class="row between"><span class="small">${q ? `${res.length} ${res.length === 1 ? 'match' : 'matches'}` : `${LIB.length} tunes`}${res.length > 80 ? ' · showing first 80' : ''}</span><button data-act="nav" data-s="custom" style="color:var(--acc);font-weight:600;font-size:14px;padding:8px 0">+ Add a custom tune</button></div>`;
  if (!res.length) {
    return head + `<div class="card pad" style="margin-top:12px"><p style="color:var(--soft);line-height:1.5">No standards match that search. You can add it as your own tune.</p><button class="btn" data-act="customFromQuery">Add as custom tune</button></div>`;
  }
  return head + shownRes.map((x) => {
    const mine = findMine(x.t);
    return `<div style="padding:12px 0;border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:8px">
      <div class="row" style="align-items:baseline;gap:10px"><span class="tt grow">${esc(x.t)}</span><span style="color:var(--acc);font-weight:600;font-size:14px">${esc(shown(x.k))}</span></div>
      <span class="small" style="margin-top:-4px">${esc([x.c, x.s].filter(Boolean).join(' · '))}</span>
      <div class="pills">${['known', 'half', 'asp'].map((k) => { const on = mine && mine.list === k; return `<button class="pill ${on ? 'on' : ''}" aria-pressed="${!!on}" data-act="libPut" data-i="${x.i}" data-l="${k}">${on ? '✓ ' : ''}${listTitle(k)}</button>`; }).join('')}</div>
    </div>`;
  }).join('');
}
SCREENS.explore = () => `<div class="scroll" style="gap:12px">
  ${hdr('Explore')}
  <label class="row in" style="border-radius:14px;gap:10px"><span style="color:var(--muted)">${icon('search', 18, 2.2)}</span><input id="q" type="search" value="${esc(ui.q)}" placeholder="Search tunes, composers, keys, styles" aria-label="Search tunes" autocomplete="off" autocorrect="off" spellcheck="false" style="flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--text);font-size:16px;min-height:46px"></label>
  <div id="results">${exploreResults()}</div>
</div>`;

SCREENS.custom = () => {
  const d = ui.draft || (ui.draft = { t: ui.params.t || '', c: '', k: 'C', list: 'known' });
  return `<div class="scroll">
  ${hdr('Custom tune')}
  <p class="p">For originals, band arrangements or anything not in the library.</p>
  <label class="f">Tune name<input class="in" id="dT" maxlength="120" value="${esc(d.t)}" placeholder="e.g. Tuesday Blues"></label>
  <label class="f">Composer (optional)<input class="in" id="dC" maxlength="120" value="${esc(d.c)}" placeholder="e.g. Band original"></label>
  <label class="f">Usual key (concert)<select class="in" data-change="draftKey">${KEY_OPTIONS.map(([v, l]) => `<option value="${v}" ${v === d.k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <div style="display:flex;flex-direction:column;gap:8px"><span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Add to</span>
  <div class="pills">${LISTS.map((l) => `<button class="pill ${d.list === l.key ? 'on' : ''}" style="flex:1;min-height:44px;border-radius:12px;font-size:13px" data-act="draftList" data-l="${l.key}">${l.title}</button>`).join('')}</div></div>
  <button class="btn" data-act="saveCustom">Add tune</button>
</div>`;
};

SCREENS.menu = () => {
  const n = (k) => S.tunes.filter((x) => x.list === k).length;
  const stale = !S.lastBackup || Date.now() - S.lastBackup > 30 * 86400000;
  return `<div class="scroll">
  <h1 style="margin:0 4px">Menu</h1>
  <button class="row" data-act="nav" data-s="settings" style="padding:16px;border-radius:18px;background:var(--surface);gap:14px;text-align:left">${avatar(S.me.name, 'var(--acc)', 48)}<span class="grow" style="display:flex;flex-direction:column;gap:3px"><span style="font-size:17px;font-weight:600">${esc(S.me.name || 'You')}</span><span class="small">${esc(S.me.inst)}</span><span class="small">${n('known')} known · ${n('half')} half · ${n('asp')} aspirational</span></span></button>
  <div class="card">
    ${mrow('search', 'Explore', `Search ${LIB.length} tunes and add them`, 'nav', 'data-s="explore"')}
    ${mrow('plus', 'Add a custom tune', 'Originals and anything not in the library', 'nav', 'data-s="custom"')}
  </div>
  <div class="card">
    ${mrow('backup', 'Back up and restore', stale ? (S.lastBackup ? `Last backup ${ago(S.lastBackup)}: time for another` : 'Not backed up yet') : `Last backup ${ago(S.lastBackup)}`, 'nav', 'data-s="backup"')}
    ${mrow('pdf', 'Print or save as PDF', 'Your lists as a printable PDF', 'nav', 'data-s="pdf"')}
  </div>
  <div class="card">
    ${mrow('settings', 'Settings', 'Name, instrument, sorting, keys', 'nav', 'data-s="settings"')}
    ${mrow('palette', 'Customise', 'Accent colour, density, start screen', 'nav', 'data-s="customise"')}
  </div>
  <div class="card">
    ${mrow('help', 'Help', 'Sharing, iPhone links, backups and more', 'nav', 'data-s="help"')}
    ${mrow('star', 'Take the tour', 'A quick look at what Repertoire does', 'startTour')}
    ${mrow('phone', 'Install on your phone', 'Add Repertoire to your home screen', 'nav', 'data-s="install"')}
  </div>
  <p class="tiny" style="text-align:center">Everything is stored on this phone only.</p>
</div>`;
};

function friendsList() {
  const waiting = S.friends.filter((f) => !f.sentAt);
  const card = (f) => {
    const k = f.tunes.filter((x) => x.list === 'known').length, h = f.tunes.filter((x) => x.list === 'half').length;
    return `<button class="row" data-act="nav" data-s="friend" data-id="${esc(f.id)}" style="padding:14px;border-radius:16px;background:var(--surface);gap:14px;text-align:left">${avatar(f.name, colourFor(f.id))}<span class="grow" style="display:flex;flex-direction:column;gap:3px"><span class="t" style="font-size:16px">${esc(f.name)}</span><span class="small">${esc(f.inst)} · ${k} known · ${h} half</span><span class="tiny">Lists from ${ago(f.updated)}${f.sentAt ? '' : ' · hasn\'t got yours yet'}</span></span><span style="color:var(--dim)">${icon('chevron', 16)}</span></button>`;
  };
  return `
  <div class="btns"><button class="btn" data-act="shareMine">${icon('share', 18)}Share my lists</button><button class="btn outline" data-act="nav" data-s="addfriend">${icon('plus', 18)}Add friend</button></div>
  ${waiting.length ? `<div class="card pad" style="gap:10px"><span class="t">Send yours back</span><p class="small">These friends don't have your lists yet. Send them so you're friends both ways.</p>
    ${waiting.map((f) => `<div class="row">${avatar(f.name, colourFor(f.id), 36)}<span class="grow t ellipsis">${esc(f.name)}</span><button class="btn small" data-act="sendTo" data-id="${esc(f.id)}">Send</button></div>`).join('')}</div>` : ''}
  ${S.friends.length ? '' : '<p class="p">No friends yet. Tap <b>Share my lists</b> to send yours to a bandmate on WhatsApp, and ask them to send theirs. Tap their link (or paste it into <b>Add friend</b>) to save them here.</p>'}
  ${[...S.friends].sort((a, b) => a.name.localeCompare(b.name)).map(card).join('')}`;
}
function gigPlanner() {
  ui.gig = ui.gig.filter((id) => S.friends.some((f) => f.id === id));
  const res = gigResult(ui.gig);
  const chips = S.friends.map((f) => { const on = ui.gig.includes(f.id); return `<button class="pill ${on ? 'on' : ''}" style="min-height:38px;padding:0 14px;font-size:13px" aria-pressed="${on}" data-act="gigToggle" data-id="${esc(f.id)}">${on ? '✓ ' : ''}${esc(f.name.split(' ')[0])} · ${esc(f.inst.replace(/ \(.*\)/, ''))}</button>`; }).join('');
  return `
  <p class="p">Who's on the gig with you?</p>
  ${S.friends.length ? `<div class="pills" style="gap:8px">${chips}</div>` : '<p class="p">Add some friends first, then come back here.</p>'}
  ${S.friends.length && !ui.gig.length ? '<p class="empty" style="margin:8px 0">Choose at least one friend to compare repertoire.</p>' : ''}
  ${ui.gig.length ? `
    <h2>Everyone knows well · ${res.all.length}</h2>
    <div class="card">${res.all.length ? res.all.map((x) => tuneRow(x, { sub: '' })).join('') : '<p class="small" style="padding:14px 0">No tunes in common yet.</p>'}</div>
    <h2>Workable · ${res.work.length}</h2>
    <div class="card">${res.work.length ? res.work.map((x) => tuneRow(x, { sub: x.who })).join('') : '<p class="small" style="padding:14px 0">Nothing else everyone can play.</p>'}</div>
    <p class="tiny">${esc(keyNote())}. Friends' lists are as they last sent them.</p>
    <button class="btn outline" data-act="pdfGig">${icon('pdf', 18)}Save gig list as PDF</button>` : ''}`;
}
SCREENS.friends = () => `<div class="scroll">
  <h1 style="margin:0 4px">Friends</h1>
  ${seg([['friends', `Friends${S.friends.length ? ' · ' + S.friends.length : ''}`], ['gig', 'Gig planner']], ui.friendsTab, 'friendsTab')}
  ${ui.friendsTab === 'gig' ? gigPlanner() : friendsList()}
</div>`;

SCREENS.addfriend = () => `<div class="scroll">
  ${hdr('Add a friend')}
  <p class="p">Friends are added from their own link, so the same person can't be added twice: a newer link just updates their lists.</p>
  <div class="card pad"><span class="t">Got a link or code from a bandmate?</span>
    <p class="small">${IS_IOS ? 'On iPhone: copy the link (long-press it in WhatsApp, or use Copy link in Safari), then tap Paste here.' : 'Tapping the link usually works. You can also paste it here.'}</p>
    <label class="f">Link or code<textarea class="in" id="pasteCode" placeholder="Paste here" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></label>
    <div class="btns"><button class="btn outline" data-act="pasteClipboard">Paste</button><button class="btn" data-act="usePasted">Add</button></div>
  </div>
  <div class="card pad"><span class="t">Send yours</span>
    <p class="small">Your Known${S.prefs.shareHalf ? ' and Half known lists' : ' list'} go in the link. Your Aspirational list never leaves this phone.</p>
    <button class="btn" data-act="shareMine">${icon('share', 18)}Share my lists</button>
  </div>
</div>`;

SCREENS.friend = () => {
  const f = S.friends.find((x) => x.id === ui.params.id);
  if (!f) return `<div class="scroll">${hdr('Friend')}<p class="p">This friend isn't saved any more.</p></div>`;
  const mine = new Set(S.tunes.filter((x) => x.list !== 'asp').map((x) => norm(x.t)));
  const rows = (l) => sortTunes(f.tunes.filter((x) => x.list === l));
  const block = (list) => (list.length ? list.map((x) => tuneRow(x, { dot: mine.has(norm(x.t)) ? 'var(--acc)' : 'var(--chip)' })).join('') : '<p class="small" style="padding:14px 0">Nothing shared.</p>');
  const k = rows('known'), h = rows('half');
  const old = Date.now() - f.updated > 60 * 86400000;
  return `<div class="scroll">
  ${hdr('')}
  <div class="row" style="gap:14px">${avatar(f.name, colourFor(f.id), 60)}<div style="display:flex;flex-direction:column;gap:4px"><h1 style="font-size:26px">${esc(f.name)}</h1><span class="small">${esc(f.inst)}</span></div></div>
  <p class="small" style="${old ? 'color:var(--danger)' : ''}">Lists from ${fmtDate(f.updated)} (${ago(f.updated)}).${old ? ' Ask them to send a new link.' : ''}</p>
  <div class="row small" style="gap:8px"><span class="dot" style="background:var(--acc)"></span>Also on your Known or Half known list</div>
  <h2>Known · ${k.length}</h2><div class="card">${block(k)}</div>
  <h2>Half known · ${h.length}</h2><div class="card">${block(h)}</div>
  ${f.sentAt ? `<p class="tiny">You sent them your lists ${ago(f.sentAt)}.</p>` : ''}
  <button class="btn ${f.sentAt ? 'outline' : ''}" data-act="sendTo" data-id="${esc(f.id)}">${icon('share', 18)}${f.sentAt ? 'Send them your latest lists' : `Send ${esc(f.name.split(' ')[0])} your lists`}</button>
  <button class="btn outline" data-act="pdfFriend" data-id="${esc(f.id)}">${icon('pdf', 18)}Save as PDF</button>
  <button class="btn danger" data-act="removeFriend" data-id="${esc(f.id)}">Remove ${esc(f.name.split(' ')[0])}</button>
</div>`;
};

SCREENS.import = () => {
  const d = ui.importData;
  if (!d) return `<div class="scroll">${hdr('Add a friend')}<p class="p">Nothing to add.</p></div>`;
  const self = d.id === S.me.id;
  const existing = S.friends.find((f) => f.id === d.id);
  const k = d.tunes.filter((x) => x.list === 'known').length, h = d.tunes.filter((x) => x.list === 'half').length;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `<div class="scroll">
  ${hdr('Add a friend')}
  <div class="card pad">
    <div class="row">${avatar(d.name, colourFor(d.id))}<span class="grow" style="display:flex;flex-direction:column;gap:2px"><span class="t" style="font-size:16px">${esc(d.name)}</span><span class="small">${esc(d.inst)}</span></span></div>
    <p class="small">${k} known · ${h} half known · sent ${fmtDate(d.updated)}</p>
    <p style="color:var(--soft);font-size:13px;line-height:1.5">${self ? 'This is your own link.' : existing ? `${esc(existing.name)} is already a friend. This will update their lists (currently from ${fmtDate(existing.updated)}).` : 'Not saved yet.'}</p>
    ${self ? '' : `<button class="btn" data-act="confirmImport">${existing ? 'Update their lists' : 'Add friend'}</button>`}
  </div>
  ${!standalone && !self ? `<p class="tiny">Using Repertoire from your home screen? On iPhone the home-screen app keeps its own data. <button data-act="copyImport" style="color:var(--acc);font-weight:600">Copy this link</button>, open Repertoire from your home screen, and paste it into Friends › Add friend.</p>` : ''}
  <button class="btn ghost" data-act="cancelImport">Cancel</button>
</div>`;
};

SCREENS.backup = () => `<div class="scroll">
  ${hdr('Back up and restore')}
  <p class="p">Your lists are stored on this phone only. A backup file keeps them safe if you lose or change your phone, or clear your browser.</p>
  <div class="card pad"><span class="t">Back up now</span>
    <p class="small">Saves all three lists, your friends' lists and your settings in one small file. Keep it in Files, Google Drive, email it to yourself, or send it to yourself on WhatsApp.</p>
    <p class="small">${S.lastBackup ? `Last backup: ${fmtDate(S.lastBackup)} (${ago(S.lastBackup)})` : 'Not backed up yet.'}</p>
    <button class="btn" data-act="backupNow">${icon('backup', 18)}Save backup file</button></div>
  <div class="card pad"><span class="t">Restore</span>
    <p class="small">Choose a Repertoire backup file. This replaces what's currently in the app.</p>
    <button class="btn outline" data-act="pickRestore">Choose backup file</button></div>
</div>`;

SCREENS.pdf = () => `<div class="scroll">
  ${hdr('Print or save as PDF')}
  <p class="p">Makes an A4 PDF with each tune's name, composer and key, plus a tick box. Print it, or keep it for gigs with no signal.</p>
  <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Lists to include</span>
  <div class="pills">${['known', 'half', 'asp'].map((k) => LISTS.find((l) => l.key === k)).map((l) => `<button class="pill ${ui.pdf[l.key] ? 'on' : ''}" style="flex:1;min-height:44px;border-radius:12px;font-size:13px;padding:0 6px" aria-pressed="${!!ui.pdf[l.key]}" data-act="pdfToggle" data-l="${l.key}">${l.title}</button>`).join('')}</div>
  <p class="small">${esc(keyNote())}. Change this in Settings.</p>
  <button class="btn" data-act="pdfMine">${icon('pdf', 18)}Make PDF</button>
  <p class="tiny">A friend's lists and gig lists can be saved as PDFs from their own screens.</p>
</div>`;

SCREENS.settings = () => `<div class="scroll">
  ${hdr('Settings')}
  <label class="f">Your name<input class="in" id="sName" maxlength="80" value="${esc(S.me.name)}"></label>
  <label class="f">Instrument${instSelect(S.me.inst)}</label>
  <p class="small">${semisFor(S.me.inst) ? `Autumn Leaves (concert ${transpose('G-', 0)}) shows as ${transpose('G-', semisFor(S.me.inst))} when transposing is on.` : 'Concert pitch: keys shown as written.'}</p>
  <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Sort lists by</span>
  ${seg([['title', 'Title'], ['composer', 'Composer'], ['added', 'Recently added']], S.prefs.sort, 'setSort')}
  <div class="card">
    ${toggle('Show keys for my instrument', 'Transpose every key from concert pitch', S.prefs.transpose, 'tgTranspose')}
    ${toggle('Show composers in lists', 'Second line under each tune', S.prefs.composer, 'tgComposer')}
    ${toggle('Include Half known when sharing', 'Known is always shared. Aspirational never is.', S.prefs.shareHalf, 'tgShareHalf')}
  </div>
  <div class="card">${mrow('lock', 'Privacy', 'Nothing leaves this phone unless you share it', 'nav', 'data-s="privacy"')}</div>
  <p class="tiny">Library: ${LIB.length} tunes · Repertoire web app 1.0</p>
</div>`;

SCREENS.customise = () => `<div class="scroll">
  ${hdr('Customise')}
  <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Accent colour</span>
  <div class="row" style="gap:14px">${ACCENTS.map(([c, n]) => `<button aria-label="${n}" aria-pressed="${S.prefs.accent === c}" data-act="setAccent" data-v="${c}" style="width:52px;height:52px;border-radius:50%;background:${c};border:3px solid ${S.prefs.accent === c ? 'var(--text)' : 'var(--bg)'}"></button>`).join('')}</div>
  <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">List density</span>
  ${seg([['comfy', 'Comfortable'], ['compact', 'Compact']], S.prefs.density, 'setDensity')}
  <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Start screen</span>
  ${seg(LISTS.map((l) => [l.key, l.title]), S.prefs.home, 'setHome')}
  <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Preview</span>
  <div class="card">${tuneRow({ t: 'Autumn Leaves', c: 'Joseph Kosma', k: 'G-' })}${tuneRow({ t: 'Solar', c: 'Miles Davis', k: 'C-' })}</div>
</div>`;

SCREENS.install = () => `<div class="scroll">
  ${hdr('Install on your phone')}
  <p class="p">Repertoire is a web app. Add it to your home screen and it opens full screen like any other app, and works offline once it has loaded.</p>
  ${deferredInstall ? '<button class="btn" data-act="installNow">Install Repertoire</button>' : ''}
  <div class="card pad"><span class="t">iPhone (Safari)</span><p class="small">Tap the Share button, scroll down, tap <b>Add to Home Screen</b>, then <b>Add</b>.</p></div>
  <div class="card pad"><span class="t">Android (Chrome)</span><p class="small">Tap the ⋮ menu, then <b>Install app</b> or <b>Add to Home screen</b>.</p></div>
  <div class="card pad"><span class="t">Updates</span><p class="small">The app updates itself. When a new version is ready you'll see an Update button at the top. Your lists are kept.</p></div>
  <div class="card pad"><span class="t">Keep your lists safe</span><p class="small">Lists live on this phone. Use the home-screen app rather than a browser tab, and make a backup now and then (Menu › Back up and restore).</p></div>
</div>`;

const faq = (q, a) => `<details class="card" style="padding:14px 16px"><summary class="t" style="cursor:pointer;list-style-position:outside">${q}</summary><div class="p" style="margin-top:10px;display:flex;flex-direction:column;gap:8px">${a}</div></details>`;
SCREENS.help = () => `<div class="scroll">
  ${hdr('Help')}
  ${faq('I tapped a friend\'s link on my iPhone and it opened in Safari', `<p>That's normal on iPhone: links from WhatsApp open in Safari, which keeps its data separately from the Repertoire app on your home screen.</p><p>1. In Safari, tap <b>Copy link</b> on the box that pops up (or long-press the link in WhatsApp and choose Copy).<br>2. Open Repertoire from your home screen.<br>3. Tap Menu › Friends › Add friend, then Paste and Add.</p>`)}
  ${faq('How do I share my lists?', '<p>Open the <b>Friends</b> tab and tap <b>Share my lists</b>. Send the link to a bandmate on WhatsApp. It includes your Known list and, unless you turn it off in Settings, your Half known list. Your Aspirational list is never shared.</p>')}
  ${faq('I added a friend. Do they have me too?', '<p>Not automatically. There\'s no server, so each phone only has what it\'s been sent. After you add someone, Repertoire asks you to send yours back. Friends who still need yours are listed at the top of the Friends tab with a Send button. If their link shows they already have you, it won\'t ask.</p>')}
  ${faq('Where is the gig planner?', '<p>In the <b>Friends</b> tab: tap <b>Gig planner</b> at the top, then pick who\'s playing.</p>')}
  ${faq('A friend learned new tunes. How do I get their new list?', '<p>Ask them to send their link again. Opening it updates the same friend. They are never added twice. Each friend shows how old their lists are.</p>')}
  ${faq('How do I put Repertoire on my home screen?', '<p><b>iPhone:</b> open the link in Safari, tap Share, then Add to Home Screen.<br><b>Android:</b> in Chrome tap ⋮ then Install app.</p>')}
  ${faq('Will I lose my lists?', '<p>Lists are stored only on this phone. Make a backup now and then (Menu › Back up and restore) and keep the file somewhere safe. It restores everything on any phone.</p>')}
  ${faq('How do I print my lists?', '<p>Menu › Print or save as PDF. A friend\'s lists and gig lists have their own PDF buttons too.</p>')}
  ${faq('Why are the keys different from the Real Book?', '<p>Keys are shown for your instrument. Turn off "Show keys for my instrument" in Settings to see concert keys.</p>')}
</div>`;

SCREENS.privacy = () => `<div class="scroll">
  ${hdr('Privacy')}
  <p class="p">Repertoire has no server and no accounts. Your lists, your friends' lists and your settings are stored only in this app on this phone.</p>
  <p class="p">Information leaves your phone only when you choose to send it: a share link (your name, instrument, Known list and, if you allow it, Half known list), a backup file, or a PDF. Your Aspirational list is never included in share links.</p>
  <p class="p">The web page itself is downloaded from where it's hosted, like any website. Repertoire contains no tracking, analytics or adverts.</p>
</div>`;

// ---------------------------------------------------------------- render
function renderBar() {
  if (ui.screen === 'welcome') { $('#barslot').innerHTML = ''; return; }
  const onLists = ui.screen === 'lists';
  const on = (i) => (onLists && ui.tab === i ? 'on' : '');
  const friendScreens = ['friends', 'friend', 'addfriend', 'import'];
  const onFriends = friendScreens.includes(ui.screen);
  const waiting = S.friends.some((f) => !f.sentAt);
  $('#barslot').innerHTML = `<nav class="bar" aria-label="Main">
    <button class="${on(0)}" data-act="tab" data-i="0" aria-label="Half known list" aria-current="${!!on(0)}">${icon('half', 24)}Half known</button>
    <button class="bigwrap ${on(1)}" data-act="tab" data-i="1" aria-label="Known list" aria-current="${!!on(1)}"><span class="big">${icon('check', 28, 2.4)}</span>Known</button>
    <button class="${on(2)}" data-act="tab" data-i="2" aria-label="Aspirational list" aria-current="${!!on(2)}">${icon('star', 24)}Aspirational</button>
    <button class="${onFriends ? 'on' : ''}" data-act="nav" data-s="friends" aria-label="Friends${waiting ? ', some need your lists' : ''}" style="position:relative">${icon('friends', 24)}Friends${waiting ? '<span class="badge" aria-hidden="true"></span>' : ''}</button>
    <button class="${!onLists && !onFriends ? 'on' : ''}" data-act="nav" data-s="menu" aria-label="Menu">${icon('menu', 24)}Menu</button>
  </nav>`;
}
const TOUR = [
  { ic: 'check', t: 'Your three lists', b: 'Keep tunes you <b>know</b>, <b>half know</b> and <b>want to learn</b>. Swipe left and right between them, or use the buttons at the bottom. Tap a tune to move it or see its key.' },
  { ic: 'search', t: 'Explore the standards', b: `Tap <b>Add tune</b> to search ${LIB.length} tunes by title, composer, key or style, and add one to a list with a single tap. Anything missing can be added as a <b>custom tune</b>.` },
  { ic: 'friends', t: 'Friends', b: 'In the <b>Friends</b> tab, tap <b>Share my lists</b> to send yours on WhatsApp. When a bandmate sends theirs, tap the link to add them, then send yours back so you have each other. Your Aspirational list stays private.' },
  { ic: 'gig', t: 'Gig planner', b: 'Also in <b>Friends</b>: pick who\'s on the gig and see the tunes everyone knows well, plus the ones that are workable.' },
  { ic: 'backup', t: 'Keep your lists safe', b: 'Your lists live only on this phone. In <b>Menu</b>, use <b>Back up and restore</b> now and then, and <b>Print or save as PDF</b> for a paper copy at gigs.' },
];
function tourSteps() {
  const steps = [...TOUR];
  if (IS_IOS && !isStandalone()) steps.push({ ic: 'phone', t: 'Put it on your home screen', b: 'In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. Repertoire then opens like an app and works offline.' });
  return steps;
}
function renderSheet() {
  if (ui.tour !== null && ui.tour !== undefined && !ui.iosHelp) {
    const steps = tourSteps(); const i = Math.min(ui.tour, steps.length - 1); const s = steps[i]; const last = i === steps.length - 1;
    $('#sheetslot').innerHTML = `<div class="sheetwrap" style="justify-content:center"><div class="backdrop" style="background:rgba(5,6,9,.8)"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tourT" style="border-radius:24px;margin:16px;padding:28px 22px 22px;gap:16px">
      <span class="tiny" style="text-align:center">${i + 1} of ${steps.length}</span>
      <span style="align-self:center;width:72px;height:72px;border-radius:50%;background:var(--raised);color:var(--acc);display:flex;align-items:center;justify-content:center">${s.ic === 'logo' ? '' : icon(s.ic, 34, 2)}</span>
      <h1 id="tourT" style="font-size:24px;text-align:center">${s.t}</h1>
      <p style="color:var(--soft);font-size:15px;line-height:1.55;text-align:center">${s.b}</p>
      <div class="dots" style="justify-content:center" aria-hidden="true">${steps.map((x, j) => `<span class="${j === i ? 'on' : ''}"></span>`).join('')}</div>
      <button class="btn" data-act="tourNext">${last ? 'Get started' : 'Next'}</button>
      ${last ? '' : '<button class="btn ghost" data-act="tourEnd">Skip</button>'}
    </div></div>`;
    $('#sheetslot .btn').focus();
    return;
  }
  const sb = ui.sendBack ? S.friends.find((f) => f.id === ui.sendBack) : null;
  if (sb) {
    const first = esc(sb.name.split(' ')[0]);
    $('#sheetslot').innerHTML = `<div class="sheetwrap"><button class="backdrop" data-act="sendBackLater" aria-label="Close"></button>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sbT"><span class="grab"></span>
      <div class="row">${avatar(sb.name, colourFor(sb.id), 44)}<span id="sbT" class="grow" style="font-size:21px;font-weight:700;line-height:1.2">${first} is added. Send yours back?</span></div>
      <p class="p">${first} doesn't have your lists yet. Send them now so you're friends both ways and can both use the gig planner.</p>
      <button class="btn" data-act="sendTo" data-id="${esc(sb.id)}">${icon('share', 18)}Send my lists to ${first}</button>
      <button class="btn ghost" data-act="sendBackLater">Later</button>
    </div></div>`;
    return;
  }
  if (ui.iosHelp && ui.importData) {
    const d = ui.importData;
    $('#sheetslot').innerHTML = `<div class="sheetwrap"><div class="backdrop"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ihT" style="max-height:92vh;overflow-y:auto"><span class="grab"></span>
      <div class="row">${avatar(d.name, colourFor(d.id), 40)}<div class="grow"><span id="ihT" style="font-size:21px;font-weight:700;line-height:1.2;display:block">Add ${esc(d.name.split(' ')[0])} in your Repertoire app</span></div></div>
      <p class="p">On iPhone, links from WhatsApp open in Safari, and Safari can't see the lists in your home-screen app. It takes three taps to move this link across:</p>
      <ol style="margin:0;padding-left:22px;color:var(--soft);font-size:15px;line-height:1.6">
        <li>Tap <b style="color:var(--text)">Copy link</b> below.</li>
        <li>Go to your home screen and open <b style="color:var(--text)">Repertoire</b>.</li>
        <li>Tap <b style="color:var(--text)">Menu › Friends › Add friend</b>, then <b style="color:var(--text)">Paste</b> and <b style="color:var(--text)">Add</b>.</li>
      </ol>
      <button class="btn" data-act="iosCopy">Copy link</button>
      <button class="btn outline" data-act="iosHere">I don't use the home-screen app · add here</button>
      <button class="btn ghost" data-act="iosInstall">How do I put Repertoire on my home screen?</button>
    </div></div>`;
    return;
  }
  const x = ui.sheet ? findMine(ui.sheet) : null;
  if (!x) { $('#sheetslot').innerHTML = ''; return; }
  $('#sheetslot').innerHTML = `<div class="sheetwrap"><button class="backdrop" data-act="closeSheet" aria-label="Close"></button>
  <div class="sheet" role="dialog" aria-label="${esc(x.t)}"><span class="grab"></span>
    <div class="row" style="align-items:flex-start"><div class="grow" style="display:flex;flex-direction:column;gap:4px"><span style="font-size:24px;font-weight:700;line-height:1.15">${esc(x.t)}</span><span class="small">${esc([x.c, x.s].filter(Boolean).join(' · '))}</span></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end"><span style="color:var(--acc);font-size:22px;font-weight:600">${esc(shown(x.k))}</span><span class="tiny">${semis() ? 'concert ' + esc(transpose(x.k, 0)) : 'concert key'}</span></div></div>
    <span class="f" style="font-size:13px;font-weight:600;color:var(--soft)">Move to</span>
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
  $('#ls').textContent = `${cur.sub} · ${count} ${count === 1 ? 'tune' : 'tunes'}`;
  document.querySelectorAll('.dots span').forEach((d, i) => d.classList.toggle('on', i === ui.tab));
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
    if (!S.tourDone) { ui.tour = 0; renderSheet(); } else if (ui.importData) go('import');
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
  iosHere: () => { ui.iosHelp = false; renderSheet(); if (S.me.name) go('import'); },
  iosInstall: () => { ui.iosHelp = false; renderSheet(); if (S.me.name) go('install'); else toast('Enter your name first, then see Menu › Install on your phone'); },
  pasteClipboard: async () => {
    try { $('#pasteCode').value = await navigator.clipboard.readText(); } catch { toast('Long-press the box and choose Paste'); }
  },
  usePasted: () => {
    const v = $('#pasteCode').value; const data = parseShare(v);
    if (!data) { toast('That doesn\'t look like a Repertoire link'); return; }
    ui.importData = data; ui.importCode = null; go('import');
  },
  confirmImport: () => {
    const r = addFriend(ui.importData); if (!r) return;
    ui.importData = null; ui.friendsTab = 'friends';
    go('friends');
    const first = r.f.name.split(' ')[0];
    if (r.f.sentAt) toast(r.isNew ? `Added ${first}. They already have your lists.` : `Updated ${first}'s lists`);
    else { ui.sendBack = r.f.id; renderSheet(); }
  },
  sendTo: (d) => sendTo(d.id),
  sendBackLater: () => { ui.sendBack = null; renderSheet(); renderBar(); toast('You can send it later from the Friends tab'); },
  friendsTab: (d) => { ui.friendsTab = d.v; render(); },
  startTour: () => { ui.tour = 0; renderSheet(); },
  tourNext: () => { const n = tourSteps().length; if (ui.tour + 1 >= n) ACT.tourEnd(); else { ui.tour++; renderSheet(); } },
  tourEnd: () => {
    ui.tour = null; S.tourDone = true; save(); renderSheet();
    if (ui.importData && !ui.iosHelp) go('import');
  },
  cancelImport: () => { ui.importData = null; go('lists'); },
  copyImport: () => copyText(APP_URL + '#f=' + (ui.importCode || ''), 'Link copied'),
  removeFriend: (d) => {
    const f = S.friends.find((x) => x.id === d.id);
    if (!f || !confirm(`Remove ${f.name}? You can add them again from a new link.`)) return;
    S.friends = S.friends.filter((x) => x.id !== d.id); save(); toast('Removed ' + f.name); back();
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
