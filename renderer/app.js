'use strict';
/* Claude Deck — logique de l'interface.
   Modèle : des espaces (onglets) contenant chacun un arbre de disposition.
   Feuille = { t:'leaf', id }  ·  Division = { t:'split', dir:'row'|'col', kids:[], sizes:[] } (sizes somme = 1) */

const api = window.deck;
const EASE = 'cubic-bezier(.22,.9,.24,1)';
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const basename = (p) => (p || '').replace(/[\\/]+$/, '').split(/[\\/]/).pop() || p || '';
const anim = () => S.settings.animations;

// ---------- Icônes ----------
const sv = (d, vb = 16) => `<svg viewBox="0 0 ${vb} ${vb}">${d}</svg>`;
const I = {
  plus: sv('<path d="M8 3v10M3 8h10"/>'),
  x: sv('<path d="M4 4l8 8M12 4l-8 8"/>'),
  close: sv('<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>'),
  spark: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z"/><path fill="currentColor" stroke="none" opacity=".55" d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>`,
  shell: sv('<path d="M3 4.5l3.5 3.5L3 11.5M8.5 12h4.5"/>'),
  cmd: sv('<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M5 7l2 1.5L5 10M8.5 10.5H11"/>'),
  folder: sv('<path d="M2 5V4a1 1 0 011-1h3l1.5 1.5H13a1 1 0 011 1V12a1 1 0 01-1 1H3a1 1 0 01-1-1V5z"/>'),
  splitH: sv('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M8 2.5v11"/>'),
  splitV: sv('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 8h12"/>'),
  max: sv('<path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9"/>'),
  min: sv('<path d="M13.5 6.5h-4v-4M2.5 9.5h4v4M9.5 6.5L14 2M6.5 9.5L2 14"/>'),
  more: sv('<circle cx="4" cy="8" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/><circle cx="12" cy="8" r=".9" fill="currentColor"/>'),
  restart: sv('<path d="M13 8a5 5 0 11-1.6-3.7M13 2.5v3h-3"/>'),
  edit: sv('<path d="M10.5 2.5l3 3L6 13H3v-3z"/>'),
  left: sv('<path d="M13 8H3M7 4L3 8l4 4"/>'),
  right: sv('<path d="M3 8h10M9 4l4 4-4 4"/>'),
  up: sv('<path d="M8 13V3M4 7l4-4 4 4"/>'),
  down: sv('<path d="M8 3v10M4 9l4 4 4-4"/>'),
  send: sv('<path d="M2.5 8h9M8.5 4.5L12 8l-3.5 3.5"/><path d="M14 3v10"/>'),
  copy: sv('<rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 009.5 2h-6A1.5 1.5 0 002 3.5v6A1.5 1.5 0 003.5 11H5"/>'),
  cols: sv('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11M10 2.5v11"/>'),
  rows: sv('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M2 6.2h12M2 9.8h12"/>'),
  grid: sv('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M8 2.5v11M2 8h12"/>'),
  main: sv('<rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M9 2.5v11M9 8h5"/>'),
  equal: sv('<path d="M3 6h10M3 10h10"/>'),
  newws: sv('<rect x="2" y="4" width="12" height="9.5" rx="2"/><path d="M5 2h6M8 6.8v4M6 8.8h4"/>'),
  trash: sv('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>'),
  settings: sv('<path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6"/><circle cx="10" cy="4.5" r="1.6"/><circle cx="6" cy="11.5" r="1.6"/>'),
};

const PROFILES = {
  claude: { label: 'Claude', cmd: 'claude', icon: 'spark', desc: 'Nouvelle session' },
  'claude-c': { label: 'Claude · dernière conversation', cmd: 'claude --continue', icon: 'spark', desc: 'Dernière conversation' },
  'claude-r': { label: 'Claude · reprise', cmd: 'claude --resume', icon: 'spark', desc: 'Choisir une conversation' },
  shell: { label: 'PowerShell', cmd: '', icon: 'shell', desc: 'Terminal simple' },
  custom: { label: 'Commande', cmd: '', icon: 'cmd', desc: 'Commande perso' },
};

// ---------- État ----------
const STORE = 'claudedeck.state.v1';
const defaultSettings = () => ({ theme: 'claude', accent: null, fontSize: 15, fontFamily: 'JetBrainsMono Nerd Font', lineHeight: 1.2, pad: 12, cursorBlink: true, animations: true, defaultCwd: '', gap: 6, loadProfile: false, styleV: 2, claudeHooks: true, resumeSessions: true, notifications: true });
const newWs = (name, color) => ({ id: uid(), name, color, cwd: '', layout: null, focused: null, zoomed: null });

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && Array.isArray(s.workspaces) && s.workspaces.length) {
      const had = s.settings || {};
      s.settings = { ...defaultSettings(), ...had };
      // Passage unique au style « Claude Dark » du terminal Windows de l'utilisateur.
      if (!had.styleV) Object.assign(s.settings, { theme: 'claude', fontFamily: 'JetBrainsMono Nerd Font', fontSize: 15, lineHeight: 1.2, pad: 12, styleV: 2 });
      s.terms = s.terms || {};
      return s;
    }
  } catch {}
  const w = newWs('Principal', WS_COLORS[0]);
  return { workspaces: [w], active: w.id, terms: {}, settings: defaultSettings() };
}
let S = load();
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => localStorage.setItem(STORE, JSON.stringify(S)), 250); }
window.addEventListener('beforeunload', () => { clearTimeout(saveT); localStorage.setItem(STORE, JSON.stringify(S)); });

const RT = new Map();      // id terminal -> runtime (DOM + xterm)
const wsEls = new Map();   // id espace -> conteneur
let INFO = { home: '', shell: 'powershell.exe', version: '' };

const wsById = (id) => S.workspaces.find((w) => w.id === id);
const activeWs = () => wsById(S.active);
const wsIndex = (id) => S.workspaces.findIndex((w) => w.id === id);

// ---------- Arbre de disposition ----------
function leaves(n, out = []) {
  if (!n) return out;
  if (n.t === 'leaf') out.push(n.id); else n.kids.forEach((k) => leaves(k, out));
  return out;
}
function locate(n, id, parent = null, idx = -1) {
  if (!n) return null;
  if (n.t === 'leaf') return n.id === id ? { node: n, parent, idx } : null;
  for (let i = 0; i < n.kids.length; i++) { const r = locate(n.kids[i], id, n, i); if (r) return r; }
  return null;
}
function normalize(n) {
  if (!n || n.t === 'leaf') return n;
  const kids = [], sizes = [];
  n.kids.forEach((k, i) => {
    k = normalize(k);
    if (!k) return;
    if (k.t === 'split' && k.dir === n.dir) k.kids.forEach((kk, j) => { kids.push(kk); sizes.push(k.sizes[j] * n.sizes[i]); });
    else { kids.push(k); sizes.push(n.sizes[i]); }
  });
  if (!kids.length) return null;
  if (kids.length === 1) return kids[0];
  const sum = sizes.reduce((a, b) => a + b, 0) || 1;
  return { t: 'split', dir: n.dir, kids, sizes: sizes.map((s) => s / sum) };
}
function removeLeaf(w, id) {
  const r = locate(w.layout, id);
  if (!r) return;
  if (!r.parent) { w.layout = null; return; }
  r.parent.kids.splice(r.idx, 1);
  r.parent.sizes.splice(r.idx, 1);
  w.layout = normalize(w.layout);
}
function insertLeaf(w, id, targetId, side = 'right') {
  const leaf = { t: 'leaf', id };
  if (!w.layout) { w.layout = leaf; return; }
  const dir = side === 'left' || side === 'right' ? 'row' : 'col';
  const before = side === 'left' || side === 'top';
  const r = targetId ? locate(w.layout, targetId) : null;
  if (!r) {
    const root = w.layout;
    if (root.t === 'split' && root.dir === dir) {
      const n = root.kids.length + 1;
      root.sizes = root.sizes.map((s) => (s * (n - 1)) / n);
      before ? (root.kids.unshift(leaf), root.sizes.unshift(1 / n)) : (root.kids.push(leaf), root.sizes.push(1 / n));
    } else {
      w.layout = { t: 'split', dir, kids: before ? [leaf, root] : [root, leaf], sizes: [0.5, 0.5] };
    }
    return;
  }
  const { node, parent, idx } = r;
  if (parent && parent.dir === dir) {
    const half = parent.sizes[idx] / 2;
    parent.sizes[idx] = half;
    const at = before ? idx : idx + 1;
    parent.kids.splice(at, 0, leaf);
    parent.sizes.splice(at, 0, half);
  } else {
    const split = { t: 'split', dir, kids: before ? [leaf, node] : [node, leaf], sizes: [0.5, 0.5] };
    if (parent) parent.kids[idx] = split; else w.layout = split;
  }
}
function swapLeaves(w, a, b) {
  const ra = locate(w.layout, a), rb = locate(w.layout, b);
  if (!ra || !rb) return;
  ra.node.id = b; rb.node.id = a;
}
function equalize(n) {
  if (!n || n.t === 'leaf') return;
  n.sizes = n.kids.map(() => 1 / n.kids.length);
  n.kids.forEach(equalize);
}

// Nettoyage au chargement : feuilles sans terminal, terminaux orphelins.
function sanitize() {
  const used = new Set();
  for (const w of S.workspaces) {
    w.zoomed = null;
    for (const id of leaves(w.layout)) {
      if (!S.terms[id]) removeLeaf(w, id); else { used.add(id); S.terms[id].ws = w.id; }
    }
    if (w.focused && !used.has(w.focused)) w.focused = leaves(w.layout)[0] || null;
  }
  for (const id of Object.keys(S.terms)) if (!used.has(id)) delete S.terms[id];
  if (!wsById(S.active)) S.active = S.workspaces[0].id;
}

// ---------- Thème ----------
const theme = () => THEMES[S.settings.theme] || THEMES.claude;
function termTheme() {
  const t = { ...theme().term };
  if (S.settings.accent) { t.cursor = S.settings.accent; t.selectionBackground = S.settings.accent + '3d'; }
  return t;
}
const fontStack = () => `"${S.settings.fontFamily}", "JetBrainsMono Nerd Font", "Cascadia Mono", Consolas, monospace`;
function applyTheme() {
  const t = theme(), st = document.documentElement.style;
  for (const [k, v] of Object.entries(t.ui)) st.setProperty('--' + k, v);
  if (S.settings.accent) st.setProperty('--accent', S.settings.accent);
  st.setProperty('--gap', S.settings.gap + 'px');
  st.setProperty('--pad', S.settings.pad + 'px');
  st.setProperty('--term-bg', t.term.background);
  st.setProperty('--ok', t.term.green);
  st.setProperty('--warn', t.term.yellow);
  document.body.classList.toggle('light', !t.dark);
  document.body.classList.toggle('no-anim', !S.settings.animations);
  const tt = termTheme();
  for (const rt of RT.values()) rt.xterm.options.theme = tt;
  api.setTitlebar(t.ui.bar, t.ui.muted);
  requestAnimationFrame(moveIndicator);
}
function applyTermOptions() {
  for (const rt of RT.values()) {
    Object.assign(rt.xterm.options, { fontSize: S.settings.fontSize, fontFamily: fontStack(), lineHeight: S.settings.lineHeight, cursorBlink: S.settings.cursorBlink });
    scheduleFit(rt.id);
  }
}

// ---------- Terminaux ----------
function makeRuntime(term) {
  const el = h('div', 'pane'); el.dataset.id = term.id;
  const head = h('div', 'pane-head');
  const ico = h('div', 'pane-ico', I[PROFILES[term.profile]?.icon || 'cmd']);
  const title = h('div', 'pane-title');
  const state = h('div', 'pane-state');
  const sub = h('div', 'pane-sub');
  const status = h('div', 'pane-status');
  const actions = h('div', 'pane-actions',
    `<button data-act="split-r" title="Nouveau terminal à droite">${I.splitH}</button>` +
    `<button data-act="split-d" title="Nouveau terminal en bas">${I.splitV}</button>` +
    `<button data-act="zoom" title="Agrandir (Ctrl+Shift+Entrée)">${I.max}</button>` +
    `<button data-act="more" title="Plus d'actions">${I.more}</button>` +
    `<button data-act="close" class="close" title="Fermer (Ctrl+Shift+W)">${I.close}</button>`);
  head.append(ico, title, state, status, sub, actions);
  const body = h('div', 'pane-body');
  const host = h('div', 'term-host');
  const exit = h('div', 'pane-exit');
  body.append(host, exit);
  el.append(head, body);

  const xterm = new Terminal({
    fontFamily: fontStack(), fontSize: S.settings.fontSize, lineHeight: S.settings.lineHeight, cursorBlink: S.settings.cursorBlink,
    cursorStyle: 'bar', cursorWidth: 2, scrollback: 10000, allowProposedApi: true, theme: termTheme(),
    drawBoldTextInBrightColors: false, minimumContrastRatio: 1,
  });
  const fit = new FitAddon.FitAddon();
  xterm.loadAddon(fit);
  xterm.loadAddon(new WebLinksAddon.WebLinksAddon((_e, uri) => api.openUrl(uri)));

  const rt = { id: term.id, el, head, title, sub, state, status, cstate: '', hooked: false, exit, body, host, xterm, fit, opened: false, alive: false, starting: false, xtitle: '', cwd: '', cols: 0, rows: 0 };
  xterm.onData((d) => { if (rt.alive) api.write(term.id, d); });
  xterm.onTitleChange((t) => { rt.xtitle = t; updateHead(term.id); });

  head.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button,input')) return;
    focusTerm(term.id);
    startPaneDrag(e, term.id);
  });
  head.addEventListener('dblclick', (e) => {
    if (e.target.closest('button,input')) return;
    if (e.target.closest('.pane-title')) renameTerm(term.id); else toggleZoom(term.id);
  });
  actions.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { e.stopPropagation(); paneAction(term.id, b.dataset.act, b); }
  });
  el.addEventListener('pointerdown', () => setFocused(term.id), true);
  body.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (xterm.hasSelection()) { copySel(rt); toast('Copié'); } else pasteInto(rt);
  });
  exit.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.x === 'restart') restartTerm(term.id); else closeTerm(term.id);
  });
  return rt;
}

function openTerm(rt) {
  if (!rt || rt.opened || !rt.host.isConnected) return;
  rt.opened = true;
  rt.xterm.open(rt.host);
  try {
    const gl = new WebglAddon.WebglAddon();
    gl.onContextLoss(() => gl.dispose());
    rt.xterm.loadAddon(gl);
  } catch {}
  rt.xterm.textarea?.addEventListener('focus', () => setFocused(rt.id));
  new ResizeObserver(() => scheduleFit(rt.id)).observe(rt.body);
}

function doFit(rt) {
  if (!rt?.opened || rt.body.clientWidth < 30 || rt.body.clientHeight < 30) return;
  try { rt.fit.fit(); } catch {}
  if (rt.alive && (rt.xterm.cols !== rt.cols || rt.xterm.rows !== rt.rows)) {
    rt.cols = rt.xterm.cols; rt.rows = rt.xterm.rows;
    api.resize(rt.id, rt.cols, rt.rows);
  }
}
function scheduleFit(id) {
  const rt = RT.get(id);
  if (!rt) return;
  clearTimeout(rt.fitT);
  rt.fitT = setTimeout(() => doFit(rt), 30);
}

function termCwd(term) { return term.cwd || wsById(term.ws)?.cwd || S.settings.defaultCwd || INFO.home; }

// Commande réelle : un terminal Claude déjà associé à une session la reprend (claude --resume <id>).
const isClaude = (cmd) => /^claude(\s|$)/.test(cmd || '');
const SESSION_RE = /^[0-9a-f][0-9a-f-]{7,63}$/i;
function effectiveCmd(t) {
  if (!isClaude(t.cmd) || !t.sessionId || !SESSION_RE.test(t.sessionId) || !S.settings.resumeSessions) return t.cmd;
  const base = t.cmd
    .replace(/\s+(--continue|-c)(?=\s|$)/g, '')
    .replace(/\s+(--resume|-r)(\s+[0-9a-f-]{8,})?(?=\s|$)/gi, '');
  return `${base} --resume ${t.sessionId}`;
}

async function startTerm(id) {
  const rt = RT.get(id), term = S.terms[id];
  if (!rt || !term || rt.alive || rt.starting) return;
  openTerm(rt);
  if (!rt.opened) return;
  rt.starting = true;
  doFit(rt);
  try {
    const r = await api.spawn({ id, cwd: termCwd(term), cmd: effectiveCmd(term), hooks: S.settings.claudeHooks, profile: S.settings.loadProfile, cols: rt.xterm.cols, rows: rt.xterm.rows });
    if (!RT.has(id)) { api.kill(id); return; }
    rt.alive = true; rt.cwd = r.cwd;
    rt.cols = rt.xterm.cols; rt.rows = rt.xterm.rows;
    rt.state.className = 'pane-state live';
    rt.exit.classList.remove('show');
  } catch (err) {
    rt.xterm.writeln(`\x1b[31mÉchec du lancement : ${err?.message || err}\x1b[0m`);
  }
  rt.starting = false;
  updateHead(id);
}

function restartTerm(id) {
  const rt = RT.get(id);
  if (!rt) return;
  setCState(id, '');
  api.kill(id);
  rt.alive = false;
  rt.xterm.reset();
  startTerm(id).then(() => rt.xterm.focus());
}

function updateHead(id) {
  const rt = RT.get(id), t = S.terms[id];
  if (!rt || !t) return;
  if (!rt.title.querySelector('input')) {
    rt.title.textContent = t.name || (t.profile === 'custom' ? t.cmd || 'Commande' : PROFILES[t.profile]?.label || 'Terminal');
  }
  const folder = basename(rt.cwd || termCwd(t));
  const xt = (rt.xtitle || '').trim();
  rt.sub.innerHTML = esc(folder) + (xt && !/powershell|pwsh\.exe|cmd\.exe/i.test(xt) ? `<span class="sep">/</span>${esc(xt)}` : '');
  rt.sub.title = (rt.cwd || termCwd(t)) + (xt ? '\n' + xt : '');
}

api.onData((id, data) => {
  const rt = RT.get(id);
  if (!rt) return;
  rt.xterm.write(data);
  if (rt.hooked) return;
  if (!rt.busy) { rt.busy = true; rt.state.className = 'pane-state busy'; }
  clearTimeout(rt.busyT);
  rt.busyT = setTimeout(() => { rt.busy = false; if (!rt.cstate) rt.state.className = 'pane-state' + (rt.alive ? ' live' : ''); }, 900);
  const t = S.terms[id];
  if (t && t.ws !== S.active) document.querySelector(`.tab[data-ws="${t.ws}"]`)?.classList.add('activity');
});
// ---------- État des sessions Claude (hooks) ----------
const CSTATE = { working: 'Travaille', waiting: 'Attend ta validation', done: 'Terminé' };
function setCState(id, st) {
  const rt = RT.get(id);
  if (!rt) return;
  rt.cstate = st;
  rt.state.className = 'pane-state ' + (st || (rt.alive ? 'live' : ''));
  rt.status.textContent = CSTATE[st] || '';
  rt.status.className = 'pane-status' + (st ? ' ' + st : '');
  renderTabStates();
}
function wsCState(w) {
  const rank = { working: 1, done: 2, waiting: 3 };
  let best = '';
  for (const id of leaves(w.layout)) {
    const s = RT.get(id)?.cstate;
    if (s && rank[s] > (rank[best] || 0)) best = s;
  }
  return best;
}
function renderTabStates() {
  for (const w of S.workspaces) {
    const t = document.querySelector(`.tab[data-ws="${w.id}"]`);
    if (t) t.dataset.cs = wsCState(w);
  }
}
const paneSeen = (id) => {
  const t = S.terms[id];
  return !!t && document.hasFocus() && S.active === t.ws && wsById(t.ws)?.focused === id;
};
function notifyPane(id, what, detail) {
  const t = S.terms[id], rt = RT.get(id);
  if (!t || !rt || !S.settings.notifications) return;
  const now = Date.now();
  if (rt.lastNotif && now - rt.lastNotif < 3000) return;
  rt.lastNotif = now;
  const w = wsById(t.ws);
  api.notify({ title: `${rt.title.textContent} · ${w?.name || ''}`, body: detail ? `Claude ${what} : ${detail}` : `Claude ${what}.`, paneId: id });
  api.flash();
}
api.onClaude((id, ev) => {
  const t = S.terms[id], rt = RT.get(id);
  if (!t || !rt) return;
  if (!rt.hooked) { rt.hooked = true; clearTimeout(rt.busyT); rt.busy = false; }
  if (ev.sessionId && SESSION_RE.test(ev.sessionId) && t.sessionId !== ev.sessionId) { t.sessionId = ev.sessionId; save(); }
  const seen = paneSeen(id);
  switch (ev.event) {
    case 'UserPromptSubmit':
    case 'PostToolUse':
      setCState(id, 'working');
      break;
    case 'Notification':
      if (ev.type === 'idle_prompt') break;
      if (ev.type && !['permission_prompt', 'elicitation_dialog'].includes(ev.type)) break;
      setCState(id, 'waiting');
      if (!seen) notifyPane(id, 'attend ta validation', ev.message);
      break;
    case 'Stop':
      setCState(id, seen ? '' : 'done');
      if (!seen) notifyPane(id, 'a terminé');
      break;
    case 'SessionEnd':
      setCState(id, '');
      break;
  }
});
api.onFocusPane((id) => {
  const t = S.terms[id];
  if (!t) return;
  activate(t.ws);
  setTimeout(() => focusTerm(id), 80);
});
window.addEventListener('focus', () => {
  const f = activeWs()?.focused;
  if (f && RT.get(f)?.cstate === 'done') setCState(f, '');
});

api.onExit((id, code) => {
  const rt = RT.get(id);
  if (!rt) return;
  rt.alive = false;
  rt.state.className = 'pane-state';
  rt.exit.innerHTML = `<span>Processus terminé · code ${esc(code)}</span><button class="btn primary" data-x="restart">${I.restart}Relancer</button><button class="btn ghost" data-x="close">Fermer</button>`;
  rt.exit.querySelectorAll('svg').forEach((s) => s.setAttribute('width', '14'));
  rt.exit.classList.add('show');
});

function copySel(rt) {
  const s = rt.xterm.getSelection();
  if (s) navigator.clipboard.writeText(s).catch(() => {});
  rt.xterm.clearSelection();
}
function pasteInto(rt) {
  navigator.clipboard.readText().then((t) => {
    if (t) rt.xterm.paste(t);
    else if (rt.alive) api.write(rt.id, '\x16'); // presse-papiers sans texte : laisse Claude tenter le collage d'image
  }).catch(() => {});
}

// ---------- Rendu ----------
function wsEl(w) {
  let e = wsEls.get(w.id);
  if (!e) { e = h('div', 'ws hidden'); e.dataset.ws = w.id; $('#stage').append(e); wsEls.set(w.id, e); }
  return e;
}
function rects(c) {
  const m = new Map();
  c.querySelectorAll('.pane').forEach((p) => m.set(p.dataset.id, p.getBoundingClientRect()));
  return m;
}

function render(wsId, { animate = true } = {}) {
  const w = wsById(wsId);
  if (!w) return;
  const c = wsEl(w);
  const visible = !c.classList.contains('hidden');
  const hadFocus = c.contains(document.activeElement);
  const before = visible && animate && anim() ? rects(c) : null;
  c.replaceChildren(w.layout ? build(w.layout) : emptyState(w));
  c.classList.toggle('has-zoom', !!w.zoomed);
  const ids = leaves(w.layout);
  for (const id of ids) {
    const rt = RT.get(id);
    rt.el.classList.toggle('zoomed', w.zoomed === id);
    rt.el.classList.toggle('focused', w.focused === id);
    updateHead(id);
  }
  if (visible) {
    for (const id of ids) startTerm(id);
    if (before) flip(c, before);
    if (hadFocus && w.focused) RT.get(w.focused)?.xterm.focus();
  }
  renderTabs();
  renderStatus();
  save();
}

function build(n) {
  if (n.t === 'leaf') {
    let rt = RT.get(n.id);
    if (!rt) { rt = makeRuntime(S.terms[n.id]); RT.set(n.id, rt); }
    return rt.el;
  }
  const s = h('div', 'split ' + n.dir);
  n.kids.forEach((k, i) => {
    if (i) {
      const g = h('div', 'gutter');
      g.addEventListener('pointerdown', (e) => startResize(e, n, i, s));
      g.addEventListener('dblclick', () => { equalize(n); render(S.active); });
      s.append(g);
    }
    const cell = h('div', 'cell');
    cell.style.flex = `${n.sizes[i]} 1 0px`;
    cell.append(build(k));
    s.append(cell);
  });
  return s;
}

// Animation FLIP : chaque panneau glisse de son ancienne position vers la nouvelle.
function flip(c, before) {
  c.querySelectorAll('.pane').forEach((p) => {
    const b = before.get(p.dataset.id), a = p.getBoundingClientRect();
    if (!a.width || !a.height) return;
    if (!b) {
      p.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE });
      return;
    }
    const dx = b.left - a.left, dy = b.top - a.top, sx = b.width / a.width, sy = b.height / a.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
    p.animate([
      { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: 360, easing: EASE });
  });
}

function startResize(e, n, i, s) {
  if (e.button !== 0) return;
  e.preventDefault();
  const g = e.currentTarget;
  g.setPointerCapture(e.pointerId);
  g.classList.add('active');
  document.body.classList.add('resizing');
  document.body.style.cursor = n.dir === 'row' ? 'col-resize' : 'row-resize';
  const cells = [...s.children].filter((c) => c.classList.contains('cell'));
  const total = n.dir === 'row' ? s.clientWidth : s.clientHeight;
  const start = n.dir === 'row' ? e.clientX : e.clientY;
  const a0 = n.sizes[i - 1], sum = a0 + n.sizes[i];
  const min = Math.min(sum / 2, Math.max(0.04, 140 / total));
  const move = (ev) => {
    const d = ((n.dir === 'row' ? ev.clientX : ev.clientY) - start) / total;
    const a = Math.min(sum - min, Math.max(min, a0 + d));
    n.sizes[i - 1] = a; n.sizes[i] = sum - a;
    cells[i - 1].style.flex = `${a} 1 0px`;
    cells[i].style.flex = `${sum - a} 1 0px`;
  };
  const up = () => {
    g.removeEventListener('pointermove', move);
    g.removeEventListener('pointerup', up);
    g.removeEventListener('pointercancel', up);
    g.classList.remove('active');
    document.body.classList.remove('resizing');
    document.body.style.cursor = '';
    save();
  };
  g.addEventListener('pointermove', move);
  g.addEventListener('pointerup', up);
  g.addEventListener('pointercancel', up);
}

function emptyState(w) {
  const e = h('div', 'empty');
  const row = (p, label, desc, icon) =>
    `<button class="launch" data-p="${p}">${I[icon]}<b>${esc(label)}</b><small>${esc(desc)}</small>${KEYS[p] ? `<kbd>${KEYS[p]}</kbd>` : ''}</button>`;
  const dir = w.cwd || S.settings.defaultCwd || INFO.home;
  e.innerHTML = `<div class="empty-card">
    <h2>${esc(w.name)}</h2>
    <p>Aucun terminal ouvert · <b>${esc(basename(dir) || dir)}</b></p>
    <div class="launch-list">
      ${row('claude', 'Claude', 'Nouvelle session', 'spark')}
      ${row('claude-r', 'Reprendre', 'Choisir une conversation du dossier', 'restart')}
      ${row('shell', 'PowerShell', 'Terminal sans Claude', 'shell')}
      ${row('folder', 'Autre dossier…', 'Claude dans le dossier de ton choix', 'folder')}
    </div></div>`;
  e.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-p]');
    if (!b) return;
    if (b.dataset.p === 'folder') addInFolder(); else addTerm(b.dataset.p);
  });
  return e;
}
const KEYS = { claude: 'Ctrl+Shift+T', 'claude-r': 'Ctrl+Shift+R', shell: 'Ctrl+Shift+E' };

// ---------- Onglets ----------
function renderTabs() {
  const box = $('#tabs');
  const old = new Map([...box.children].map((e) => [e.dataset.ws, e]));
  const tabs = S.workspaces.map((w) => {
    let t = old.get(w.id);
    if (!t) { t = h('div', 'tab enter'); t.dataset.ws = w.id; bindTab(t); t.addEventListener('animationend', () => t.classList.remove('enter'), { once: true }); }
    t.style.setProperty('--c', w.color);
    t.classList.toggle('active', w.id === S.active);
    if (!t.querySelector('input')) {
      const n = leaves(w.layout).length;
      t.innerHTML = `<span class="dot"></span><span class="name">${esc(w.name)}</span>${n ? `<span class="count">${n}</span>` : ''}<span class="x" title="Fermer l'espace">${I.x}</span>`;
    }
    t.title = w.cwd ? `${w.name}\n${w.cwd}` : w.name;
    return t;
  });
  box.replaceChildren(...tabs);
  renderTabStates();
  requestAnimationFrame(moveIndicator);
}
function moveIndicator() {
  const t = document.querySelector(`.tab[data-ws="${S.active}"]`), ind = $('#tab-ind');
  if (!t) { ind.style.opacity = 0; return; }
  const box = $('#tabs');
  ind.style.left = t.offsetLeft - box.scrollLeft + 'px';
  ind.style.width = t.offsetWidth + 'px';
  ind.style.opacity = 1;
  ind.style.setProperty('--ind', activeWs().color);
}
$('#tabs').addEventListener('scroll', moveIndicator);

function bindTab(t) {
  const id = () => t.dataset.ws;
  t.addEventListener('click', (e) => {
    if (t.querySelector('input')) return;
    if (e.target.closest('.x')) closeWs(id()); else activate(id());
  });
  t.addEventListener('auxclick', (e) => { if (e.button === 1) closeWs(id()); });
  t.addEventListener('dblclick', (e) => { if (!e.target.closest('.x')) renameWs(id()); });
  t.addEventListener('contextmenu', (e) => { e.preventDefault(); wsMenu(id(), { x: e.clientX, y: e.clientY }); });
}

function activate(id) {
  if (id === S.active || !wsById(id)) return;
  const fromId = S.active, oldEl = wsEls.get(fromId);
  const dir = wsIndex(id) > wsIndex(fromId) ? 1 : -1;
  S.active = id;
  const w = wsById(id), nEl = wsEl(w);
  nEl.classList.remove('hidden');
  nEl.getAnimations().forEach((a) => a.cancel());
  render(id, { animate: false });
  document.querySelector(`.tab[data-ws="${id}"]`)?.classList.remove('activity');
  if (anim() && oldEl) {
    oldEl.style.zIndex = 0; nEl.style.zIndex = 1;
    oldEl.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 36}px) scale(.985)` }], { duration: 220, easing: EASE, fill: 'forwards' })
      .finished.then((a) => { if (S.active !== fromId) oldEl.classList.add('hidden'); oldEl.getAnimations().forEach((x) => x.cancel()); }).catch(() => {});
    nEl.animate([{ opacity: 0, transform: `translateX(${dir * 36}px) scale(.985)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE });
  } else oldEl?.classList.add('hidden');
  if (w.focused) setTimeout(() => RT.get(w.focused)?.xterm.focus(), 30);
}

function addWs(opts = {}) {
  const used = S.workspaces.map((w) => w.color);
  const color = WS_COLORS.find((c) => !used.includes(c)) || WS_COLORS[S.workspaces.length % WS_COLORS.length];
  const w = newWs(opts.name || `Espace ${S.workspaces.length + 1}`, color);
  w.cwd = opts.cwd || '';
  S.workspaces.push(w);
  wsEl(w);
  render(w.id, { animate: false });
  activate(w.id);
  if (opts.rename !== false) setTimeout(() => renameWs(w.id), 60);
  return w;
}

async function closeWs(id) {
  const w = wsById(id);
  if (!w) return;
  const ids = leaves(w.layout);
  if (ids.length) {
    const ok = await modal({ title: `Fermer « ${w.name} » ?`, text: `${ids.length} ${ids.length > 1 ? 'terminaux' : 'terminal'} ser${ids.length > 1 ? 'ont' : 'a'} arrêté${ids.length > 1 ? 's' : ''}.`, ok: 'Fermer', danger: true });
    if (!ok) return;
  }
  ids.forEach(disposeTerm);
  const idx = wsIndex(id);
  if (S.workspaces.length === 1) {
    const nw = newWs('Principal', w.color);
    S.workspaces.push(nw);
    wsEl(nw);
  }
  if (S.active === id) activate(S.workspaces[idx + 1]?.id || S.workspaces[idx - 1].id);
  S.workspaces.splice(wsIndex(id), 1);
  const el = wsEls.get(id);
  wsEls.delete(id);
  setTimeout(() => el?.remove(), 400);
  renderTabs(); renderStatus(); save();
}

function renameWs(id) {
  const w = wsById(id), t = document.querySelector(`.tab[data-ws="${id}"]`);
  if (!w || !t) return;
  const name = t.querySelector('.name');
  const inp = h('input');
  inp.value = w.name;
  name.replaceWith(inp);
  inp.focus(); inp.select();
  let done = false;
  const end = (ok) => {
    if (done) return; done = true;
    if (ok && inp.value.trim()) w.name = inp.value.trim().slice(0, 40);
    inp.remove();
    renderTabs(); renderStatus(); save();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); e.stopPropagation(); });
  inp.addEventListener('blur', () => end(true));
}

function wsMenu(id, at) {
  const w = wsById(id), i = wsIndex(id);
  menu([
    { title: w.name },
    { swatches: WS_COLORS, value: w.color, pick: (c) => { w.color = c; renderTabs(); renderStatus(); save(); } },
    { label: 'Renommer', icon: 'edit', hint: 'Double-clic', action: () => renameWs(id) },
    { label: w.cwd ? `Dossier : ${basename(w.cwd)}` : 'Définir le dossier du projet…', icon: 'folder', action: async () => {
      const p = await api.pickFolder(w.cwd || S.settings.defaultCwd || INFO.home);
      if (p) { w.cwd = p; render(id); toast(`Nouveaux terminaux dans « ${basename(p)} »`); }
    } },
    ...(w.cwd ? [{ label: 'Retirer le dossier', icon: 'x', action: () => { w.cwd = ''; render(id); } }] : []),
    { label: 'Dupliquer l\'espace', icon: 'copy', action: () => duplicateWs(id) },
    '-',
    ...(i > 0 ? [{ label: 'Déplacer à gauche', icon: 'left', action: () => moveWs(id, -1) }] : []),
    ...(i < S.workspaces.length - 1 ? [{ label: 'Déplacer à droite', icon: 'right', action: () => moveWs(id, 1) }] : []),
    { label: 'Fermer l\'espace', icon: 'trash', danger: true, action: () => closeWs(id) },
  ], at);
}
function moveWs(id, d) {
  const i = wsIndex(id), j = i + d;
  if (j < 0 || j >= S.workspaces.length) return;
  [S.workspaces[i], S.workspaces[j]] = [S.workspaces[j], S.workspaces[i]];
  renderTabs(); save();
}
// Duplique un espace = même disposition, mêmes types de terminaux, sessions neuves.
function duplicateWs(id) {
  const src = wsById(id);
  const clone = (n) => {
    if (!n) return null;
    if (n.t === 'split') return { t: 'split', dir: n.dir, sizes: [...n.sizes], kids: n.kids.map(clone) };
    const t = S.terms[n.id], nid = uid();
    S.terms[nid] = { ...t, id: nid };
    delete S.terms[nid].sessionId;
    return { t: 'leaf', id: nid };
  };
  const w = newWs(`${src.name} (copie)`, src.color);
  w.cwd = src.cwd;
  w.layout = clone(src.layout);
  for (const tid of leaves(w.layout)) S.terms[tid].ws = w.id;
  w.focused = leaves(w.layout)[0] || null;
  S.workspaces.splice(wsIndex(id) + 1, 0, w);
  wsEl(w);
  render(w.id, { animate: false });
  activate(w.id);
}

// ---------- Actions terminaux ----------
function addTerm(profile = 'claude', opts = {}) {
  const w = wsById(opts.wsId || S.active);
  const p = PROFILES[profile] || PROFILES.claude;
  const term = { id: uid(), ws: w.id, profile, cmd: opts.cmd ?? p.cmd, cwd: opts.cwd || '', name: opts.name || '' };
  S.terms[term.id] = term;
  const target = opts.target !== undefined ? opts.target : w.focused;
  let side = opts.side;
  if (!side) {
    const r = target && RT.get(target)?.el.getBoundingClientRect();
    side = !r || r.width >= r.height * 1.15 ? 'right' : 'bottom';
  }
  w.zoomed = null;
  insertLeaf(w, term.id, target, side);
  w.focused = term.id;
  if (w.id !== S.active) activate(w.id); else render(w.id);
  setTimeout(() => RT.get(term.id)?.xterm.focus(), 60);
  return term;
}
async function addInFolder(profile = 'claude') {
  const w = activeWs();
  const p = await api.pickFolder(w.cwd || S.settings.defaultCwd || INFO.home);
  if (p) addTerm(profile, { cwd: p });
}
async function addCustom() {
  const w = activeWs();
  const r = await modal({
    title: 'Commande personnalisée',
    text: 'Lancée dans PowerShell. Le terminal reste ouvert à la fin.',
    fields: [
      { key: 'cmd', label: 'Commande', placeholder: 'claude --model opus', mono: true },
      { key: 'cwd', label: 'Dossier', value: w.cwd || S.settings.defaultCwd || INFO.home, mono: true, browse: true },
      { key: 'name', label: 'Nom (optionnel)', placeholder: 'Ex. : Revue de code' },
    ],
    ok: 'Lancer',
  });
  if (r && r.cmd.trim()) addTerm('custom', { cmd: r.cmd.trim(), cwd: r.cwd.trim(), name: r.name.trim() });
}

function disposeTerm(id) {
  api.forget(id);
  const rt = RT.get(id);
  if (rt) { clearTimeout(rt.fitT); clearTimeout(rt.busyT); try { rt.xterm.dispose(); } catch {} rt.el.remove(); }
  RT.delete(id);
  delete S.terms[id];
}

function closeTerm(id) {
  const t = S.terms[id], rt = RT.get(id);
  if (!t || !rt || rt.closing) return;
  rt.closing = true;
  const w = wsById(t.ws);
  const finish = () => {
    const nb = ['right', 'left', 'down', 'up'].map((d) => neighbor(id, d)).find(Boolean);
    removeLeaf(w, id);
    if (w.zoomed === id) w.zoomed = null;
    if (w.focused === id) w.focused = nb || leaves(w.layout)[0] || null;
    const keep = rects(wsEl(w));
    disposeTerm(id);
    render(w.id, { animate: false });
    if (anim() && w.id === S.active) flip(wsEl(w), keep);
    if (w.focused && w.id === S.active) RT.get(w.focused)?.xterm.focus();
  };
  if (anim() && w.id === S.active) {
    rt.el.style.pointerEvents = 'none';
    rt.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 170, easing: EASE, fill: 'forwards' }).finished.then(finish);
  } else finish();
}

function setFocused(id) {
  const t = S.terms[id];
  if (!t) return;
  const w = wsById(t.ws);
  if (w.focused !== id) { w.focused = id; save(); }
  for (const lid of leaves(w.layout)) RT.get(lid)?.el.classList.toggle('focused', lid === id);
  if (RT.get(id)?.cstate === 'done') setCState(id, '');
  renderStatus();
}
function focusTerm(id) { setFocused(id); RT.get(id)?.xterm.focus(); }

function toggleZoom(id) {
  const w = wsById(S.terms[id]?.ws);
  if (!w) return;
  w.zoomed = w.zoomed === id ? null : id;
  w.focused = id;
  render(w.id);
  const b = RT.get(id)?.el.querySelector('[data-act="zoom"]');
  if (b) { b.innerHTML = w.zoomed ? I.min : I.max; b.title = w.zoomed ? 'Réduire' : 'Agrandir (Ctrl+Shift+Entrée)'; }
  RT.get(id)?.xterm.focus();
}

// Voisin géométrique le plus proche dans une direction.
function neighbor(id, dir) {
  const t = S.terms[id];
  if (!t) return null;
  const w = wsById(t.ws), a = RT.get(id)?.el.getBoundingClientRect();
  if (!a || !a.width) return null;
  let best = null, bestScore = Infinity;
  for (const o of leaves(w.layout)) {
    if (o === id) continue;
    const b = RT.get(o)?.el.getBoundingClientRect();
    if (!b) continue;
    let ok, d, ov;
    if (dir === 'left') { ok = b.right <= a.left + 8; d = a.left - b.right; ov = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); }
    if (dir === 'right') { ok = b.left >= a.right - 8; d = b.left - a.right; ov = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); }
    if (dir === 'up') { ok = b.bottom <= a.top + 8; d = a.top - b.bottom; ov = Math.min(a.right, b.right) - Math.max(a.left, b.left); }
    if (dir === 'down') { ok = b.top >= a.bottom - 8; d = b.top - a.bottom; ov = Math.min(a.right, b.right) - Math.max(a.left, b.left); }
    if (!ok || ov <= 0) continue;
    const score = d * 10 - ov;
    if (score < bestScore) { bestScore = score; best = o; }
  }
  return best;
}
function moveDir(id, dir) {
  const n = neighbor(id, dir);
  if (!n) return;
  const w = wsById(S.terms[id].ws);
  w.zoomed = null;
  swapLeaves(w, id, n);
  render(w.id);
  RT.get(id)?.xterm.focus();
}

function moveToWs(id, wsId) {
  const t = S.terms[id], from = wsById(t?.ws), to = wsById(wsId);
  if (!t || !to || from === to) return;
  removeLeaf(from, id);
  if (from.zoomed === id) from.zoomed = null;
  if (from.focused === id) from.focused = leaves(from.layout)[0] || null;
  t.ws = to.id;
  insertLeaf(to, id, null, 'right');
  to.focused = id;
  render(from.id);
  render(to.id, { animate: false });
  const tab = document.querySelector(`.tab[data-ws="${to.id}"]`);
  tab?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 380, easing: EASE });
  toast(`Envoyé vers « ${to.name} »`);
}

function renameTerm(id) {
  const rt = RT.get(id), t = S.terms[id];
  if (!rt || rt.title.querySelector('input')) return;
  const inp = h('input');
  inp.value = rt.title.textContent;
  rt.title.replaceChildren(inp);
  inp.focus(); inp.select();
  let done = false;
  const end = (ok) => {
    if (done) return; done = true;
    if (ok) t.name = inp.value.trim().slice(0, 40);
    rt.title.replaceChildren();
    updateHead(id); save();
    rt.xterm.focus();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); e.stopPropagation(); });
  inp.addEventListener('blur', () => end(true));
  inp.addEventListener('pointerdown', (e) => e.stopPropagation());
}

function paneAction(id, act, btn) {
  const t = S.terms[id];
  const same = t.profile.startsWith('claude') ? 'claude' : t.profile;
  const cmd = t.profile === 'custom' ? t.cmd : undefined;
  if (act === 'split-r') addTerm(same, { target: id, side: 'right', cwd: t.cwd, cmd });
  if (act === 'split-d') addTerm(same, { target: id, side: 'bottom', cwd: t.cwd, cmd });
  if (act === 'zoom') toggleZoom(id);
  if (act === 'close') closeTerm(id);
  if (act === 'more') {
    const others = S.workspaces.filter((w) => w.id !== t.ws);
    menu([
      { label: 'Renommer', icon: 'edit', action: () => renameTerm(id) },
      { label: t.sessionId && isClaude(t.cmd) ? 'Relancer (reprend la conversation)' : 'Relancer', icon: 'restart', action: () => restartTerm(id) },
      ...(isClaude(t.cmd) ? [{ label: 'Nouvelle conversation', icon: 'plus', action: () => { delete t.sessionId; save(); restartTerm(id); } }] : []),
      ...(t.sessionId ? [{ label: 'Copier l\'ID de session', icon: 'copy', action: () => { navigator.clipboard.writeText(t.sessionId); toast('ID de session copié'); } }] : []),
      '-',
      { label: 'Déplacer à gauche', icon: 'left', hint: 'Ctrl+Alt+←', action: () => moveDir(id, 'left') },
      { label: 'Déplacer à droite', icon: 'right', hint: 'Ctrl+Alt+→', action: () => moveDir(id, 'right') },
      { label: 'Déplacer en haut', icon: 'up', hint: 'Ctrl+Alt+↑', action: () => moveDir(id, 'up') },
      { label: 'Déplacer en bas', icon: 'down', hint: 'Ctrl+Alt+↓', action: () => moveDir(id, 'down') },
      '-',
      ...others.map((w) => ({ label: `Envoyer vers « ${w.name} »`, icon: 'send', action: () => moveToWs(id, w.id) })),
      { label: 'Nouvel espace avec ce terminal', icon: 'newws', action: () => { const w = addWs({ rename: false }); moveToWs(id, w.id); } },
      '-',
      { label: 'Fermer', icon: 'trash', danger: true, hint: 'Ctrl+Shift+W', action: () => closeTerm(id) },
    ], btn, 'right');
  }
}

// ---------- Glisser-déposer des panneaux ----------
function startPaneDrag(e, id) {
  const rt = RT.get(id);
  const sx = e.clientX, sy = e.clientY;
  let dragging = false, ghost = null, target = null, lastTab = null;
  const dz = $('#dropzone');
  const move = (ev) => {
    if (!dragging) {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      dragging = true;
      document.body.classList.add('pane-dragging');
      rt.el.classList.add('drag-src');
      ghost = h('div', 'drag-ghost', `<i></i>${esc(rt.title.textContent)}`);
      document.body.append(ghost);
    }
    ghost.style.transform = `translate(${ev.clientX + 14}px, ${ev.clientY + 12}px)`;
    target = dropTarget(ev.clientX, ev.clientY, id);
    lastTab?.classList.remove('drop-target');
    lastTab = null;
    if (!target) { dz.classList.remove('show'); return; }
    if (target.type === 'ws' || target.type === 'newws') {
      lastTab = target.el; lastTab.classList.add('drop-target');
      dz.classList.remove('show');
      return;
    }
    const r = target.rect;
    let z = { left: r.left, top: r.top, width: r.width, height: r.height };
    if (target.side === 'left') z.width = r.width / 2;
    if (target.side === 'right') { z.left = r.left + r.width / 2; z.width = r.width / 2; }
    if (target.side === 'top') z.height = r.height / 2;
    if (target.side === 'bottom') { z.top = r.top + r.height / 2; z.height = r.height / 2; }
    const pad = 4;
    Object.assign(dz.style, { left: z.left + pad + 'px', top: z.top + pad + 'px', width: z.width - pad * 2 + 'px', height: z.height - pad * 2 + 'px' });
    dz.classList.toggle('swap', target.side === 'center');
    dz.classList.add('show');
  };
  const up = () => {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    if (!dragging) return;
    document.body.classList.remove('pane-dragging');
    rt.el.classList.remove('drag-src');
    ghost?.remove();
    dz.classList.remove('show');
    lastTab?.classList.remove('drop-target');
    if (!target) return;
    const w = wsById(S.terms[id].ws);
    if (target.type === 'ws') return moveToWs(id, target.wsId);
    if (target.type === 'newws') { const nw = addWs({ rename: false }); moveToWs(id, nw.id); return; }
    w.zoomed = null;
    if (target.side === 'center') swapLeaves(w, id, target.id);
    else { removeLeaf(w, id); insertLeaf(w, id, target.id, target.side); }
    render(w.id);
    RT.get(id)?.xterm.focus();
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
}
function dropTarget(x, y, id) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const tab = el.closest('.tab');
  if (tab) return tab.dataset.ws !== S.terms[id].ws ? { type: 'ws', wsId: tab.dataset.ws, el: tab } : null;
  const add = el.closest('#add-ws');
  if (add) return { type: 'newws', el: add };
  const p = el.closest('.pane');
  if (!p || p.dataset.id === id) return null;
  const r = p.getBoundingClientRect();
  const rx = (x - r.left) / r.width, ry = (y - r.top) / r.height;
  let side = 'center';
  if (rx < 0.3 || rx > 0.7 || ry < 0.3 || ry > 0.7) {
    const d = { left: rx, right: 1 - rx, top: ry, bottom: 1 - ry };
    side = Object.keys(d).reduce((a, b) => (d[a] < d[b] ? a : b));
  }
  return { type: 'pane', id: p.dataset.id, rect: r, side };
}

// ---------- Dispositions prédéfinies ----------
function applyPreset(kind) {
  const w = activeWs();
  let ids = leaves(w.layout);
  if (!ids.length) return;
  const L = (id) => ({ t: 'leaf', id });
  const mk = (dir, items) => (items.length === 1 ? items[0] : { t: 'split', dir, kids: items, sizes: items.map(() => 1 / items.length) });
  if (kind === 'equal') equalize(w.layout);
  if (kind === 'cols') w.layout = mk('row', ids.map(L));
  if (kind === 'rows') w.layout = mk('col', ids.map(L));
  if (kind === 'grid') {
    const cols = Math.ceil(Math.sqrt(ids.length)), rows = [];
    for (let i = 0; i < ids.length; i += cols) rows.push(mk('row', ids.slice(i, i + cols).map(L)));
    w.layout = mk('col', rows);
  }
  if (kind === 'main') {
    const f = w.focused && ids.includes(w.focused) ? w.focused : ids[0];
    const rest = ids.filter((i) => i !== f);
    w.layout = rest.length ? { t: 'split', dir: 'row', kids: [L(f), mk('col', rest.map(L))], sizes: [0.6, 0.4] } : L(f);
  }
  w.zoomed = null;
  render(w.id);
}

// ---------- Menus ----------
let openMenuEl = null;
function closeMenu() {
  if (!openMenuEl) return;
  const m = openMenuEl;
  openMenuEl = null;
  m._owner?.classList?.remove('on');
  m.classList.add('out');
  setTimeout(() => m.remove(), 140);
}
function menu(items, at, align = 'left') {
  const owner = at instanceof Element ? at : null;
  if (openMenuEl && owner && openMenuEl._owner === owner) { closeMenu(); return; }
  closeMenu();
  const m = h('div', 'menu');
  m._owner = owner;
  for (const it of items) {
    if (it === '-') { m.append(h('div', 'sep')); continue; }
    if (it.title) { m.append(h('div', 'title', esc(it.title))); continue; }
    if (it.swatches) {
      const box = h('div', 'swatches');
      for (const c of it.swatches) {
        const b = h('button', 'sw' + (c === it.value ? ' on' : ''));
        b.style.setProperty('--c', c);
        b.onclick = () => { it.pick(c); closeMenu(); };
        box.append(b);
      }
      m.append(box);
      continue;
    }
    const b = h('button', 'mi' + (it.danger ? ' danger' : ''),
      `${it.icon ? I[it.icon] : '<svg viewBox="0 0 16 16"></svg>'}<span class="lbl">${esc(it.label)}</span>${it.hint ? `<span class="hint">${esc(it.hint)}</span>` : ''}`);
    b.onclick = () => { closeMenu(); it.action(); };
    m.append(b);
  }
  $('#layer').append(m);
  const mw = m.offsetWidth, mh = m.offsetHeight;
  let x, y;
  if (owner) {
    owner.classList.add('on');
    const r = owner.getBoundingClientRect();
    x = align === 'right' ? r.right - mw : r.left;
    y = r.bottom + 6;
    if (y + mh > innerHeight - 8) y = r.top - mh - 6;
  } else { x = at.x; y = at.y; }
  x = Math.max(8, Math.min(x, innerWidth - mw - 8));
  y = Math.max(8, Math.min(y, innerHeight - mh - 8));
  m.style.left = x + 'px';
  m.style.top = y + 'px';
  m.style.transformOrigin = align === 'right' ? 'top right' : 'top left';
  openMenuEl = m;
}
document.addEventListener('pointerdown', (e) => {
  if (!openMenuEl || openMenuEl.contains(e.target)) return;
  if (openMenuEl._owner && openMenuEl._owner.contains(e.target)) return;
  closeMenu();
}, true);
window.addEventListener('blur', closeMenu);

// ---------- Modale ----------
function modal({ title, text = '', fields = [], ok = 'OK', danger = false }) {
  return new Promise((resolve) => {
    const back = h('div', 'backdrop');
    const m = h('div', 'modal');
    m.innerHTML = `<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}`;
    const inputs = {};
    for (const f of fields) {
      m.append(h('label', 'lab', esc(f.label)));
      const row = h('div', 'field-row');
      const inp = h('input', 'field' + (f.mono ? ' mono' : ''));
      inp.value = f.value || '';
      inp.placeholder = f.placeholder || '';
      inp.spellcheck = false;
      row.append(inp);
      if (f.browse) {
        const b = h('button', 'btn', I.folder);
        b.title = 'Parcourir';
        b.onclick = async () => { const p = await api.pickFolder(inp.value); if (p) inp.value = p; };
        row.append(b);
      }
      inputs[f.key] = inp;
      m.append(row);
    }
    const row = h('div', 'row');
    const cancel = h('button', 'btn ghost', 'Annuler');
    const okb = h('button', 'btn ' + (danger ? 'danger' : 'primary'), esc(ok));
    row.append(cancel, okb);
    m.append(row);
    back.append(m);
    $('#layer').append(back);
    const close = (v) => {
      back.classList.add('out');
      setTimeout(() => back.remove(), 160);
      resolve(v);
      setTimeout(() => RT.get(activeWs().focused)?.xterm.focus(), 20);
    };
    const values = () => Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value]));
    cancel.onclick = () => close(null);
    okb.onclick = () => close(fields.length ? values() : true);
    back.addEventListener('pointerdown', (e) => { if (e.target === back) close(null); });
    m.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); okb.click(); }
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
      e.stopPropagation();
    });
    setTimeout(() => (Object.values(inputs)[0] || okb).focus(), 30);
  });
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = h('div', 'toast', esc(msg));
  $('#layer').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, 1800);
}

// ---------- Réglages ----------
const FONTS = ['JetBrainsMono Nerd Font', 'Cascadia Code', 'Cascadia Mono', 'Consolas', 'JetBrains Mono', 'Fira Code', 'Lucida Console'];
let drawerEl = null;
function closeSettings() {
  if (!drawerEl) return;
  const d = drawerEl;
  drawerEl = null;
  d.classList.add('out');
  $('#settings-btn').classList.remove('on');
  setTimeout(() => d.remove(), 230);
  RT.get(activeWs().focused)?.xterm.focus();
}
function openSettings() {
  if (drawerEl) return closeSettings();
  closeMenu();
  const back = h('div', 'drawer-back');
  const d = h('div', 'drawer');
  back.append(d);
  back.addEventListener('pointerdown', (e) => { if (e.target === back) closeSettings(); });
  $('#layer').append(back);
  $('#settings-btn').classList.add('on');
  drawerEl = back;
  const set = (k, v) => { S.settings[k] = v; save(); };

  const draw = () => {
    const st = S.settings;
    const themeCards = Object.entries(THEMES).map(([k, t]) => {
      const c = t.term, acc = st.accent || t.ui.accent;
      return `<button class="theme-card${st.theme === k ? ' on' : ''}" data-theme="${k}">
        <div class="theme-prev" style="background:${c.background};color:${c.foreground}">
          <div><span style="color:${c.blue}">~/projet</span> <span style="color:${acc}">&gt;</span> claude</div>
          <div><span style="color:${c.green}">+12</span> <span style="color:${c.red}">-3</span> <span style="color:${c.brightBlack}">src/app.js</span></div>
          <div><span style="color:${c.yellow}">?</span> <span class="cur" style="background:${acc}"></span></div>
        </div>
        <div class="theme-name" style="background:${t.ui.head};color:${t.ui.text}"><i style="background:${t.ui.accent}"></i>${esc(t.name)}</div>
      </button>`;
    }).join('');
    d.innerHTML = `
      <div class="drawer-head"><h2>Réglages</h2><button class="icon-btn" data-close>${I.close}</button></div>
      <div class="sec"><h4>Thème</h4><div class="themes">${themeCards}</div></div>
      <div class="sec"><h4>Couleur d'accent</h4>
        <div class="swatches" style="padding:0">
          <button class="sw${!st.accent ? ' on' : ''}" data-accent="" title="Accent du thème" style="--c:${theme().ui.accent};background:conic-gradient(${theme().ui.accent} 0 50%, ${theme().ui.panel} 0)"></button>
          ${ACCENTS.map((c) => `<button class="sw${st.accent === c ? ' on' : ''}" data-accent="${c}" style="--c:${c}"></button>`).join('')}
        </div>
      </div>
      <div class="sec"><h4>Terminal</h4>
        <div class="opt"><div class="ol">Taille du texte</div><input type="range" min="10" max="20" step="1" value="${st.fontSize}" data-k="fontSize"><span class="val">${st.fontSize}</span></div>
        <div class="opt"><div class="ol">Interligne</div><input type="range" min="1" max="1.6" step="0.05" value="${st.lineHeight}" data-k="lineHeight"><span class="val">${st.lineHeight}</span></div>
        <div class="opt"><div class="ol">Police</div><select class="field" data-k="fontFamily">${FONTS.map((f) => `<option${f === st.fontFamily ? ' selected' : ''}>${f}</option>`).join('')}</select></div>
        <div class="opt"><div class="ol">Curseur clignotant</div><button class="toggle${st.cursorBlink ? ' on' : ''}" data-t="cursorBlink"></button></div>
        <div class="opt"><div class="ol">Charger le profil PowerShell<small>Pour les nouveaux terminaux. Désactivé = démarrage plus rapide.</small></div><button class="toggle${st.loadProfile ? ' on' : ''}" data-t="loadProfile"></button></div>
      </div>
      <div class="sec"><h4>Claude</h4>
        <div class="opt"><div class="ol">Suivi des sessions<small>Affiche « Travaille », « Attend ta validation », « Terminé ». Nouveaux terminaux.</small></div><button class="toggle${st.claudeHooks ? ' on' : ''}" data-t="claudeHooks"></button></div>
        <div class="opt"><div class="ol">Reprendre les conversations<small>Au redémarrage, chaque panneau rouvre sa conversation.</small></div><button class="toggle${st.resumeSessions ? ' on' : ''}" data-t="resumeSessions"></button></div>
        <div class="opt"><div class="ol">Notifications Windows<small>Quand un Claude a fini ou attend ta validation, hors de vue.</small></div><button class="toggle${st.notifications ? ' on' : ''}" data-t="notifications"></button></div>
      </div>
      <div class="sec"><h4>Interface</h4>
        <div class="opt"><div class="ol">Animations<small>Transitions des panneaux et des espaces</small></div><button class="toggle${st.animations ? ' on' : ''}" data-t="animations"></button></div>
        <div class="opt"><div class="ol">Marge du terminal</div><input type="range" min="2" max="24" step="1" value="${st.pad}" data-k="pad"><span class="val">${st.pad}</span></div>
        <div class="opt"><div class="ol">Espacement</div><input type="range" min="2" max="14" step="1" value="${st.gap}" data-k="gap"><span class="val">${st.gap}</span></div>
      </div>
      <div class="sec"><h4>Dossier par défaut</h4>
        <div class="field-row"><input class="field mono" data-k="defaultCwd" placeholder="${esc(INFO.home)}" value="${esc(st.defaultCwd)}" spellcheck="false"><button class="btn" data-browse>${I.folder}</button></div>
      </div>
      <div class="sec"><h4>Mises à jour</h4>
        <div class="opt"><div class="ol">Claude Deck ${esc(INFO.version)}<small id="upd-status">${esc(updText())}</small></div><button class="btn" data-upd>${UPD.state === 'ready' ? 'Redémarrer' : UPD.state === 'portable' ? 'Télécharger' : 'Rechercher'}</button></div>
      </div>
      <div class="sec"><h4>Raccourcis</h4><div class="keys">
        <span>Nouveau terminal Claude</span><kbd>Ctrl+Shift+T</kbd>
        <span>Reprendre une conversation</span><kbd>Ctrl+Shift+R</kbd>
        <span>Nouveau PowerShell</span><kbd>Ctrl+Shift+E</kbd>
        <span>Fermer le panneau</span><kbd>Ctrl+Shift+W</kbd>
        <span>Agrandir / réduire</span><kbd>Ctrl+Shift+Entrée</kbd>
        <span>Changer de panneau</span><kbd>Alt+Flèches</kbd>
        <span>Déplacer le panneau</span><kbd>Ctrl+Alt+Flèches</kbd>
        <span>Nouvel espace</span><kbd>Ctrl+Shift+N</kbd>
        <span>Espace suivant / précédent</span><kbd>Ctrl+Tab</kbd>
        <span>Aller à l'espace n</span><kbd>Ctrl+1…9</kbd>
        <span>Copier / coller</span><kbd>Ctrl+C / Ctrl+V</kbd>
        <span>Taille du texte</span><kbd>Ctrl+= / Ctrl+-</kbd>
        <span>Réglages</span><kbd>Ctrl+,</kbd>
      </div></div>`;
  };
  draw();
  d.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) return closeSettings();
    if (b.dataset.theme) { set('theme', b.dataset.theme); applyTheme(); draw(); }
    if (b.dataset.accent !== undefined) { set('accent', b.dataset.accent || null); applyTheme(); draw(); }
    if (b.dataset.t) {
      const k = b.dataset.t;
      set(k, !S.settings[k]);
      b.classList.toggle('on', S.settings[k]);
      if (k === 'cursorBlink') applyTermOptions(); else if (k === 'animations') applyTheme();
    }
    if (b.hasAttribute('data-upd')) {
      if (UPD.state === 'ready' || UPD.state === 'portable') updateAction(); else api.update.check();
    }
    if (b.hasAttribute('data-browse')) {
      const p = await api.pickFolder(S.settings.defaultCwd || INFO.home);
      if (p) { set('defaultCwd', p); draw(); }
    }
  });
  d.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    if (k === 'fontSize' || k === 'gap' || k === 'pad' || k === 'lineHeight') {
      set(k, +e.target.value);
      e.target.nextElementSibling.textContent = e.target.value;
      if (k === 'gap' || k === 'pad') { applyTheme(); applyTermOptions(); } else applyTermOptions();
    } else if (k === 'fontFamily') { set(k, e.target.value); applyTermOptions(); }
    else if (k === 'defaultCwd') set(k, e.target.value.trim());
  });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSettings(); e.stopPropagation(); });
}

// ---------- Mises à jour ----------
let UPD = { state: 'idle' };
function updText() {
  switch (UPD.state) {
    case 'checking': return 'Recherche en cours…';
    case 'latest': return 'Tu as la dernière version.';
    case 'downloading': return `Téléchargement de la ${UPD.version}… ${UPD.percent || 0} %`;
    case 'ready': return `Version ${UPD.version} prête à installer.`;
    case 'portable': return `Version ${UPD.version} disponible (version portable : à télécharger).`;
    case 'error': return `Échec de la vérification : ${UPD.message || 'erreur inconnue'}`;
    case 'dev': return 'Mode développement : pas de mise à jour.';
    default: return 'Vérification automatique au démarrage et toutes les 6 h.';
  }
}
function renderUpdate() {
  const el = $('#st-update');
  let html = '';
  if (UPD.state === 'downloading') html = esc(updText());
  if (UPD.state === 'ready') html = `<button class="link" data-u>Version ${esc(UPD.version)} prête · Redémarrer</button>`;
  if (UPD.state === 'portable') html = `<button class="link" data-u>Version ${esc(UPD.version)} disponible · Télécharger</button>`;
  el.innerHTML = html;
  el.hidden = !html;
  const s = document.getElementById('upd-status');
  if (s) s.textContent = updText();
  const b = document.querySelector('[data-upd]');
  if (b) b.textContent = UPD.state === 'ready' ? 'Redémarrer' : UPD.state === 'portable' ? 'Télécharger' : 'Rechercher';
}
async function updateAction() {
  if (UPD.state === 'portable') return api.openUrl(UPD.url || 'https://github.com/kyniops/claude-deck/releases/latest');
  if (UPD.state !== 'ready') return;
  const live = [...RT.values()].filter((r) => r.alive).length;
  if (live) {
    const ok = await modal({
      title: `Installer la version ${UPD.version} ?`,
      text: `${live} ${live > 1 ? 'terminaux seront fermés' : 'terminal sera fermé'}. Les conversations Claude reprendront au redémarrage.`,
      ok: 'Redémarrer',
    });
    if (!ok) return;
  }
  clearTimeout(saveT);
  localStorage.setItem(STORE, JSON.stringify(S));
  api.update.install();
}
$('#st-update').addEventListener('click', (e) => { if (e.target.closest('[data-u]')) updateAction(); });

// ---------- Barre d'état ----------
function renderStatus() {
  const w = activeWs();
  if (!w) return;
  const n = leaves(w.layout).length;
  $('#st-ws').innerHTML = `<i style="--c:${w.color}"></i>${esc(w.name)}`;
  $('#st-count').textContent = `${n} ${n > 1 ? 'terminaux' : 'terminal'}` + (w.cwd ? ` · ${w.cwd}` : '');
  $('#st-hint').textContent = n > 1 ? 'Glisse un en-tête pour réorganiser · sur un onglet pour l\'envoyer' : `${INFO.shell}`;
}

// ---------- Clavier ----------
const ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
window.addEventListener('keydown', (e) => {
  const k = e.key, ctrl = e.ctrlKey, sh = e.shiftKey, alt = e.altKey;
  const inXterm = e.target.classList?.contains('xterm-helper-textarea');
  const w = activeWs(), f = w?.focused;
  let act = null;
  if (k === 'Escape' && openMenuEl) act = closeMenu;
  else if (ctrl && sh && !alt) {
    const u = k.toUpperCase();
    if (u === 'T') act = () => addTerm('claude');
    else if (u === 'E') act = () => addTerm('shell');
    else if (u === 'R') act = () => addTerm('claude-r');
    else if (u === 'W') act = () => f && closeTerm(f);
    else if (u === 'N') act = () => addWs();
    else if (k === 'Enter') act = () => f && toggleZoom(f);
    else if (u === 'C' && inXterm) act = () => f && copySel(RT.get(f));
    else if (u === 'V' && inXterm) act = () => f && pasteInto(RT.get(f));
    else if (k === 'Tab') act = () => cycleWs(-1);
  } else if (ctrl && !sh && !alt) {
    if (k === 'Tab') act = () => cycleWs(1);
    else if (/^[1-9]$/.test(k)) act = () => S.workspaces[+k - 1] && activate(S.workspaces[+k - 1].id);
    else if (k === ',') act = openSettings;
    else if (k === '=' || k === '+') act = () => fontStep(1);
    else if (k === '-') act = () => fontStep(-1);
    else if (k === '0') act = () => { S.settings.fontSize = 15; applyTermOptions(); save(); };
    else if (inXterm && k.toLowerCase() === 'v') act = () => f && pasteInto(RT.get(f));
    else if (inXterm && k.toLowerCase() === 'c' && f && RT.get(f)?.xterm.hasSelection()) act = () => copySel(RT.get(f));
  } else if (alt && !sh && ARROWS[k] && f) {
    act = ctrl ? () => moveDir(f, ARROWS[k]) : () => { const n = neighbor(f, ARROWS[k]); if (n) focusTerm(n); };
  }
  if (act) { e.preventDefault(); e.stopPropagation(); act(); }
}, true);

function cycleWs(d) {
  const i = wsIndex(S.active), n = S.workspaces.length;
  activate(S.workspaces[(i + d + n) % n].id);
}
function fontStep(d) {
  S.settings.fontSize = Math.max(9, Math.min(24, S.settings.fontSize + d));
  applyTermOptions(); save();
  toast(`Taille du texte : ${S.settings.fontSize}`);
}

// ---------- Barre du haut ----------
$('#add-ws').addEventListener('click', () => addWs());
$('#add-term').addEventListener('click', () => addTerm('claude'));
$('#add-term-menu').addEventListener('click', (e) => {
  menu([
    { title: 'Nouveau terminal' },
    { label: 'Claude', icon: 'spark', hint: 'Ctrl+Shift+T', action: () => addTerm('claude') },
    { label: 'Claude · reprendre une conversation', icon: 'restart', hint: 'Ctrl+Shift+R', action: () => addTerm('claude-r') },
    { label: 'Claude · dernière conversation', icon: 'spark', action: () => addTerm('claude-c') },
    { label: 'PowerShell', icon: 'shell', hint: 'Ctrl+Shift+E', action: () => addTerm('shell') },
    '-',
    { label: 'Claude dans un dossier…', icon: 'folder', action: () => addInFolder() },
    { label: 'Commande personnalisée…', icon: 'cmd', action: addCustom },
  ], e.currentTarget.parentElement, 'right');
});
$('#layout-btn').addEventListener('click', (e) => {
  menu([
    { title: 'Disposition' },
    { label: 'Colonnes', icon: 'cols', action: () => applyPreset('cols') },
    { label: 'Lignes', icon: 'rows', action: () => applyPreset('rows') },
    { label: 'Grille', icon: 'grid', action: () => applyPreset('grid') },
    { label: 'Principal + pile', icon: 'main', action: () => applyPreset('main') },
    '-',
    { label: 'Égaliser les tailles', icon: 'equal', action: () => applyPreset('equal') },
  ], e.currentTarget, 'right');
});
$('#settings-btn').addEventListener('click', openSettings);
window.addEventListener('resize', () => requestAnimationFrame(moveIndicator));

// ---------- Démarrage ----------
(async () => {
  try { INFO = await api.info(); } catch {}
  api.update.onState((s) => { UPD = s; renderUpdate(); });
  api.update.get().then((s) => { UPD = s; renderUpdate(); }).catch(() => {});
  sanitize();
  applyTheme();
  for (const w of S.workspaces) wsEl(w);
  wsEl(activeWs()).classList.remove('hidden');
  for (const w of S.workspaces) render(w.id, { animate: false });
  const f = activeWs().focused;
  if (f) setTimeout(() => RT.get(f)?.xterm.focus(), 100);
})();
