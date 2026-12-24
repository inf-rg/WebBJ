/* Java-Werkbank – Oberfläche */
(function () {
'use strict';
const { Runtime, Env, JObject, JArray, typeStr, quickInfo, T } = window.JavaRT;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STORE = 'javawerkbank.project.v1';
const BOX_W = 156, BOX_H = 70;

// ------------------------------------------------------------ Zustand
const outBuf = [];
const gfx = window.WBGfx.create({
  echo: (s) => outBuf.push({ s, err: false }),
  note: (s) => outBuf.push({ s, err: false }),
  lastLine: () => { const t = outBuf.filter(o => !o.err).map(o => o.s).join(''); return t.slice(t.lastIndexOf('\n') + 1).trim(); },
  dialog: (o) => programDialog(o),
});
// Während ein Programm läuft, wird die Ausgabe zwischen den Zeitscheiben angezeigt
let liveOut = null;
const rt = new Runtime({ out: (s, err) => outBuf.push({ s, err }), gfx, onSlice: () => { if (liveOut) liveOut(); else flushOutput(); },
  assets: (name) => findAsset(name),
  readLine: () => termAsk(false),
  readKey: () => termAsk(true),
  onStop: () => { if (termWait) termDone(null); debugEnded(); },
  // Debugger: Programm steht vor einer Zeile (Haltepunkt, Schritt oder „Anhalten“)
  onDebugPause: (st) => debugPaused(st),
  // Maus-/Tastaturereignis, während kein Programm läuft: als eigener Lauf
  runEvent: (makeGen, label) => {
    setRunning(true);
    rt.runAsync(makeGen).then((r) => { setRunning(false); flushOutput(); eventResult(r, label); });
  },
  // Ereignis, das zwischen zwei Zeitscheiben eines laufenden Programms ausgeführt wurde
  onEvent: (r, label) => { flushOutput(); eventResult(r, label); },
});
const S = {
  project: null,        // { name, classes: [{ id, name, code, x, y }] }
  status: {},           // id -> { dirty, error: {line, message} }
  info: {},             // id -> quickInfo
  compiledOnce: false,
  bench: [],            // { name, value }
  benchEnv: new Env(null),
  padEnv: null,
  editing: null,
  selected: null,
  curPkg: '',           // angezeigtes Paket ('' = Standardpaket / oberste Ebene)
};
S.padEnv = new Env(S.benchEnv);
let uid = 1; const newId = () => 'c' + Date.now().toString(36) + (uid++);

const LIB = 'javawerkbank.library.v1';
// ---- Entstehungsverlauf (Stufe G, verlauf.js): zeichnet Änderungen auf, wenn das Projekt es verlangt
const safeStore = { getItem: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, setItem: (k, v) => localStorage.setItem(k, v), removeItem: (k) => { try { localStorage.removeItem(k); } catch (e) { } } };
const REC = WBVerlauf.createRecorder({ storage: safeStore,
  classes: () => S.project.classes.map(c => ({ id: c.id, name: c.name, pkg: c.pkg || '', code: c.id === S.editing && edText ? edText.value : c.code })),
  onWarn: (m) => toast(m, true) });
// ---- Schutz der Projektdatei mit dem Schlüssel des Schulservers (41.6, schutz.js): nur solange ein Kurs-Code gilt
const SCHUTZ = window.WBSchutz ? WBSchutz.create({ storage: safeStore }) : null;
function schutzAktiv() { return !!(SCHUTZ && (courseKey() || (REC.active() && S.project.rec && S.project.rec.k))); }
function projectData() { return { id: S.project.id, name: S.project.name, savedAt: Date.now(), classes: S.project.classes.map(c => ({ id: c.id, name: c.name, pkg: c.pkg || '', code: c.code, x: c.x, y: c.y, ...(c.bp && c.bp.length ? { bp: [...c.bp] } : {}) })), pkgs: { ...(S.project.pkgs || {}) }, files: (S.project.files || []).map(f => ({ ...f })), notes: (S.project.notes || []).map(n => ({ ...n })), readme: S.project.readme || '', readmePos: S.project.readmePos ? { ...S.project.readmePos } : null, ...(S.project.src ? { src: S.project.src } : {}), ...(S.project.rec ? { rec: { ...S.project.rec } } : {}) }; }
function readLib() { try { const l = JSON.parse(localStorage.getItem(LIB) || 'null'); if (l && l.projects) return l; } catch (e) { } return { projects: {} }; }
function writeLib(l) { try { localStorage.setItem(LIB, JSON.stringify(l)); return true; } catch (e) { return false; } }
let quotaWarned = false;
function save() {
  const d = projectData();
  try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) { }
  const l = readLib(); l.projects[d.id] = d; l.current = d.id;
  const ok = writeLib(l);
  if (!ok && !quotaWarned) { quotaWarned = true; toast('Der Browser-Speicher ist voll – das Projekt konnte nicht gespeichert werden. Lösche große Bilder/Klänge oder alte Projekte und sichere als ZIP.', true); }
  if (ok) quotaWarned = false;
  REC.sync();
  return ok;
}
function loadSaved() {
  try { const p = JSON.parse(localStorage.getItem(STORE) || 'null'); if (p && Array.isArray(p.classes)) return p; } catch (e) { }
  return null;
}

// ------------------------------------------------------------ Hilfen
function toast(msg, isErr) {
  const t = document.createElement('div'); t.className = 'toast' + (isErr ? ' err' : ''); t.textContent = msg; t.setAttribute('role', 'status');
  document.body.appendChild(t); setTimeout(() => t.remove(), isErr ? 4200 : 2400);
}
// Hinweis mit Knopf (bleibt länger stehen)
function toastAction(msg, label, action, ms = 9000) {
  const t = document.createElement('div'); t.className = 'toast sticky'; t.setAttribute('role', 'status');
  const sp = document.createElement('span'); sp.textContent = msg; t.appendChild(sp);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tact'; b.textContent = label;
  b.addEventListener('click', () => { t.remove(); action(); }); t.appendChild(b);
  const x = document.createElement('button'); x.type = 'button'; x.className = 'tact'; x.textContent = '✕'; x.setAttribute('aria-label', 'Hinweis schließen');
  x.addEventListener('click', () => t.remove()); t.appendChild(x);
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
function cleanDoc(doc) {
  if (!doc) return '';
  return doc.replace(/^\/\*\*|\*\/$/g, '').split('\n').map(l => l.replace(/^\s*\*\s?/, '')).join('\n').trim()
    .replace(/@param\s+(\w+)/g, '• $1:').replace(/@return/g, '↩ Rückgabe:');
}
function classById(id) { return S.project.classes.find(c => c.id === id); }
function classByName(n) { return S.project.classes.find(c => c.name === n); }

// ------------------------------------------------------------ Konsole
const consoleEl = $('console');
function writeConsole(text, cls) {
  const span = document.createElement('span'); if (cls) span.className = cls; span.textContent = text;
  consoleEl.appendChild(span);
  while (consoleEl.childNodes.length > 4000) consoleEl.removeChild(consoleEl.firstChild);
  consoleEl.scrollTop = consoleEl.scrollHeight;
}
function flushOutput() {
  if (!outBuf.length) return false;
  let text = '', err = null;
  const parts = [];
  for (const o of outBuf) { if (err !== null && o.err !== err) { parts.push({ s: text, err }); text = ''; } err = o.err; text += o.s; }
  parts.push({ s: text, err });
  outBuf.length = 0;
  for (const p of parts) writeConsole(p.s, p.err ? 'err' : null);
  showTab('console');
  return true;
}
// Terminal: angedockt (unten im Reiter) oder wie in BlueJ als eigenes, verschiebbares Fenster,
// das bei einer Ausgabe oder Eingabe von selbst erscheint.
function termFloating() { return !!SET.termWindow && !isTouch(); }   // im Touch-Modus immer unten angedockt
function showTab(which, opts = {}) {
  const isPad = which === 'pad';
  if (!isPad && termFloating()) { showTermWindow(); if (!opts.tab) return; }
  $('tabConsole').setAttribute('aria-selected', String(!isPad)); $('tabPad').setAttribute('aria-selected', String(isPad));
  $('termDock').hidden = isPad; $('pad').hidden = !isPad;
  $('btnTermOpts').hidden = isPad;
  $('btnClearConsole').hidden = !isPad && termFloating();
  if (isPad) $('padInput').focus({ preventScroll: true });
}
let termPlaced = false;
function showTermWindow() {
  const w = $('termWin');
  if (!w.hidden) return;
  w.hidden = false;
  if (!termPlaced) {
    termPlaced = true;
    const r = w.getBoundingClientRect();
    // unten links über dem Diagramm, damit Objektleiste und Grafikfenster frei bleiben
    const d = $('diagram').getBoundingClientRect();
    w.style.left = Math.max(12, Math.min(d.left + 16, window.innerWidth - r.width - 12)) + 'px';
    w.style.top = Math.max(12, Math.min(d.bottom - r.height - 16, window.innerHeight - r.height - 12)) + 'px';
  }
  consoleEl.scrollTop = consoleEl.scrollHeight;
}
function placeTerminal() {
  const floating = termFloating();
  if (floating) { $('termSlot').appendChild($('term')); $('termAway').hidden = false; }
  else { $('termDock').insertBefore($('term'), $('termAway')); $('termAway').hidden = true; $('termWin').hidden = true; }
  $('btnClearConsole').hidden = floating && !$('termDock').hidden;
}
function setTermWindow(on) {
  SET.termWindow = !!on; applySettings(true); placeTerminal();
  if (on) { showTermWindow(); showTab('pad'); } else showTab('console');
}
function termMenu(x, y) {
  showMenu(x, y, [
    { header: 'Terminal' },
    { label: 'Als eigenes Fenster', plain: true, check: termFloating(), action: () => setTermWindow(!termFloating()) },
    { label: 'Bei jedem Methodenaufruf leeren', plain: true, check: !!SET.termClear, action: () => { SET.termClear = !SET.termClear; applySettings(true); } },
    { label: 'Methodenaufrufe protokollieren', plain: true, check: !!SET.termLog, action: () => { SET.termLog = !SET.termLog; applySettings(true); } },
    { sep: true },
    { label: 'Leeren', plain: true, action: () => { consoleEl.innerHTML = ''; } },
    { label: 'Alles kopieren', plain: true, action: () => { navigator.clipboard.writeText(consoleEl.innerText).then(() => toast('Terminal-Inhalt kopiert.'), () => toast('Kopieren hat nicht geklappt – markiere den Text und drücke Strg+C.', true)); } },
    { label: 'Als Textdatei speichern', plain: true, action: saveTerminal },
  ]);
}
function saveTerminal() {
  const blob = new Blob([consoleEl.innerText.replace(/\r?\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = safeFileName(S.project.name) + '-Terminal.txt';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// Eingabe für Scanner/Console im Terminal (statt Eingabedialog)
let termWait = null;   // { resolve, key }
function termAsk(key) {
  if (termWait) termWait.resolve(null);
  return new Promise((resolve) => {
    if (liveOut) liveOut(); else flushOutput();
    termWait = { resolve, key };
    const f = $('termForm'), inp = $('termInput');
    $('termLabel').textContent = key ? 'Taste drücken' : 'Eingabe';
    inp.placeholder = key ? 'eine Taste drücken …' : 'Text eingeben und Enter drücken';
    inp.value = ''; f.hidden = false;
    if (termFloating()) showTermWindow(); else showTab('console');
    consoleEl.scrollTop = consoleEl.scrollHeight;
    setTimeout(() => inp.focus({ preventScroll: true }), 0);
  });
}
function termDone(value) {
  const w = termWait; termWait = null; $('termForm').hidden = true;
  if (w) w.resolve(value);
}
$('termForm').addEventListener('submit', (ev) => {
  ev.preventDefault(); if (!termWait || termWait.key) return;
  const v = $('termInput').value; writeConsole(v + '\n', 'in'); termDone(v);
});
$('termInput').addEventListener('keydown', (ev) => {
  if (!termWait || !termWait.key) return;
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(ev.key)) return;
  ev.preventDefault();
  const c = ev.key.length === 1 ? ev.key.charCodeAt(0) : ev.key === 'Enter' ? 10 : ev.key === 'Backspace' ? 8 : ev.key === 'Tab' ? 9 : ev.key === 'Escape' ? 27 : 65535;
  termDone(c);
});
{ // Terminalfenster verschieben
  const el = $('termWin'), h = $('termHead');
  let sx = 0, sy = 0, ox = 0, oy = 0, on = false;
  h.addEventListener('pointerdown', (ev) => { if (ev.target.closest('button')) return; on = true; sx = ev.clientX; sy = ev.clientY; ox = el.offsetLeft; oy = el.offsetTop; h.setPointerCapture(ev.pointerId); ev.preventDefault(); });
  h.addEventListener('pointermove', (ev) => { if (!on) return; el.style.left = Math.min(window.innerWidth - 60, Math.max(-el.offsetWidth + 80, ox + ev.clientX - sx)) + 'px'; el.style.top = Math.min(window.innerHeight - 40, Math.max(0, oy + ev.clientY - sy)) + 'px'; });
  const end = () => { on = false; }; h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
  $('termWinClose').addEventListener('click', () => { el.hidden = true; });
  $('termWinOpts').addEventListener('click', (ev) => { const r = ev.currentTarget.getBoundingClientRect(); termMenu(r.left - 180, r.bottom + 4); });
  $('btnTermOpts').addEventListener('click', (ev) => { const r = ev.currentTarget.getBoundingClientRect(); termMenu(r.left, r.bottom + 4); });
  $('btnTermShow').addEventListener('click', showTermWindow);
  $('btnTermDock').addEventListener('click', () => setTermWindow(false));
}

// ------------------------------------------------------------ Diagramm
function refreshInfo(c) { S.info[c.id] = quickInfo(c.code); const n = S.info[c.id].name; if (n && n !== c.name) c.name = n; }
// Pakete: Klassen liegen in c.pkg ('' = Standardpaket); S.project.pkgs merkt sich (auch leere) Pakete mit Position
const parentPkg = (p) => p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '';
const simplePkg = (p) => p.slice(p.lastIndexOf('.') + 1);
function allPackages() {
  const set = new Set(Object.keys(S.project.pkgs || {}).filter(k => k[0] !== '$'));
  for (const c of S.project.classes) if (c.pkg) set.add(c.pkg);
  for (const p of [...set]) for (let q = parentPkg(p); q; q = parentPkg(q)) set.add(q);
  return [...set].sort();
}
function visibleClasses() { return S.project.classes.filter(c => (c.pkg || '') === S.curPkg); }
function pkgPos(p) {
  const pk = S.project.pkgs || (S.project.pkgs = {});
  if (!pk[p] || pk[p].x === undefined) { const f = freeSpot(); pk[p] = { x: f.x, y: f.y }; }
  return pk[p];
}
function showPackage(p) { syncEditor(); S.curPkg = p; S.selected = null; renderDiagram(); }
function renderPkgBar() {
  const bar = $('pkgBar'); const pk = allPackages();
  bar.hidden = !pk.length && !S.curPkg; bar.innerHTML = '';
  if (bar.hidden) return;
  const parts = S.curPkg ? S.curPkg.split('.') : [];
  const crumb = (label, target, cur) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'crumb' + (cur ? ' cur' : ''); b.textContent = label; if (!cur) b.addEventListener('click', () => showPackage(target)); else b.setAttribute('aria-current', 'page'); bar.appendChild(b); };
  crumb(S.project.name || 'Projekt', '', !parts.length);
  parts.forEach((x, i) => { const sep = document.createElement('span'); sep.className = 'sep'; sep.textContent = '›'; bar.appendChild(sep); crumb(x, parts.slice(0, i + 1).join('.'), i === parts.length - 1); });
}
function renderDiagram() {
  const boxes = $('boxes'); boxes.innerHTML = '';
  let maxX = 600, maxY = 400;
  if (!allPackages().includes(S.curPkg)) S.curPkg = '';
  renderPkgBar();
  if (S.curPkg) {
    const up = S.project.pkgs.$up || (S.project.pkgs.$up = { x: 8, y: 8 });
    const el = pkgBox('<zurück>', up, () => showPackage(parentPkg(S.curPkg)), true);
    boxes.appendChild(el);
  }
  for (const p of allPackages().filter(q => q && parentPkg(q) === S.curPkg)) {
    const pos = pkgPos(p);
    boxes.appendChild(pkgBox(simplePkg(p), pos, () => showPackage(p), false, p));
    maxX = Math.max(maxX, pos.x + BOX_W + 80); maxY = Math.max(maxY, pos.y + BOX_H + 80);
  }
  for (const c of visibleClasses()) {
    const info = S.info[c.id] || {}; const st = S.status[c.id] || {};
    const el = document.createElement('div');
    el.className = 'cbox' + (st.dirty ? ' dirty' : '') + (st.error ? ' has-error' : '') + (info.abstract ? ' abstract' : '') + (info.test ? ' test' : '') + (S.selected === c.id ? ' selected' : '');
    el.style.left = c.x + 'px'; el.style.top = c.y + 'px'; el.dataset.id = c.id;
    el.tabIndex = 0; el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `${info.test ? 'Testklasse' : 'Klasse'} ${c.name}${st.dirty ? ', nicht übersetzt' : ''}${st.error ? ', enthält Fehler' : ''}`);
    const stereo = info.kind === 'interface' ? '«interface»' : info.kind === 'enum' ? '«enum»' : info.record ? '«record»' : info.abstract ? '«abstract»' : info.test ? '«unit test»' : '';
    if (st.dirty) el.title = 'Noch nicht übersetzt' + (st.error ? ' (enthält Fehler)' : '');
    el.innerHTML = `<div class="chead">${stereo}</div><div class="cname">${esc(c.name)}</div>${st.error ? '<span class="badge">Fehler</span>' : ''}`;
    attachBoxEvents(el, c);
    boxes.appendChild(el);
    maxX = Math.max(maxX, c.x + BOX_W + 80); maxY = Math.max(maxY, c.y + BOX_H + 80);
  }
  $('btnTests').hidden = !testClasses().length;
  if (!S.project.classes.length && !allPackages().length) boxes.innerHTML = '<p class="hint-empty" style="top:56px">Noch keine Klassen. Lege mit „+ Neue Klasse“ die erste an.</p>';
  else if (S.curPkg && !boxes.querySelector('.cbox, .pbox:not(.up)')) { const h = document.createElement('p'); h.className = 'hint-empty'; h.style.top = '96px'; h.textContent = `Das Paket ${S.curPkg} ist noch leer. „+ Neue Klasse“ legt hier eine Klasse an.`; boxes.appendChild(h); }
  if (!S.curPkg) boxes.appendChild(readmeBox());
  for (const n of notesHere()) { const el = noteBox(n); boxes.appendChild(el); maxX = Math.max(maxX, n.x + (n.w || 180) + 80); maxY = Math.max(maxY, n.y + 140); }
  const z = zoom();
  const canvas = $('canvas'); canvas.style.width = Math.ceil(maxX * z) + 'px'; canvas.style.height = Math.ceil(maxY * z) + 'px';
  const zl = $('zoomLayer'); zl.style.width = maxX + 'px'; zl.style.height = maxY + 'px'; zl.style.transform = z === 1 ? '' : `scale(${z})`;
  $('arrows').setAttribute('width', maxX); $('arrows').setAttribute('height', maxY);
  $('dtZoom').textContent = Math.round(z * 100) + ' %';
  $('dtUses').setAttribute('aria-pressed', String(SET.showUses !== false));
  renderArrows();
}
// ---- Zoom und „Benutzt“-Pfeile (Einstellungen gelten für alle Projekte)
const ZOOMS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
function zoom() { const z = +SET.diagZoom; return z >= 0.3 && z <= 3 ? z : 1; }
function setZoom(z, anchor) {
  const d = $('diagram'), old = zoom(); z = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], z));
  if (Math.abs(z - old) < 0.001) return;
  // Punkt unter der Maus (bzw. Mitte) bleibt stehen
  const r = d.getBoundingClientRect(); const ax = anchor ? anchor.x - r.left : d.clientWidth / 2, ay = anchor ? anchor.y - r.top : d.clientHeight / 2;
  const cx = (d.scrollLeft + ax) / old, cy = (d.scrollTop + ay) / old;
  SET.diagZoom = z; try { localStorage.setItem(SETTINGS, JSON.stringify(SET)); } catch (e) { }
  renderDiagram();
  d.scrollLeft = cx * z - ax; d.scrollTop = cy * z - ay;
}
function zoomStep(dir, anchor) { const z = zoom(); const i = ZOOMS.findIndex(v => v >= z - 0.001); const cur = i < 0 ? ZOOMS.length - 1 : i; const nx = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS[cur] > z + 0.001 && dir > 0 ? cur : cur + dir))]; setZoom(nx, anchor); }
function toggleUses() { SET.showUses = SET.showUses === false; try { localStorage.setItem(SETTINGS, JSON.stringify(SET)); } catch (e) { } renderDiagram(); toast(SET.showUses ? '„Benutzt“-Pfeile werden angezeigt.' : '„Benutzt“-Pfeile sind ausgeblendet.'); }

// ---- Finger: langes Tippen statt Rechtsklick, Doppeltipp statt Doppelklick
// iPadOS löst contextmenu nicht zuverlässig aus, daher eigener Zeitgeber über Pointer-Events.
function longPress(el, fn) {
  let t = 0, sx = 0, sy = 0;
  const clear = () => { clearTimeout(t); t = 0; };
  el.addEventListener('pointerdown', (ev) => {
    el._lp = false; if (ev.pointerType === 'mouse' || ev.button) return;
    sx = ev.clientX; sy = ev.clientY; clear();
    t = setTimeout(() => { t = 0; el._lp = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { } fn(sx, sy); }, 500);
  });
  el.addEventListener('pointermove', (ev) => { if (t && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) clear(); });
  el.addEventListener('pointerup', clear); el.addEventListener('pointercancel', clear);
  el.addEventListener('click', (ev) => { if (el._lp) { ev.preventDefault(); ev.stopImmediatePropagation(); el._lp = false; } }, true);
  el.addEventListener('contextmenu', (ev) => { if (el._lp || t) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);
}
let lastTap = { key: null, t: 0 }, lastDbl = 0;
// true, wenn dieser Tipp der zweite eines Doppeltipps ist (nur Finger/Stift; die Maus hat dblclick)
function isDoubleTap(ev, key) {
  if (ev.pointerType === 'mouse') return false;
  const now = Date.now();
  if (lastTap.key === key && now - lastTap.t < 380) { lastTap = { key: null, t: 0 }; lastDbl = now; return true; }
  lastTap = { key, t: now }; return false;
}
const nativeDblBlocked = () => Date.now() - lastDbl < 600;   // nach eigenem Doppeltipp das Browser-dblclick überhören

// ---- Verschiebbare Elemente (Notizen, README): Klick, Doppelklick, Ziehen
function draggable(el, pos, { click, dbl, menu }) {
  let start = null, moved = false;
  el.addEventListener('pointerdown', (ev) => { if (ev.button !== 0 || link.active) return; start = { x: ev.clientX, y: ev.clientY, cx: pos.x, cy: pos.y }; moved = false; el.setPointerCapture(ev.pointerId); });
  el.addEventListener('pointermove', (ev) => {
    if (!start) return; const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < dragMin(ev)) return;
    if (el._lp) return;
    moved = true; hideMenu(); const z = zoom();
    pos.x = Math.max(0, Math.round((start.cx + dx / z) / 4) * 4); pos.y = Math.max(0, Math.round((start.cy + dy / z) / 4) * 4);
    el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  });
  el.addEventListener('pointerup', (ev) => { if (!start) return; const w = moved; start = null; if (el._lp) { el._lp = false; return; } if (w) { save(); renderDiagram(); return; } if (dbl && isDoubleTap(ev, el)) { hideMenu(); dbl(); return; } if (click) click(ev); });
  el.addEventListener('dblclick', (ev) => { ev.preventDefault(); if (nativeDblBlocked()) return; hideMenu(); if (dbl) dbl(); });
  if (menu) longPress(el, (x, y) => { start = null; menu(x, y); });
  el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (menu) menu(ev.clientX, ev.clientY); });
  el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (dbl) dbl(); } else if ((ev.key === ' ' || ev.key === 'ContextMenu') && menu) { ev.preventDefault(); const r = el.getBoundingClientRect(); menu(r.left + 10, r.bottom); } });
}
// ---- Notizen im Diagramm (gespeichert im Projekt und in package.bluej)
function notesHere() { return (S.project.notes || []).filter(n => (n.pkg || '') === S.curPkg); }
function noteBox(n) {
  const el = document.createElement('div'); el.className = 'dnote' + (n.text.trim() ? '' : ' empty');
  el.style.left = n.x + 'px'; el.style.top = n.y + 'px'; if (n.w) el.style.width = n.w + 'px';
  el.tabIndex = 0; el.setAttribute('role', 'note'); el.setAttribute('aria-label', 'Notiz: ' + (n.text.trim() || 'leer'));
  el.textContent = n.text.trim() ? n.text : '(leere Notiz – Doppelklick zum Schreiben)';
  el.title = 'Doppelklick: bearbeiten · ziehen: verschieben';
  const menu = (x, y) => showMenu(x, y, [{ header: 'Notiz' }, { label: 'Bearbeiten …', plain: true, action: () => noteDialog(n) }, { label: 'Entfernen', plain: true, danger: true, action: () => removeNote(n) }]);
  draggable(el, n, { click: (ev) => menu(ev.clientX, ev.clientY), dbl: () => noteDialog(n), menu });
  return el;
}
function addNote(at) {
  const p = at || freeSpot();
  const n = { id: newId(), pkg: S.curPkg, x: Math.max(0, Math.round(p.x)), y: Math.max(0, Math.round(p.y)), w: 180, text: '' };
  (S.project.notes || (S.project.notes = [])).push(n); save(); renderDiagram(); noteDialog(n, true);
}
function removeNote(n) { S.project.notes = (S.project.notes || []).filter(x => x !== n); save(); renderDiagram(); }
function noteDialog(n, isNew) {
  const ta = document.createElement('textarea'); ta.className = 'notetext'; ta.value = n.text; ta.setAttribute('aria-label', 'Text der Notiz');
  ta.placeholder = 'z. B. Aufgabe, Hinweis oder Erklärung zum Diagramm';
  let done = false;
  const ok = () => { done = true; n.text = ta.value.replace(/\s+$/, ''); if (isNew && !n.text) { removeNote(n); return; } save(); renderDiagram(); };
  const ctl = openModal({ title: isNew ? 'Neue Notiz' : 'Notiz bearbeiten', body: ta, actions: [{ label: 'Abbrechen', action: () => { done = true; if (isNew && !n.text) removeNote(n); } }, { label: 'Übernehmen', primary: true, action: ok }] });
  const close = ctl.close; ctl.close = () => { if (!done && isNew && !n.text) removeNote(n); close(); };
  setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
}
// ---- Projektbeschreibung (README.TXT wie in BlueJ, Zettel oben links)
function readmeBox() {
  const pos = S.project.readmePos || (S.project.readmePos = { x: 6, y: 6 });
  const el = document.createElement('div'); el.className = 'readme'; el.tabIndex = 0; el.setAttribute('role', 'button');
  el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  const has = !!(S.project.readme || '').trim();
  el.setAttribute('aria-label', 'Projektbeschreibung (README.TXT)' + (has ? '' : ', noch leer'));
  el.title = 'Projektbeschreibung (README.TXT) – Doppelklick öffnet sie';
  el.innerHTML = `<svg width="30" height="38" viewBox="0 0 30 38" aria-hidden="true"><path d="M1.5 1.5h19l8 8v27h-27z" style="fill: var(--card); stroke: var(--muted)" stroke-width="1.3"/><path d="M20.5 1.5v8h8" style="fill: none; stroke: var(--muted)" stroke-width="1.3"/>${[15, 20, 25, 30].map((y, i) => `<line x1="6" y1="${y}" x2="${i === 3 ? 16 : 24}" y2="${y}" style="stroke: ${has ? 'var(--ink)' : 'var(--line)'}" stroke-width="1.6"/>`).join('')}</svg>`;
  draggable(el, pos, { click: () => readmeDialog(), dbl: null, menu: (x, y) => showMenu(x, y, [{ label: 'Projektbeschreibung öffnen …', plain: true, action: readmeDialog }]) });
  return el;
}
function readmeDialog() {
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  const p = document.createElement('p'); p.className = 'doc'; p.style.margin = '0';
  p.textContent = 'Hier steht, worum es im Projekt geht und wie man es benutzt. Die Beschreibung wird im ZIP als README.TXT gespeichert, wie in BlueJ.';
  const ta = document.createElement('textarea'); ta.className = 'notetext mono'; ta.setAttribute('aria-label', 'Projektbeschreibung');
  ta.value = S.project.readme || WBDiag.README_TEMPLATE;
  wrap.append(p, ta);
  const ok = () => { const v = ta.value.replace(/\s+$/, ''); S.project.readme = v === WBDiag.README_TEMPLATE.trimEnd() ? '' : v; save(); renderDiagram(); };
  openModal({ title: `Projektbeschreibung – ${S.project.name}`, body: wrap, wide: true, actions: [{ label: 'Abbrechen' }, { label: 'Speichern', primary: true, action: ok }] });
  setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 0);
}
// ---- Vererbungspfeil ziehen (setzt extends/implements im Quelltext, wie das Pfeil-Werkzeug in BlueJ)
const link = { active: false, from: null, dragging: false, line: null };
function setLinkMode(on, from) {
  link.active = on; link.from = null; link.dragging = false;
  $('diagram').classList.toggle('linking', on);
  $('dtInherit').setAttribute('aria-pressed', String(on));
  document.querySelectorAll('.cbox.link-src, .cbox.link-target').forEach(b => b.classList.remove('link-src', 'link-target'));
  if (link.line) { link.line.remove(); link.line = null; }
  const hint = $('dtHint');
  if (on) { hint.hidden = false; hint.innerHTML = '<span>Ziehe von der <b>Unterklasse</b> zur <b>Oberklasse</b> (oder klicke nacheinander beide an). <button type="button" id="dtCancel">Abbrechen</button></span>'; $('dtCancel').addEventListener('click', () => setLinkMode(false)); hideMenu(); }
  else { hint.hidden = true; hint.innerHTML = ''; }
  if (on && from) linkFrom(from);
}
function canvasPoint(ev) { const r = $('canvas').getBoundingClientRect(); const z = zoom(); return { x: (ev.clientX - r.left) / z, y: (ev.clientY - r.top) / z }; }
function linkFrom(c) {
  link.from = c;
  const el = document.querySelector(`.cbox[data-id="${c.id}"]`); if (el) el.classList.add('link-src');
  if (!link.line) { link.line = document.createElementNS('http://www.w3.org/2000/svg', 'line'); link.line.setAttribute('class', 'rubber'); link.line.setAttribute('marker-end', 'url(#mInherit)'); $('arrows').appendChild(link.line); }
  const r = boxRect(c); const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  for (const [k, v] of [['x1', cx], ['y1', cy], ['x2', cx], ['y2', cy]]) link.line.setAttribute(k, v);
  $('dtHint').querySelector('span').firstChild.textContent = `${c.name} erbt von … – jetzt die Oberklasse oder das Interface `;
}
function boxUnder(ev) { const t = document.elementFromPoint(ev.clientX, ev.clientY); const b = t && t.closest('.cbox'); return b ? classById(b.dataset.id) : null; }
function linkMove(ev) {
  if (!link.from || !link.line) return;
  const p = canvasPoint(ev); const t = boxUnder(ev);
  document.querySelectorAll('.cbox.link-target').forEach(b => b.classList.remove('link-target'));
  let tx = p.x, ty = p.y;
  if (t && t !== link.from) { const el = document.querySelector(`.cbox[data-id="${t.id}"]`); if (el) el.classList.add('link-target'); const r = boxRect(t); const e = edgePoint(r, ...(() => { const a = boxRect(link.from); return [a.x + a.w / 2, a.y + a.h / 2]; })()); tx = e.x; ty = e.y; }
  const a = boxRect(link.from); const s = edgePoint(a, tx, ty);
  link.line.setAttribute('x1', s.x); link.line.setAttribute('y1', s.y); link.line.setAttribute('x2', tx); link.line.setAttribute('y2', ty);
}
function linkUp(ev) {
  const t = boxUnder(ev);
  const wasDrag = link.dragging; link.dragging = false;
  if (!link.from) return;
  if (t && t !== link.from) { const from = link.from; setLinkMode(false); applyInheritance(from, t); return; }
  if (!wasDrag && !t) setLinkMode(false);
}
// Würde sub → sup einen Kreis ergeben? (sup erbt schon direkt oder indirekt von sub)
function inheritsFrom(name, target, seen = new Set()) {
  if (name === target) return true; if (seen.has(name)) return false; seen.add(name);
  const c = S.project.classes.find(k => k.name === name); const i = c && S.info[c.id]; if (!i) return false;
  return [i.superName, ...(i.interfaces || [])].filter(Boolean).some(n => inheritsFrom(n, target, seen));
}
function setClassCode(c, code) {
  if (S.editing === c.id && edMode === 'src') { edText.focus({ preventScroll: true }); const top = edText.scrollTop; edText.setSelectionRange(0, edText.value.length); insertText(code); edText.setSelectionRange(0, 0); edText.scrollTop = top; syncScroll(); syncEditor(); }
  else { c.code = code; if (S.editing === c.id) { edText.value = code; edPrev = code; } markDirty(c.id); refreshInfo(c); save(); if (S.editing === c.id) renderEditorView(); }
  renderDiagram();
}
function applyInheritance(sub, sup) {
  syncEditor();
  const si = S.info[sup.id] || {};
  const superKind = si.record ? 'record' : si.kind || 'class';
  if (inheritsFrom(sup.name, sub.name)) { toast(`Das geht nicht: ${sup.name} erbt schon von ${sub.name}. Es entstünde ein Kreis.`, true); return; }
  const r = WBDiag.setRelation(sub.code, sup.name, superKind, JavaRT.lex);
  if (r.error) { toast(r.error, true); return; }
  if (r.change === 'none') { toast(`${sub.name} ${r.clause === 'implements' ? 'implementiert' : 'erbt'} schon von ${sup.name}.`); return; }
  const doIt = () => { setClassCode(sub, r.code); toast(`In ${sub.name} steht jetzt „${r.clause} ${sup.name}“. Zum Ausprobieren neu übersetzen.`); };
  if (r.replaced) confirmModal(`${sub.name} erbt schon von ${r.replaced}`, `Eine Klasse kann in Java nur von einer Oberklasse erben. Soll ${sub.name} statt von ${r.replaced} von ${sup.name} erben?`, 'Ersetzen', doIt);
  else doIt();
}
function removeInheritance(sub, supName) {
  syncEditor();
  const r = WBDiag.removeRelation(sub.code, supName, JavaRT.lex);
  if (r.error) { toast(r.error, true); return; }
  setClassCode(sub, r.code); toast(`Vererbung ${sub.name} → ${supName} aus dem Quelltext entfernt.`);
}
function diagramMenu(ev) {
  const at = canvasPoint(ev);
  showMenu(ev.clientX, ev.clientY, [
    { label: '+ Neue Klasse …', plain: true, action: newClassDialog },
    { label: '+ Notiz hier', plain: true, action: () => addNote(at) },
    { label: S.curPkg ? `Neues Paket in ${S.curPkg} …` : 'Neues Paket …', plain: true, action: newPackageDialog },
    { sep: true },
    { label: 'Vererbungspfeil ziehen', plain: true, action: () => setLinkMode(true) },
    { label: '„Benutzt“-Pfeile anzeigen', plain: true, check: SET.showUses !== false, action: toggleUses },
    { label: 'Projektbeschreibung (README) …', plain: true, action: readmeDialog },
  ]);
}
// Paket-Symbol im Diagramm (Ordner wie in BlueJ): Doppelklick öffnet, Ziehen verschiebt
function pkgBox(label, pos, open, isUp, full) {
  const el = document.createElement('div');
  el.className = 'pbox' + (isUp ? ' up' : '');
  el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  el.tabIndex = 0; el.setAttribute('role', 'button');
  el.setAttribute('aria-label', isUp ? 'Zurück zum übergeordneten Paket' : `Paket ${full}`);
  el.innerHTML = `<div class="ptab"></div><div class="pbody"><div class="chead">${isUp ? '' : 'paket'}</div><div class="cname">${esc(label)}</div></div>`;
  el.title = isUp ? 'Doppelklick: zurück zum übergeordneten Paket' : 'Doppelklick öffnet das Paket';
  let start = null, moved = false;
  el.addEventListener('pointerdown', (ev) => { if (ev.button !== 0) return; start = { x: ev.clientX, y: ev.clientY, cx: pos.x, cy: pos.y }; moved = false; el.setPointerCapture(ev.pointerId); });
  el.addEventListener('pointermove', (ev) => {
    if (!start) return; const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < dragMin(ev)) return;
    moved = true; hideMenu();
    const z = zoom();
    pos.x = Math.max(0, Math.round((start.cx + dx / z) / 4) * 4); pos.y = Math.max(0, Math.round((start.cy + dy / z) / 4) * 4);
    el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
  });
  el.addEventListener('pointerup', (ev) => {
    if (!start) return; const wasMoved = moved; start = null;
    if (el._lp) { el._lp = false; return; }
    if (wasMoved) { save(); renderDiagram(); return; }
    if (link.active) return;
    if (isUp || isDoubleTap(ev, 'pkg:' + (full || '..'))) { hideMenu(); open(); return; }
    showMenu(ev.clientX, ev.clientY, [{ header: 'Paket ' + full }, { label: 'Öffnen', plain: true, action: open }, { label: 'Neue Klasse darin …', plain: true, action: () => { showPackage(full); newClassDialog(); } }, { label: 'Paket entfernen', plain: true, danger: true, action: () => removePackageDialog(full) }]);
  });
  el.addEventListener('dblclick', (ev) => { ev.preventDefault(); if (nativeDblBlocked()) return; hideMenu(); open(); });
  el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); open(); } });
  if (!isUp) longPress(el, (x, y) => { start = null; showMenu(x, y, [{ header: 'Paket ' + full }, { label: 'Öffnen', plain: true, action: open }, { label: 'Paket entfernen', plain: true, danger: true, action: () => removePackageDialog(full) }]); });
  return el;
}
function newPackageDialog() {
  const form = document.createElement('form'); form.className = 'field';
  form.innerHTML = `<label for="npName">Paketname${S.curPkg ? ` (innerhalb von ${esc(S.curPkg)})` : ''}</label><input id="npName" placeholder="z. B. geometrie" spellcheck="false" autocomplete="off">`;
  const err = document.createElement('div'); err.className = 'formerr'; err.hidden = true;
  const wrap = document.createElement('div'); wrap.style.display = 'contents'; wrap.append(form, err);
  const ok = () => {
    const v = form.querySelector('#npName').value.trim();
    let msg = '';
    if (!/^[A-Za-z_][\w]*(\.[A-Za-z_][\w]*)*$/.test(v)) msg = 'Bitte einen gültigen Paketnamen eingeben: Buchstaben, Ziffern und _ (Teile mit Punkt getrennt), ohne Umlaute.';
    const full = S.curPkg ? S.curPkg + '.' + v : v;
    if (!msg && allPackages().includes(full)) msg = `Das Paket ${full} gibt es schon.`;
    if (!msg && /^(java|javax)(\.|$)/.test(full)) msg = 'Pakete mit java oder javax am Anfang sind für Java reserviert.';
    if (msg) { err.textContent = msg; err.hidden = false; return true; }
    pkgPos(full); save(); renderDiagram();
    if (/[A-Z]/.test(v)) toast('Tipp: Paketnamen schreibt man in Java klein.');
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); const ctl = modals[modals.length - 1]; if (ok() !== true) ctl.close(); });
  openModal({ title: 'Neues Paket', body: wrap, actions: [{ label: 'Abbrechen' }, { label: 'Anlegen', primary: true, action: ok }] });
}
function removePackageDialog(p) {
  const inside = S.project.classes.filter(c => c.pkg === p || (c.pkg || '').startsWith(p + '.'));
  confirmModal(`Paket ${p} entfernen?`, inside.length ? `Dabei werden ${inside.length} Klasse${inside.length === 1 ? '' : 'n'} gelöscht: ${inside.map(c => c.name).join(', ')}.` : 'Das Paket ist leer.', 'Entfernen', () => {
    for (const c of inside) { if (S.editing === c.id) { S.editing = null; $('editorPane').hidden = true; } delete S.status[c.id]; delete S.info[c.id]; }
    S.project.classes = S.project.classes.filter(c => !inside.includes(c));
    for (const k of Object.keys(S.project.pkgs || {})) if (k === p || k.startsWith(p + '.')) delete S.project.pkgs[k];
    for (const c of S.project.classes) S.status[c.id] = { ...(S.status[c.id] || {}), dirty: true };
    S.compiledOnce = false; save(); renderDiagram();
  });
}
function boxRect(c) { const el = document.querySelector(`.cbox[data-id="${c.id}"]`); const h = el ? el.offsetHeight : BOX_H; return { x: c.x, y: c.y, w: BOX_W, h }; }
function edgePoint(r, tx, ty) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2; const dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const sx = (r.w / 2 + 3) / Math.abs(dx || 1e-9), sy = (r.h / 2 + 3) / Math.abs(dy || 1e-9); const s = Math.min(sx, sy);
  return { x: cx + dx * s, y: cy + dy * s };
}
function renderArrows() {
  const layer = $('arrowLayer'); layer.innerHTML = '';
  const vis = visibleClasses();
  const names = new Map(vis.map(c => [c.name, c]));
  const drawn = new Set();
  const line = (from, to, kind) => {
    const a = boxRect(from), b = boxRect(to);
    const p1 = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2), p2 = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2);
    if (kind !== 'uses') {
      // breite unsichtbare Linie zum Anklicken: Vererbung entfernen
      const h = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      h.setAttribute('x1', p1.x); h.setAttribute('y1', p1.y); h.setAttribute('x2', p2.x); h.setAttribute('y2', p2.y); h.setAttribute('class', 'hit');
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = `${from.name} ${kind === 'extends' ? 'erbt von' : 'implementiert'} ${to.name} – klicken zum Bearbeiten`; h.appendChild(t);
      h.addEventListener('click', (ev) => { if (link.active) return; showMenu(ev.clientX, ev.clientY, [{ header: `${from.name} ${kind} ${to.name}` }, { label: 'Pfeil entfernen (ändert den Quelltext)', plain: true, danger: true, action: () => removeInheritance(from, to.name) }, { label: `${from.name} bearbeiten`, plain: true, action: () => openEditor(from.id) }]); });
      layer.appendChild(h);
    }
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', p1.x); l.setAttribute('y1', p1.y); l.setAttribute('x2', p2.x); l.setAttribute('y2', p2.y);
    l.setAttribute('stroke-width', '1.5');
    l.style.stroke = kind === 'uses' ? 'var(--muted)' : 'var(--ink)';
    if (kind !== 'extends') l.setAttribute('stroke-dasharray', '6 4');
    l.setAttribute('marker-end', kind === 'uses' ? 'url(#mUses)' : 'url(#mInherit)');
    layer.appendChild(l);
  };
  for (const c of vis) {
    const info = S.info[c.id]; if (!info) continue;
    if (info.superName && names.has(info.superName)) { line(c, names.get(info.superName), 'extends'); drawn.add(c.name + '>' + info.superName); }
    for (const i of info.interfaces || []) if (names.has(i)) { line(c, names.get(i), 'implements'); drawn.add(c.name + '>' + i); }
  }
  if (SET.showUses === false) return;
  for (const c of vis) {
    const info = S.info[c.id]; if (!info || !info.ids) continue;
    for (const n of info.ids) {
      if (n === c.name || !names.has(n) || drawn.has(c.name + '>' + n)) continue;
      drawn.add(c.name + '>' + n); line(c, names.get(n), 'uses');
    }
  }
}
function attachBoxEvents(el, c) {
  let start = null, moved = false;
  el.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    if (link.active) { ev.preventDefault(); hideMenu(); if (!link.from) { linkFrom(c); link.dragging = true; el.setPointerCapture(ev.pointerId); } return; }
    start = { x: ev.clientX, y: ev.clientY, cx: c.x, cy: c.y }; moved = false;
    el.setPointerCapture(ev.pointerId);
  });
  el.addEventListener('pointermove', (ev) => {
    if (link.active) { if (link.from) linkMove(ev); return; }
    if (!start || el._lp) return;
    const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < dragMin(ev)) return;
    moved = true; hideMenu();
    const z = zoom();
    c.x = Math.max(0, Math.round((start.cx + dx / z) / 4) * 4); c.y = Math.max(0, Math.round((start.cy + dy / z) / 4) * 4);
    el.style.left = c.x + 'px'; el.style.top = c.y + 'px';
    renderArrows();
  });
  el.addEventListener('pointerup', (ev) => {
    if (link.active) { linkUp(ev); return; }
    if (!start) return;
    const wasMoved = moved; start = null;
    if (el._lp) { el._lp = false; return; }
    if (wasMoved) { save(); renderDiagram(); return; }
    if (isDoubleTap(ev, c.id)) { hideMenu(); openEditor(c.id); return; }
    selectClass(c.id);
    classMenu(c, ev.clientX, ev.clientY);
  });
  el.addEventListener('dblclick', (ev) => { ev.preventDefault(); if (link.active || nativeDblBlocked()) return; hideMenu(); openEditor(c.id); });
  longPress(el, (x, y) => { if (link.active) return; start = null; selectClass(c.id); classMenu(c, x, y); });
  el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (link.active) return; selectClass(c.id); classMenu(c, ev.clientX, ev.clientY); });
  el.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); openEditor(c.id); }
    else if (ev.key === ' ' || ev.key === 'ContextMenu') { ev.preventDefault(); const r = el.getBoundingClientRect(); classMenu(c, r.left + 20, r.bottom); }
  });
}
function selectClass(id) {
  S.selected = id;
  document.querySelectorAll('.cbox').forEach(b => b.classList.toggle('selected', b.dataset.id === id));
}

// ------------------------------------------------------------ Menüs
const menuEl = $('menu');
function showMenu(x, y, items) {
  menuEl.innerHTML = '';
  for (const it of items) {
    if (it.sep) { menuEl.appendChild(document.createElement('hr')); continue; }
    if (it.header) { const h = document.createElement('div'); h.className = 'mh'; h.textContent = it.header; menuEl.appendChild(h); continue; }
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem');
    b.textContent = it.label; if (it.title) b.title = it.title;
    b.className = (it.plain ? 'plain ' : '') + (it.danger ? 'danger' : '') + (it.check !== undefined ? ' chk' + (it.check ? ' on' : '') : '');
    if (it.check !== undefined) { b.setAttribute('role', 'menuitemcheckbox'); b.setAttribute('aria-checked', String(!!it.check)); }
    b.addEventListener('click', () => { hideMenu(); it.action(); });
    menuEl.appendChild(b);
  }
  menuEl.hidden = false;
  const r = menuEl.getBoundingClientRect();
  const vw = window.innerWidth, vh = window.innerHeight;
  menuEl.style.left = Math.max(8, Math.min(x, vw - r.width - 8)) + 'px';
  menuEl.style.top = Math.max(8, Math.min(y, vh - r.height - 8)) + 'px';
  const first = menuEl.querySelector('button'); if (first) first.focus({ preventScroll: true });
}
function hideMenu() { menuEl.hidden = true; }
document.addEventListener('pointerdown', (ev) => { if (!menuEl.hidden && !menuEl.contains(ev.target) && !ev.target.closest('.cbox, .obj, #btnProject, .dnote, .readme, .pbox')) hideMenu(); });
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { if (!menuEl.hidden) hideMenu(); else if (modals.length) modals[modals.length - 1].close(); }
  if (!menuEl.hidden && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
    const bs = [...menuEl.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement);
    const n = ev.key === 'ArrowDown' ? (i + 1) % bs.length : (i - 1 + bs.length) % bs.length; bs[n].focus(); ev.preventDefault();
  }
});

function canUse(c) { const st = S.status[c.id] || {}; return S.compiledOnce && !st.dirty && !st.error && rt.cls(c.name) && !rt.cls(c.name).builtin; }
function classMenu(c, x, y) {
  const items = [];
  const tinfo = S.info[c.id] || {};
  if (tinfo.test) {
    // Testklasse: Tests ausführen, aufzeichnen, Testfixture (wie in BlueJ)
    const tests = canUse(c) ? rt.testInfo(c.name).tests : (tinfo.tests || []).map(n => ({ name: n, label: n + '()' }));
    items.push({ label: 'Alle Tests ausführen', plain: true, action: () => runTests([{ cls: c.name }], c.name) });
    for (const t of tests) items.push({ label: '▶ ' + t.label, plain: true, action: () => runTests([{ cls: c.name, only: [t.name] }], `${c.name}.${t.label}`) });
    items.push({ sep: true });
    items.push({ label: 'Testmethode aufzeichnen …', plain: true, action: () => recordTestDialog(c) });
    items.push({ label: 'Testfixture → Objektleiste', plain: true, action: () => fixtureToBench(c) });
    items.push({ label: 'Objektleiste → Testfixture', plain: true, action: () => benchToFixture(c) });
    items.push({ sep: true });
  }
  if (canUse(c) && !tinfo.test) {
    const d = rt.describeClass(c.name);
    for (const k of d.ctors) items.push({ label: k.label, title: cleanDoc(k.doc), action: () => callDialog({ kind: 'ctor', cls: c.name, entry: k }) });
    if (d.statics.length) { if (items.length) items.push({ sep: true }); for (const m of d.statics) items.push({ label: m.label, title: cleanDoc(m.doc), action: () => callDialog({ kind: 'static', cls: c.name, entry: m }) }); }
    if (d.hasStatics) items.push({ label: 'Klassenvariablen inspizieren', plain: true, action: () => runUI(() => rt.inspectStatic(rt.cls(c.name)), (r) => inspectorModal(r, null, 'Klasse ' + c.name)) });
    if (items.length) items.push({ sep: true });
  } else {
    items.push({ header: (S.status[c.id] || {}).error ? 'Klasse enthält Fehler' : 'Noch nicht übersetzt' });
    items.push({ label: 'Übersetzen', plain: true, action: () => compileAll() });
  }
  if (isTouch()) items.unshift({ label: '✎ Bearbeiten (Quelltext)', plain: true, action: () => openEditor(c.id) }, { sep: true });   // Finger: Bearbeiten groß zuerst
  else items.push({ label: 'Bearbeiten', plain: true, action: () => openEditor(c.id) });
  items.push({ label: 'Dokumentation anzeigen', plain: true, action: () => { openEditor(c.id); setEdMode('doc'); } });
  items.push({ label: 'Erbt von … (Pfeil ziehen)', plain: true, action: () => setLinkMode(true, c) });
  if (!tinfo.test && tinfo.kind === 'class' && !classByName(c.name + 'Test')) items.push({ label: 'Testklasse erzeugen', plain: true, action: () => createTestClass(c) });
  items.push({ label: 'Entfernen', plain: true, danger: true, action: () => confirmModal(`Klasse ${c.name} entfernen?`, 'Der Quelltext wird gelöscht. Objekte auf der Objektleiste werden beim nächsten Übersetzen entfernt.', 'Entfernen', () => removeClass(c.id)) });
  showMenu(x, y, items);
}
function objectMenu(b, x, y) {
  const items = [];
  const groups = rt.describeObject(b.value);
  for (const g of groups) {
    if (groups.length > 1 || g.inherited) items.push({ header: g.inherited ? `geerbt von ${g.from}` : g.from });
    for (const m of g.methods) items.push({ label: m.label, title: cleanDoc(m.doc), action: () => callDialog({ kind: 'method', obj: b, entry: m }) });
  }
  if (items.length) items.push({ sep: true });
  items.push({ label: 'Inspizieren', plain: true, action: () => inspectorModal(rt.inspect(b.value), b.value, `${b.name} : ${rt.typeNameOf(b.value)}`) });
  items.push({ label: 'Entfernen', plain: true, danger: true, action: () => removeBench(b.name) });
  showMenu(x, y, items);
}

// ------------------------------------------------------------ Dialoge
const modals = [];
function openModal({ title, body, actions, wide }) {
  const back = document.createElement('div'); back.className = 'modal-back';
  const m = document.createElement('div'); m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  if (wide) m.style.width = 'min(720px, 100%)';
  const h = document.createElement('header'); h.innerHTML = `<h3>${esc(title)}</h3>`;
  const x = document.createElement('button'); x.className = 'btn small ghost'; x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Schließen'); h.appendChild(x);
  const mb = document.createElement('div'); mb.className = 'mbody';
  if (typeof body === 'string') mb.innerHTML = body; else if (body) mb.appendChild(body);
  const f = document.createElement('footer');
  const prevFocus = document.activeElement;
  const ctl = { el: m, body: mb, close() { back.remove(); const i = modals.indexOf(ctl); if (i >= 0) modals.splice(i, 1); if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true }); } };
  for (const a of actions || []) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (a.primary ? ' primary' : ''); b.textContent = a.label;
    b.addEventListener('click', () => { const keep = a.action ? a.action(ctl) : false; if (keep !== true) ctl.close(); });
    if (a.primary) ctl.primary = b;
    f.appendChild(b);
  }
  x.addEventListener('click', () => ctl.close());
  back.addEventListener('pointerdown', (e) => { if (e.target === back) ctl.close(); });
  m.append(h, mb); if (actions && actions.length) m.appendChild(f);
  back.appendChild(m); $('modalRoot').appendChild(back);
  modals.push(ctl);
  setTimeout(() => { const inp = mb.querySelector('input, select, textarea'); (inp || ctl.primary || x).focus({ preventScroll: true }); if (inp && inp.select) inp.select(); }, 0);
  return ctl;
}
function confirmModal(title, text, okLabel, onOk) {
  const p = document.createElement('p'); p.style.margin = '0'; p.textContent = text;
  openModal({ title, body: p, actions: [{ label: 'Abbrechen' }, { label: okLabel, primary: true, action: onOk }] });
}

function nextObjName(cls) {
  const base = cls.charAt(0).toLowerCase() + cls.slice(1);
  let i = 1; while (S.bench.some(b => b.name === base + i) || S.padEnv.vars.has(base + i)) i++;
  return base + i;
}
function callDialog({ kind, cls, obj, entry }) {
  const m = entry.m;
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  const doc = cleanDoc(entry.doc);
  if (doc) { const d = document.createElement('div'); d.className = 'doc'; d.textContent = doc; wrap.appendChild(d); }
  const sig = document.createElement('div'); sig.className = 'sig';
  sig.textContent = kind === 'method' ? `${obj.name}.${entry.label}` : kind === 'static' ? `${cls}.${entry.label}` : entry.label;
  wrap.appendChild(sig);
  const form = document.createElement('form'); form.className = 'field';
  const inputs = [];
  let nameInput = null;
  if (kind === 'ctor') {
    const l = document.createElement('label'); l.htmlFor = 'dlgObjName'; l.innerHTML = 'Name des Objekts';
    nameInput = document.createElement('input'); nameInput.id = 'dlgObjName'; nameInput.value = nextObjName(cls); nameInput.spellcheck = false;
    form.append(l, nameInput);
  }
  m.params.forEach((p, i) => {
    const l = document.createElement('label'); l.htmlFor = 'dlgP' + i; l.innerHTML = `${esc(typeStr(p.type))} <b>${esc(p.name)}</b>`;
    const inp = document.createElement('input'); inp.id = 'dlgP' + i; inp.spellcheck = false; inp.autocomplete = 'off';
    inp.placeholder = placeholderFor(p.type);
    if (typeStr(p.type) === 'String[]' && m.name === 'main') inp.value = '{}';
    const remembered = lastArgs[argKey(m, i)]; if (remembered !== undefined) inp.value = remembered;
    form.append(l, inp); inputs.push(inp);
  });
  if (kind === 'ctor' || m.params.length) wrap.appendChild(form);
  const errBox = document.createElement('div'); errBox.className = 'formerr'; errBox.hidden = true; wrap.appendChild(errBox);
  const title = kind === 'ctor' ? `Objekt der Klasse ${cls} erzeugen` : `Methode ${m.name} aufrufen`;
  const submit = (ctl) => {
    errBox.hidden = true;
    let objName = null;
    if (nameInput) {
      objName = nameInput.value.trim();
      if (!/^[A-Za-z_$À-ɏ][\w$À-ɏ]*$/.test(objName)) { errBox.textContent = 'Der Objektname muss ein gültiger Java-Name sein (Buchstaben, Ziffern, _; nicht mit Ziffer beginnen).'; errBox.hidden = false; nameInput.focus(); return true; }
      if (S.bench.some(b => b.name === objName)) { errBox.textContent = `Es gibt schon ein Objekt namens ${objName}.`; errBox.hidden = false; nameInput.focus(); return true; }
    }
    if (rt.running) { busyNote(); return true; }
    const args = [];
    for (let i = 0; i < m.params.length; i++) {
      try { args.push(rt.evalArg(inputs[i].value, m.params[i].type, S.padEnv)); flushOutput(); }
      catch (e) { flushOutput(); errBox.textContent = `${m.params[i].name}: ${e.message}`; errBox.hidden = false; inputs[i].focus(); return true; }
      lastArgs[argKey(m, i)] = inputs[i].value;
    }
    ctl.close();
    const callText = (kind === 'method' ? obj.name + '.' : kind === 'static' ? cls + '.' : 'new ' + cls) + (kind === 'ctor' ? '' : m.name) + '(' + inputs.map(x => x.value.trim()).join(', ') + ')';
    if (SET.termClear) consoleEl.innerHTML = '';
    if (SET.termLog) writeConsole(callText + (kind === 'method' || kind === 'static' ? ';' : '') + '\n', 'call');
    REC.note({ k: 'lauf', x: callText.slice(0, 200) });
    runProgram(() => rt.callMethodG(kind === 'method' ? obj.value : null, m, args)).then((r) => {
      if (!r) return;
      flushOutput();
      if (r.stopped) { writeConsole(`[${callText} wurde beendet]\n`, 'note'); return; }
      if (r.exited !== undefined) writeConsole(`[Programm mit System.exit(${r.exited}) beendet]\n`, 'note');
      if (!r.ok) { showRuntimeError(r, callText); return; }
      const argText = inputs.map(x => x.value.trim()).join(', ');
      if (kind === 'ctor') { if (S.bench.some(b => b.name === objName)) objName = nextObjName(r.value.cls.name); addBench(objName, r.value); const ty = rt.typeNameOf(r.value), ex = `new ${cls}(${argText})`; utLog({ decl: objName, expr: ex, code: `${ty} ${objName} = ${ex};` }); return; }
      renderBench();
      const entry = utLog({ code: callText + ';' });
      if (m.ret && m.ret.name !== 'void' && r.value !== undefined) resultModal(callText, m.ret, r.value, entry);
    });
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); });
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); const ctl = modals[modals.length - 1]; if (submit(ctl) !== true) { /* geschlossen */ } } });
  if (!m.params.length && kind !== 'ctor') {
    // Ohne Parameter sofort ausführen (wie in BlueJ-ähnlichen Umgebungen üblich)
    submit({ close() { } });
    return;
  }
  openModal({ title, body: wrap, actions: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, action: submit }] });
}
const lastArgs = {};
function argKey(m, i) { return (m.cls ? m.cls.name : '') + '.' + m.name + '/' + m.params.length + '#' + i; }
function placeholderFor(t) {
  if (t.dims) return '{1, 2, 3}';
  switch (t.name) { case 'int': case 'long': case 'short': case 'byte': case 'Integer': return 'z. B. 42'; case 'double': case 'float': case 'Double': return 'z. B. 3.5'; case 'boolean': return 'true oder false'; case 'char': return "z. B. 'a'"; case 'String': return 'z. B. "Text"'; default: return 'Objektname oder null'; }
}
function resultModal(callText, retType, value, entry) {
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  const sig = document.createElement('div'); sig.className = 'sig'; sig.textContent = callText; wrap.appendChild(sig);
  const res = document.createElement('div'); res.className = 'result';
  const actions = [];
  if (rt.isRef(value)) {
    res.innerHTML = `<span class="t">${esc(typeStr(retType))}</span>`;
    const b = document.createElement('button'); b.className = 'refbtn'; b.type = 'button'; b.textContent = '→ ' + rt.typeNameOf(value) + '-Objekt';
    b.addEventListener('click', () => inspectorModal(rt.inspect(value), value, rt.typeNameOf(value)));
    res.appendChild(b);
    const str = document.createElement('span'); str.className = 't'; const r = rt.run(() => rt.str(value)); flushOutput(); str.textContent = r.ok ? r.value : ''; res.appendChild(str);
    actions.push({ label: 'Inspizieren', action: () => { inspectorModal(rt.inspect(value), value, rt.typeNameOf(value)); } });
    actions.push({ label: 'Auf Objektleiste legen', action: () => { const nm = nextObjName(value instanceof JObject ? value.cls.name : 'array'); addBench(nm, value); if (entry) { entry.decl = nm; entry.expr = callText; entry.code = `${rt.typeNameOf(value)} ${nm} = ${callText};`; entry.assert = null; renderTestRecBar(); } } });
  } else {
    res.innerHTML = `<span class="t">${esc(rt.typeNameOf(value) === 'null' ? typeStr(retType) : typeStr(retType))}</span><span>${esc(rt.displayValue(value))}</span>`;
  }
  wrap.appendChild(res);
  if (entry && UT.rec && UT.rec.stmts.includes(entry)) wrap.appendChild(assertControls(entry, value, retType));
  actions.push({ label: 'Schließen', primary: true });
  writeConsole(`${callText} → ${rt.isRef(value) ? '<' + rt.typeNameOf(value) + '-Objekt>' : rt.displayValue(value)}\n`, 'val');
  openModal({ title: 'Rückgabewert', body: wrap, actions });
}
function inspectorModal(data, value, title) {
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  if (!data.rows.length) { const p = document.createElement('p'); p.className = 'doc'; p.style.margin = '0'; p.textContent = value instanceof JArray ? 'Das Array ist leer.' : 'Keine Attribute.'; wrap.appendChild(p); }
  else {
    const scroller = document.createElement('div'); scroller.style.overflowX = 'auto';
    const tbl = document.createElement('table'); tbl.className = 'insp';
    let lastFrom = null;
    const multiple = new Set(data.rows.map(r => r.from)).size > 1;
    for (const r of data.rows) {
      if (multiple && r.from !== lastFrom) { lastFrom = r.from; const tr = document.createElement('tr'); tr.className = 'from'; tr.innerHTML = `<td colspan="4">aus ${esc(r.from)}</td>`; tbl.appendChild(tr); }
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="vis">${esc(r.vis && r.vis !== 'package' ? r.vis : '')}</td><td class="ty">${esc(r.type)}</td><td class="nm">${esc(r.name)}</td><td class="v"></td>`;
      const td = tr.lastChild;
      if (rt.isRef(r.value)) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'refbtn'; b.textContent = '→ ' + (r.value instanceof JArray ? rt.typeNameOf(r.value) + ' [' + r.value.data.length + ']' : rt.typeNameOf(r.value) + (r.value.enumName !== undefined ? '.' + r.value.enumName : ''));
        b.addEventListener('click', () => inspectorModal(rt.inspect(r.value), r.value, `${r.name} : ${rt.typeNameOf(r.value)}`));
        td.appendChild(b);
      } else td.textContent = r.value === undefined ? '' : rt.displayValue(r.value);
      tbl.appendChild(tr);
    }
    scroller.appendChild(tbl); wrap.appendChild(scroller);
  }
  const actions = [];
  if (value && rt.isRef(value) && !S.bench.some(b => b.value === value)) actions.push({ label: 'Auf Objektleiste legen', action: () => addBench(nextObjName(value instanceof JObject ? value.cls.name : 'array'), value) });
  actions.push({ label: 'Schließen', primary: true });
  openModal({ title: 'Inspektor: ' + title + (data.title && !title.includes(data.title) ? '  ·  ' + data.title : ''), body: wrap, actions, wide: true });
}
// Fehler in einem Maus-/Tastatur-Ereignis: wie in Java nur in der Konsole melden
// (sonst käme z. B. bei mouseMoved ein Dialog nach dem anderen)
let lastEventErr = 0;
function eventResult(r, label) {
  if (!r || r.ok || r.stopped || r.busy) return;
  if (r.exited !== undefined) { writeConsole(`[Programm mit System.exit(${r.exited}) beendet]\n`, 'note'); gfx.closeAll(); return; }
  showRuntimeError(r, `Fehler beim Ereignis ${label}()`, { quiet: true });
  if (Date.now() - lastEventErr > 4000) toast(`Fehler beim Ereignis ${label}() – siehe Terminal`, true);
  lastEventErr = Date.now();
}
function showRuntimeError(r, callText, opts = {}) {
  const isEx = r.exception;
  writeConsole((callText ? callText + '\n' : '') + (isEx ? 'Exception: ' : 'Fehler: ') + r.message + '\n', 'err');
  if (r.trace) for (const f of r.trace.slice(0, 8)) writeConsole(`    bei ${f.cls}.${f.method === '<clinit>' ? '<Klasseninitialisierung>' : f.method}  (Zeile ${f.line})\n`, 'err');
  showTab('console');
  if (opts.quiet) return;
  const cls = r.className && classByName(r.className);
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  const p = document.createElement('div'); p.className = 'formerr'; p.style.fontFamily = 'var(--mono)'; p.textContent = r.message; wrap.appendChild(p);
  if (r.trace && r.trace.length) { const t = document.createElement('div'); t.className = 'trace'; t.textContent = r.trace.slice(0, 8).map(f => `bei ${f.cls}.${f.method} (Zeile ${f.line})`).join('\n'); wrap.appendChild(t); }
  const actions = [];
  if (cls && r.line) actions.push({ label: `Zeile ${r.line} in ${cls.name} zeigen`, action: () => { openEditor(cls.id); markErrorLine(r.line, r.message); } });
  actions.push({ label: 'OK', primary: true });
  openModal({ title: isEx ? 'Ausnahme bei der Ausführung' : 'Fehler bei der Ausführung', body: wrap, actions });
}
// ------------------------------------------------------------ Programm ausführen (unterbrechbar)
let runShowTimer = 0;
function setRunning(on) {
  clearTimeout(runShowTimer);
  document.body.classList.toggle('running', on);
  // Anzeige erst nach kurzer Zeit, damit kurze Aufrufe nicht flackern
  if (on) runShowTimer = setTimeout(() => { $('runBar').hidden = false; }, 150);
  else $('runBar').hidden = true;
  setTimeout(renderDbg, 0);
}
function busyNote() { toast(rt.paused ? 'Das Programm ist im Debugger angehalten. Setze es fort oder beende es zuerst.' : 'Es läuft noch ein Programm. Beende es zuerst mit „Beenden“.', true); }
// Führt makeGen() unterbrechbar aus; liefert das Ergebnis (wie rt.run) oder null, wenn schon etwas läuft
async function runProgram(makeGen, opts = {}) {
  if (rt.running) { busyNote(); return null; }
  if (gfx.resetFast) gfx.resetFast();
  setRunning(true);
  liveOut = opts.liveOut || null;
  let r;
  try { r = opts.snippet !== undefined ? await rt.evalSnippetAsync(opts.snippet, opts.env) : await rt.runAsync(makeGen); }
  finally { liveOut = null; setRunning(false); }
  return r;
}
function stopProgram() {
  if (!rt.running) return;
  rt.stop(); gfx.cancel(); gfx.detach();
}
function runUI(fn, ok) { const r = rt.run(fn); flushOutput(); if (!r.ok) showRuntimeError(r); else ok(r.value); }

// ------------------------------------------------------------ Debugger (wie in BlueJ)
// Haltepunkte: Klick auf die Zeilennummer (c.bp, wird mit dem Projekt gespeichert). Hält das
// Programm an, steht die nächste Zeile blau markiert im Editor und das Debugger-Fenster zeigt
// Aufrufliste und Variablen. Der Interpreter-Teil steht in interp.js (setBreakpoints, debugContinue …).
const DBG = { st: null, frame: 0, fileId: null, line: 0, placed: false, clearTimer: 0, hinted: false };
function syncBreakpoints() {
  rt.clearBreakpoints();
  for (const c of S.project.classes) if (c.bp && c.bp.length) rt.setBreakpoints(c.id, new Set(c.bp));
}
// Steht in der Zeile etwas, vor dem das Programm anhalten kann? (keine Leer-, Kommentar- oder Klammerzeile)
function lineHasCode(c, line) {
  const st = S.status[c.id] || {};
  if (S.compiledOnce && !st.dirty && !st.error) { const set = rt.statementLines(c.id); if (set) return set.has(line); }
  // nicht übersetzt: grob am Text prüfen (keine Leer-, Kommentar- oder Klammerzeile)
  const a = analyse(); const code = a.text;
  const from = a.starts[line - 1], to = line < a.starts.length ? a.starts[line] : code.length;
  if (from === undefined) return false;
  let t = '';
  for (let i = from; i < to; i++) if (a.mask[i] !== 1) t += code[i];
  t = t.trim();
  return !!t && !/^[{}();\s]*$/.test(t) && !/^(\}\s*)?else\s*\{?$/.test(t) && !/^@\w+/.test(t) && !/^(public|private|protected|static|abstract|class|interface|enum|import|package)\b.*(\{|;)?$/.test(t.replace(/=.*/, '')) ;
}
function toggleBreakpoint(line) {
  const c = classById(S.editing); if (!c || !line) return;
  const set = new Set(c.bp || []);
  if (set.has(line)) set.delete(line);
  else {
    if (!lineHasCode(c, line)) { toast(`In Zeile ${line} steht keine Anweisung – setze den Haltepunkt in eine Zeile mit Code.`, true); return; }
    set.add(line);
    if (!DBG.hinted) { DBG.hinted = true; toast(`Haltepunkt in Zeile ${line}. Das Programm hält an, bevor diese Zeile ausgeführt wird. Noch ein ${isTouch() ? 'Tipp' : 'Klick'} entfernt ihn.`); }
  }
  c.bp = [...set].sort((a, b) => a - b);
  if (!c.bp.length) delete c.bp;
  rt.setBreakpoints(c.id, set);
  save(); renderEditor();
}
function clearAllBreakpoints() {
  for (const c of S.project.classes) delete c.bp;
  rt.clearBreakpoints(); save(); if (S.editing) renderEditor();
  toast('Alle Haltepunkte entfernt.');
}
// Beim Tippen wandern die Haltepunkte mit ihren Zeilen mit (Zeilen einfügen/löschen)
function shiftBreakpoints(oldT, newT) {
  const c = classById(S.editing); if (!c || !c.bp || !c.bp.length || oldT === newT) return;
  const cnt = (t) => { let n = 1; for (let i = 0; i < t.length; i++) if (t.charCodeAt(i) === 10) n++; return n; };
  const delta = cnt(newT) - cnt(oldT); if (!delta) return;
  let p = 0; const m = Math.min(oldT.length, newT.length);
  while (p < m && oldT.charCodeAt(p) === newT.charCodeAt(p)) p++;
  let ln = 1; for (let i = 0; i < p; i++) if (oldT.charCodeAt(i) === 10) ln++;
  const atStart = p === 0 || oldT[p - 1] === '\n';
  const first = atStart ? ln : ln + 1;          // ab dieser Zeile verschiebt sich alles
  const out = new Set();
  for (const L of c.bp) {
    if (L < first) out.add(L);
    else if (delta > 0) out.add(L + delta);
    else if (L >= first - delta) out.add(L + delta);   // gelöschte Zeilen verlieren ihren Haltepunkt
  }
  c.bp = [...out].sort((a, b) => a - b);
  if (!c.bp.length) delete c.bp;
  rt.setBreakpoints(c.id, new Set(c.bp || []));
}
$('edGutter').addEventListener('click', (ev) => {
  const d = ev.target.closest('div[data-l]'); if (!d) return;
  ev.preventDefault(); toggleBreakpoint(+d.dataset.l);
});
function frameLabel(f) {
  if (f.method === '<clinit>') return f.cls + ' (Klasseninitialisierung)';
  if (f.method === 'lambda$') return 'Lambda in ' + f.cls;
  if (f.method === f.cls) return 'new ' + f.cls + '(…)';
  return f.cls + '.' + f.method + '(…)';
}
function debugPaused(st) {
  clearTimeout(DBG.clearTimer);
  flushOutput();
  DBG.st = st; DBG.frame = 0;
  document.body.classList.add('paused');
  $('runBar').classList.add('paused'); $('runText').textContent = 'Angehalten';
  clearTimeout(runShowTimer); $('runBar').hidden = false;
  showDbgWin();
  showFrame(0);
}
function debugEnded() {
  clearTimeout(DBG.clearTimer);
  const had = DBG.st || DBG.fileId;
  DBG.st = null; DBG.fileId = null; DBG.line = 0;
  document.body.classList.remove('paused');
  $('runBar').classList.remove('paused'); $('runText').textContent = 'Programm läuft …';
  if (had && S.editing) renderEditor();
  renderDbg();
}
function debugGo(mode) {
  if (!rt.paused) return;
  DBG.st = null;
  document.body.classList.remove('paused');
  $('runBar').classList.remove('paused'); $('runText').textContent = 'Programm läuft …';
  rt.debugContinue(mode);
  renderDbg();
  // Markierung erst entfernen, wenn das Programm nicht gleich wieder anhält (kein Flackern beim Schrittweise-Gehen)
  clearTimeout(DBG.clearTimer);
  DBG.clearTimer = setTimeout(() => { if (!DBG.st && DBG.fileId) { DBG.fileId = null; DBG.line = 0; if (S.editing) renderEditor(); } }, 180);
}
function debugHalt() {
  if (!rt.running) return;
  if (rt.debugHalt()) { $('runText').textContent = 'Wird angehalten …'; showDbgWin(); renderDbg(); }
}
// Rahmen der Aufrufliste anzeigen: Variablen und Zeile im Editor
function showFrame(i) {
  const st = DBG.st; if (!st) return;
  DBG.frame = i;
  const f = st.frames[i];
  const c = f && f.fileId && classById(f.fileId);
  if (c) {
    DBG.fileId = c.id; DBG.line = f.line;
    if (S.editing !== c.id || $('editorPane').hidden) openEditor(c.id, { noFocus: true });
    if (edMode !== 'src') { edMode = 'src'; renderEditorView(); }
    renderEditor(); scrollToLine(f.line);
    setStatus(`Angehalten: Zeile ${f.line} ist als Nächstes dran.`, '');
  }
  renderDbg();
}
function showDbgWin() {
  const w = $('dbgWin');
  if (!w.hidden) return;
  w.hidden = false;
  if (!DBG.placed) {
    DBG.placed = true;
    // Maus: über dem Klassendiagramm (der Editor rechts bleibt frei); Touch: Editor füllt den Bildschirm → untere Hälfte
    const r = w.getBoundingClientRect(), d = $('diagram').getBoundingClientRect();
    const vh = window.innerHeight;
    if (isTouch()) { w.style.left = Math.max(12, (window.innerWidth - r.width) / 2) + 'px'; w.style.top = Math.max(60, vh - r.height - 90) + 'px'; }
    else { w.style.left = Math.max(12, Math.min(d.left + 16, window.innerWidth - r.width - 12)) + 'px'; w.style.top = Math.max(60, Math.min(d.top + 56, vh - r.height - 12)) + 'px'; }
  }
  renderDbg();
}
function valueCell(td, v, name) {
  if (rt.isRef(v)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'refbtn';
    b.textContent = '→ ' + (v instanceof JArray ? rt.typeNameOf(v) + ' [' + v.data.length + ']' : rt.typeNameOf(v) + (v.enumName !== undefined ? '.' + v.enumName : ''));
    b.title = 'Inspizieren';
    b.addEventListener('click', () => inspectorModal(rt.inspect(v), v, `${name} : ${rt.typeNameOf(v)}`));
    td.appendChild(b);
  } else td.textContent = v === undefined ? '' : rt.displayValue(v);
}
function varTable(rows, empty) {
  if (!rows.length) { const p = document.createElement('p'); p.className = 'none'; p.textContent = empty; return p; }
  const tbl = document.createElement('table'); tbl.className = 'insp';
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="ty">${esc(r.type || '')}</td><td class="nm">${esc(r.name)}</td><td class="v"></td>`;
    valueCell(tr.lastChild, r.value, r.name);
    tbl.appendChild(tr);
  }
  return tbl;
}
function renderDbg() {
  const w = $('dbgWin'); if (w.hidden) return;
  const st = DBG.st, running = rt.running;
  $('dbgHalt').disabled = !running || !!st;
  for (const id of ['dbgStep', 'dbgInto', 'dbgCont']) $(id).disabled = !st;
  $('dbgStop').disabled = !running;
  const stat = $('dbgStatus');
  stat.classList.toggle('paused', !!st);
  const fr = $('dbgFrames'), vars = $('dbgVars');
  fr.innerHTML = ''; vars.innerHTML = '';
  if (!st) {
    stat.textContent = running ? 'Programm läuft …' : 'Kein Programm läuft. Setze einen Haltepunkt mit einem ' + (isTouch() ? 'Tipp' : 'Klick') + ' auf eine Zeilennummer im Editor und starte dann eine Methode.';
    return;
  }
  const f = st.frames[DBG.frame] || st.frames[0];
  stat.textContent = f ? `Angehalten in ${frameLabel(f)}, vor Zeile ${f.line}` : 'Angehalten';
  st.frames.forEach((x, i) => {
    const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `${esc(frameLabel(x))}<small>Zeile ${x.line}</small>`;
    if (i === DBG.frame) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => showFrame(i));
    li.appendChild(b); fr.appendChild(li);
  });
  if (!f) return;
  let v; try { v = rt.debugVars(f.index); } catch (e) { v = { locals: [], selfRows: [], statics: [], self: null, cls: f.cls }; }
  const h = (t) => { const e = document.createElement('h3'); e.textContent = t; vars.appendChild(e); return e; };
  h('Statische Variablen' + (v.cls ? ' (' + v.cls + ')' : ''));
  vars.appendChild(varTable(v.statics, 'keine'));
  const hi = h('Instanzvariablen');
  if (v.self) { const b = document.createElement('button'); b.type = 'button'; b.className = 'refbtn'; b.textContent = 'this : ' + rt.typeNameOf(v.self); b.title = 'Objekt inspizieren'; b.addEventListener('click', () => inspectorModal(rt.inspect(v.self), v.self, 'this : ' + rt.typeNameOf(v.self))); hi.appendChild(b); }
  vars.appendChild(varTable(v.selfRows, v.self ? 'keine Attribute' : 'keine (statische Methode)'));
  h('Lokale Variablen');
  vars.appendChild(varTable(v.locals, 'keine'));
}
{ // Debugger-Fenster verschieben und bedienen
  const el = $('dbgWin'), hd = $('dbgHead');
  let sx = 0, sy = 0, ox = 0, oy = 0, on = false;
  hd.addEventListener('pointerdown', (ev) => { if (ev.target.closest('button')) return; on = true; sx = ev.clientX; sy = ev.clientY; ox = el.offsetLeft; oy = el.offsetTop; hd.setPointerCapture(ev.pointerId); ev.preventDefault(); });
  hd.addEventListener('pointermove', (ev) => { if (!on) return; el.style.left = Math.min(window.innerWidth - 60, Math.max(-el.offsetWidth + 80, ox + ev.clientX - sx)) + 'px'; el.style.top = Math.min(window.innerHeight - 40, Math.max(0, oy + ev.clientY - sy)) + 'px'; });
  const end = () => { on = false; }; hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
  $('dbgClose').addEventListener('click', () => { el.hidden = true; });
  $('dbgHalt').addEventListener('click', debugHalt);
  $('btnHalt').addEventListener('click', debugHalt);
  $('dbgStep').addEventListener('click', () => debugGo('over'));
  $('dbgInto').addEventListener('click', () => debugGo('into'));
  $('dbgCont').addEventListener('click', () => debugGo('run'));
  $('dbgStop').addEventListener('click', stopProgram);
  // Tasten wie in vielen Entwicklungsumgebungen: F7 Schritt hinein, F8 Schritt, F9 Fortsetzen
  document.addEventListener('keydown', (ev) => {
    if (!rt.paused || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const mode = { F7: 'into', F8: 'over', F9: 'run' }[ev.key];
    if (mode) { ev.preventDefault(); debugGo(mode); }
  });
}

// ------------------------------------------------------------ Objektleiste
function addBench(name, value) {
  S.bench.push({ name, value });
  S.benchEnv.declare(name, rt.typeOfValue(value), value);
  renderBench();
  const el = document.querySelector(`.obj[data-name="${CSS.escape(name)}"]`); if (el) el.focus({ preventScroll: true });
}
function removeBench(name) { S.bench = S.bench.filter(b => b.name !== name); S.benchEnv.vars.delete(name); renderBench(); }
function clearBench() { S.bench = []; S.benchEnv.vars.clear(); renderBench(); utClear(); if (UT.rec) cancelTestRec('Aufzeichnung der Testmethode abgebrochen: Die Objektleiste wurde geleert.'); }
// „Zurücksetzen“ (Punkt 2.3, in BlueJ „Virtuelle Maschine zurücksetzen“): beendet ein laufendes
// Programm, schließt Grafik- und Swing-Fenster, leert Objektleiste und Direkteingabe-Variablen und
// sorgt dafür, dass statische Variablen beim nächsten Zugriff neu initialisiert werden.
// Die Klassen bleiben übersetzt, das Terminal bleibt stehen.
function resetMachine() {
  const wasRunning = !!rt.running;
  if (wasRunning) { rt.resetVM(); gfx.cancel(); gfx.detach(); flushOutput(); } else rt.resetVM();
  gfx.closeAll();
  clearBench(); S.padEnv = new Env(S.benchEnv);
  writeConsole('[Zurückgesetzt: ' + (wasRunning ? 'Programm beendet, ' : '') + 'Objektleiste geleert, Klassenvariablen werden neu initialisiert]\n', 'note');
  toast('Zurückgesetzt. Objektleiste geleert, statische Variablen starten beim nächsten Aufruf neu.');
}
function renderBench() {
  const el = $('bench'); el.innerHTML = '';
  if (!S.bench.length) { el.innerHTML = '<p class="bench-empty">Hier erscheinen deine Objekte. Klicke im Diagramm auf eine Klasse und wähle <b>new …</b>, um eines zu erzeugen.</p>'; return; }
  for (const b of S.bench) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'obj'; btn.dataset.name = b.name;
    btn.innerHTML = `<b>${esc(b.name)}</b><span>: ${esc(rt.typeNameOf(b.value))}</span>`;
    btn.setAttribute('aria-label', `Objekt ${b.name} vom Typ ${rt.typeNameOf(b.value)}`);
    btn.addEventListener('click', (ev) => { const r = btn.getBoundingClientRect(); objectMenu(b, ev.clientX || r.left, ev.clientY || r.bottom); });
    longPress(btn, () => { hideMenu(); inspectorModal(rt.inspect(b.value), b.value, `${b.name} : ${rt.typeNameOf(b.value)}`); });
    btn.addEventListener('contextmenu', (ev) => { ev.preventDefault(); objectMenu(b, ev.clientX, ev.clientY); });
    btn.addEventListener('dblclick', (ev) => { ev.preventDefault(); hideMenu(); inspectorModal(rt.inspect(b.value), b.value, `${b.name} : ${rt.typeNameOf(b.value)}`); });
    el.appendChild(btn);
  }
}

// ------------------------------------------------------------ Übersetzen
function compileAll(opts = {}) {
  syncEditor();
  if (rt.running) { stopProgram(); flushOutput(); writeConsole('[Laufendes Programm wurde zum Übersetzen beendet]\n', 'note'); }
  for (const c of S.project.classes) refreshInfo(c);
  const res = rt.compile(S.project.classes.map(c => ({ id: c.id, code: c.code, pkg: c.pkg || '' })));
  const hadBench = S.bench.length > 0;
  for (const c of S.project.classes) S.status[c.id] = { dirty: !res.ok, error: null };
  if (!res.ok) {
    S.compiledOnce = false;
    for (const e of res.errors) if (e.fileId && S.status[e.fileId] && !S.status[e.fileId].error) S.status[e.fileId].error = { line: e.line, message: e.message };
    renderDiagram();
    const first = res.errors[0];
    const c = classById(first.fileId);
    if (c && WBTouch.hasSmart((c.code.split('\n')[first.line - 1] || ''))) first.message += ' – Tipp: In der Zeile stehen typografische Anführungszeichen oder Striche (z. B. „ “ oder —), wie sie die iPad-Tastatur einsetzt. Java braucht " und \' sowie -- . Abschalten: Einstellungen › Allgemein › Tastatur › „Intelligente Interpunktion“.';
    if (!opts.silent && c) { openEditor(c.id); markErrorLine(first.line, first.message); }
    if (!opts.silent) toast(`Übersetzen fehlgeschlagen${c ? ' in ' + c.name : ''}: Zeile ${first.line}`, true);
    if (!opts.silent) REC.note({ k: 'comp', ok: false, f: `${c ? c.name + ', ' : ''}Zeile ${first.line}: ${String(first.message).slice(0, 160)}`, ...(c ? { c: c.id } : {}) });
    return false;
  }
  S.compiledOnce = true;
  gfx.closeAll();
  clearBench(); S.padEnv = new Env(S.benchEnv);
  renderDiagram();
  if (S.editing) { setStatus('Übersetzt – keine Fehler.', 'ok'); if (edMode === 'doc') renderDoc(); }
  if (!opts.silent) toast(hadBench ? 'Übersetzt. Die Objektleiste wurde geleert.' : 'Übersetzt – keine Fehler.');
  if (!opts.silent) REC.note({ k: 'comp', ok: true });
  return true;
}
function markDirty(id) {
  backup.edits++;
  const st = S.status[id] || (S.status[id] = {});
  if (!st.dirty || st.error) { st.dirty = true; st.error = null; const el = document.querySelector(`.cbox[data-id="${id}"]`); if (el) { el.classList.add('dirty'); el.classList.remove('has-error'); const bd = el.querySelector('.badge'); if (bd) bd.remove(); } }
}

// ------------------------------------------------------------ Einstellungen
const SETTINGS = 'javawerkbank.settings.v1';
const SET_DEFAULT = { fontSize: 13, theme: 'auto', scopes: true, autoClose: true, indent: 4, termWindow: true, termClear: false, termLog: false, diagZoom: 1, showUses: true, bedienung: 'auto' };
const SET = (() => { try { return { ...SET_DEFAULT, ...(JSON.parse(localStorage.getItem(SETTINGS) || 'null') || {}) }; } catch (e) { return { ...SET_DEFAULT }; } })();
const FONT_SIZES = [11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32];
// ---- Bedienmodus (Stufe F): Maus und Tastatur oder Touch (Tablet)
const TOUCH = { mode: 'maus', url: WBTouch.urlMode(location.search) };
const isTouch = () => TOUCH.mode === 'touch';
const dragMin = (ev) => (ev && ev.pointerType && ev.pointerType !== 'mouse') ? 10 : 5;   // ein Fingertipp ist kein Verschieben
function touchEnv() {
  const mm = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  return { coarse: mm('(pointer: coarse)'), hoverNone: mm('(hover: none)'), maxTouch: navigator.maxTouchPoints || 0 };
}
// Schriftgröße: im Touch-Modus ist die Voreinstellung größer
const edFs = () => (isTouch() && SET.fontSize === SET_DEFAULT.fontSize) ? 16 : SET.fontSize;
const LH = () => Math.round(edFs() * 1.54);
const IND = () => ' '.repeat(SET.indent);
let charW = 7.8;
function measureChar() {
  const cv = document.createElement('canvas').getContext('2d');
  cv.font = `${edFs()}px ${getComputedStyle(document.documentElement).getPropertyValue('--mono') || 'monospace'}`;
  const w = cv.measureText('M'.repeat(50)).width / 50; if (w > 0) charW = w;
}
function applySettings(persist) {
  const r = document.documentElement;
  TOUCH.mode = WBTouch.resolve(SET.bedienung, TOUCH.url, touchEnv());
  r.dataset.bedienung = TOUCH.mode;
  r.style.setProperty('--ed-fs', edFs() + 'px'); r.style.setProperty('--ed-lh', LH() + 'px');
  const mb = document.getElementById('btnMode');
  if (mb) { mb.textContent = isTouch() ? '✋' : '🖱'; mb.title = `Bedienung: ${isTouch() ? 'Touch (Tablet)' : 'Maus und Tastatur'}${SET.bedienung === 'auto' && !TOUCH.url ? ' – automatisch erkannt' : ''}. Klicken zum Umschalten.`; mb.setAttribute('aria-label', mb.title); }
  if (SET.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', SET.theme);
  measureChar();
  if (persist) { try { localStorage.setItem(SETTINGS, JSON.stringify(SET)); } catch (e) { } }
  if (S.editing && edMode === 'src') renderEditor();
}
applySettings(false);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measureChar(); if (S.editing && edMode === 'src') renderEditor(); });
function changeFontSize(dir) {
  let i = FONT_SIZES.indexOf(SET.fontSize); if (i < 0) i = FONT_SIZES.indexOf(13);
  i = Math.max(0, Math.min(FONT_SIZES.length - 1, i + dir)); SET.fontSize = FONT_SIZES[i]; applySettings(true);
  toast(`Schriftgröße ${SET.fontSize} pt`);
}
function settingsDialog() {
  const f = document.createElement('form'); f.className = 'settings';
  f.innerHTML = `<label for="stFs">Schriftgröße</label><select id="stFs">${FONT_SIZES.map(n => `<option value="${n}"${n === SET.fontSize ? ' selected' : ''}>${n}${n === 13 ? ' (Standard)' : n >= 20 ? ' (Beamer)' : ''}</option>`).join('')}</select>
  <label for="stTheme">Darstellung</label><select id="stTheme"><option value="auto">wie das System</option><option value="light">hell</option><option value="dark">dunkel</option></select>
  <label for="stMode">Bedienung</label><select id="stMode"><option value="auto">automatisch (${touchEnv().coarse || touchEnv().maxTouch > 1 ? 'Touch-Gerät erkannt' : 'Maus erkannt'})</option><option value="maus">Maus und Tastatur</option><option value="touch">Touch (Tablet, iPad)</option></select>
  <label for="stInd">Einrückung</label><select id="stInd"><option value="2">2 Leerzeichen</option><option value="4">4 Leerzeichen</option></select>
  <label class="chk"><input type="checkbox" id="stScopes"> Bereiche farbig hinterlegen (Klasse grün, Methode gelb, Schleife blau, Verzweigung rosa)</label>
  <label class="chk"><input type="checkbox" id="stClose"> Klammern automatisch schließen</label>
  <p class="hint">Touch: größere Knöpfe, Menüs als Auswahlblatt, Sonderzeichen-Leiste über der Bildschirmtastatur, langes Tippen statt Rechtsklick, Steuerkreuz im Grafikfenster. Link für die Klasse: Adresse mit <code>?bedienung=touch</code>.</p>
  <p class="hint">Im Editor ändert <code>Strg</code> + <code>+</code> / <code>−</code> die Schriftgröße. Schriftgröße gilt für Editor und Terminal.</p>`;
  const q = (id) => f.querySelector('#' + id);
  q('stMode').value = SET.bedienung || 'auto'; q('stTheme').value = SET.theme; q('stInd').value = String(SET.indent); q('stScopes').checked = SET.scopes; q('stClose').checked = SET.autoClose;
  f.addEventListener('change', () => {
    SET.fontSize = +q('stFs').value; SET.theme = q('stTheme').value; SET.indent = +q('stInd').value;
    if ((SET.bedienung || 'auto') !== q('stMode').value) { SET.bedienung = q('stMode').value; TOUCH.url = null; setTimeout(afterModeChange, 0); }
    SET.scopes = q('stScopes').checked; SET.autoClose = q('stClose').checked; applySettings(true);
  });
  f.addEventListener('submit', (e) => e.preventDefault());
  openModal({ title: 'Einstellungen', body: f, actions: [{ label: 'Fertig', primary: true }] });
}

// ------------------------------------------------------------ Editor
const edText = $('edText'), edHl = $('edHl'), edGutter = $('edGutter'), edLines = $('edLines'), edDeco = $('edDeco');
let errLine = 0;
let edPrev = '';   // Text vor der letzten Eingabe (Haltepunkte wandern mit)
const KWS = new Set('abstract assert break case catch class continue default do else enum extends final finally for if implements import instanceof interface native new package private protected public return static super switch synchronized this throw throws transient try volatile while var yield record'.split(' '));
const LITS = new Set(['true', 'false', 'null']);
const PRIMS = new Set(['int', 'double', 'boolean', 'char', 'long', 'float', 'short', 'byte', 'void']);
function highlight(code) {
  const re = /(\/\*[\s\S]*?(?:\*\/|$))|(\/\/[^\n]*)|("""[\s\S]*?(?:"""|$)|"(?:[^"\\\n]|\\.)*"?)|('(?:[^'\\\n]|\\.)*'?)|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[lLdDfF]?\b)|([A-Za-z_$À-ɏ][\w$À-ɏ]*)/g;
  const lines = [''];
  const push = (text, cls) => {
    const parts = text.split('\n');
    parts.forEach((p, i) => { if (i > 0) lines.push(''); if (p) lines[lines.length - 1] += cls ? `<span class="${cls}">${esc(p)}</span>` : esc(p); });
  };
  let last = 0, m;
  while ((m = re.exec(code))) {
    if (m.index > last) push(code.slice(last, m.index), null);
    let cls = null;
    if (m[1] || m[2]) cls = 'tk-com'; else if (m[3] || m[4]) cls = 'tk-str'; else if (m[5]) cls = 'tk-num';
    else if (m[6]) { const w = m[6]; cls = KWS.has(w) || PRIMS.has(w) || LITS.has(w) ? 'tk-kw' : /^[A-Z]/.test(w) ? 'tk-typ' : null; }
    push(m[0], cls);
    last = re.lastIndex;
  }
  if (last < code.length) push(code.slice(last), null);
  return lines;
}
// Zwischenspeicher für Analyse des aktuellen Texts
const ana = { text: null, mask: null, starts: null, lines: null, scopes: [], maxCols: 0 };
function analyse() {
  const v = edText.value; if (ana.text === v) return ana;
  ana.text = v; ana.mask = WBEd.codeMask(v); ana.starts = WBEd.lineStarts(v); ana.lines = v.split('\n');
  ana.scopes = WBEd.scopes(v, ana.mask).filter(s => s.kind !== 'init');
  ana.maxCols = ana.lines.reduce((m, l) => Math.max(m, WBEd.visCol(l, l.length)), 0);
  return ana;
}
const PAD_X = 12, PAD_Y = 8;
function posBox(pos, len, cls) {
  const a = analyse(); const ln = WBEd.lineOf(a.starts, pos); const line = a.lines[ln]; const off = pos - a.starts[ln];
  const c0 = WBEd.visCol(line, off), c1 = WBEd.visCol(line, off + len);
  return `<div class="${cls}" style="left:${PAD_X + c0 * charW}px;top:${PAD_Y + ln * LH()}px;width:${Math.max(2, (c1 - c0) * charW)}px;height:${LH()}px"></div>`;
}
function renderDeco() {
  if (!S.editing) return;
  const a = analyse(); const lh = LH(); let h = '';
  if (SET.scopes) {
    const full = Math.max(edText.clientWidth - 4, PAD_X * 2 + a.maxCols * charW + 16);
    for (const s of a.scopes) {
      const left = Math.max(2, PAD_X + s.col * charW - 6);
      const right = full - s.depth * 3;
      h += `<div class="sc ${s.kind}" style="left:${left}px;top:${PAD_Y + s.startLine * lh}px;width:${Math.max(10, right - left)}px;height:${(s.endLine - s.startLine + 1) * lh}px"></div>`;
    }
  }
  if (find.open && find.q) find.matches.forEach((p, i) => { h += posBox(p, find.qLen, 'mk' + (i === find.cur ? ' cur' : '')); });
  if (document.activeElement === edText && edText.selectionStart === edText.selectionEnd) {
    const b = WBEd.bracketAt(a.text, a.mask, edText.selectionStart);
    if (b) { h += posBox(b.a, 1, 'br' + (b.b < 0 ? ' bad' : '')); if (b.b >= 0) h += posBox(b.b, 1, 'br'); }
  }
  edDeco.innerHTML = h;
}
function renderEditor() {
  const lines = highlight(edText.value);
  const c = classById(S.editing), bps = new Set((c && c.bp) || []);
  const dl = DBG.fileId && DBG.fileId === S.editing ? DBG.line : 0;
  edLines.innerHTML = lines.map((l, i) => `<div class="l${i + 1 === dl ? ' dbg' : i + 1 === errLine ? ' err' : ''}">${l || '​'}</div>`).join('') + '<div class="l">​</div>';
  let g = ''; for (let i = 1; i <= lines.length; i++) { const k = (i === errLine ? ' err' : '') + (bps.has(i) ? ' bp' : '') + (i === dl ? ' cur' : ''); g += `<div data-l="${i}"${k ? ` class="${k.trim()}"` : ''}>${i}</div>`; }
  edGutter.innerHTML = g + '<div>&nbsp;</div>';
  if (find.open) computeMatches(false);
  renderDeco();
  syncScroll();
}
function syncScroll() { edHl.scrollTop = edText.scrollTop; edHl.scrollLeft = edText.scrollLeft; edGutter.scrollTop = edText.scrollTop; }
function setStatus(text, kind, lineBtn) {
  const s = $('edStatus'); s.className = 'ed-status' + (kind ? ' ' + kind : ''); s.textContent = text;
  if (lineBtn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = 'Zur Zeile ' + lineBtn; b.addEventListener('click', () => gotoLine(lineBtn)); s.appendChild(b); }
}
function openEditor(id, opts = {}) {
  syncEditor();
  const c = classById(id); if (!c) return;
  if ((c.pkg || '') !== S.curPkg) { S.curPkg = c.pkg || ''; renderDiagram(); }
  if (S.editing !== id) REC.note({ k: 'open', c: id });
  S.editing = id; errLine = 0;
  $('editorPane').hidden = false;
  $('edTitle').innerHTML = `${esc(c.name)}<small>${c.pkg ? 'Paket ' + esc(c.pkg) + ' · ' : ''}Quelltext</small>`;
  edText.value = c.code;
  const st = S.status[id] || {};
  if (st.error) { errLine = st.error.line; setStatus(`Zeile ${st.error.line}: ${st.error.message}`, 'err', st.error.line); }
  else setStatus(st.dirty ? 'Geändert – noch nicht übersetzt.' : 'Übersetzt.', st.dirty ? '' : 'ok');
  closeCompletion();
  renderEditorView();
  selectClass(id);
  edPrev = edText.value;
  if (edMode === 'src' && !opts.noFocus) setTimeout(() => { edText.focus({ preventScroll: true }); if (errLine) gotoLine(errLine); }, 0);
  renderArrows();
}
// ---- Ansicht Quelltext / Dokumentation (wie der Umschalter im BlueJ-Editor)
let edMode = 'src';
function renderEditorView() {
  const doc = edMode === 'doc';
  document.querySelector('#editorPane .ed-body').hidden = doc;
  $('edDoc').hidden = !doc;
  $('edModeSrc').setAttribute('aria-pressed', String(!doc)); $('edModeDoc').setAttribute('aria-pressed', String(doc));
  $('edCompile').hidden = doc;
  const sm = $('edTitle').querySelector('small'); if (sm) sm.textContent = sm.textContent.replace(/(Quelltext|Dokumentation)$/, doc ? 'Dokumentation' : 'Quelltext');
  if (doc) { closeFind(false); renderDoc(); } else renderEditor();
}
function renderDoc() {
  const c = classById(S.editing); if (!c) return;
  const res = WBDoc.build(c.code, { Parser: JavaRT.Parser, typeStr }, { all: $('docAll').checked });
  $('docBody').innerHTML = WBDoc.html(res, { all: $('docAll').checked });
}
function setEdMode(m) {
  if (!S.editing || m === edMode) { if (S.editing && m === 'doc') renderDoc(); return; }
  syncEditor(); closeCompletion();
  edMode = m; renderEditorView();
  if (m === 'src') setTimeout(() => edText.focus({ preventScroll: true }), 0); else $('docBody').focus({ preventScroll: true });
}
$('edModeSrc').addEventListener('click', () => setEdMode('src'));
$('edModeDoc').addEventListener('click', () => setEdMode('doc'));
$('docAll').addEventListener('change', renderDoc);
$('docBody').addEventListener('click', (ev) => {
  const src = ev.target.closest('.doc-src');
  if (src) { const line = +src.dataset.line; setEdMode('src'); setTimeout(() => gotoLine(line), 0); return; }
  const a = ev.target.closest('a[data-anchor]');
  if (a) { ev.preventDefault(); const t = document.getElementById(a.dataset.anchor); if (t) { t.scrollIntoView({ block: 'start', behavior: 'smooth' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1200); } }
});
$('edDoc').addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'j') { ev.preventDefault(); setEdMode('src'); }
  else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); compileAll(); }
});
function closeEditor() { syncEditor(); closeFind(false); closeCompletion(); if (S.editing) REC.note({ k: 'zu', c: S.editing }); S.editing = null; $('editorPane').hidden = true; renderDiagram(); }
function syncEditor() {
  if (!S.editing) return;
  const c = classById(S.editing); if (!c) return;
  if (c.code !== edText.value) { c.code = edText.value; markDirty(c.id); }
  const old = c.name; refreshInfo(c);
  if (old !== c.name) { $('edTitle').innerHTML = `${esc(c.name)}<small>Quelltext</small>`; }
  save();
}
function markErrorLine(line, msg) { if (edMode !== 'src') { edMode = 'src'; renderEditorView(); } errLine = line; setStatus(`Zeile ${line}: ${msg}`, 'err', line); renderEditor(); gotoLine(line); }
function scrollToLine(line) {
  const lh = LH(), top = (line - 1) * lh, vis = edText.clientHeight;
  if (top < edText.scrollTop + lh || top > edText.scrollTop + vis - 3 * lh) edText.scrollTop = Math.max(0, top - Math.floor(vis / 3));
  syncScroll();
}
function scrollToPos(pos) {
  const a = analyse(); const ln = WBEd.lineOf(a.starts, pos); scrollToLine(ln + 1);
  const x = PAD_X + WBEd.visCol(a.lines[ln], pos - a.starts[ln]) * charW;
  if (x < edText.scrollLeft + 20 || x > edText.scrollLeft + edText.clientWidth - 40) edText.scrollLeft = Math.max(0, x - edText.clientWidth / 2);
  syncScroll();
}
function gotoLine(line) {
  const lines = edText.value.split('\n'); line = Math.max(1, Math.min(lines.length, line)); let pos = 0; for (let i = 0; i < line - 1 && i < lines.length; i++) pos += lines[i].length + 1;
  edText.focus({ preventScroll: true }); edText.setSelectionRange(pos, pos + (lines[line - 1] || '').length);
  scrollToLine(line); renderDeco();
}
function gotoLineDialog() {
  const n = edText.value.split('\n').length;
  const cur = edText.value.slice(0, edText.selectionStart).split('\n').length;
  const form = document.createElement('form'); form.className = 'field';
  form.innerHTML = `<label for="glLine">Zeilennummer (1 bis ${n})</label><input id="glLine" inputmode="numeric" autocomplete="off">`;
  form.querySelector('input').value = cur;
  const ok = () => { const v = parseInt(form.querySelector('input').value, 10); if (v > 0) setTimeout(() => gotoLine(v), 0); };
  form.addEventListener('submit', (e) => { e.preventDefault(); ok(); modals[modals.length - 1].close(); });
  openModal({ title: 'Gehe zu Zeile', body: form, actions: [{ label: 'Abbrechen' }, { label: 'Springen', primary: true, action: ok }] });
}
let edTimer = null;
// Rückgängig/Wiederholen für den Verlauf eigens markieren (39.2)
edText.addEventListener('beforeinput', (ev) => { if (ev.inputType === 'historyUndo' || ev.inputType === 'historyRedo') REC.undo(null, true); });
edText.addEventListener('input', (ev) => {
  if (ev.inputType === 'historyUndo' || ev.inputType === 'historyRedo') REC.undo(ev.inputType === 'historyRedo' ? 'redo' : 'undo');
  shiftBreakpoints(edPrev, edText.value); edPrev = edText.value;
  if (errLine) { errLine = 0; }
  if (cmpl.open) setTimeout(updateCompletion, 0);
  renderEditor();
  const c = classById(S.editing); if (c) { markDirty(c.id); setStatus('Geändert – noch nicht übersetzt.'); }
  REC.touch();
  clearTimeout(edTimer); edTimer = setTimeout(() => { const before = c && c.name; syncEditor(); if (c && (before !== c.name)) renderDiagram(); else renderArrows(); }, 400);
});
edText.addEventListener('scroll', () => { syncScroll(); if (cmpl.open) placeCompletion(); });
// Einfügen und Kopieren für den Verlauf (38): Fingerabdruck beim Kopieren, Herkunft beim Einfügen
edText.addEventListener('paste', (ev) => { const t = ev.clipboardData && ev.clipboardData.getData('text/plain'); if (t && S.editing) REC.pasted(S.editing, t, 'paste'); });
edText.addEventListener('drop', (ev) => { const t = ev.dataTransfer && ev.dataTransfer.getData('text/plain'); if (t && S.editing) REC.pasted(S.editing, t, 'drop'); });
for (const k of ['copy', 'cut']) edText.addEventListener(k, () => { const t = edText.value.slice(edText.selectionStart, edText.selectionEnd); if (t) REC.copied(t); });
edText.addEventListener('blur', () => setTimeout(() => { if (cmpl.open && document.activeElement !== edText) closeCompletion(); }, 120));
edText.addEventListener('mousedown', () => closeCompletion());
for (const ev of ['keyup', 'mouseup', 'focus', 'blur']) edText.addEventListener(ev, () => renderDeco());
window.addEventListener('resize', () => { if (S.editing) renderDeco(); });
function insertText(t) { if (!document.execCommand('insertText', false, t)) { const s = edText.selectionStart, e = edText.selectionEnd; edText.setRangeText(t, s, e, 'end'); edText.dispatchEvent(new Event('input')); } }
function deleteSel() { if (!document.execCommand('delete', false)) { const s = edText.selectionStart, e = edText.selectionEnd; edText.setRangeText('', s, e, 'end'); edText.dispatchEvent(new Event('input')); } }
// Ganze Zeilen der Auswahl durch neue ersetzen (rückgängig machbar)
function replaceLines(fn) {
  const v = edText.value, s = edText.selectionStart, e = edText.selectionEnd;
  const ls = v.lastIndexOf('\n', s - 1) + 1;
  let le = v.indexOf('\n', e > s && v[e - 1] === '\n' ? e - 1 : e); if (le < 0) le = v.length;
  const old = v.slice(ls, le); const nw = fn(old.split('\n')).join('\n');
  if (nw === old) return;
  edText.focus({ preventScroll: true }); edText.setSelectionRange(ls, le); insertText(nw);
  edText.setSelectionRange(ls, ls + nw.length);
}
function toggleComment() { replaceLines(WBEd.toggleComment); }
function autoIndent() {
  const v = edText.value; const nv = WBEd.reindent(v, IND());
  if (nv === v) { setStatus('Einrückung ist schon in Ordnung.', 'ok'); return; }
  const line = v.slice(0, edText.selectionStart).split('\n').length; const top = edText.scrollTop;
  edText.focus({ preventScroll: true }); edText.setSelectionRange(0, v.length); insertText(nv);
  const ls = nv.split('\n').slice(0, line - 1).reduce((n, l) => n + l.length + 1, 0);
  const ind = (nv.slice(ls).match(/^[ \t]*/) || [''])[0].length;
  edText.setSelectionRange(ls + ind, ls + ind); edText.scrollTop = top; syncScroll();
  setStatus('Quelltext neu eingerückt. Strg+Z macht es rückgängig.');
}
const OPEN_CLOSE = { '(': ')', '[': ']' };
edText.addEventListener('keydown', (ev) => {
  if (cmpl.open && completionKey(ev)) return;
  const v = edText.value, s = edText.selectionStart, e = edText.selectionEnd;
  const ctrl = ev.ctrlKey || ev.metaKey;
  if (ctrl && !ev.altKey) {
    const k = ev.key.toLowerCase();
    if (k === 's') { ev.preventDefault(); closeCompletion(); compileAll(); return; }
    if (k === 'j') { ev.preventDefault(); setEdMode('doc'); return; }
    if (ev.code === 'Space' || k === ' ') { ev.preventDefault(); openCompletion(); return; }
    if (k === 'f' && ev.shiftKey) { ev.preventDefault(); autoIndent(); return; }
    if (k === 'f') { ev.preventDefault(); openFind(false); return; }
    if (k === 'h' || k === 'r') { ev.preventDefault(); openFind(true); return; }
    if (k === 'g') { ev.preventDefault(); gotoLineDialog(); return; }
    if (k === '/' || k === '#' || ev.code === 'Slash') { ev.preventDefault(); toggleComment(); return; }
    if (k === '+' || k === '=' || ev.code === 'NumpadAdd') { ev.preventDefault(); changeFontSize(1); return; }
    if (k === '-' || ev.code === 'NumpadSubtract') { ev.preventDefault(); changeFontSize(-1); return; }
  }
  if (ev.key === 'F3') { ev.preventDefault(); if (find.q) findStep(ev.shiftKey ? -1 : 1); else openFind(false); return; }
  if (ev.key === 'Escape' && find.open) { ev.preventDefault(); ev.stopPropagation(); closeFind(true); return; }
  if (ev.key === 'Tab') {
    ev.preventDefault();
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    if (s !== e && v.slice(s, e).includes('\n') || ev.shiftKey) {
      const le = v.indexOf('\n', e - 1) === -1 ? v.length : v.indexOf('\n', e - (e > s && v[e - 1] === '\n' ? 1 : 0));
      const block = v.slice(ls, le);
      const nb = ev.shiftKey ? block.replace(new RegExp(`^( {1,${SET.indent}}|\\t)`, 'gm'), '') : block.replace(/^/gm, IND());
      edText.setSelectionRange(ls, le); insertText(nb); edText.setSelectionRange(ls, ls + nb.length);
    } else insertText(IND());
    return;
  }
  if (ev.key === 'Enter' && !ctrl && !ev.altKey) {
    ev.preventDefault();
    const ls = v.lastIndexOf('\n', s - 1) + 1; const cur = v.slice(ls, s);
    let ind = (cur.match(/^[ \t]*/) || [''])[0];
    const before = v.slice(0, s).trimEnd(); const after = v.slice(e);
    if (before.endsWith('{')) {
      const inner = ind + IND();
      if (/^[ \t]*\}/.test(after)) { insertText('\n' + inner + '\n' + ind); const p = edText.selectionStart - ind.length - 1; edText.setSelectionRange(p, p); return; }
      const a = analyse();
      if (SET.autoClose && !after.split('\n')[0].trim() && WBEd.unbalancedBraces(a.text, a.mask) > 0) {
        insertText('\n' + inner + '\n' + ind + '}'); const p = edText.selectionStart - ind.length - 2; edText.setSelectionRange(p, p); return;
      }
      ind = inner;
    } else if (/^\s*\/?\*\*?/.test(cur) && !cur.includes('*/')) { insertText('\n' + ind.replace(/\/$/, '') + (cur.trim().startsWith('/*') ? ' * ' : '* ')); return; }
    insertText('\n' + ind); return;
  }
  if (ev.key === '}') {
    const ls = v.lastIndexOf('\n', s - 1) + 1; const cur = v.slice(ls, s);
    if (/^[ \t]+$/.test(cur) && s === e) { ev.preventDefault(); edText.setSelectionRange(Math.max(ls, s - SET.indent), s); insertText('}'); }
    return;
  }
  if (SET.autoClose && !ctrl && !ev.altKey) {
    const a = analyse(); const inCode = !(s > 0 && a.mask[s - 1]);
    if (OPEN_CLOSE[ev.key] && inCode) {
      const nxt = v[e] || '';
      if (s !== e) { ev.preventDefault(); const sel = v.slice(s, e); insertText(ev.key + sel + OPEN_CLOSE[ev.key]); edText.setSelectionRange(s + 1, s + 1 + sel.length); return; }
      if (!nxt || /[\s)\];,]/.test(nxt)) { ev.preventDefault(); insertText(ev.key + OPEN_CLOSE[ev.key]); edText.setSelectionRange(s + 1, s + 1); return; }
    }
    if ((ev.key === ')' || ev.key === ']') && s === e && v[s] === ev.key) {
      const m = a.mask[s] ? -1 : WBEd.findMatch(v, a.mask, s);
      if (m >= 0) { ev.preventDefault(); edText.setSelectionRange(s + 1, s + 1); renderDeco(); return; }
    }
    if (ev.key === 'Backspace' && s === e && s > 0 && OPEN_CLOSE[v[s - 1]] === v[s]) { ev.preventDefault(); edText.setSelectionRange(s - 1, s + 1); deleteSel(); return; }
  }
});
$('edCompile').addEventListener('click', () => compileAll());
$('edClose').addEventListener('click', closeEditor);
$('edMenu').addEventListener('click', () => {
  if (!menuEl.hidden) { hideMenu(); return; }
  const r = $('edMenu').getBoundingClientRect();
  showMenu(r.left, r.bottom + 4, [
    { label: 'Suchen …   Strg+F', plain: true, action: () => openFind(false) },
    { label: 'Suchen und Ersetzen …   Strg+H', plain: true, action: () => openFind(true) },
    { label: 'Gehe zu Zeile …   Strg+G', plain: true, action: gotoLineDialog },
    { label: 'Vervollständigen …   Strg+Leertaste', plain: true, action: () => { edText.focus(); openCompletion(); } },
    { label: (edMode === 'doc' ? 'Quelltext anzeigen' : 'Dokumentation anzeigen') + '   Strg+J', plain: true, action: () => setEdMode(edMode === 'doc' ? 'src' : 'doc') },
    { sep: true },
    { label: 'Automatisch einrücken   Strg+Umschalt+F', plain: true, action: autoIndent },
    { label: 'Ein-/Auskommentieren   Strg+#', plain: true, action: toggleComment },
    { sep: true },
    { label: `Haltepunkt in Zeile ${curLine()} ${(classById(S.editing) || {}).bp && classById(S.editing).bp.includes(curLine()) ? 'entfernen' : 'setzen'}`, plain: true, action: () => toggleBreakpoint(curLine()) },
    { label: 'Alle Haltepunkte entfernen', plain: true, action: clearAllBreakpoints },
    { label: 'Debugger anzeigen', plain: true, action: showDbgWin },
    { sep: true },
    { label: 'Drucken / als PDF …   Strg+P', plain: true, action: () => printDialog({ only: S.editing }) },
    { sep: true },
    { label: 'Schrift größer   Strg++', plain: true, action: () => changeFontSize(1) },
    { label: 'Schrift kleiner   Strg+−', plain: true, action: () => changeFontSize(-1) },
    { label: (SET.scopes ? 'Bereichsfärbung ausschalten' : 'Bereichsfärbung einschalten'), plain: true, action: () => { SET.scopes = !SET.scopes; applySettings(true); } },
  ]);
});

function curLine() { const v = edText.value, p = edText.selectionStart; let n = 1; for (let i = 0; i < p; i++) if (v.charCodeAt(i) === 10) n++; return n; }

// ------------------------------------------------------------ Codevervollständigung (Strg+Leertaste)
const cmpl = { open: false, items: [], sel: 0, from: 0, res: null };
const declCache = new Map();   // Quelltext → geparste Deklaration
const lastGood = new Map();    // Klassen-id → letzte fehlerfreie Deklaration (beim Tippen ist der Text oft unvollständig)
function parseDecl(code) {
  if (declCache.has(code)) return declCache.get(code);
  let d = null; try { const ds = new JavaRT.Parser(code).parseUnit(); d = ds[0] || null; } catch (e) { }
  if (declCache.size > 200) declCache.clear();
  declCache.set(code, d); return d;
}
function declForEditing(code, pos) {
  const c = classById(S.editing); if (!c) return null;
  let d = parseDecl(code);
  if (!d) {   // aktuelle Zeile weglassen (dort wird gerade getippt) und erneut versuchen
    const ls = code.lastIndexOf('\n', pos - 1) + 1; let le = code.indexOf('\n', pos); if (le < 0) le = code.length;
    d = parseDecl(code.slice(0, ls) + code.slice(le));
  }
  if (d) lastGood.set(c.id, d); else d = lastGood.get(c.id) || null;
  return d;
}
function completionEngine(code, pos) {
  const cur = classById(S.editing);
  const curDecl = declForEditing(code, pos);
  const curName = (curDecl && curDecl.name) || (cur && cur.name);
  return WBComplete.create({
    decl: (n) => { if (n === curName) return curDecl; const c = classByName(n); if (!c) return null; const d = parseDecl(c.code); if (d) lastGood.set(c.id, d); return d || lastGood.get(c.id) || null; },
    rt, typeStr, lex: JavaRT.lex, current: curName,
    classNames: () => S.project.classes.map(c => c.name),
  });
}
function openCompletion() {
  if (!S.editing || edMode !== 'src') return;
  cmpl.open = true; updateCompletion(true);
}
function updateCompletion(first) {
  if (!cmpl.open) return;
  const pos = edText.selectionStart;
  if (edText.selectionEnd !== pos) { closeCompletion(); return; }
  const res = completionEngine(edText.value, pos).suggest(edText.value, pos);
  if (!first && (res.from !== cmpl.from || (!res.items.length && !res.prefix))) { closeCompletion(); return; }
  cmpl.res = res; cmpl.items = res.items; cmpl.from = res.from;

  cmpl.sel = 0;
  if (first && res.items.length === 1 && res.prefix) { acceptCompletion(0); return; }   // eindeutig: gleich einsetzen
  renderCompletion();
}
function renderCompletion() {
  const box = $('cmpl'), list = $('cmplList');
  const r = cmpl.res;
  $('cmplHead').textContent = r.type ? (r.isStatic ? `Klasse ${r.type}` : `Typ ${r.type}`) + (r.prefix ? ` · „${r.prefix}…“` : '') : (r.prefix ? `„${r.prefix}…“` : 'Vorschläge');
  const icon = { method: 'm', field: 'f', var: 'v', class: 'K', kw: '·' };
  list.innerHTML = cmpl.items.length ? cmpl.items.map((it, i) => `<li role="option" id="cmplI${i}" data-i="${i}" class="${it.inherited ? 'inh' : ''}" aria-selected="${i === cmpl.sel}"><span class="k ${it.kind}">${icon[it.kind] || ''}</span><span class="l">${esc(it.label)}</span><span class="d">${esc(it.detail || '')}</span></li>`).join('')
    : `<li class="none">${esc(r.reason || 'Keine Vorschläge.')}</li>`;
  box.hidden = false; placeCompletion(); showCompletionDoc();
}
function showCompletionDoc() {
  const it = cmpl.items[cmpl.sel]; const d = $('cmplDoc');
  {
    const li = $('cmplList').querySelector(`[data-i="${cmpl.sel}"]`); if (li) li.scrollIntoView({ block: 'nearest' });
    $('cmplList').querySelectorAll('li[aria-selected]').forEach(x => x.setAttribute('aria-selected', String(+x.dataset.i === cmpl.sel)));
  }
  if (!it) { d.textContent = ''; return; }
  const doc = it.doc ? cleanDoc(it.doc) : '';
  d.textContent = (it.owner && it.inherited && it.kind !== 'class' && it.kind !== 'kw' ? `aus ${it.owner}\n` : '') + doc;
}
function placeCompletion() {
  const box = $('cmpl'); if (box.hidden) return;
  const a = analyse(); const pos = cmpl.from; const ln = WBEd.lineOf(a.starts, pos);
  const col = WBEd.visCol(a.lines[ln], pos - a.starts[ln]);
  const wrap = edText.parentElement; const W = wrap.clientWidth, H = wrap.clientHeight;
  let x = PAD_X + col * charW - edText.scrollLeft - 24, y = PAD_Y + (ln + 1) * LH() - edText.scrollTop + 2;
  const bw = box.offsetWidth, bh = box.offsetHeight;
  x = Math.max(4, Math.min(x, W - bw - 4));
  if (y + bh > H - 4 && y - LH() - bh - 4 > 0) y = y - LH() - bh - 4;
  box.style.left = x + 'px'; box.style.top = Math.max(2, y) + 'px';
}
function closeCompletion() { if (!cmpl.open && $('cmpl').hidden) return; cmpl.open = false; $('cmpl').hidden = true; }
function acceptCompletion(i) {
  const it = cmpl.items[i]; if (!it) { closeCompletion(); return; }
  const pos = edText.selectionStart;
  let text = it.insert, back = 0;
  if (it.kind === 'method') { const noArgs = /\(\)$/.test(it.label); text = it.name + '()'; back = noArgs ? 0 : 1; if (edText.value[pos] === '(') { text = it.name; back = 0; } }
  closeCompletion();
  edText.focus({ preventScroll: true }); edText.setSelectionRange(cmpl.from, pos); insertText(text);
  if (back) { const p = edText.selectionStart - back; edText.setSelectionRange(p, p); }
  renderDeco();
}
function completionKey(ev) {
  const n = cmpl.items.length;
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (n) { cmpl.sel = (cmpl.sel + (ev.key === 'ArrowDown' ? 1 : -1) + n) % n; showCompletionDoc(); } return true; }
  if (ev.key === 'PageDown' || ev.key === 'PageUp') { ev.preventDefault(); if (n) { cmpl.sel = Math.max(0, Math.min(n - 1, cmpl.sel + (ev.key === 'PageDown' ? 8 : -8))); showCompletionDoc(); } return true; }
  if (ev.key === 'Enter' || ev.key === 'Tab') { if (!n) { closeCompletion(); return false; } ev.preventDefault(); acceptCompletion(cmpl.sel); return true; }
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeCompletion(); return true; }
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'Home' || ev.key === 'End') { closeCompletion(); return false; }
  return false;
}
$('cmplList').addEventListener('mousedown', (ev) => { ev.preventDefault(); const li = ev.target.closest('li[data-i]'); if (!li) return; cmpl.sel = +li.dataset.i; showCompletionDoc(); });
$('cmplList').addEventListener('click', (ev) => { const li = ev.target.closest('li[data-i]'); if (li) acceptCompletion(+li.dataset.i); });

// ------------------------------------------------------------ Suchen und Ersetzen
const find = { open: false, q: '', qLen: 0, matches: [], cur: -1 };
const fdText = $('fdText'), fdRep = $('fdRep');
function computeMatches(keepNear) {
  const q = fdText.value; find.q = q; find.qLen = q.length; find.matches = [];
  if (q) {
    const cs = $('fdCase').checked; const hay = cs ? edText.value : edText.value.toLowerCase(); const needle = cs ? q : q.toLowerCase();
    for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + Math.max(1, needle.length))) find.matches.push(i);
  }
  if (keepNear) { const s = edText.selectionStart; find.cur = find.matches.findIndex(p => p >= s); if (find.cur < 0) find.cur = find.matches.length ? 0 : -1; }
  else if (find.cur >= find.matches.length) find.cur = find.matches.length - 1;
  const n = find.matches.length;
  $('fdCount').textContent = !q ? '' : n ? `${find.cur + 1} von ${n}` : 'keine Treffer';
  fdText.classList.toggle('none', !!q && !n);
}
function selectMatch() {
  if (find.cur < 0) { renderDeco(); return; }
  const p = find.matches[find.cur]; edText.setSelectionRange(p, p + find.qLen); scrollToPos(p);
  $('fdCount').textContent = `${find.cur + 1} von ${find.matches.length}`; renderDeco();
}
function findStep(dir) {
  if (!find.matches.length) return;
  find.cur = (find.cur + dir + find.matches.length) % find.matches.length; selectMatch();
}
function openFind(withReplace) {
  if (!S.editing) return;
  const v = edText.value, s = edText.selectionStart, e = edText.selectionEnd;
  find.open = true; $('edFind').hidden = false;
  if (withReplace) $('fdRepRow').hidden = false;
  if (e > s && !v.slice(s, e).includes('\n')) fdText.value = v.slice(s, e);
  edText.setSelectionRange(s, s);
  computeMatches(true); selectMatch();
  (withReplace && fdText.value ? fdRep : fdText).focus(); (withReplace && fdText.value ? fdRep : fdText).select();
}
function closeFind(focusEditor) {
  if (!find.open) return;
  find.open = false; $('edFind').hidden = true; $('fdRepRow').hidden = true; renderDeco();
  if (focusEditor) { const p = find.cur >= 0 ? find.matches[find.cur] : null; edText.focus({ preventScroll: true }); if (p !== null && p !== undefined) edText.setSelectionRange(p, p + find.qLen); }
}
function replaceOne() {
  if (find.cur < 0) return;
  const p = find.matches[find.cur], rep = fdRep.value;
  edText.focus({ preventScroll: true }); edText.setSelectionRange(p, p + find.qLen); insertText(rep);
  computeMatches(false);
  find.cur = find.matches.findIndex(x => x >= p + rep.length); if (find.cur < 0) find.cur = find.matches.length ? 0 : -1;
  selectMatch(); fdRep.focus();
}
function replaceAll() {
  computeMatches(false); const n = find.matches.length; if (!n) return;
  const v = edText.value, rep = fdRep.value; let out = '', last = 0;
  for (const p of find.matches) { out += v.slice(last, p) + rep; last = p + find.qLen; }
  out += v.slice(last);
  const top = edText.scrollTop;
  edText.focus({ preventScroll: true }); edText.setSelectionRange(0, v.length); insertText(out); edText.setSelectionRange(0, 0); edText.scrollTop = top;
  computeMatches(true); renderDeco(); fdRep.focus();
  setStatus(`${n} ${n === 1 ? 'Stelle' : 'Stellen'} ersetzt. Strg+Z macht es rückgängig.`);
}
fdText.addEventListener('input', () => { computeMatches(true); selectMatch(); });
$('fdCase').addEventListener('change', () => { computeMatches(true); selectMatch(); });
for (const inp of [fdText, fdRep]) inp.addEventListener('keydown', (ev) => {
  const ctrl = ev.ctrlKey || ev.metaKey;
  if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeFind(true); }
  else if (ev.key === 'Enter' && inp === fdText) { ev.preventDefault(); findStep(ev.shiftKey ? -1 : 1); }
  else if (ev.key === 'Enter' && inp === fdRep) { ev.preventDefault(); if (ctrl) replaceAll(); else replaceOne(); }
  else if (ev.key === 'F3') { ev.preventDefault(); findStep(ev.shiftKey ? -1 : 1); }
  else if (ctrl && (ev.key === 'h' || ev.key === 'r')) { ev.preventDefault(); $('fdRepRow').hidden = false; fdRep.focus(); }
  else if (ctrl && ev.key === 'f') { ev.preventDefault(); fdText.focus(); fdText.select(); }
});
$('fdNext').addEventListener('click', () => findStep(1));
$('fdPrev').addEventListener('click', () => findStep(-1));
$('fdClose').addEventListener('click', () => closeFind(true));
$('fdToggle').addEventListener('click', () => { const r = $('fdRepRow'); r.hidden = !r.hidden; (r.hidden ? fdText : fdRep).focus(); });
$('fdRepOne').addEventListener('click', replaceOne);
$('fdRepAll').addEventListener('click', replaceAll);

// ------------------------------------------------------------ Klassen anlegen/entfernen
function template(name, kind, pkg) {
  const t = template0(name, kind);
  return pkg ? `package ${pkg};\n\n` + t : t;
}
function template0(name, kind) {
  if (kind === 'test') return testTemplate(name);
  if (kind === 'interface') return `/**\n * Beschreibe hier das Interface ${name}.\n */\npublic interface ${name} {\n    /**\n     * Jede Klasse, die ${name} implementiert, muss diese Methode haben.\n     */\n    void beispielMethode();\n}\n`;
  if (kind === 'enum') return `/**\n * Aufzählung ${name}.\n */\npublic enum ${name} {\n    ERSTER, ZWEITER, DRITTER\n}\n`;
  if (kind === 'abstract') return `/**\n * Beschreibe hier die abstrakte Klasse ${name}.\n */\npublic abstract class ${name} {\n    protected String name;\n\n    public ${name}(String name) {\n        this.name = name;\n    }\n\n    /**\n     * Unterklassen müssen diese Methode implementieren.\n     */\n    public abstract void beispielMethode();\n}\n`;
  if (kind === 'main') return `/**\n * Klasse mit einer main-Methode zum Starten eines Programms.\n */\npublic class ${name} {\n    public static void main(String[] args) {\n        System.out.println("Hallo Welt!");\n        for (int i = 1; i <= 5; i++) {\n            System.out.println(i + " zum Quadrat ist " + i * i);\n        }\n    }\n}\n`;
  return `/**\n * Beschreibe hier die Klasse ${name}.\n *\n * @author (dein Name)\n */\npublic class ${name} {\n    // Attribute\n    \n    /**\n     * Konstruktor für Objekte der Klasse ${name}.\n     */\n    public ${name}() {\n       \n    }\n}\n`;
}
function freeSpot() {
  const taken = [...visibleClasses(), ...(S.project.notes || []).filter(n => (n.pkg || '') === S.curPkg), ...Object.entries(S.project.pkgs || {}).filter(([k]) => k === '$up' ? S.curPkg : parentPkg(k) === S.curPkg).map(([, v]) => v)];
  for (let row = 0; row < 30; row++) for (let col = 0; col < 6; col++) {
    const x = 40 + col * 200, y = 40 + row * 140;
    if (!taken.some(c => Math.abs(c.x - x) < 170 && Math.abs(c.y - y) < 100)) return { x, y };
  }
  return { x: 40, y: 40 };
}
function newClassDialog() {
  const form = document.createElement('form'); form.className = 'field';
  form.innerHTML = `<label for="ncName">Klassenname</label><input id="ncName" placeholder="z. B. Schueler" spellcheck="false" autocomplete="off">
    <label for="ncKind">Art</label><select id="ncKind"><option value="class">Klasse</option><option value="abstract">Abstrakte Klasse</option><option value="interface">Interface</option><option value="enum">Enum (Aufzählung)</option><option value="main">Klasse mit main-Methode</option><option value="test">Testklasse (JUnit)</option></select>`;
  const err = document.createElement('div'); err.className = 'formerr'; err.hidden = true;
  const wrap = document.createElement('div'); wrap.style.display = 'contents'; wrap.append(form, err);
  const ok = (ctl) => {
    const name = form.querySelector('#ncName').value.trim(); const kind = form.querySelector('#ncKind').value;
    let msg = '';
    if (!/^[A-Za-z_$À-ɏ][\w$À-ɏ]*$/.test(name)) msg = 'Bitte einen gültigen Namen eingeben: Buchstaben, Ziffern und _, nicht mit einer Ziffer beginnen.';
    else if (classByName(name)) msg = `Die Klasse ${name} gibt es schon.`;
    else if (rt.builtinClasses.has(name)) msg = `${name} ist schon von Java belegt. Wähle einen anderen Namen.`;
    if (msg) { err.textContent = msg; err.hidden = false; return true; }
    const p = freeSpot();
    const c = { id: newId(), name, pkg: S.curPkg, code: template(name, kind, S.curPkg), x: p.x, y: p.y };
    S.project.classes.push(c); refreshInfo(c); S.status[c.id] = { dirty: true };
    save(); renderDiagram();
    if (!/^[A-ZÄÖÜ]/.test(name)) toast('Tipp: Klassennamen beginnen in Java mit einem Großbuchstaben.');
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); const ctl = modals[modals.length - 1]; if (ok(ctl) !== true) ctl.close(); });
  openModal({ title: S.curPkg ? `Neue Klasse im Paket ${S.curPkg}` : 'Neue Klasse', body: wrap, actions: [{ label: 'Abbrechen' }, { label: 'Anlegen', primary: true, action: ok }] });
}
function removeClass(id) {
  if (S.editing === id) { S.editing = null; $('editorPane').hidden = true; }
  S.project.classes = S.project.classes.filter(c => c.id !== id);
  rt.setBreakpoints(id, null);
  delete S.status[id]; delete S.info[id];
  for (const c of S.project.classes) S.status[c.id] = { ...(S.status[c.id] || {}), dirty: true };
  S.compiledOnce = false;
  save(); renderDiagram();
}

// ------------------------------------------------------------ Unit-Tests wie in BlueJ (Roadmap Punkt 7)
// Testklassen (Methoden mit @Test) stehen grün im Diagramm. „Tests ausführen“ zeigt ein
// Ergebnisfenster; „Testmethode aufzeichnen“ macht aus Aufrufen auf der Objektleiste Testcode.
// Der Interpreter-Teil (Zusicherungen, Testlauf, Testfixture) steht in junit.js.
const UT = { log: [], rec: null, last: null };   // log: Anweisungen, die die Objektleiste aufgebaut haben
function isTestClassInfo(c) { const i = S.info[c.id] || {}; return !!i.test; }
function testClasses() { return S.project.classes.filter(isTestClassInfo); }
function testTemplate(name) {
  return `import static org.junit.jupiter.api.Assertions.*;\nimport org.junit.jupiter.api.AfterEach;\nimport org.junit.jupiter.api.BeforeEach;\nimport org.junit.jupiter.api.Test;\n\n/**\n * Die Testklasse ${name}.\n *\n * @author (dein Name)\n */\npublic class ${name} {\n    /**\n     * Konstruktor für die Testklasse ${name}.\n     */\n    public ${name}() {\n    }\n\n    /**\n     * Setzt die Testumgebung (Testfixture) auf.\n     * Wird vor jeder Testmethode aufgerufen.\n     */\n    @BeforeEach\n    public void setUp() {\n    }\n\n    /**\n     * Gibt die Testumgebung wieder frei.\n     * Wird nach jeder Testmethode aufgerufen.\n     */\n    @AfterEach\n    public void tearDown() {\n    }\n}\n`;
}
// Rechtsklick „Testklasse erzeugen“: KlasseTest neben der Klasse
function createTestClass(c) {
  const name = c.name + 'Test';
  if (classByName(name)) { toast(`Die Testklasse ${name} gibt es schon.`); return; }
  const spot = (x, y) => !S.project.classes.some(k => (k.pkg || '') === (c.pkg || '') && Math.abs(k.x - x) < 170 && Math.abs(k.y - y) < 100);
  let p = [{ x: c.x + 190, y: c.y }, { x: c.x, y: c.y + 120 }, { x: c.x + 190, y: c.y + 120 }].find(q => spot(q.x, q.y));
  if (!p) p = freeSpot();
  const t = { id: newId(), name, pkg: c.pkg || '', code: template(name, 'test', c.pkg || ''), x: p.x, y: p.y };
  S.project.classes.push(t); refreshInfo(t); S.status[t.id] = { dirty: true };
  save(); renderDiagram();
  toast(`Testklasse ${name} angelegt. Schreibe Testmethoden mit @Test oder zeichne eine auf (Rechtsklick auf ${name}).`);
}
// Quelltext-Hilfen: Stellen über die Tokens finden (Kommentare und Zeichenketten stören nicht)
function srcToks(code) { try { return JavaRT.lex(code).toks; } catch (e) { return null; } }
function classBodyRange(code) {
  const ts = srcToks(code); if (!ts) return null;
  const k = ts.findIndex(t => t.t === 'kw' && t.v === 'class'); if (k < 0) return null;
  let i = k; while (i < ts.length && !(ts[i].v === '{' && ts[i].t !== 'str')) i++;
  let d = 0, open = i;
  for (; i < ts.length; i++) { if (ts[i].t === 'str' || ts[i].t === 'char') continue; if (ts[i].v === '{') d++; else if (ts[i].v === '}') { d--; if (!d) return { open: ts[open].pos, close: ts[i].pos, toks: ts, openIdx: open, closeIdx: i }; } }
  return null;
}
// Rumpf der Methode mit einer der Annotationen (z. B. @BeforeEach): { open, close } (Positionen der Klammern)
function annotatedBody(code, annNames) {
  const ts = srcToks(code); if (!ts) return null;
  for (let i = 0; i < ts.length - 1; i++) {
    if (ts[i].v !== '@' || !annNames.includes(ts[i + 1].v)) continue;
    let j = i + 2; while (j < ts.length && ts[j].v !== '{' && ts[j].v !== ';') j++;
    if (j >= ts.length || ts[j].v !== '{') return null;
    let d = 0;
    for (let k = j; k < ts.length; k++) { if (ts[k].t === 'str' || ts[k].t === 'char') continue; if (ts[k].v === '{') d++; else if (ts[k].v === '}') { d--; if (!d) return { open: ts[j].pos, close: ts[k].pos }; } }
  }
  return null;
}
function ensureImport(code, imp) {
  const name = imp.replace(/^static\s+/, '');
  const pkg = name.slice(0, name.lastIndexOf('.'));
  const re = new RegExp('^\\s*import\\s+' + (imp.startsWith('static') ? 'static\\s+' : '') + '(' + name.replace(/\./g, '\\.') + '|' + pkg.replace(/\./g, '\\.') + '\\.\\*)\\s*;', 'm');
  if (re.test(code)) return code;
  const lines = code.split('\n');
  let at = 0; for (let i = 0; i < lines.length; i++) if (/^\s*(package|import)\b/.test(lines[i])) at = i + 1;
  lines.splice(at, 0, `import ${imp};`);
  return lines.join('\n');
}
const IND1 = () => IND(), IND2 = () => IND() + IND();
// Anweisungen für die Objektleiste merken (für „Objektleiste → Testfixture“ und das Aufzeichnen)
function utLog(entry) {
  UT.log.push(entry);
  if (UT.rec) { UT.rec.stmts.push(entry); renderTestRecBar(); }
  return entry;
}
function utClear() { UT.log = []; }
function stmtText(s) { return s.assert ? s.assert : s.code; }

// ---- Tests ausführen
async function runTests(jobs, label) {
  syncEditor();
  if (rt.running) { busyNote(); return; }
  const needCompile = !S.compiledOnce || S.project.classes.some(c => (S.status[c.id] || {}).dirty);
  if (needCompile && !compileAll()) return;
  jobs = jobs.filter(j => rt.cls(j.cls));
  if (!jobs.length) { toast('Keine Testklassen gefunden. Testmethoden brauchen die Annotation @Test.', true); return; }
  const results = [];
  REC.note({ k: 'lauf', x: ('Tests: ' + label).slice(0, 200) });
  const r = await runProgram(() => rt.runTestsG(jobs, (x) => { results.push(x); }));
  flushOutput();
  if (!r) return;
  if (!r.ok && !r.stopped) { showRuntimeError(r, 'Testlauf'); return; }
  UT.last = { jobs, label };
  testResultsModal(results, { stopped: !!r.stopped, label });
}
function runAllTests() { runTests(testClasses().map(c => ({ cls: c.name })), 'alle'); }
function testResultsModal(results, { stopped, label }) {
  const n = results.length, ok = results.filter(r => r.status === 'ok').length;
  const fails = results.filter(r => r.status === 'fail').length, errs = results.filter(r => r.status === 'error').length, skips = results.filter(r => r.status === 'skip').length;
  const wrap = document.createElement('div'); wrap.className = 'testres';
  const bar = document.createElement('div'); bar.className = 'tbar ' + (fails || errs || stopped ? 'bad' : 'good');
  bar.innerHTML = `<b>${ok} von ${n - skips} ${n - skips === 1 ? 'Test' : 'Tests'} bestanden</b><span>Fehlschläge: ${fails} · Fehler: ${errs}${skips ? ' · übersprungen: ' + skips : ''}${stopped ? ' · Lauf wurde beendet' : ''}</span>`;
  wrap.appendChild(bar);
  const list = document.createElement('div'); list.className = 'tlist'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Testergebnisse');
  const det = document.createElement('div'); det.className = 'tdet';
  const ICON = { ok: '✓', fail: '✗', error: '⚠', skip: '⊘' }, WHAT = { ok: 'bestanden', fail: 'Fehlschlag (Zusicherung verletzt)', error: 'Fehler (Ausnahme im Test)', skip: 'übersprungen (@Disabled/@Ignore)' };
  const multi = new Set(results.map(r => r.cls)).size > 1;
  const show = (r, row) => {
    for (const x of list.children) x.setAttribute('aria-selected', String(x === row));
    det.innerHTML = '';
    const h = document.createElement('div'); h.className = 'th'; h.textContent = `${r.cls}.${r.label}: ${WHAT[r.status]}`; det.appendChild(h);
    if (r.message) { const p = document.createElement('div'); p.className = r.status === 'ok' ? '' : 'formerr'; p.style.fontFamily = 'var(--mono)'; p.textContent = (r.status === 'error' && r.exClass && !String(r.message).includes(r.exClass) ? r.exClass + ': ' : '') + r.message; det.appendChild(p); }
    if (r.status === 'error' && r.trace && r.trace.length) { const t = document.createElement('div'); t.className = 'trace'; t.textContent = r.trace.slice(0, 8).map(f => `bei ${f.cls}.${f.method} (Zeile ${f.line})`).join('\n'); det.appendChild(t); }
    const where = r.status === 'ok' || r.status === 'skip' ? { cls: r.cls, line: r.testLine } : { cls: r.className || r.cls, line: r.line || r.testLine };
    const c = where.cls && classByName(where.cls);
    if (c && where.line) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = `Zeile ${where.line} in ${c.name} zeigen`; b.addEventListener('click', () => { const top = modals[modals.length - 1]; if (top) top.close(); openEditor(c.id); if (r.status === 'fail' || r.status === 'error') markErrorLine(where.line, r.message || WHAT[r.status]); else gotoLine(where.line); }); det.appendChild(b); }
  };
  let first = null;
  for (const r of results) {
    const row = document.createElement('button'); row.type = 'button'; row.className = 'trow ' + r.status; row.setAttribute('role', 'option');
    row.innerHTML = `<span class="ti" aria-hidden="true">${ICON[r.status]}</span><span class="tn">${esc(multi ? r.cls + '.' : '')}${esc(r.label)}</span><span class="tm">${r.status === 'skip' ? '' : r.ms + ' ms'}</span>`;
    row.setAttribute('aria-label', `${r.cls}.${r.label}: ${WHAT[r.status]}`);
    row.addEventListener('click', () => show(r, row));
    list.appendChild(row);
    if (!first && (r.status === 'fail' || r.status === 'error')) first = [r, row];
  }
  if (!results.length) { const p = document.createElement('p'); p.className = 'doc'; p.textContent = 'Es wurde kein Test ausgeführt.'; list.appendChild(p); }
  wrap.append(list, det);
  if (first) show(...first); else if (results.length) show(results[0], list.firstChild);
  openModal({ title: 'Testergebnisse' + (label && label !== 'alle' ? ' · ' + label : ''), body: wrap, wide: true, actions: [{ label: 'Erneut ausführen', action: () => { setTimeout(() => runTests(UT.last.jobs, UT.last.label), 0); } }, { label: 'Schließen', primary: true }] });
}

// ---- Testfixture
async function fixtureToBench(c, opts = {}) {
  if (rt.running) { busyNote(); return false; }
  const needCompile = !S.compiledOnce || S.project.classes.some(k => (S.status[k.id] || {}).dirty);
  if (needCompile && !compileAll()) return false;
  const r = await runProgram(() => rt.fixtureG(c.name));
  flushOutput();
  if (!r) return false;
  if (!r.ok) { showRuntimeError(r, `${c.name}: Testfixture aufbauen`); return false; }
  clearBench(); utClear();
  const put = [];
  for (const f of r.value) {
    if (!rt.isRef(f.value)) continue;
    let name = f.name; if (S.bench.some(b => b.name === name)) name = nextObjName(f.type);
    addBench(name, f.value); put.push(name);
    UT.log.push({ fixture: true, name, type: f.type });
  }
  if (!opts.quiet) toast(put.length ? `Testfixture von ${c.name} auf der Objektleiste: ${put.join(', ')}` : `Die Testfixture von ${c.name} enthält keine Objekte (Attribute, die in setUp() belegt werden).`);
  return true;
}
function benchToFixture(c) {
  syncEditor();
  if (!S.bench.length) { toast('Die Objektleiste ist leer. Erzeuge zuerst Objekte, die jeder Test braucht.', true); return; }
  const onBench = new Set(S.bench.map(b => b.name));
  const fields = [], body = [];
  const fixtureNames = new Set(UT.log.filter(s => s.fixture).map(s => s.name));
  for (const b of S.bench) if (!fixtureNames.has(b.name)) fields.push({ name: b.name, type: rt.typeNameOf(b.value) });
  for (const s of UT.log) {
    if (s.fixture) continue;
    if (s.decl && onBench.has(s.decl) && !fixtureNames.has(s.decl)) body.push(`${s.decl} = ${s.expr};`);
    else body.push(stmtText(s));
  }
  let code = c.code;
  // Attribute oben in die Klasse
  const cb = classBodyRange(code); if (!cb) { toast(`${c.name} lässt sich nicht lesen – bitte zuerst Fehler beheben.`, true); return; }
  const have = new Set(); { const re = /\b(?:private|protected|public)?\s*[\w<>\[\], ]+\s+(\w+)\s*(?:=[^;]*)?;/g; let m; const inner = code.slice(cb.open + 1, cb.close); while ((m = re.exec(inner))) have.add(m[1]); }
  const fieldText = fields.filter(f => !have.has(f.name)).map(f => `${IND1()}private ${f.type} ${f.name};\n`).join('');
  // setUp-Rumpf
  const add = (txt) => body.map(l => IND2() + l + '\n').join('');
  let sb = annotatedBody(code, ['BeforeEach', 'Before']);
  if (sb) {
    const before = code.slice(0, sb.close).replace(/[ \t]*$/, '');
    code = before + (before.endsWith('\n') ? '' : '\n') + add() + IND1() + code.slice(sb.close);
  } else {
    const cb2 = classBodyRange(code);
    const junit4 = /import\s+org\.junit\.(Test|\*|Before)\b/.test(code) && !/org\.junit\.jupiter/.test(code);
    code = code.slice(0, cb2.close).replace(/\s*$/, '\n') + `\n${IND1()}${junit4 ? '@Before' : '@BeforeEach'}\n${IND1()}public void setUp() {\n${add()}${IND1()}}\n` + code.slice(cb2.close);
    code = ensureImport(code, junit4 ? 'org.junit.Before' : 'org.junit.jupiter.api.BeforeEach');
  }
  if (fieldText) { const cb3 = classBodyRange(code); const nl = code.indexOf('\n', cb3.open); code = code.slice(0, nl + 1) + fieldText + code.slice(nl + 1); }
  setClassCode(c, code);
  clearBench(); utClear();
  toast(`Testfixture in ${c.name} übernommen (${fields.length} ${fields.length === 1 ? 'Objekt' : 'Objekte'}, setUp() ergänzt). Zum Ausprobieren neu übersetzen.`);
}

// ---- Testmethode aufzeichnen
function recordTestDialog(c) {
  if (UT.rec) { toast('Es wird schon eine Testmethode aufgezeichnet.', true); return; }
  const form = document.createElement('form'); form.className = 'field';
  const existing = new Set((S.info[c.id] || {}).tests || []);
  let def = 'testMethode', i = 1; while (existing.has(def)) def = 'testMethode' + (++i);
  form.innerHTML = `<label for="trName">Name der Testmethode</label><input id="trName" value="${def}" spellcheck="false" autocomplete="off">`;
  const err = document.createElement('div'); err.className = 'formerr'; err.hidden = true;
  const p = document.createElement('p'); p.className = 'doc'; p.style.margin = '0';
  p.textContent = 'Die Testfixture kommt auf die Objektleiste. Rufe dann Methoden auf und erzeuge Objekte wie gewohnt: Jeder Aufruf wird zu einer Zeile im Test. Bei Rückgabewerten kannst du eine Zusicherung (assertEquals …) übernehmen. Zum Schluss „Fertig“.';
  const wrap = document.createElement('div'); wrap.style.display = 'contents'; wrap.append(p, form, err);
  const ok = () => {
    const name = form.querySelector('#trName').value.trim();
    if (!/^[A-Za-z_$][\w$]*$/.test(name)) { err.textContent = 'Bitte einen gültigen Methodennamen eingeben.'; err.hidden = false; return true; }
    if (existing.has(name)) { err.textContent = `Die Testmethode ${name} gibt es schon.`; err.hidden = false; return true; }
    setTimeout(() => startTestRec(c, name), 0);
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); const ctl = modals[modals.length - 1]; if (ok() !== true) ctl.close(); });
  openModal({ title: `Testmethode in ${c.name} aufzeichnen`, body: wrap, actions: [{ label: 'Abbrechen' }, { label: 'Aufzeichnen', primary: true, action: ok }] });
}
async function startTestRec(c, name) {
  if (!(await fixtureToBench(c, { quiet: true }))) return;
  UT.rec = { cid: c.id, name, stmts: [] };
  renderTestRecBar();
  toast(`Aufzeichnung von ${name} läuft. Rufe Methoden auf der Objektleiste auf, dann „Fertig“.`);
}
function renderTestRecBar() {
  let bar = $('testRecBar');
  if (!UT.rec) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'testRecBar'; bar.className = 'testrec'; bar.setAttribute('role', 'status');
    $('bench').before(bar);
  }
  const c = classById(UT.rec.cid);
  bar.innerHTML = `<span class="dot" aria-hidden="true">●</span><span>Testmethode <b>${esc(UT.rec.name)}</b> in ${esc(c ? c.name : '?')} wird aufgezeichnet · ${UT.rec.stmts.length} ${UT.rec.stmts.length === 1 ? 'Zeile' : 'Zeilen'}</span>`;
  const done = document.createElement('button'); done.type = 'button'; done.className = 'btn small primary'; done.textContent = 'Fertig'; done.addEventListener('click', finishTestRec);
  const stop = document.createElement('button'); stop.type = 'button'; stop.className = 'btn small ghost'; stop.textContent = 'Abbrechen'; stop.addEventListener('click', () => cancelTestRec('Aufzeichnung abgebrochen.'));
  bar.append(done, stop);
}
function cancelTestRec(msg) { if (!UT.rec) return; UT.rec = null; renderTestRecBar(); if (msg) toast(msg); }
function finishTestRec() {
  const R0 = UT.rec; if (!R0) return;
  const c = classById(R0.cid); UT.rec = null; renderTestRecBar();
  if (!c) return;
  syncEditor();
  const lines = R0.stmts.map(stmtText);
  const junit4 = /import\s+org\.junit\.(Test|\*)\b/.test(c.code) && !/org\.junit\.jupiter/.test(c.code);
  let code = c.code;
  const cb = classBodyRange(code); if (!cb) { toast(`${c.name} lässt sich nicht lesen – bitte zuerst Fehler beheben.`, true); return; }
  const meth = `\n${IND1()}@Test\n${IND1()}public void ${R0.name}() {\n${lines.map(l => IND2() + l + '\n').join('')}${IND1()}}\n`;
  code = code.slice(0, cb.close).replace(/\s*$/, '\n') + meth + code.slice(cb.close);
  code = ensureImport(code, junit4 ? 'org.junit.Test' : 'org.junit.jupiter.api.Test');
  if (R0.stmts.some(s => s.assert)) code = ensureImport(code, junit4 ? 'static org.junit.Assert.*' : 'static org.junit.jupiter.api.Assertions.*');
  setClassCode(c, code);
  if (compileAll({ silent: true })) toast(`Testmethode ${R0.name} eingefügt und übersetzt (${lines.length} ${lines.length === 1 ? 'Zeile' : 'Zeilen'}).`);
  else toast(`Testmethode ${R0.name} eingefügt. Beim Übersetzen gab es einen Fehler – siehe Editor.`, true);
}
// Zusicherung im Rückgabe-Dialog (nur während der Aufzeichnung)
function assertControls(entry, value, retType) {
  const box = document.createElement('div'); box.className = 'field tassert';
  const ref = rt.isRef(value), isBool = typeof value === 'boolean';
  const opts = ref ? [['assertNotNull', 'assertNotNull (nicht null)'], ['assertNull', 'assertNull'], ['', 'keine Zusicherung']]
    : value === null ? [['assertNull', 'assertNull'], ['', 'keine Zusicherung']]
    : [['assertEquals', 'assertEquals (gleich)'], ...(isBool ? [['assertTrue', 'assertTrue'], ['assertFalse', 'assertFalse']] : []), ['assertNotEquals', 'assertNotEquals (ungleich)'], ['', 'keine Zusicherung']];
  const lit = value === null || ref ? '' : rt.displayValue(value);
  const dbl = value instanceof JavaRT.JDouble;
  box.innerHTML = `<label for="taKind">Zusicherung für den Test</label><select id="taKind">${opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>` + (ref || value === null ? '' : `<label for="taVal">Erwarteter Wert</label><input id="taVal" spellcheck="false" autocomplete="off" value="${esc(lit)}">`) + (dbl ? `<label for="taDelta">Toleranz</label><input id="taDelta" spellcheck="false" value="0.001">` : '');
  const sel = box.querySelector('#taKind'), val = box.querySelector('#taVal'), del = box.querySelector('#taDelta');
  if (isBool) sel.value = value ? 'assertTrue' : 'assertFalse';
  const call = entry.code.replace(/;\s*$/, '');
  const upd = () => {
    const k = sel.value; if (val) val.disabled = !k || k === 'assertTrue' || k === 'assertFalse'; if (del) del.disabled = !k;
    if (!k) { entry.assert = null; return; }
    if (k === 'assertTrue' || k === 'assertFalse' || k === 'assertNull' || k === 'assertNotNull') entry.assert = `${k}(${call});`;
    else entry.assert = `${k}(${val ? val.value.trim() || lit : lit}, ${call}${dbl && del && del.value.trim() ? ', ' + del.value.trim() : ''});`;
    renderTestRecBar();
  };
  sel.addEventListener('change', upd); if (val) val.addEventListener('input', upd); if (del) del.addEventListener('input', upd);
  upd();
  return box;
}

// ------------------------------------------------------------ Projekte
function loadProject(p, { benchFrom } = {}) {
  S.project = { id: p.id || ('p' + newId()), name: p.name, classes: p.classes.map(c => ({ id: c.id || newId(), name: c.name, pkg: c.pkg ?? (quickInfo(c.code).pkg || ''), code: c.code, x: c.x ?? 40, y: c.y ?? 40, ...(Array.isArray(c.bp) && c.bp.length ? { bp: c.bp.filter(n => n > 0) } : {}) })), pkgs: { ...(p.pkgs || {}) }, files: (p.files || []).map(f => ({ ...f })), notes: (p.notes || []).map(n => ({ id: n.id || newId(), pkg: n.pkg || '', x: n.x ?? 40, y: n.y ?? 40, w: n.w || 180, text: n.text || '' })), readme: p.readme || '', readmePos: p.readmePos || null, ...(p.src ? { src: p.src } : {}), ...(p.rec ? { rec: { ...p.rec } } : {}) };
  applyCourseKey(S.project);
  REC.attach(S.project, p.recWhy || 'neu');
  S.curPkg = '';
  preloadAssets();
  S.status = {}; S.info = {}; S.editing = null; $('editorPane').hidden = true;
  for (const c of S.project.classes) { refreshInfo(c); S.status[c.id] = { dirty: true }; }
  syncBreakpoints();
  clearBench();
  $('projName').textContent = '· ' + p.name;
  renderRecBadge();
  save(); tabAnnounce();
  const ok = compileAll({ silent: true });
  if (ok && benchFrom) {
    for (const b of benchFrom) { const r = rt.evalSnippet(b.expr, S.padEnv); if (r.ok && r.value) addBench(b.name, r.value); }
    flushOutput();
  }
  renderDiagram(); renderBench();
}
function projectMenu() {
  const r = $('btnProject').getBoundingClientRect();
  const items = [{ header: 'Projekte' }];
  items.push({ label: 'Meine Projekte öffnen …', plain: true, action: libraryDialog });
  items.push({ label: 'Neues leeres Projekt', plain: true, action: () => { syncEditor(); save(); newProjectDialog(); } });
  items.push({ label: 'Projekt umbenennen', plain: true, action: renameProjectDialog });
  items.push({ label: 'Kopie speichern unter …', plain: true, action: saveAsDialog });
  items.push({ label: S.curPkg ? `Neues Paket in ${S.curPkg} …` : 'Neues Paket …', plain: true, action: newPackageDialog });
  items.push({ label: 'Projektbeschreibung (README) …', plain: true, action: readmeDialog });
  items.push({ label: 'Neue Notiz im Diagramm', plain: true, action: () => addNote() });
  items.push({ label: 'Zurücksetzen (Objekte und Klassenvariablen)', plain: true, title: 'Wie „Virtuelle Maschine zurücksetzen“ in BlueJ: beendet ein laufendes Programm, leert die Objektleiste und initialisiert statische Variablen neu', action: resetMachine });
  if (testClasses().length) items.push({ label: 'Alle Tests ausführen', plain: true, title: 'Führt die Testmethoden (@Test) aller Testklassen aus', action: runAllTests });
  items.push({ label: 'Klasse aus anderem Projekt übernehmen …', plain: true, action: importClassDialog });
  items.push({ label: REC.active() ? 'Entstehungsverlauf ansehen …' : 'Entstehung aufzeichnen …', plain: true, title: 'Für nachvollziehbare Abgaben: zeichnet auf, wie der Code entsteht', action: recDialog });
  items.push({ header: 'Datei und Weitergeben' });
  items.push({ label: 'Link zum Projekt / QR-Code …', plain: true, action: linkDialog });
  items.push({ label: 'Drucken / als PDF …', plain: true, action: () => printDialog() });
  items.push({ label: 'Als ZIP herunterladen', plain: true, action: exportZip });
  if (canShareFiles()) items.push({ label: 'Teilen … (AirDrop, Teams, Moodle)', plain: true, action: shareZip });
  items.push({ label: 'ZIP- oder .java-Dateien importieren …', plain: true, action: () => $('fileInput').click() });
  items.push({ label: 'Quelltext anzeigen (kopieren)', plain: true, action: exportDialog });
  items.push({ label: `Bilder und Klänge … ${S.project.files && S.project.files.length ? '(' + S.project.files.length + ')' : ''}`, plain: true, action: assetsDialog });
  items.push({ header: 'Beispiel öffnen' });
  for (const ex of window.WB_EXAMPLES) items.push({ label: ex.name, plain: true, action: () => { syncEditor(); save(); loadProject({ ...ex, name: uniqueProjectName(ex.name), classes: ex.classes.map(c => ({ ...c })) }, { benchFrom: ex.bench }); toast(`Beispiel „${ex.name}“ geöffnet. Dein vorheriges Projekt liegt unter „Meine Projekte“.`); } });
  showMenu(r.left, r.bottom + 4, items);
}
function renameProjectDialog() {
  const form = document.createElement('form'); form.className = 'field';
  form.innerHTML = '<label for="pjName">Projektname</label><input id="pjName" autocomplete="off">';
  form.querySelector('input').value = S.project.name;
  const ok = () => { const v = form.querySelector('input').value.trim(); if (v) { S.project.name = v; $('projName').textContent = '· ' + v; save(); renderPkgBar(); } };
  form.addEventListener('submit', (e) => { e.preventDefault(); ok(); modals[modals.length - 1].close(); });
  openModal({ title: 'Projekt umbenennen', body: form, actions: [{ label: 'Abbrechen' }, { label: 'Speichern', primary: true, action: ok }] });
}
function exportDialog() {
  syncEditor();
  const ta = document.createElement('textarea'); ta.className = 'export'; ta.readOnly = true; ta.id = 'exportText';
  ta.value = S.project.classes.map(c => `// ===== ${c.name}.java =====\n${c.code.trimEnd()}\n`).join('\n');
  const p = document.createElement('p'); p.className = 'doc'; p.style.margin = '0';
  p.textContent = 'Jede Klasse gehört in eine eigene Datei mit dem Klassennamen, z. B. Konto.java. Über „.java-Dateien importieren“ kannst du sie später wieder laden.';
  const wrap = document.createElement('div'); wrap.style.display = 'contents'; wrap.append(p, ta);
  openModal({ title: 'Quelltext exportieren', body: wrap, wide: true, actions: [{ label: 'Schließen' }, { label: 'Alles kopieren', primary: true, action: () => {
    navigator.clipboard.writeText(ta.value).then(() => toast('In die Zwischenablage kopiert.'), () => { ta.focus(); ta.select(); toast('Text markiert – jetzt mit Strg+C kopieren.'); });
    return true;
  } }] });
}
// ---- Mehrere Projekte im Browser
function uniqueProjectName(base) {
  const names = new Set(Object.values(readLib().projects).map(p => p.name));
  if (!names.has(base)) return base;
  let i = 2; while (names.has(`${base} (${i})`)) i++; return `${base} (${i})`;
}
function newProjectDialog() {
  const form = document.createElement('form'); form.className = 'field';
  form.innerHTML = '<label for="npName">Projektname</label><input id="npName" autocomplete="off">';
  form.querySelector('input').value = uniqueProjectName('Neues Projekt');
  const ok = () => { const v = form.querySelector('input').value.trim() || 'Neues Projekt'; loadProject({ name: uniqueProjectName(v), classes: [] }); toast('Neues Projekt angelegt. Das vorherige liegt unter „Meine Projekte“.'); };
  form.addEventListener('submit', (e) => { e.preventDefault(); ok(); modals[modals.length - 1].close(); });
  openModal({ title: 'Neues Projekt', body: form, actions: [{ label: 'Abbrechen' }, { label: 'Anlegen', primary: true, action: ok }] });
}
function saveAsDialog() {
  syncEditor(); save();
  const form = document.createElement('form'); form.className = 'field';
  form.innerHTML = '<label for="saName">Name der Kopie</label><input id="saName" autocomplete="off">';
  form.querySelector('input').value = uniqueProjectName(S.project.name + ' Kopie');
  const ok = () => { const v = form.querySelector('input').value.trim(); if (!v) return true; const d = projectData(); const rec = d.rec ? { id: 'p' + newId(), rec: d.rec, recWhy: 'kopie' } : {}; if (rec.id) REC.copyStore(d.id, rec.id); loadProject({ name: uniqueProjectName(v), classes: d.classes.map(c => ({ ...c, id: rec.id ? c.id : undefined })), files: d.files, pkgs: d.pkgs, notes: d.notes.map(n => ({ ...n, id: undefined })), readme: d.readme, readmePos: d.readmePos, ...rec }); toast(`Kopie „${S.project.name}“ gespeichert und geöffnet.`); };
  form.addEventListener('submit', (e) => { e.preventDefault(); if (ok() !== true) modals[modals.length - 1].close(); });
  openModal({ title: 'Kopie speichern unter', body: form, actions: [{ label: 'Abbrechen' }, { label: 'Speichern', primary: true, action: ok }] });
}
function libraryDialog() {
  syncEditor(); save();
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  const p = document.createElement('p'); p.className = 'doc'; p.style.margin = '0';
  p.textContent = 'Projekte werden automatisch in diesem Browser gespeichert. Zum Sichern oder Weitergeben „Als ZIP herunterladen“ verwenden.';
  const list = document.createElement('div'); list.className = 'plist';
  wrap.append(p, list);
  let ctl;
  const render = () => {
    const projects = Object.values(readLib().projects).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    list.innerHTML = '';
    for (const pr of projects) {
      const row = document.createElement('div'); row.className = 'prow' + (pr.id === S.project.id ? ' current' : '');
      const when = pr.savedAt ? new Date(pr.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '';
      const nf = (pr.files || []).length;
      row.innerHTML = `<div class="pinfo"><b>${esc(pr.name)}</b><span>${pr.classes.length} Klasse${pr.classes.length === 1 ? '' : 'n'}${nf ? ` · ${nf} Datei${nf === 1 ? '' : 'en'}` : ''} · ${esc(when)}${pr.id === S.project.id ? ' · geöffnet' : ''}</span></div>`;
      const open = document.createElement('button'); open.type = 'button'; open.className = 'btn small' + (pr.id === S.project.id ? '' : ' primary'); open.textContent = 'Öffnen';
      open.disabled = pr.id === S.project.id;
      open.addEventListener('click', () => { ctl.close(); loadProject(pr); toast(`Projekt „${pr.name}“ geöffnet.`); });
      const del = document.createElement('button'); del.type = 'button'; del.className = 'btn small ghost'; del.textContent = 'Löschen';
      del.addEventListener('click', () => {
        if (del.dataset.confirm !== '1') { del.dataset.confirm = '1'; del.textContent = 'Wirklich löschen?'; del.style.color = 'var(--err)'; return; }
        const l = readLib(); delete l.projects[pr.id]; writeLib(l); REC.forget(pr.id);
        if (pr.id === S.project.id) { const rest = Object.values(l.projects).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0)); if (rest.length) loadProject(rest[0]); else loadProject({ name: 'Neues Projekt', classes: [] }); }
        render();
      });
      const tab = document.createElement('button'); tab.type = 'button'; tab.className = 'btn small ghost'; tab.textContent = 'Neuer Tab'; tab.title = 'In einem neuen Browser-Tab öffnen (zwei Projekte gleichzeitig)';
      tab.addEventListener('click', () => { ctl.close(); openInNewTab(pr.id); });
      row.append(open, tab, del); list.appendChild(row);
    }
  };
  render();
  ctl = openModal({ title: 'Meine Projekte', body: wrap, wide: true, actions: [{ label: 'Neues Projekt', action: () => { newProjectDialog(); } }, { label: 'Schließen', primary: true }] });
}

// ---- Projekt per Link teilen (Punkt 25) und QR-Code (Punkt 34.5)
// Der Link enthält das ganze Projekt hinter „#p=“ (siehe share.js); wer ihn öffnet, bekommt eine
// eigene Kopie in „Meine Projekte“. Öffnet man denselben Link noch einmal, geht es mit der
// eigenen Fassung weiter (erkannt am Fingerabdruck der Link-Daten in project.src).
const LINK_WARN = 2000;      // ab hier kürzen manche Programme (Teams, Moodle, E-Mail) Links
const QR_EASY = 1200;        // bis hier lässt sich der QR-Code auch vom Beamer gut abscannen
// Adresse der Werkbank ohne #… und ohne ?bedienung= (das Gerät, das den Link öffnet, entscheidet selbst)
const hereUrl = () => location.href.replace(/#.*$/, '');
function appUrl() { const u = new URL(location.href); u.hash = ''; u.searchParams.delete('bedienung'); return u.href.replace(/#$/, ''); }
async function projectLink(withFiles) { syncEditor(); save(); return appUrl() + '#p=' + await WBShare.encode(projectData(), { files: withFiles }); }
function fileBytes(files) { return (files || []).reduce((n, f) => n + Math.round((f.data.length - f.data.indexOf(',') - 1) * 0.75), 0); }
const kb = (n) => (n < 1024 ? n + ' Byte' : (n / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' KB');
function linkDialog() {
  const files = S.project.files || [], fb = fileBytes(files);
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  wrap.innerHTML = `<p class="doc" style="margin:0">Wer den Link öffnet, bekommt eine eigene Kopie dieses Projekts – ohne Anmeldung und ohne Server: Der ganze Quelltext steckt im Link selbst. Spätere Änderungen hier ändern den Link nicht mehr; dafür einfach einen neuen erzeugen.</p>
    ${files.length ? `<label class="chk lk-files"><input type="checkbox" id="lkFiles"${fb <= 30 * 1024 ? ' checked' : ''}> Bilder und Klänge mitnehmen (${files.length} Datei${files.length === 1 ? '' : 'en'}, ${kb(fb)})</label>` : ''}
    ${location.protocol === 'file:' ? '<p class="lk-warn">Die Werkbank ist gerade als Datei geöffnet. Der Link funktioniert nur auf diesem Gerät. Für die Klasse die Werkbank über GitHub Pages oder den Schulserver öffnen.</p>' : ''}
    <input id="lkUrl" class="lk-url" readonly aria-label="Link zum Projekt" spellcheck="false">
    <p class="lk-info" id="lkInfo" role="status"></p>`;
  const url = wrap.querySelector('#lkUrl'), info = wrap.querySelector('#lkInfo'), cb = wrap.querySelector('#lkFiles');
  let link = '';
  const update = async () => {
    link = await projectLink(cb ? cb.checked : false); url.value = link;
    const n = link.length, cap = WBQR.capacity('L');
    info.innerHTML = `Länge: ${n.toLocaleString('de-DE')} Zeichen. ` + (n > LINK_WARN ? '<b>Sehr langer Link</b> – manche Programme (Teams, Moodle, E-Mail) schneiden ihn ab. Dann lieber die ZIP-Datei teilen' + (cb && cb.checked ? ' oder ohne Bilder und Klänge verlinken' : '') + '. ' : '') + (n > cap ? 'Für einen QR-Code ist das Projekt zu groß.' : n > QR_EASY ? 'Der QR-Code wird sehr fein; am Beamer im Vollbild zeigen.' : 'Passt gut in einen QR-Code.');
  };
  if (cb) cb.addEventListener('change', update);
  const actions = [{ label: 'Schließen' }];
  if (navigator.share) actions.push({ label: 'Teilen …', action: () => { navigator.share({ title: S.project.name, text: `Java-Projekt „${S.project.name}“ in der Java-Werkbank`, url: link }).catch(() => { }); return true; } });
  actions.push({ label: 'QR-Code', action: () => { qrDialog(link, S.project.name); return true; } });
  actions.push({ label: 'Link kopieren', primary: true, action: () => { copyText(link, url); return true; } });
  openModal({ title: 'Link zum Projekt', body: wrap, wide: true, actions });
  update().catch((e) => { info.textContent = 'Der Link konnte nicht erzeugt werden: ' + e.message; });
  url.addEventListener('focus', () => url.select());
}
function copyText(text, field) {
  const fallback = () => { if (field) { field.focus(); field.select(); } toast('Text markiert – jetzt mit Strg+C (bzw. ⌘C oder „Kopieren“) kopieren.'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('Link in die Zwischenablage kopiert.'), fallback); else fallback();
}
function qrDialog(text, title) {
  // Fehlerkorrektur M, bei großen Projekten L (kleinerer, gröberer Code; am Beamer genügt das)
  let qr = WBQR.encode(text, { ecl: 'M' }); if (!qr || qr.version > 25) qr = WBQR.encode(text, { ecl: 'L' }) || qr;
  const wrap = document.createElement('div'); wrap.className = 'qr-wrap';
  if (!qr) {
    wrap.innerHTML = `<p style="margin:0">Das Projekt ist für einen QR-Code zu groß (${text.length.toLocaleString('de-DE')} Zeichen, höchstens ${WBQR.capacity('L').toLocaleString('de-DE')}). Lass Bilder und Klänge weg oder teile die ZIP-Datei.</p>`;
    openModal({ title: 'QR-Code', body: wrap, actions: [{ label: 'OK', primary: true }] });
    return;
  }
  const show = () => { wrap.innerHTML = `<div class="qr-img">${WBQR.svg(qr, { title: 'QR-Code zum Projekt ' + title })}</div><p class="qr-cap"><b>${esc(title)}</b><br>Mit der Kamera des iPads scannen und den Link öffnen.</p>`; };
  show();
  const note = document.createElement('p'); note.className = 'doc'; note.style.margin = '0';
  note.textContent = `QR-Code Version ${qr.version} (${qr.size} × ${qr.size} Punkte, Fehlerkorrektur ${qr.ecl}).` + (text.length > QR_EASY ? ' Sehr fein: am Beamer im Vollbild zeigen, sonst lieber den Link verschicken.' : '');
  const box = document.createElement('div'); box.style.display = 'contents'; box.append(wrap, note);
  openModal({ title: 'QR-Code zum Projekt', body: box, actions: [
    { label: 'Als Bild speichern', action: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([WBQR.svg(qr, { title })], { type: 'image/svg+xml' })); a.download = safeFileName(title) + '-QR.svg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true; } },
    { label: 'Vollbild (Beamer)', primary: true, action: () => { qrFullscreen(qr, title); return true; } }] });
}
function qrFullscreen(qr, title) {
  const el = document.createElement('div'); el.className = 'qr-full'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'QR-Code im Vollbild');
  el.innerHTML = `<div class="qr-img">${WBQR.svg(qr, { title: 'QR-Code zum Projekt ' + title })}</div><p>${esc(title)}</p><button class="btn" type="button">Schließen</button>`;
  const close = () => { document.removeEventListener('keydown', key, true); if (document.fullscreenElement === el && document.exitFullscreen) document.exitFullscreen().catch(() => { }); el.remove(); };
  const key = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } };
  el.querySelector('button').addEventListener('click', close);
  el.addEventListener('click', (ev) => { if (ev.target === el) close(); });
  document.addEventListener('keydown', key, true);
  document.addEventListener('fullscreenchange', function f() { if (!document.fullscreenElement && el.isConnected && el.dataset.fs) { document.removeEventListener('fullscreenchange', f); close(); } });
  document.body.appendChild(el);
  if (el.requestFullscreen) el.requestFullscreen().then(() => { el.dataset.fs = '1'; }).catch(() => { });
  el.querySelector('button').focus();
}
// Link beim Start (oder später über hashchange) öffnen
async function openFromLink(task) {
  const data = WBShare.fromHash(location.hash);
  if (!data) { if (task && task.course) openCourse(task); else if (task) openTask(task); return; }
  history.replaceState(null, '', hereUrl());   // beim Neuladen nicht noch einmal fragen
  return openTemplate(task, data);
}
// Projektdaten aus einem Link (oder aus einer Start-ZIP, 44.4) als neues Projekt öffnen
async function openTemplate(task, data) {
  let p;
  try { p = await WBShare.decode(data); } catch (e) { toast((task ? 'Aufgabe: ' : 'Projekt-Link: ') + e.message, true); return; }
  const fp = WBShare.fingerprint(data);
  // Signierte Vorlage (44.5): Die Lehrerversion signiert Aufgabenname und Projektdaten
  if (task && task.s && task.k) {
    if (await WBVerlauf.verifyTemplate(task.k, task.a, data, task.s, task)) task.vs = { p: data, s: task.s };
    else toast('Aufgaben-Link: Die Signatur der Lehrkraft passt nicht zur Vorlage. Der Link wurde verändert oder unvollständig kopiert – frage bei deiner Lehrkraft nach.', true);
  }
  const mine = Object.values(readLib().projects).filter(q => q.src === fp).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0];
  const openCopy = () => { syncEditor(); save(); loadProject({ ...p, name: uniqueProjectName(task && task.a ? task.a : p.name), src: fp, ...(task ? { rec: recConfig(task), recWhy: 'link' } : courseKey() ? { recWhy: 'geteilt' } : {}) }); toast(`Projekt „${S.project.name}“ aus dem Link geöffnet und unter „Meine Projekte“ gespeichert.`); if (task) recStartNote(); };
  if (mine && mine.id === S.project.id) { toast(`Du arbeitest schon an „${mine.name}“ aus diesem Link.`); applyTask(task); return; }
  if (mine) {
    const when = mine.savedAt ? new Date(mine.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '';
    const body = document.createElement('p'); body.style.margin = '0';
    body.textContent = `Diesen Link hast du schon einmal geöffnet. Deine Fassung „${mine.name}“ (zuletzt gespeichert ${when}) liegt unter „Meine Projekte“.`;
    openModal({ title: 'Projekt aus Link', body, actions: [{ label: 'Original neu öffnen', action: openCopy }, { label: 'Mit meiner Fassung weiterarbeiten', primary: true, action: () => { syncEditor(); save(); loadProject(mine); toast(`Projekt „${mine.name}“ geöffnet.`); applyTask(task); } }] });
    return;
  }
  openCopy();
}
window.addEventListener('hashchange', () => { if (WBShare.fromHash(location.hash)) openFromLink(); });

// ---- Kurs-Code (44.5): index.html?kurs=<Name>&k=<öffentlicher Schlüssel>
// Einmal zu Beginn einer Projektphase geöffnet, bleibt der Schlüssel der Lehrkraft in diesem Browser.
// Ab dann zeichnen alle Projekte auf, und der Verlauf jeder ZIP ist für die Lehrkraft verschlüsselt.
// Der Schlüssel reist im Verlauf der ZIP mit: Wer eine solche ZIP auf einem anderen Gerät importiert,
// übernimmt ihn dort ebenfalls.
// ---- Aufgaben-Link mit Vorlage (37.1, optional): index.html?abgabe=1&a=<Aufgabe>&k=<Schlüssel>#p=…
const KURS_KEY = 'javawerkbank.kursschluessel.v1';
function courseKey() { try { const c = JSON.parse(localStorage.getItem(KURS_KEY) || 'null'); if (c && c.k && c.kid) return c; } catch (e) { } return null; }
function setCourseKey(c) { try { if (c) localStorage.setItem(KURS_KEY, JSON.stringify({ k: c.k, kid: c.kid, kurs: c.kurs || '', seit: c.seit || Date.now() })); else localStorage.removeItem(KURS_KEY); } catch (e) { } }
// Projekt beim Laden mit dem Kursschlüssel verbinden (ausdrücklich beendete Aufzeichnungen bleiben aus)
function applyCourseKey(p) {
  const c = courseKey(); if (!c) return;
  if (!p.rec) p.rec = { a: '', k: c.k, kid: c.kid, kurs: c.kurs };
  else if (!p.rec.k && !p.rec.off) Object.assign(p.rec, { k: c.k, kid: c.kid, kurs: c.kurs });
}
async function taskFromUrl() {
  const u = new URL(location.href), q = u.searchParams;
  const course = q.has('kurs') && q.has('k');
  if (q.get('abgabe') !== '1' && !course) return null;
  const t = { a: (q.get('a') || '').trim().slice(0, 120), k: (q.get('k') || '').trim(), kurs: (q.get('kurs') || '').trim().slice(0, 120), course: course && q.get('abgabe') !== '1', s: (q.get('s') || '').trim(),
    id: (q.get('id') || '').trim().slice(0, 60), frist: (q.get('frist') || '').trim() };
  if (t.frist && isNaN(Date.parse(t.frist))) t.frist = '';
  for (const n of ['s', 'id', 'frist']) if (!t[n]) delete t[n];
  for (const n of ['abgabe', 'a', 'k', 'kurs', 's', 'id', 'frist']) q.delete(n);
  history.replaceState(null, '', u.href);
  if (t.k) {
    try { await WBVerlauf.importPublic(t.k); t.kid = await WBVerlauf.kidOf(t.k); }
    catch (e) { toast((t.course ? 'Kurs-Code: ' : 'Aufgaben-Link: ') + e.message + (t.course ? '' : ' Der Verlauf wird deshalb unverschlüsselt aufgezeichnet.'), true); t.k = ''; }
  }
  if (!t.k) { delete t.k; delete t.kid; if (t.course) return null; }
  else { const old = courseKey(); if (!old || old.k !== t.k) setCourseKey({ k: t.k, kid: t.kid, kurs: t.kurs || (old && old.kurs) || '' }); }
  return t;
}
function recConfig(t) { return { a: t.a || '', ...(t.k ? { k: t.k, kid: t.kid } : {}), ...(t.kurs ? { kurs: t.kurs } : {}), ...(t.vs ? { vs: t.vs } : {}), ...(t.id ? { id: t.id } : {}), ...(t.frist ? { frist: t.frist } : {}) }; }
// Abgabefrist (44.4)
const fmtFrist = (f) => new Date(f).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const fristVorbei = (r) => !!(r && r.frist && Date.now() > Date.parse(r.frist));
function openCourse(t) {
  if (S.project.rec && !S.project.rec.off && S.project.rec.k !== t.k) { Object.assign(S.project.rec, { k: t.k, kid: t.kid, kurs: t.kurs }); save(); }
  if (!REC.active()) REC.enable(S.project, recConfig(t), S.project.rec ? 'an' : 'neu');
  save(); renderRecBadge();
  toastAction(`Kurs-Code${t.kurs ? ` „${t.kurs}“` : ''} gespeichert: Ab jetzt wird in allen Projekten in diesem Browser aufgezeichnet, wie dein Code entsteht, und der Verlauf in deinen ZIP-Dateien ist für die Lehrkraft verschlüsselt.`, 'Was wird gespeichert?', recDialog, 15000);
}
function recStartNote() { const r = S.project.rec; toastAction(`Für ${r && r.a ? `die Aufgabe „${r.a}“` : 'dieses Projekt'} wird aufgezeichnet, wie dein Code entsteht.` + (r && r.frist ? ` Abgabe bis ${fmtFrist(r.frist)}.` : ''), 'Was wird gespeichert?', recDialog, 12000); }
// Aufgabe ohne Vorlage oder für ein schon vorhandenes Projekt
function applyTask(task) {
  if (!task) return;
  if (REC.active()) { if (task.k && !S.project.rec.k) { Object.assign(S.project.rec, recConfig(task)); save(); renderRecBadge(); } return; }
  REC.enable(S.project, recConfig(task), 'neu'); save(); renderRecBadge(); recStartNote();
}
function openTask(task) {
  const src = 'abgabe:' + WBShare.fingerprint((task.a || '') + '|' + (task.k || ''));
  const mine = Object.values(readLib().projects).filter(q => q.src === src).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0];
  syncEditor(); save();
  if (mine) { if (mine.id !== S.project.id) loadProject(mine); applyTask(task); toast(`Weiter mit „${S.project.name}“.`); return; }
  loadProject({ name: uniqueProjectName(task.a || 'Abgabe'), classes: [], src, rec: recConfig(task), recWhy: 'neu' });
  recStartNote();
}
function renderRecBadge() {
  const b = $('recBadge'); if (!b) return;
  const on = REC.active();
  b.hidden = !on;
  if (on) b.title = 'Der Entstehungsverlauf wird aufgezeichnet' + (S.project.rec.k ? ' und für die Lehrkraft verschlüsselt' : '') + '.' + (S.project.rec.frist ? ` Abgabe bis ${fmtFrist(S.project.rec.frist)}.` : '') + ' Antippen: ansehen, was gespeichert wird.';
}
const fmtTime = (ms) => new Date(ms).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' });
const fmtDur = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
// Transparenz (43.1–43.3): was aufgezeichnet wird, der eigene Verlauf, Löschen und Beenden
function recDialog() {
  syncEditor(); save();
  const info = REC.info();
  const wrap = document.createElement('div'); wrap.className = 'helpgrid recview';
  const what = `<p><b>Was wird gespeichert?</b> Nur Änderungen an diesem Projekt: was du schreibst, löschst und einfügst (mit Uhrzeit), wann du übersetzt (mit Fehlermeldung) und welche Methoden du aufrufst. <b>Nicht</b> gespeichert werden Tastenanschläge außerhalb des Editors, andere Tabs oder Apps, Bildschirm, Kamera, Standort oder Namen.</p>
  <p><b>Wo?</b> Nur hier im Browser und in der ZIP-Datei, die du abgibst. Es gibt keinen Server, nichts wird übertragen. Die Lehrkraft sieht den Verlauf erst, wenn du ihr die ZIP gibst.</p>
  <p><b>Wozu?</b> Damit sichtbar wird, wie deine Lösung entstanden ist. Auffälligkeiten sind ein Anlass für ein Gespräch, keine Note.</p>`;
  if (!info || !info.on) {
    wrap.innerHTML = what + `<p>Die Aufzeichnung ist ${info ? 'ausgeschaltet' : 'für dieses Projekt nicht eingeschaltet'}. Schaltest du sie ein, beginnt der Verlauf mit dem jetzigen Stand.</p>`;
    openModal({ title: 'Entstehung aufzeichnen', body: wrap, wide: true, actions: [{ label: 'Abbrechen' }, { label: 'Aufzeichnung starten', primary: true, action: () => { REC.enable(S.project, { ...(S.project.rec || {}) }, info ? 'an' : 'neu'); save(); renderRecBadge(); toast('Die Aufzeichnung läuft.'); } }] });
    return;
  }
  const r = info.rec, seg = info.seg;
  const st = WBVerlauf.analyse(seg);
  const names = new Map(); for (const c of seg.base) names.set(c.id, c.name); for (const e of seg.ev) if (e.k === 'neu' || e.k === 'nm') names.set(e.c, e.n); for (const c of S.project.classes) names.set(c.id, c.name);
  const nameOf = (id) => names.get(id) || 'Klasse';
  const ck = courseKey();
  const key = (r.k ? `<p><b>Verschlüsselt für die Lehrkraft</b> (Schlüssel ${esc(r.kid || '')}). In der ZIP kann nur sie den Verlauf öffnen. Hier siehst du ihn trotzdem vollständig.</p>` : '<p><b>Unverschlüsselt:</b> Dieses Projekt hat keinen Schlüssel der Lehrkraft. Der Verlauf liegt lesbar in der ZIP.</p>') +
    (ck ? `<p><b>Kurs-Code${ck.kurs ? ` „${esc(ck.kurs)}“` : ''}:</b> gilt seit ${esc(fmtTime(ck.seit))} für alle Projekte in diesem Browser. Solange er gilt, lassen sich nur ZIP-Dateien mit Verlauf laden, keine einzelnen .java-Dateien, und „Als ZIP herunterladen“ speichert eine geschützte .wbj-Datei (verschlüsselt mit dem Schlüssel des Schulservers).</p>` : '');
  wrap.innerHTML = (r.a ? `<p><b>Aufgabe:</b> ${esc(r.a)}${r.id ? ` (${esc(r.id)})` : ''}</p>` : '') + (r.frist ? `<p><b>Abgabe bis:</b> ${esc(fmtFrist(r.frist))}${fristVorbei(r) ? ' – <b>die Frist ist abgelaufen</b>' : ''}</p>` : '') + (r.kurs && !ck ? `<p><b>Kurs:</b> ${esc(r.kurs)}</p>` : '') + key + what +
    `<table class="rectab"><tr><td>Beginn</td><td>${esc(fmtTime(seg.start))} (${esc(WBVerlauf.WHY[seg.why] || seg.why)})</td></tr>
    <tr><td>Sitzungen</td><td>${st.sitzungen}</td></tr><tr><td>Aktive Zeit</td><td>${esc(fmtDur(st.aktivMs))}</td></tr>
    <tr><td>Geschrieben / gelöscht</td><td>${st.geschrieben} / ${st.geloescht} Zeichen</td></tr>
    <tr><td>Eingefügt</td><td>${st.einfuegen.anzahl}× (von außen ${st.einfuegen.extern}, aus dem Projekt ${st.einfuegen.intern}, aus der Vorlage ${st.einfuegen.vorlage} Zeichen)</td></tr>
    <tr><td>Übersetzt</td><td>${st.uebersetzt.ok} ohne, ${st.uebersetzt.fehler} mit Fehlern</td></tr>
    ${info.prev.length ? `<tr><td>Frühere Teile</td><td>${info.prev.length} (aus einer ZIP übernommen${info.prev.some(t => t.enc) ? ', verschlüsselt: nur die Lehrkraft kann sie lesen' : ''})</td></tr>` : ''}
    <tr><td>Größe</td><td>${Math.ceil(info.size / 1024)} KB</td></tr></table>`;
  const list = document.createElement('ol'); list.className = 'reclist'; list.reversed = true;
  const ev = seg.ev.slice(-300).reverse();
  for (const e of ev) { const li = document.createElement('li'); li.textContent = new Date(seg.start + e.t).toLocaleTimeString('de-DE') + ' · ' + WBVerlauf.describe(e, nameOf); if (e.k === 'paste' && e.o === 'extern') li.className = 'ext'; list.appendChild(li); }
  if (!ev.length) list.innerHTML = '<li>Noch keine Schritte.</li>';
  const h = document.createElement('p'); h.innerHTML = `<b>Dein Verlauf</b> (neueste zuerst${seg.ev.length > 300 ? ', die letzten 300 von ' + seg.ev.length : ''}):`;
  wrap.append(h, list);
  const ctl = openModal({ title: 'Entstehungsverlauf', body: wrap, wide: true, actions: [
    { label: 'Verlauf löschen', action: () => { confirmModal('Verlauf löschen?', 'Der bisherige Verlauf wird gelöscht. Die Aufzeichnung läuft weiter, und in der Abgabe steht, dass gelöscht wurde.', 'Löschen', () => { REC.clear(); toast('Der Verlauf wurde gelöscht.'); }); } },
    ...(ck ? [{ label: 'Kurs-Code entfernen', action: () => { confirmModal('Kurs-Code entfernen?', 'Neue Projekte werden dann nicht mehr aufgezeichnet. Projekte, die schon aufzeichnen, zeichnen weiter auf, bis du dort die Aufzeichnung beendest.', 'Entfernen', () => { setCourseKey(null); toast('Der Kurs-Code wurde entfernt.'); }); } }] : []),
    { label: 'Aufzeichnung beenden', action: () => { confirmModal('Aufzeichnung beenden?', 'Ab jetzt wird nichts mehr aufgezeichnet. Der bisherige Verlauf bleibt in der Abgabe, zusammen mit dem Hinweis, dass die Aufzeichnung beendet wurde.', 'Beenden', () => { REC.disable(); save(); renderRecBadge(); toast('Die Aufzeichnung ist beendet.'); }); } },
    { label: 'Schließen', primary: true }] });
  return ctl;
}

// ---- Klasse aus anderem Projekt übernehmen (Punkt 27)
function importClassDialog() {
  syncEditor(); save();
  const others = Object.values(readLib().projects).filter(p => p.id !== S.project.id && p.classes.length).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  if (!others.length) { toast('Es gibt kein anderes Projekt mit Klassen. Öffne zuerst ein Beispiel oder importiere ein Projekt.', true); return; }
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  wrap.innerHTML = `<div class="field"><label for="icProj">Aus Projekt</label><select id="icProj">${others.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${p.classes.length})</option>`).join('')}</select></div><div class="plist ic-list" id="icList"></div><p class="doc" id="icNote" style="margin:0"></p>`;
  const sel = wrap.querySelector('#icProj'), list = wrap.querySelector('#icList'), note = wrap.querySelector('#icNote');
  const render = () => {
    const src = others.find(p => p.id === sel.value); list.innerHTML = '';
    for (const c of src.classes) {
      const clash = classByName(c.name);
      const row = document.createElement('label'); row.className = 'prow ic-row';
      row.innerHTML = `<input type="checkbox" value="${esc(c.id)}"${clash ? '' : ' checked'}><div class="pinfo"><b>${esc(c.name)}</b><span>${c.pkg ? 'Paket ' + esc(c.pkg) + ' · ' : ''}${c.code.split('\n').length} Zeilen${clash ? ' · <em class="ic-clash">ersetzt die vorhandene Klasse ' + esc(c.name) + '</em>' : ''}</span></div>`;
      list.appendChild(row);
    }
    note.textContent = 'Die Klassen werden kopiert (das andere Projekt bleibt unverändert) und behalten ihr Paket. Bilder und Klänge, deren Dateiname im Quelltext vorkommt, kommen mit.';
  };
  sel.addEventListener('change', render); render();
  openModal({ title: 'Klasse aus anderem Projekt übernehmen', body: wrap, wide: true, actions: [{ label: 'Abbrechen' }, { label: 'Übernehmen', primary: true, action: () => {
    const src = others.find(p => p.id === sel.value);
    const ids = [...list.querySelectorAll('input:checked')].map(i => i.value);
    if (!ids.length) { toast('Wähle mindestens eine Klasse aus.', true); return true; }
    const r = copyClasses(src, src.classes.filter(c => ids.includes(c.id)));
    toast(`${r.added + r.replaced} Klasse${r.added + r.replaced === 1 ? '' : 'n'} aus „${src.name}“ übernommen${r.replaced ? ` (${r.replaced} ersetzt)` : ''}${r.files ? `, dazu ${r.files} Bild-/Klangdatei${r.files === 1 ? '' : 'en'}` : ''}. Jetzt „Übersetzen“.`);
  } }] });
}
function copyClasses(src, list) {
  const res = { added: 0, replaced: 0, files: 0 };
  S.project.files = S.project.files || [];
  REC.note({ k: 'imp', o: 'projekt', n: list.map(c => c.name) });
  for (const c of list) {
    const ex = classByName(c.name);
    if (ex) { ex.code = c.code; ex.pkg = c.pkg || ''; refreshInfo(ex); S.status[ex.id] = { dirty: true }; res.replaced++; continue; }
    const pos = (c.pkg || '') === S.curPkg ? freeSpot() : { x: c.x ?? 40, y: c.y ?? 40 };
    const n = { id: newId(), name: c.name, pkg: c.pkg || '', code: c.code, x: pos.x, y: pos.y };
    S.project.classes.push(n); refreshInfo(n); S.status[n.id] = { dirty: true }; res.added++;
    for (let q = n.pkg; q; q = parentPkg(q)) if (!S.project.pkgs[q] && src.pkgs && src.pkgs[q]) S.project.pkgs[q] = { ...src.pkgs[q] };
  }
  for (const f of src.files || []) if (!S.project.files.some(g => g.name === f.name) && list.some(c => c.code.includes(f.name) || c.code.includes(f.name.split('/').pop()))) { S.project.files.push({ ...f }); res.files++; }
  if (res.files) preloadAssets();
  S.compiledOnce = false; save(); renderDiagram();
  return res;
}

// ---- Mehrere Projekte gleichzeitig (Punkt 27): jedes Browser-Tab hat sein eigenes Projekt
// Das Tab merkt sich sein Projekt in sessionStorage (übersteht Neuladen). Ist dasselbe Projekt
// in zwei Tabs offen, warnt die Werkbank, weil sich die Änderungen sonst gegenseitig überschreiben.
const TAB_KEY = 'javawerkbank.tabProject';
const TAB_ID = Math.random().toString(36).slice(2);
const tabChan = (() => { try { return new BroadcastChannel('javawerkbank'); } catch (e) { return null; } })();
const tabWarned = new Set();
function tabRemember() { try { sessionStorage.setItem(TAB_KEY, S.project.id); } catch (e) { } }
function tabAnnounce() { tabRemember(); if (tabChan) tabChan.postMessage({ t: 'open', id: S.project.id, tab: TAB_ID }); }
function tabWarn(name) {
  if (tabWarned.has(S.project.id)) return; tabWarned.add(S.project.id);
  toastAction(`„${name}“ ist auch in einem anderen Tab geöffnet. Arbeite nur in einem Tab daran, sonst überschreiben sich die Änderungen.`, 'Kopie anlegen', saveAsDialog, 14000);
}
if (tabChan) tabChan.addEventListener('message', (ev) => {
  const m = ev.data || {}; if (m.tab === TAB_ID || !S.project) return;
  if (m.t === 'open' && m.id === S.project.id) { tabChan.postMessage({ t: 'here', id: m.id, tab: TAB_ID }); tabWarn(S.project.name); }
  else if (m.t === 'here' && m.id === S.project.id) tabWarn(S.project.name);
});
function openInNewTab(id) {
  syncEditor(); save();
  const w = window.open(hereUrl() + '#open=' + encodeURIComponent(id), '_blank');
  if (!w) toast('Der Browser hat das neue Tab blockiert. Erlaube Pop-ups für die Werkbank.', true);
}
function tabStartProject(lib) {
  const m = /(?:^#|&)open=([^&]+)/.exec(location.hash);
  if (m) { history.replaceState(null, '', hereUrl()); const p = lib.projects[decodeURIComponent(m[1])]; if (p) return p; }
  let id = null; try { id = sessionStorage.getItem(TAB_KEY); } catch (e) { }
  return id && lib.projects[id] ? lib.projects[id] : null;
}

// ---- Drucken / PDF (Punkt 26): Quelltext mit Zeilennummern und Klassendiagramm
// Baut die Druckseiten in #printRoot und ruft window.print() auf; im Druckdialog lässt sich
// überall „Als PDF sichern“ wählen (auf dem iPad: Teilen › Drucken › Aufziehen bzw. Teilen).
function printDialog(opts = {}) {
  syncEditor();
  const cls = S.project.classes.slice().sort((a, b) => (a.pkg || '').localeCompare(b.pkg || '') || a.name.localeCompare(b.name));
  const only = opts.only ? classById(opts.only) : null;
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  wrap.innerHTML = `<div class="pr-opts">
      <label class="chk"><input type="checkbox" id="prDiag"${only ? '' : ' checked'}> Klassendiagramm${S.curPkg ? ' (Paket ' + esc(S.curPkg) + ')' : ''}</label>
      <label class="chk"><input type="checkbox" id="prSrc" checked> Quelltext</label>
      <label class="chk"><input type="checkbox" id="prNums" checked> mit Zeilennummern</label>
      <label class="chk"><input type="checkbox" id="prColor"${SET.printColor === false ? '' : ' checked'}> farbig hervorgehoben</label>
      <label class="chk"><input type="checkbox" id="prBreak"${SET.printBreak ? ' checked' : ''}> jede Klasse auf einer neuen Seite</label>
    </div>
    <div class="field"><label for="prName">Name (Kopfzeile)</label><input id="prName" autocomplete="name" placeholder="optional, z. B. für eine Abgabe"></div>
    <div class="plist pr-list" id="prList" aria-label="Klassen">${cls.map(c => `<label class="prow"><input type="checkbox" value="${esc(c.id)}"${!only || only.id === c.id ? ' checked' : ''}><div class="pinfo"><b>${esc(c.name)}</b><span>${c.pkg ? 'Paket ' + esc(c.pkg) + ' · ' : ''}${c.code.split('\n').length} Zeilen</span></div></label>`).join('') || '<p class="doc" style="margin:8px">Das Projekt hat noch keine Klassen.</p>'}</div>
    <p class="doc" style="margin:0">Im Druckdialog kannst du statt eines Druckers auch „Als PDF speichern“ wählen. Auf dem iPad: im Druckdialog auf „Teilen“ (bzw. die Vorschau mit zwei Fingern aufziehen), dann in „Dateien“ sichern.</p>`;
  wrap.querySelector('#prName').value = SET.printName || '';
  const g = (id) => wrap.querySelector('#' + id);
  const syncList = () => { g('prList').style.opacity = g('prSrc').checked ? '' : '.45'; };
  g('prSrc').addEventListener('change', syncList);
  openModal({ title: only ? `Drucken: ${only.name}` : 'Drucken / als PDF', body: wrap, wide: true, actions: [{ label: 'Abbrechen' }, { label: 'Drucken …', primary: true, action: () => {
    const o = { diagram: g('prDiag').checked, source: g('prSrc').checked, nums: g('prNums').checked, color: g('prColor').checked, pageBreak: g('prBreak').checked, name: g('prName').value.trim(), ids: [...g('prList').querySelectorAll('input:checked')].map(i => i.value) };
    if (!o.diagram && !(o.source && o.ids.length)) { toast('Wähle das Diagramm oder mindestens eine Klasse aus.', true); return true; }
    SET.printName = o.name; SET.printColor = o.color; SET.printBreak = o.pageBreak;
    try { localStorage.setItem(SETTINGS, JSON.stringify(SET)); } catch (e) { }
    setTimeout(() => printNow(o), 0);
  } }] });
}
function buildPrint(o) {
  const root = $('printRoot'); root.innerHTML = '';
  const date = new Date().toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  const head = () => { const h = document.createElement('header'); h.className = 'pr-head'; h.innerHTML = `<span><b>${esc(S.project.name)}</b>${o.name ? ' · ' + esc(o.name) : ''}</span><span>${esc(date)}</span>`; return h; };
  root.appendChild(head());
  if (o.diagram) {
    const sec = document.createElement('section'); sec.className = 'pr-diagram';
    sec.innerHTML = `<h2>Klassendiagramm${S.curPkg ? ' – Paket ' + esc(S.curPkg) : ''}</h2>`;
    const zl = $('zoomLayer'), w = parseFloat(zl.style.width) || zl.scrollWidth, h = parseFloat(zl.style.height) || zl.scrollHeight;
    // Duplikate der Marker-IDs vermeiden (das Original ist beim Drucken ausgeblendet)
    const html = zl.innerHTML.replace(/id="m(Inherit|Uses)"/g, 'id="pm$1"').replace(/url\(#m(Inherit|Uses)\)/g, 'url(#pm$1)').replace(/\sid="(?!pm)[^"]*"/g, '');
    const fit = document.createElement('div'); fit.className = 'pr-fit';
    const inner = document.createElement('div'); inner.className = 'pr-zoom'; inner.style.width = w + 'px'; inner.style.height = h + 'px'; inner.innerHTML = html;
    for (const el of inner.querySelectorAll('.hit, .rubber, .hint-empty, [tabindex]')) { if (el.matches('.hit, .rubber, .hint-empty')) el.remove(); else el.removeAttribute('tabindex'); }
    for (const el of inner.querySelectorAll('.selected')) el.classList.remove('selected');
    const scale = Math.min(1, 700 / w, 900 / h);
    inner.style.transform = `scale(${scale})`; fit.style.height = Math.ceil(h * scale) + 'px'; fit.style.width = Math.ceil(w * scale) + 'px';
    fit.appendChild(inner); sec.appendChild(fit); root.appendChild(sec);
  }
  if (o.source) {
    const list = S.project.classes.filter(c => o.ids.includes(c.id)).sort((a, b) => (a.pkg || '').localeCompare(b.pkg || '') || a.name.localeCompare(b.name));
    list.forEach((c, i) => {
      const sec = document.createElement('section'); sec.className = 'pr-src' + (o.pageBreak && (i > 0 || o.diagram) ? ' pr-break' : '') + (o.color ? '' : ' pr-plain') + (o.nums ? '' : ' pr-nonum');
      const lines = highlight(c.code.replace(/\s+$/, ''));
      sec.innerHTML = `<h2>${esc((c.pkg ? c.pkg.replace(/\./g, '/') + '/' : '') + c.name)}.java</h2><div class="pr-code">${lines.map((l, n) => `<div class="pl"><span class="pn">${n + 1}</span><span class="pt">${l || ' '}</span></div>`).join('')}</div>`;
      root.appendChild(sec);
    });
  }
  return root;
}
function printNow(o) {
  buildPrint(o);
  const r = document.documentElement, theme = r.getAttribute('data-theme');
  r.setAttribute('data-theme', 'light'); document.body.classList.add('printing');
  const done = () => { window.removeEventListener('afterprint', done); document.body.classList.remove('printing'); if (theme) r.setAttribute('data-theme', theme); else r.removeAttribute('data-theme'); };
  window.addEventListener('afterprint', done);
  try { window.print(); } catch (e) { toast('Drucken ist in dieser Ansicht nicht möglich. Öffne die Werkbank direkt im Browser.', true); done(); }
}
// Drucken über das Browsermenü: Diagramm und ganzer Quelltext statt der Bedienoberfläche
window.addEventListener('beforeprint', () => {
  if (document.body.classList.contains('printing')) return;
  syncEditor();
  buildPrint({ diagram: true, source: true, nums: true, color: SET.printColor !== false, pageBreak: !!SET.printBreak, name: SET.printName || '', ids: S.project.classes.map(c => c.id) });
  document.body.classList.add('printing');
  window.addEventListener('afterprint', function f() { window.removeEventListener('afterprint', f); document.body.classList.remove('printing'); });
});
document.addEventListener('keydown', (ev) => { if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && (ev.key === 'p' || ev.key === 'P')) { ev.preventDefault(); if (!modals.length) printDialog(S.editing ? { only: S.editing } : {}); } });

// ---- Bilder und Klänge im Projekt (als data:-URL gespeichert, im ZIP als Dateien)
const IMG_EXT = /\.(png|gif|jpe?g|bmp|webp|svg)$/i, SND_EXT = /\.(wav|mp3|ogg|oga|m4a|aac|flac)$/i;
const assetKind = (n) => IMG_EXT.test(n) ? 'image' : SND_EXT.test(n) ? 'audio' : null;
function mimeOf(n) {
  const e = n.split('.').pop().toLowerCase();
  return { png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml', wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac' }[e] || 'application/octet-stream';
}
const normPath = (n) => String(n).replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/^\/+/, '').toLowerCase();
// Sucht eine Datei wie Java relativ zum Projektordner; der Ordner darf auch fehlen ("sprites/ball.gif" findet "ball.gif")
function findAsset(name) {
  const files = (S.project && S.project.files) || []; if (!files.length) return null;
  const n = normPath(name), base = n.split('/').pop();
  const f = files.find(x => normPath(x.name) === n) || files.find(x => normPath(x.name).split('/').pop() === base);
  return f ? { kind: assetKind(f.name), url: f.data, w: f.w || 0, h: f.h || 0, name: f.name } : null;
}
function preloadAssets() { for (const f of (S.project && S.project.files) || []) if (assetKind(f.name) === 'image' && gfx.image) gfx.image(f.data); }
function imageSize(url) { return new Promise((res) => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res({ w: 0, h: 0 }); im.src = url; }); }
async function assetFromData(name, data) {
  const f = { name, data, size: Math.round((data.length - data.indexOf(',') - 1) * 0.75) };
  if (assetKind(name) === 'image') Object.assign(f, await imageSize(data));
  return f;
}
const readDataUrl = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
const MAX_ASSET = 2 * 1024 * 1024;
async function addAssetFiles(list) {
  let n = 0;
  for (const file of list) {
    if (!assetKind(file.name)) { toast(`„${file.name}“ ist kein Bild oder Klang (png, gif, jpg, wav, mp3, ogg …).`, true); continue; }
    if (file.size > MAX_ASSET) { toast(`„${file.name}“ ist zu groß (${Math.round(file.size / 1024)} KB, höchstens 2 MB). Bitte verkleinern.`, true); continue; }
    let data; try { data = await readDataUrl(file); } catch (e) { toast(`„${file.name}“ konnte nicht gelesen werden.`, true); continue; }
    if (!data.startsWith('data:' + mimeOf(file.name))) data = 'data:' + mimeOf(file.name) + data.slice(data.indexOf(';'));
    const f = await assetFromData(file.name, data);
    const files = S.project.files || (S.project.files = []);
    const i = files.findIndex(x => x.name.toLowerCase() === file.name.toLowerCase());
    if (i >= 0) files[i] = f; else files.push(f);
    n++;
  }
  if (n) { preloadAssets(); if (save()) toast(`${n} Datei${n === 1 ? '' : 'en'} zum Projekt hinzugefügt.`); }
  return n;
}
function assetsDialog() {
  const wrap = document.createElement('div'); wrap.style.display = 'contents';
  const p = document.createElement('p'); p.className = 'doc'; p.style.margin = '0';
  p.innerHTML = 'Bilder und Klänge werden mit dem Projekt gespeichert und im ZIP mitexportiert. Im Programm nennst du sie beim Dateinamen, z. B. <code>p.image("ball.png", 0.5, 0.5)</code>, <code>new Turtle("hase.gif")</code> oder <code>new SoundPlayer("ton.wav").play()</code>.';
  const list = document.createElement('div'); list.className = 'plist';
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,audio/*,.wav,.mp3,.ogg,.gif,.png,.jpg'; inp.multiple = true; inp.hidden = true;
  inp.addEventListener('change', async () => { const fs = [...inp.files]; inp.value = ''; await addAssetFiles(fs); render(); });
  wrap.append(p, list, inp);
  const render = () => {
    const files = S.project.files || [];
    list.innerHTML = '';
    if (!files.length) { const e = document.createElement('div'); e.className = 'prow'; e.innerHTML = '<div class="pinfo"><span>Noch keine Dateien. Mit „Datei hinzufügen …“ wählst du Bilder (png, gif, jpg) oder Klänge (wav, mp3, ogg) aus.</span></div>'; list.appendChild(e); }
    for (const f of files) {
      const row = document.createElement('div'); row.className = 'prow';
      const kind = assetKind(f.name);
      const prev = document.createElement(kind === 'image' ? 'img' : 'button');
      if (kind === 'image') { prev.src = f.data; prev.alt = ''; prev.className = 'athumb'; }
      else { prev.type = 'button'; prev.className = 'btn small'; prev.textContent = '▶'; prev.title = 'Anhören'; prev.setAttribute('aria-label', 'Anhören'); prev.addEventListener('click', () => { const a = new Audio(f.data); a.play().catch(() => { }); }); }
      const info = document.createElement('div'); info.className = 'pinfo';
      info.innerHTML = `<b>${esc(f.name)}</b><span>${kind === 'image' ? `Bild ${f.w || '?'} × ${f.h || '?'} px` : 'Klang'} · ${Math.max(1, Math.round((f.size || 0) / 1024))} KB</span>`;
      const del = document.createElement('button'); del.type = 'button'; del.className = 'btn small ghost'; del.textContent = 'Löschen';
      del.addEventListener('click', () => {
        if (del.dataset.confirm !== '1') { del.dataset.confirm = '1'; del.textContent = 'Wirklich löschen?'; del.style.color = 'var(--err)'; return; }
        S.project.files = files.filter(x => x !== f); save(); render();
      });
      row.append(prev, info, del); list.appendChild(row);
    }
  };
  render();
  openModal({ title: 'Bilder und Klänge im Projekt', body: wrap, wide: true, actions: [{ label: 'Datei hinzufügen …', action: () => { inp.click(); return true; } }, { label: 'Schließen', primary: true }] });
}

// ---- ZIP (BlueJ-kompatibel: .java-Dateien + package.bluej)
function zipLib() { if (!window.JSZip) { toast('ZIP-Funktion konnte nicht geladen werden (Internetverbindung?).', true); return null; } return window.JSZip; }
function safeFileName(s) { return (s || 'Projekt').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'Projekt'; }
function packageBluej(pkg = '') {
  const typeOf = (c) => { const i = S.info[c.id] || {}; return i.test ? (/org\.junit\.jupiter/.test(c.code) ? 'UnitTestTargetJunit5' : 'UnitTestTargetJunit4') : i.kind === 'interface' ? 'InterfaceTarget' : i.kind === 'enum' ? 'EnumTarget' : i.abstract ? 'AbstractTarget' : 'ClassTarget'; };
  const cls = S.project.classes.filter(c => (c.pkg || '') === pkg);
  const subs = allPackages().filter(p => p && parentPkg(p) === pkg);
  const lines = ['#BlueJ package file', '#Erstellt mit der Java-Werkbank', 'package.editor.height=600', 'package.editor.width=900', 'package.numDependencies=0', `package.numTargets=${cls.length + subs.length}`, 'package.showExtends=true', `package.showUses=${SET.showUses !== false}`];
  if (!pkg) { const rp = S.project.readmePos || { x: 6, y: 6 }; lines.push('readme.height=58', 'readme.name=@README', 'readme.width=47', `readme.x=${Math.round(rp.x)}`, `readme.y=${Math.round(rp.y)}`); }
  const notes = (S.project.notes || []).filter(n => (n.pkg || '') === pkg);
  if (notes.length) lines.push(...WBDiag.notesLines(notes));
  const t = (n, name, type, x, y) => lines.push(`target${n}.height=${BOX_H}`, `target${n}.name=${name}`, ...(type === 'PackageTarget' ? [] : [`target${n}.showInterface=false`]), `target${n}.type=${type}`, `target${n}.width=${BOX_W}`, `target${n}.x=${Math.round(x)}`, `target${n}.y=${Math.round(y)}`);
  cls.forEach((c, i) => { t(i + 1, c.name, typeOf(c), c.x, c.y); const a = (S.info[c.id] || {}).test && /Test$/.test(c.name) && cls.find(k => k.name === c.name.slice(0, -4)); if (a) lines.push(`target${i + 1}.association=${a.name}`); });
  subs.forEach((p, i) => { const pos = pkgPos(p); t(cls.length + i + 1, simplePkg(p), 'PackageTarget', pos.x, pos.y); });
  return lines.join('\n') + '\n';
}
// Geschützte Datei (.wbj) statt offener ZIP, solange der Kurs-Code gilt; gespeichert wird immer
async function protectZip(z) {
  if (!schutzAktiv()) return z;
  try {
    const r = await SCHUTZ.protect(await z.blob.arrayBuffer());
    if (r.geaendert) toast('Hinweis: Der Schlüssel auf dem Schulserver hat sich geändert. Ab jetzt wird mit dem neuen Schlüssel gespeichert.', true);
    if (r.quelle === 'gemerkt') toast('Der Schulserver ist nicht erreichbar. Die Datei wird mit dem zuletzt gemerkten Schulschlüssel geschützt.');
    if (r.quelle === 'ersatz') toast('Der Schulserver ist nicht erreichbar, und dieser Browser kennt noch keinen Schulschlüssel. Die Datei wird trotzdem gespeichert, mit dem eingebauten Ersatzschlüssel; deine Lehrkraft sieht das.', true);
    return { blob: new Blob([r.bytes], { type: 'application/octet-stream' }), name: z.name.replace(/\.zip$/i, '') + WBSchutz.EXT, geschuetzt: true };
  } catch (e) { toast('Die Datei konnte nicht geschützt werden (' + e.message + '). Sie wird als offene ZIP gespeichert.', true); return z; }
}
async function exportZip() {
  const z = await protectZip(await makeZip() || {}); if (!z || !z.blob) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(z.blob); a.download = z.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  backup.edits = 0; backup.at = Date.now();
  toast(`„${z.name}“ wird heruntergeladen.`);
}
// Teilen über das Teilen-Menü des Geräts (AirDrop, Teams, Moodle, IServ …)
function canShareFiles() { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File(['x'], 'x.zip', { type: 'application/zip' })] })); } catch (e) { return false; } }
async function shareZip() {
  const z = await protectZip(await makeZip() || {}); if (!z || !z.blob) return;
  const file = new File([z.blob], z.name, { type: z.geschuetzt ? 'application/octet-stream' : 'application/zip' });
  try { await navigator.share({ files: [file], title: S.project.name, text: `Java-Projekt „${S.project.name}“ (Java-Werkbank, auch in BlueJ zu öffnen)` }); backup.edits = 0; backup.at = Date.now(); }
  catch (e) { if (e && e.name !== 'AbortError') { toast('Teilen ging nicht – die ZIP-Datei wird stattdessen heruntergeladen.', true); exportZip(); } }
}
async function makeZip() {
  syncEditor(); save();
  const Z = zipLib(); if (!Z) return null;
  const zip = new Z(); const dir = safeFileName(S.project.name);
  const folder = zip.folder(dir);
  const pdir = (p) => p ? p.replace(/\./g, '/') + '/' : '';
  for (const c of S.project.classes) folder.file(`${pdir(c.pkg || '')}${c.name}.java`, c.code);
  for (const f of S.project.files || []) { const i = f.data.indexOf(','); folder.file(f.name, f.data.slice(i + 1), { base64: true }); }
  folder.file('package.bluej', packageBluej(''));
  if (fristVorbei(S.project.rec) && REC.active()) toast(`Die Abgabefrist (${fmtFrist(S.project.rec.frist)}) ist abgelaufen. Die ZIP wird trotzdem gespeichert; deine Lehrkraft sieht, wann sie entstanden ist.`, true);
  try { const v = await REC.exportFile(); if (v) folder.file(WBVerlauf.FILE, v); }
  catch (e) { toast('Der Verlauf konnte nicht verschlüsselt werden: ' + e.message + ' Die ZIP enthält ihn deshalb nicht.', true); }
  for (const p of allPackages()) folder.file(pdir(p) + 'package.bluej', packageBluej(p));
  folder.file('README.TXT', (S.project.readme ? S.project.readme.replace(/\s*$/, '\n') : WBDiag.README_TEMPLATE.replace('PROJEKTBEZEICHNUNG:', 'PROJEKTBEZEICHNUNG: ' + S.project.name)).replace(/\r?\n/g, '\r\n'));
  try { return { blob: await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), name: dir + '.zip' }; }
  catch (e) { toast('ZIP konnte nicht erstellt werden: ' + e.message, true); return null; }
}
async function importZip(file) {
  const Z = zipLib(); if (!Z) return;
  let zip;
  if (window.WBSchutz && WBSchutz.isProtected(new Uint8Array(await file.slice(0, WBSchutz.MAGIC.length).arrayBuffer()))) {
    if (!SCHUTZ) { toast(`„${file.name}“ ist geschützt, kann hier aber nicht geöffnet werden.`, true); return; }
    try {
      const r = await SCHUTZ.unprotect(await file.arrayBuffer());
      for (const w of r.warnungen) toast(w, true);
      file = new File([r.bytes], file.name.replace(/\.wbj$/i, '.zip'), { type: 'application/zip' });
    } catch (e) { toast(`„${file.name}“ lässt sich nicht öffnen: ${e.message}`, true); return; }
  }
  try { zip = await Z.loadAsync(file); } catch (e) { toast(`„${file.name}“ ist keine gültige ZIP-Datei.`, true); return; }
  const entries = Object.values(zip.files).filter(f => !f.dir && !/(^|\/)__MACOSX\//.test(f.name) && !/(^|\/)\./.test(f.name.split('/').pop()));
  // Start-ZIP der Lehrkraft (44.4): Verlauf ohne Teile mit signierter Vorlage → wie ein Aufgaben-Link
  const startEntry = entries.filter(f => f.name.split('/').pop() === WBVerlauf.FILE).sort((a, b) => a.name.length - b.name.length)[0];
  if (startEntry) {
    let vf = null; try { vf = WBVerlauf.parseFile(await startEntry.async('string')); } catch (e) { }
    if (vf && !vf.teile.length && vf.start && vf.start.p) { await openStartZip(vf, file.name); return; }
  }
  const javas = entries.filter(f => /\.java$/i.test(f.name));
  if (!javas.length) { toast(`In „${file.name}“ wurden keine .java-Dateien gefunden.`, true); return; }
  const dirOf = (n) => n.includes('/') ? n.slice(0, n.lastIndexOf('/') + 1) : '';
  const bluejs = entries.filter(f => /(^|\/)package\.bluej$/i.test(f.name)).sort((a, b) => a.name.length - b.name.length);
  let root = bluejs.length ? dirOf(bluejs[0].name) : null;
  if (root === null) {
    // ohne package.bluej: Wurzel = Ordner der Datei ohne den Paketpfad aus ihrer package-Zeile
    const counts = {};
    for (const j of javas) {
      const pk = quickInfo(await j.async('string')).pkg || '', d = dirOf(j.name), tail = pk ? pk.replace(/\./g, '/') + '/' : '';
      const r = tail && d.endsWith(tail) ? d.slice(0, d.length - tail.length) : d;
      counts[r] = (counts[r] || 0) + 1;
    }
    root = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.length - b.length)[0];
  }
  // Unterordner sind Pakete (a/b/ → a.b); Ordner, die kein gültiger Paketname sind (z. B. +libs, doc), werden übersprungen
  const pkgOf = (n) => { const rel = dirOf(n).slice(root.length).replace(/\/$/, ''); return rel ? rel.split('/') : []; };
  const okPkg = (parts) => parts.every(x => /^[A-Za-z_]\w*$/.test(x));
  const chosen = javas.filter(j => j.name.startsWith(root) && okPkg(pkgOf(j.name)));
  const skipped = javas.length - chosen.length;
  const posBy = {}, notes = [];   // Paket -> Positionen aus seiner package.bluej; Notizen der Werkbank
  let readmePos = null;
  for (const b of bluejs) if (b.name.startsWith(root) && okPkg(pkgOf(b.name))) {
    const pk = pkgOf(b.name).join('.'), info = WBDiag.parseBluej(await b.async('string'));
    posBy[pk] = info.pos;
    for (const n of info.notes) notes.push({ ...n, pkg: pk });
    if (!pk && info.readme) readmePos = info.readme;
  }
  const readmeEntry = entries.find(f => f.name.toLowerCase() === (root + 'readme.txt').toLowerCase());
  let readme = readmeEntry ? (await readmeEntry.async('string')).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\s+$/, '') : '';
  if (/^Projekt: .*\nErstellt mit der Java-Werkbank/.test(readme) || readme === WBDiag.README_TEMPLATE.trimEnd()) readme = '';   // alte Vorlage ohne Inhalt
  const classes = [], pkgs = {};
  const count = {};
  for (const j of chosen) {
    const code = (await j.async('string')).replace(/^\uFEFF/, '');
    const pkg = pkgOf(j.name).join('.');
    const info = quickInfo(code); const name = info.name || j.name.split('/').pop().replace(/\.java$/i, '');
    if (classes.some(c => c.name === name)) continue;
    const i = count[pkg] = (count[pkg] || 0) + 1;
    const p = (posBy[pkg] || {})[name] || { x: 40 + ((i - 1) % 4) * 200, y: 40 + Math.floor((i - 1) / 4) * 140 + (pkg ? 100 : 0) };
    classes.push({ name, pkg, code, x: Math.max(0, p.x), y: Math.max(0, p.y) });
    for (let q = pkg; q; q = q.includes('.') ? q.slice(0, q.lastIndexOf('.')) : '') {
      const par = q.includes('.') ? q.slice(0, q.lastIndexOf('.')) : '', pp = (posBy[par] || {})[q.slice(q.lastIndexOf('.') + 1)];
      if (!pkgs[q]) pkgs[q] = pp ? { x: Math.max(0, pp.x), y: Math.max(0, pp.y) } : {};
    }
  }
  for (const k of Object.keys(pkgs)) if (pkgs[k].x === undefined) delete pkgs[k];   // ohne Position: wird beim Anzeigen frei platziert
  const files = [];
  for (const e of entries.filter(f => f.name.startsWith(root) && assetKind(f.name))) {
    const nm = e.name.slice(root.length);
    if (files.some(f => f.name === nm)) continue;
    files.push(await assetFromData(nm, `data:${mimeOf(nm)};base64,` + await e.async('base64')));
  }
  const folderName = root.replace(/\/$/, '').split('/').pop();
  const name = uniqueProjectName(folderName || file.name.replace(/\.zip$/i, ''));
  // Verlauf aus der ZIP (Stufe G): frühere Teile übernehmen, die Aufzeichnung geht weiter
  const vEntry = entries.find(f => f.name === root + WBVerlauf.FILE);
  const extra = {};
  if (vEntry) {
    try { const vf = WBVerlauf.parseFile(await vEntry.async('string')); extra.id = 'p' + newId(); REC.importFile(extra, vf); extra.recWhy = 'zip'; if (vf.schluessel && !courseKey()) { const kid = await WBVerlauf.kidOf(vf.schluessel); if (kid === vf.kid) { setCourseKey({ k: vf.schluessel, kid, kurs: vf.kurs || '' }); toast(`Der Kurs-Code${vf.kurs ? ` „${vf.kurs}“` : ''} aus der ZIP gilt jetzt auch in diesem Browser.`); } } }
    catch (e) { if (courseKey()) { toast(`„${file.name}“ wurde nicht geladen: Der Verlauf in der ZIP ist beschädigt (${e.message}).`, true); return; } toast('Der Verlauf in der ZIP konnte nicht gelesen werden: ' + e.message, true); }
  } else if (courseKey()) {
    // Kurs-Code aktiv: nur ZIPs mit Entstehungsverlauf laden, sonst stünde fremder Code unbemerkt im Ausgangszustand
    toast(`„${file.name}“ wurde nicht geladen: Solange der Kurs-Code gilt, lassen sich nur ZIP-Dateien laden, die die Werkbank mit Verlauf gespeichert hat.`, true);
    return;
  }
  syncEditor(); save();
  loadProject({ name, classes, files, pkgs, notes, readme, readmePos, ...extra });
  toast(`Projekt „${name}“ mit ${classes.length} Klasse${classes.length === 1 ? '' : 'n'}${files.length ? ` und ${files.length} Bild-/Klangdatei${files.length === 1 ? '' : 'en'}` : ''} importiert.` + (Object.keys(pkgs).length || classes.some(c => c.pkg) ? ` Pakete: ${[...new Set(classes.map(c => c.pkg).filter(Boolean))].join(', ')}.` : '') + (skipped ? ` ${skipped} Datei(en) aus anderen Ordnern wurden übersprungen.` : ''));
  if (!S.compiledOnce && classes.length) toast('Hinweis: Das Projekt enthält Fehler oder nicht unterstützte Java-Teile. Klicke auf „Übersetzen“, um sie zu sehen.', true);
}

async function openStartZip(vf, fileName) {
  const t = { a: vf.aufgabe || '', kurs: vf.kurs || '', s: vf.start.s || '', id: vf.aufgabeId || '', frist: vf.frist || '' };
  for (const n of ['s', 'id', 'frist']) if (!t[n]) delete t[n];
  if (vf.schluessel) {
    try { await WBVerlauf.importPublic(vf.schluessel); t.k = vf.schluessel; t.kid = await WBVerlauf.kidOf(vf.schluessel); }
    catch (e) { toast(`Start-ZIP „${fileName}“: ` + e.message + ' Der Verlauf wird deshalb unverschlüsselt aufgezeichnet.', true); }
    if (t.k) { const old = courseKey(); if (!old || old.k !== t.k) setCourseKey({ k: t.k, kid: t.kid, kurs: t.kurs || (old && old.kurs) || '' }); }
  }
  await openTemplate(t, vf.start.p);
}
$('fileInput').addEventListener('change', async (ev) => {
  const all = [...ev.target.files]; ev.target.value = '';
  for (const z of all.filter(f => /\.(zip|wbj)$/i.test(f.name))) await importZip(z);
  const media = all.filter(f => assetKind(f.name));
  if (media.length) await addAssetFiles(media);
  const files = all.filter(f => !/\.(zip|wbj)$/i.test(f.name) && !assetKind(f.name));
  if (files.length && courseKey()) { toast(`${files.length === 1 ? `„${files[0].name}“ wurde` : `${files.length} Dateien wurden`} nicht importiert: Solange der Kurs-Code gilt, lassen sich keine einzelnen .java-Dateien laden. Code von außen kannst du im Editor einfügen – das wird im Verlauf vermerkt.`, true); return; }
  if (files.length) REC.note({ k: 'imp', o: 'datei', n: files.map(f => f.name) });
  let added = 0;
  for (const f of files) {
    const code = await f.text();
    const info = quickInfo(code); const name = info.name || f.name.replace(/\.java$/i, '');
    const existing = classByName(name);
    if (existing) { existing.code = code; refreshInfo(existing); S.status[existing.id] = { dirty: true }; }
    else { const p = freeSpot(); const c = { id: newId(), name, pkg: info.pkg || '', code, x: p.x, y: p.y }; S.project.classes.push(c); refreshInfo(c); S.status[c.id] = { dirty: true }; }
    added++;
  }
  if (added) { save(); compileAll({ silent: true }); renderDiagram(); toast(`${added} Datei(en) importiert.`); }
});

function helpDialog() {
  const d = document.createElement('div'); d.className = 'helpgrid';
  d.innerHTML = `<p><b>Entstehungsverlauf</b> (nur wenn die Lehrkraft eine Aufgabe mit Aufzeichnung verteilt oder du sie unter „Projekt ▾ → Entstehung aufzeichnen …“ einschaltest): Die Werkbank speichert dann, wie dein Code entsteht – Schreiben, Löschen, Einfügen, Übersetzen und Methodenaufrufe in diesem Projekt, mit Uhrzeit. Nichts außerhalb des Editors, keine anderen Tabs, kein Bildschirm, keine Kamera, kein Standort. Der Verlauf bleibt im Browser und kommt nur in die ZIP-Datei, die du abgibst; bei Aufgaben der Lehrkraft ist er dort für sie verschlüsselt. Die rote Anzeige „● Verlauf wird aufgezeichnet“ oben zeigt dir deinen eigenen Verlauf; dort kannst du ihn auch löschen oder die Aufzeichnung beenden (die Abgabe vermerkt das). Zweck: Gesprächsanlass über die Entstehung der Lösung, keine Grundlage für eine Note. Vor dem Einsatz stimmt die Schule das mit der bzw. dem Datenschutzbeauftragten ab.</p>
  <p><b>Klassendiagramm:</b> Klick auf eine Klasse öffnet ihr Menü (Objekte erzeugen, statische Methoden aufrufen). Doppelklick öffnet den Quelltext. Klassen lassen sich verschieben.</p>
  <p><b>Diagramm-Werkzeuge</b> (oben rechts): <b>Erbt von</b> – Pfeil von der Unterklasse zur Oberklasse ziehen, dann steht <code>extends</code> bzw. <code>implements</code> im Quelltext; ein Klick auf einen Vererbungspfeil entfernt ihn wieder. <b>+ Notiz</b> legt einen Zettel ins Diagramm. <b>Benutzt-Pfeile</b> blendet die gestrichelten „benutzt“-Pfeile aus. <b>− / + </b> zoomt (auch <code>Strg</code> + Mausrad). Der Zettel oben links ist die Projektbeschreibung (README.TXT). Rechtsklick auf eine freie Stelle zeigt weitere Befehle.</p>
  <p><b>Pakete:</b> „Projekt ▾ → Neues Paket …“ legt ein Paket an; es erscheint als Ordner im Diagramm, ein Doppelklick öffnet es. Neue Klassen landen im gerade geöffneten Paket und bekommen die Zeile <code>package …;</code>. Klassen aus anderen Paketen brauchen <code>import paket.Klasse;</code> (oder <code>import paket.*;</code>) und müssen <code>public</code> sein. Oben links zeigt die Leiste, in welchem Paket du bist.</p>
  <p><b>Übersetzen:</b> Nach jeder Änderung neu übersetzen (Knopf oder <code>Strg+S</code> im Editor). Schraffierte Klassen sind noch nicht übersetzt. Fehler werden mit Zeile im Editor markiert.</p>
  <p><b>Editor:</b> Farbige Bereiche zeigen die Struktur (Klasse grün, Methode gelb, Schleife blau, Verzweigung rosa). Steht der Cursor an einer Klammer, wird die passende Klammer markiert. Über „Bearbeiten ▾“ oder Tastenkürzel: <code>Strg+F</code> Suchen, <code>Strg+H</code> Ersetzen, <code>Strg+G</code> Gehe zu Zeile, <code>Strg+Umschalt+F</code> automatisch einrücken, <code>Strg+#</code> ein-/auskommentieren, <code>Strg</code> + <code>+</code>/<code>−</code> Schriftgröße, <code>Strg+Leertaste</code> Vervollständigen (z. B. nach <code>konto.</code> die Methoden von <code>konto</code>), <code>Strg+J</code> oder der Umschalter <b>Dokumentation</b> zeigt die Übersicht aus den Javadoc-Kommentaren <code>/** … */</code>. Weitere Einstellungen (Beamer-Schrift, dunkles Design) unter ⚙.</p>
  <p><b>Objektleiste:</b> Erzeugte Objekte erscheinen unten. Klick darauf zeigt die Methoden, „Inspizieren“ zeigt die Attributwerte.</p>
  <p><b>Direkteingabe:</b> Java-Ausdrücke direkt ausprobieren, z. B. <code>konto1.getKontostand()</code> oder <code>int x = 6 * 7;</code>. Objekte der Objektleiste stehen dort mit ihrem Namen zur Verfügung.</p>
  <p><b>Unterstützt:</b> Klassen, Vererbung, abstrakte Klassen, Interfaces, enums, Arrays, Strings, <code>ArrayList</code>, <code>HashMap</code>, <code>Random</code>, <code>Math</code>, Ausnahmen mit try/catch, switch, Schleifen, innere und anonyme Klassen, Lambdas, Pakete, Swing.</p>
  <p><b>Terminal:</b> Ausgaben von <code>System.out</code> (und <code>System.err</code> in Rot) erscheinen wie in BlueJ in einem eigenen, verschiebbaren Fenster, das von selbst aufgeht. Eingaben für <code>Scanner</code> oder <code>Console.readInt()</code> tippst du direkt im Terminal ein. Über ☰ bzw. „Optionen ▾“: als Fenster oder unten angedockt, bei jedem Methodenaufruf leeren, Methodenaufrufe protokollieren, Inhalt kopieren oder als Textdatei speichern.</p>
  <p><b>Grafik:</b> Mit <code>import ch.aplu.turtle.*;</code> zeichnest du mit <code>Turtle</code> (auch <code>extends Turtle</code>), mit <code>import ch.aplu.util.*;</code> stehen <code>GPanel</code>, <code>Console</code>, <code>InputDialog</code> und <code>MessageDialog</code> bereit. Die Bilder erscheinen in eigenen Fenstern; ⏩ überspringt die Animation. <code>Thread.sleep</code>, <code>delay</code> und Endlos-Animationen laufen live.</p>
  <p><b>Maus und Tastatur:</b> Klicke in ein Grafikfenster, damit es die Tasten bekommt. Abfragen ohne Listener: <code>p.kbhit()</code>, <code>p.getKey()</code>, <code>p.getKeyCode()</code>, <code>p.getKeyCodeWait()</code> (bei Turtles über <code>TurtleFrame</code>). Listener wie in Java: eine Klasse schreibt <code>implements MouseListener</code> (oder <code>KeyListener</code>, <code>MouseMotionListener</code>, <code>MouseHitListener</code>) bzw. <code>extends MouseAdapter</code> und meldet sich mit <code>p.addMouseListener(this)</code> an. <code>Monitor.putSleep()</code> wartet, bis ein Ereignis <code>Monitor.wakeUp()</code> aufruft.</p>
  <p><b>Bilder und Klänge:</b> Über „Projekt ▾ → Bilder und Klänge …“ kommen Dateien ins Projekt (auch im ZIP). Dann z. B. <code>p.image("ball.png", x, y)</code>, <code>new Turtle("hase.gif")</code>, <code>t.drawImage("stern.png")</code>, Töne mit <code>t.sound(440, 500)</code> oder <code>SoundPlayer.playSine(440, 500)</code>, Klangdateien mit <code>new SoundPlayer("ton.wav").play()</code>.</p>
  <p><b>Laufende Programme:</b> Dauert ein Aufruf länger, erscheint oben „Programm läuft …“. Die Oberfläche bleibt bedienbar, die Ausgabe erscheint sofort. Mit <b>■ Beenden</b> brichst du das Programm ab, z. B. bei einer Endlosschleife.</p>
  <p><b>Debugger:</b> Ein Klick (auf dem iPad ein Tipp) auf eine Zeilennummer im Editor setzt einen <b>Haltepunkt</b> (roter Punkt), ein zweiter entfernt ihn. Erreicht das Programm diese Zeile, hält es <i>vor</i> ihr an: Die Zeile ist blau markiert und das Debugger-Fenster zeigt die <b>Aufrufliste</b> sowie statische, Instanz- und lokale Variablen (Objekte per Klick inspizieren). <b>Schritt</b> führt die Zeile aus (Methodenaufrufe am Stück), <b>Schritt hinein</b> geht in aufgerufene Methoden, <b>Fortsetzen</b> läuft bis zum nächsten Haltepunkt, <b>Beenden</b> bricht ab. Tasten: F8, F7, F9. <b>⏸ Anhalten</b> stoppt ein laufendes Programm, z. B. in einer Endlosschleife. Haltepunkte werden mit dem Projekt gespeichert und wandern beim Tippen mit ihrer Zeile mit.</p>
  <p><b>Unit-Tests (JUnit):</b> Rechtsklick auf eine Klasse → <b>Testklasse erzeugen</b> legt <code>KlasseTest</code> an (grün, «unit test»). Testmethoden tragen <code>@Test</code> und prüfen mit <code>assertEquals(erwartet, tatsächlich)</code>, <code>assertTrue</code>, <code>assertNull</code>, <code>assertThrows(Ausnahme.class, () -&gt; …)</code> und mehr; <code>@BeforeEach</code> (<code>setUp</code>) läuft vor jedem Test. <b>▶ Tests</b> oben bzw. „Alle Tests ausführen“ zeigt grün/rot, welche Tests bestehen, mit Meldung und Zeile. Wie in BlueJ: <b>Testmethode aufzeichnen …</b> macht aus deinen Aufrufen auf der Objektleiste Testcode (mit Zusicherung für Rückgabewerte), <b>Objektleiste → Testfixture</b> übernimmt die Objekte in <code>setUp()</code>, <b>Testfixture → Objektleiste</b> holt sie zurück.</p>
  <p><b>Fenster mit Swing:</b> Mit <code>import javax.swing.*;</code> baust du Oberflächen aus <code>JFrame</code>, <code>JButton</code>, <code>JLabel</code>, <code>JTextField</code> und mehr; Knöpfe melden sich über <code>ActionListener</code>. Eigene Zeichnungen entstehen in <code>paintComponent(Graphics g)</code>, <code>repaint()</code> zeichnet neu. Menüs, Auswahllisten, Schieberegler und Maus-/Tastatur-Listener funktionieren wie in Java. Siehe das Beispiel „Fenster mit Swing“.</p>
  <p><b>iPad und Tablet:</b> Mit dem Finger erkennt die Werkbank den Touch-Modus von selbst (umschalten mit ✋/🖱 oben oder unter ⚙ „Bedienung“, für Links auch <code>?bedienung=touch</code>). Tippen öffnet das Menü, langes Tippen ersetzt den Rechtsklick (auch auf Objekten: Inspektor), Doppeltipp öffnet den Quelltext, zwei Finger zoomen das Diagramm. Über der Bildschirmtastatur liegt eine Leiste mit <code>{ } ( ) ; = "</code> und mehr; typografische Anführungszeichen „…“ werden automatisch zu <code>"</code>. Im Grafikfenster öffnet ✥ ein Steuerkreuz für die Pfeiltasten, ⌨ die Tastatur. Safari löscht Website-Daten nach einiger Zeit: sichere Projekte mit „Projekt ▾ → Teilen …“ oder als ZIP, oder lege die Werkbank mit „Zum Home-Bildschirm“ als App an.</p>
  <p><b>Speichern:</b> Alle Projekte werden automatisch in diesem Browser gespeichert („Projekt ▾ → Meine Projekte“). Zum Sichern, Weitergeben oder für BlueJ: „Projekt ▾ → Als ZIP herunterladen“. ZIP-Dateien (auch BlueJ-Projektordner) öffnest du mit „ZIP- oder .java-Dateien importieren“. Solange ein Kurs-Code gilt, entsteht statt der ZIP eine geschützte <code>.wbj</code>-Datei, die nur die Werkbank und deine Lehrkraft öffnen können.</p>`;
  openModal({ title: 'So funktioniert die Java-Werkbank', body: d, wide: true, actions: [{ label: 'Alles klar', primary: true }] });
}

// ------------------------------------------------------------ Direkteingabe
const padLog = $('padLog'); const padHist = []; let padPos = 0;
function padWrite(text, cls, value) {
  const line = document.createElement('div'); if (cls) line.className = cls; line.textContent = text;
  if (value && rt.isRef(value)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip-ref'; b.textContent = 'inspizieren';
    b.addEventListener('click', () => inspectorModal(rt.inspect(value), value, rt.typeNameOf(value)));
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'chip-ref'; b2.textContent = 'auf Objektleiste';
    b2.addEventListener('click', () => addBench(nextObjName(value instanceof JObject ? value.cls.name : 'array'), value));
    line.append(b, b2);
  }
  padLog.appendChild(line); padLog.scrollTop = padLog.scrollHeight;
}
$('padForm').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const inp = $('padInput'); const code = inp.value; if (!code.trim()) return;
  if (rt.running) { busyNote(); return; }
  padHist.push(code); padPos = padHist.length; inp.value = '';
  padWrite('> ' + code, 'in');
  if (!S.compiledOnce && S.project.classes.length) padWrite('Hinweis: Das Projekt ist nicht übersetzt – eigene Klassen sind erst nach dem Übersetzen verfügbar.', 'note');
  const padOut = () => { if (outBuf.length) { const txt = outBuf.map(o => o.s).join(''); outBuf.length = 0; padWrite(txt.replace(/\n$/, ''), null); } };
  const env = S.padEnv;
  REC.note({ k: 'lauf', x: code.slice(0, 200) });
  runProgram(null, { snippet: code, env, liveOut: padOut }).then((r) => {
    if (!r) return;
    padOut();
    if (r.stopped) { padWrite('[beendet]', 'note'); return; }
    if (r.ok && (!r.hasValue || /\)\s*;?\s*$/.test(code.trim()))) utLog({ code: /[;}]\s*$/.test(code.trim()) ? code.trim() : code.trim() + ';' });
    padResult(r);
  });
});
function padResult(r) {
  if (!r.ok) { padWrite((r.exception ? 'Exception: ' : 'Fehler: ') + r.message + (r.trace && r.trace.length ? `  (bei ${r.trace[0].cls}.${r.trace[0].method}, Zeile ${r.trace[0].line})` : ''), 'err'); return; }
  if (r.hasValue) padWrite(rt.isRef(r.value) ? `<${rt.typeNameOf(r.value)}-Objekt>   ${safeStr(r.value)}` : `${rt.displayValue(r.value)}   (${rt.typeNameOf(r.value)})`, 'val', r.value);
}
function safeStr(v) { const r = rt.run(() => rt.str(v)); outBuf.length = 0; return r.ok ? r.value : ''; }
$('padInput').addEventListener('keydown', (ev) => {
  if (ev.key === 'ArrowUp' && padPos > 0) { padPos--; ev.target.value = padHist[padPos]; ev.preventDefault(); }
  else if (ev.key === 'ArrowDown') { padPos = Math.min(padHist.length, padPos + 1); ev.target.value = padHist[padPos] || ''; ev.preventDefault(); }
});

// ------------------------------------------------------------ Verdrahtung
$('btnNewClass').addEventListener('click', newClassDialog);
$('btnStop').addEventListener('click', stopProgram);
$('btnCompile').addEventListener('click', () => compileAll());
$('btnTests').addEventListener('click', runAllTests);
$('btnProject').addEventListener('click', () => { if (!menuEl.hidden) { hideMenu(); return; } projectMenu(); });
$('btnHelp').addEventListener('click', helpDialog);
$('recBadge').addEventListener('click', () => recDialog());
$('btnSettings').addEventListener('click', settingsDialog);
$('btnClearBench').addEventListener('click', clearBench);
$('btnReset').addEventListener('click', resetMachine);
$('btnClearConsole').addEventListener('click', () => { if ($('pad').hidden) consoleEl.innerHTML = ''; else padLog.innerHTML = ''; });
placeTerminal();
$('tabConsole').addEventListener('click', () => showTab('console', { tab: true }));
$('tabPad').addEventListener('click', () => showTab('pad'));
$('diagram').addEventListener('pointerdown', (ev) => {
  if (ev.target.closest('.cbox')) return;
  if (link.active && !ev.target.closest('.diag-tools, .dt-hint')) { if (link.from) setLinkMode(false); return; }
  selectClass(null);
});
$('diagram').addEventListener('pointermove', (ev) => { if (link.active && link.from && !link.dragging) linkMove(ev); });
$('diagram').addEventListener('contextmenu', (ev) => { if (ev.target.closest('.cbox, .pbox, .dnote, .readme, .diag-tools, .pkgbar, #arrows .hit')) return; ev.preventDefault(); if (link.active) { setLinkMode(false); return; } diagramMenu(ev); });
$('diagram').addEventListener('wheel', (ev) => { if (!(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault(); zoomStep(ev.deltaY < 0 ? 1 : -1, { x: ev.clientX, y: ev.clientY }); }, { passive: false });
$('dtInherit').addEventListener('click', () => setLinkMode(!link.active));
$('dtNote').addEventListener('click', () => addNote());
$('dtUses').addEventListener('click', toggleUses);
$('dtZoomIn').addEventListener('click', () => zoomStep(1));
$('dtZoomOut').addEventListener('click', () => zoomStep(-1));
$('dtZoom').addEventListener('click', () => setZoom(1));
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && link.active) { ev.stopPropagation(); setLinkMode(false); } }, true);
window.addEventListener('resize', hideMenu);

// ------------------------------------------------------------ Verschiebbare Trennlinie (Punkt 30.6)
// Breites Layout: Ziehen ändert die Höhe der unteren Leiste (SET.lowerH). Schmales Layout
// (Hochformat, Seite scrollt): Ziehen ändert die Höhe des Diagramms (SET.diagH). Mit Maus,
// Finger, Stift und Pfeiltasten; Doppelklick/Doppeltipp stellt den Standard wieder her.
const SPLIT = (() => {
  const el = $('split'), lower = document.querySelector('.lower'), diag = $('diagram');
  const narrow = () => { try { return matchMedia('(max-width: 860px)').matches; } catch (e) { return false; } };
  const limits = () => {
    const vh = (window.visualViewport ? visualViewport.height : 0) || window.innerHeight || 800;
    if (narrow()) return { key: 'diagH', min: 200, max: Math.max(200, Math.round(vh * 0.9)), cur: diag.getBoundingClientRect().height, sign: 1 };
    const head = document.querySelector('header.bar').getBoundingClientRect().bottom;
    return { key: 'lowerH', min: 110, max: Math.max(110, Math.round(vh - head - 230)), cur: lower.getBoundingClientRect().height, sign: -1 };
  };
  const clamp = (v, l) => Math.round(Math.min(l.max, Math.max(l.min, v)));
  function apply() {
    const r = document.documentElement.style, l = limits();
    if (SET.lowerH) r.setProperty('--lower-h', (l.key === 'lowerH' ? clamp(SET.lowerH, l) : SET.lowerH) + 'px'); else r.removeProperty('--lower-h');
    if (SET.diagH) r.setProperty('--diag-h', SET.diagH + 'px'); else r.removeProperty('--diag-h');
    const now = limits(); el.setAttribute('aria-valuemin', now.min); el.setAttribute('aria-valuemax', now.max); el.setAttribute('aria-valuenow', Math.round(now.cur));
  }
  function persist() { try { localStorage.setItem(SETTINGS, JSON.stringify(SET)); } catch (e) { } }
  function done() { persist(); apply(); window.dispatchEvent(new Event('resize')); if (S.editing && edMode === 'src') renderEditor(); }
  function set(v, l) { SET[l.key] = clamp(v, l); apply(); }
  let drag = null, lastTap = 0;
  el.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return;
    ev.preventDefault();
    const l = limits(); drag = { id: ev.pointerId, y: ev.clientY, start: l.cur, l, moved: false };
    try { el.setPointerCapture(ev.pointerId); } catch (e) { }
    el.classList.add('drag'); document.body.classList.add('splitting');
  });
  el.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dy = ev.clientY - drag.y; if (Math.abs(dy) > 3) drag.moved = true;
    if (drag.moved) set(drag.start + drag.l.sign * dy, drag.l);
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const moved = drag.moved; drag = null;
    el.classList.remove('drag'); document.body.classList.remove('splitting');
    if (moved) { done(); return; }
    const t = Date.now(); if (t - lastTap < 400) { reset(); lastTap = 0; } else lastTap = t;   // Doppeltipp (auch ohne dblclick auf iPads)
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  function reset() { delete SET[narrow() ? 'diagH' : 'lowerH']; done(); }
  el.addEventListener('keydown', (ev) => {
    const l = limits(), step = ev.shiftKey ? 60 : 20;
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); set(l.cur + (ev.key === 'ArrowDown' ? 1 : -1) * l.sign * step, l); done(); }
    else if (ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); set((ev.key === 'End') === (l.sign > 0) ? l.max : l.min, l); done(); }
    else if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); reset(); }
  });
  window.addEventListener('resize', () => { if (!drag) apply(); });
  apply();
  return { apply, reset };
})();

// ------------------------------------------------------------ Touch-Bedienung (Stufe F)
function afterModeChange() {
  applySettings(true); placeTerminal(); renderDiagram(); renderBench(); buildKeys();
  if (S.editing) renderEditorView();
  syncViewport();
}
$('btnMode').addEventListener('click', () => {
  SET.bedienung = isTouch() ? 'maus' : 'touch'; TOUCH.url = null; afterModeChange();
  toast(isTouch() ? 'Touch-Bedienung: große Knöpfe, langes Tippen statt Rechtsklick, Sonderzeichen-Leiste im Editor.' : 'Bedienung mit Maus und Tastatur.');
});
for (const q of ['(pointer: coarse)', '(hover: none)']) { try { matchMedia(q).addEventListener('change', () => { if ((SET.bedienung || 'auto') === 'auto' && !TOUCH.url) afterModeChange(); }); } catch (e) { } }
// Hinweis, wenn die Bedienung nicht zum Modus passt (einmal pro Sitzung)
const sess = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return '1'; } }, set: (k) => { try { sessionStorage.setItem(k, '1'); } catch (e) { } } };
document.addEventListener('pointerdown', (ev) => {
  if (!isTouch() && ev.pointerType === 'touch' && !sess.get('wb.hintTouch')) { sess.set('wb.hintTouch'); setTimeout(() => toastAction('Bedienst du mit dem Finger? Der Tablet-Modus hat größere Knöpfe und eine Sonderzeichen-Leiste.', 'Tablet-Modus', () => { SET.bedienung = 'touch'; TOUCH.url = null; afterModeChange(); }), 300); }
  else if (isTouch() && ev.pointerType === 'mouse' && !sess.get('wb.hintMouse')) { sess.set('wb.hintMouse'); setTimeout(() => toastAction('Maus erkannt. Zur kompakten Ansicht für Maus und Tastatur wechseln?', 'Maus-Modus', () => { SET.bedienung = 'maus'; TOUCH.url = null; afterModeChange(); }), 300); }
}, true);
// Diagramm: langes Tippen auf freie Fläche öffnet das Diagramm-Menü; zwei Finger zoomen
{
  const d = $('diagram'); let t = 0, sx = 0, sy = 0;
  d.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'mouse' || ev.target.closest('.cbox, .pbox, .dnote, .readme, .diag-tools, .pkgbar, .dt-hint, .legend, #arrows .hit')) return;
    sx = ev.clientX; sy = ev.clientY; clearTimeout(t);
    t = setTimeout(() => { t = 0; if (!link.active) diagramMenu({ clientX: sx, clientY: sy }); }, 550);
  });
  const stop = () => { clearTimeout(t); t = 0; };
  d.addEventListener('pointermove', (ev) => { if (t && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) stop(); });
  d.addEventListener('pointerup', stop); d.addEventListener('pointercancel', stop);
  let pinch = null, raf = 0;
  const dist = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  const mid = (e) => ({ x: (e.touches[0].clientX + e.touches[1].clientX) / 2, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 });
  d.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { stop(); pinch = { d: dist(e), z: zoom() }; } }, { passive: true });
  d.addEventListener('touchmove', (e) => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const z = Math.max(0.5, Math.min(2, pinch.z * dist(e) / pinch.d)), m = mid(e);
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; setZoom(Math.round(z * 100) / 100, m); });
  }, { passive: false });
  d.addEventListener('touchend', (e) => { if (e.touches.length < 2) pinch = null; });
}
// ---- Editor: Sonderzeichen-Leiste über der Bildschirmtastatur
const KEYS = [
  ['{'], ['}'], ['('], [')'], ['['], [']'], [';'], ['='], ['"'], ["'"], ['<'], ['>'], ['+'], ['-'], ['*'], ['/'], ['!'], ['&'], ['|'], ['.'], [','], ['%'], ['_'],
  [null],
  ['⇥', 'Einrücken', () => keyTo('Tab')], ['⇤', 'Ausrücken', () => keyTo('Tab', { shiftKey: true })], ['←', 'Cursor nach links', () => moveCaret(-1)], ['→', 'Cursor nach rechts', () => moveCaret(1)],
  ['↶', 'Rückgängig', () => document.execCommand('undo')], ['↷', 'Wiederholen', () => document.execCommand('redo')], ['//', 'Ein-/Auskommentieren', () => toggleComment()],
  ['Vorschlag', 'Vervollständigen (Strg+Leertaste)', () => openCompletion()], ['Übersetzen', 'Übersetzen', () => compileAll()], ['⌄', 'Tastatur ausblenden', () => edText.blur()],
];
function keyTo(key, opts = {}) {
  const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts });
  edText.dispatchEvent(ev); return ev.defaultPrevented;
}
function moveCaret(d) { const p = Math.max(0, Math.min(edText.value.length, edText.selectionStart + d)); edText.setSelectionRange(p, p); renderDeco(); if (cmpl.open) closeCompletion(); }
function buildKeys() {
  const bar = $('edKeys');
  if (!isTouch()) { bar.innerHTML = ''; return; }
  if (bar.childElementCount) return;
  for (const [label, title, fn] of KEYS) {
    if (label === null) { const g = document.createElement('span'); g.className = 'gap'; bar.appendChild(g); continue; }
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = fn ? 'act' : ''; b.setAttribute('aria-label', title || 'Zeichen ' + label);
    b.addEventListener('pointerdown', (ev) => ev.preventDefault());   // Fokus (und Tastatur) bleibt im Editor
    b.addEventListener('click', () => {
      if (edMode !== 'src') return;
      if (document.activeElement !== edText) edText.focus({ preventScroll: true });
      if (fn) { fn(); return; }
      if (!keyTo(label)) insertText(label);   // wie getippt: Klammern schließen, } ausrücken …
      if (cmpl.open) updateCompletion();
    });
    bar.appendChild(b);
  }
}
// „Intelligente Interpunktion“ der iPad-Tastatur zurückverwandeln (nicht in Kommentaren)
let smartWarned = false;
function smartNote() { if (smartWarned) return; smartWarned = true; toast('Typografische Anführungszeichen bzw. Striche der Tastatur wurden in " \' -- umgewandelt. Dauerhaft abschalten: Einstellungen › Allgemein › Tastatur › „Intelligente Interpunktion“.'); }
function inComment(pos) { const a = analyse(); return pos > 0 && a.mask[pos - 1] === 1; }
edText.addEventListener('beforeinput', (ev) => {
  if (!ev.data || !/^insert/.test(ev.inputType) || !WBTouch.hasSmart(ev.data) || inComment(edText.selectionStart)) return;
  ev.preventDefault(); insertText(WBTouch.normalize(ev.data).text); smartNote();
});
edText.addEventListener('input', () => {
  const p = edText.selectionStart; if (p !== edText.selectionEnd || p < 1) return;
  const ch = edText.value[p - 1];
  if (!WBTouch.hasSmart(ch) || inComment(p - 1)) return;
  edText.setSelectionRange(p - 1, p); insertText(WBTouch.normalize(ch).text); smartNote();
});
$('padInput').addEventListener('input', (ev) => { const i = ev.target; if (!WBTouch.hasSmart(i.value)) return; const p = i.selectionStart; const n = WBTouch.normalize(i.value).text; const d = n.length - i.value.length; i.value = n; try { i.setSelectionRange(p + d, p + d); } catch (e) { } smartNote(); });
$('edBack').addEventListener('click', closeEditor);
// Bildschirmtastatur: Arbeitsfläche auf den sichtbaren Bereich verkleinern (visualViewport), Cursorzeile sichtbar halten
function syncViewport() {
  const vv = window.visualViewport; const r = document.documentElement;
  if (!vv || !isTouch()) { r.style.removeProperty('--vv-h'); r.style.removeProperty('--vv-top'); return; }
  r.style.setProperty('--vv-h', Math.round(vv.height) + 'px'); r.style.setProperty('--vv-top', Math.round(vv.offsetTop) + 'px');
  if (document.activeElement === edText) setTimeout(() => scrollToPos(edText.selectionStart), 50);
  else if (document.activeElement && /^(padInput|termInput)$/.test(document.activeElement.id)) setTimeout(() => document.activeElement.scrollIntoView({ block: 'nearest' }), 50);
}
if (window.visualViewport) { visualViewport.addEventListener('resize', syncViewport); visualViewport.addEventListener('scroll', syncViewport); }
// Fenster (Terminal, Grafik, Swing) dürfen nicht aus dem sichtbaren Bereich geraten
function keepWindowsVisible() {
  const vw = window.innerWidth, vh = (window.visualViewport ? visualViewport.height : window.innerHeight);
  for (const w of document.querySelectorAll('.gfx-win, #termWin')) {
    if (w.hidden) continue;
    const l = w.offsetLeft, t = w.offsetTop, ww = w.offsetWidth;
    const nl = Math.max(4, Math.min(l, vw - Math.min(ww, vw - 8) - 4)), nt = Math.max(4, Math.min(t, vh - 60));
    if (nl !== l) w.style.left = nl + 'px'; if (nt !== t) w.style.top = nt + 'px';
  }
}
window.addEventListener('resize', keepWindowsVisible);
window.addEventListener('orientationchange', () => setTimeout(keepWindowsVisible, 300));
// ---- Eigene Dialoge für Programme (InputDialog, MessageDialog, JOptionPane): groß, auch auf dem iPad
function programDialog({ kind, text, title, opt }) {
  return new Promise((resolve) => {
    let done = false; const fin = (v) => { if (!done) { done = true; resolve(v); } };
    const wrap = document.createElement('div'); wrap.style.display = 'contents';
    const p = document.createElement('p'); p.style.margin = '0'; p.style.whiteSpace = 'pre-wrap'; p.textContent = String(text ?? '');
    wrap.appendChild(p);
    let inp = null;
    if (kind === 'input') {
      const f = document.createElement('form'); f.className = 'field';
      inp = document.createElement('input'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', 'Eingabe'); inp.setAttribute('enterkeyhint', 'done');
      f.appendChild(inp); wrap.appendChild(f);
      f.addEventListener('submit', (e) => { e.preventDefault(); fin(inp.value); ctl.close(); });
    }
    let actions;
    if (kind === 'input') actions = [{ label: 'Abbrechen', action: () => fin(null) }, { label: 'OK', primary: true, action: () => fin(inp.value) }];
    else if (kind === 'confirm') actions = opt === 2 ? [{ label: 'Abbrechen', action: () => fin(2) }, { label: 'OK', primary: true, action: () => fin(0) }]
      : opt === 1 ? [{ label: 'Abbrechen', action: () => fin(2) }, { label: 'Nein', action: () => fin(1) }, { label: 'Ja', primary: true, action: () => fin(0) }]
      : [{ label: 'Nein', action: () => fin(1) }, { label: 'Ja', primary: true, action: () => fin(0) }];
    else actions = [{ label: 'OK', primary: true, action: () => fin(true) }];
    const ctl = openModal({ title: title || (kind === 'input' ? 'Eingabe' : 'Meldung'), body: wrap, actions });
    const close = ctl.close; ctl.close = () => { fin(kind === 'input' ? null : kind === 'confirm' ? -1 : true); close(); };
    // Ein beendetes Programm schließt seinen Dialog
    const iv = setInterval(() => { if (done) { clearInterval(iv); return; } if (!rt.running) { clearInterval(iv); ctl.close(); } }, 400);
  });
}
// ---- Speichern auf Schul-iPads: dauerhaften Speicher anfragen, an ZIP-Sicherung erinnern
const backup = { edits: 0, at: Date.now(), reminded: 0 };
function storageHint() {
  if (!isTouch()) return;
  let last = 0; try { last = +localStorage.getItem('javawerkbank.storageHint') || 0; } catch (e) { }
  if (Date.now() - last < 7 * 864e5) return;
  try { localStorage.setItem('javawerkbank.storageHint', String(Date.now())); } catch (e) { }
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  toastAction(standalone ? 'Projekte liegen nur auf diesem iPad. Sichere sie regelmäßig als ZIP (z. B. in der Dateien-App).' : 'Safari löscht gespeicherte Projekte nach 7 Tagen ohne Besuch und auf geteilten iPads beim Abmelden. Sichere dein Projekt als ZIP oder lege die Werkbank auf den Home-Bildschirm (Teilen › Zum Home-Bildschirm).', 'Als ZIP sichern', exportZip, 14000);
}
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persisted().then((ok) => ok || navigator.storage.persist()).then((ok) => { if (!ok) setTimeout(storageHint, 4000); }).catch(() => { });
} else setTimeout(storageHint, 4000);
setInterval(() => {
  const now = Date.now();
  if (!isTouch() || backup.edits < 5 || now - backup.at < 20 * 60e3 || now - backup.reminded < 20 * 60e3 || modals.length) return;
  backup.reminded = now;
  toastAction('Du arbeitest schon eine Weile. Sichere dein Projekt als ZIP – Browserdaten auf Tablets können verloren gehen.', canShareFiles() ? 'Teilen …' : 'Als ZIP sichern', canShareFiles() ? shareZip : exportZip, 15000);
}, 60e3);
// ---- Web-App: offline nutzbar (Service Worker), nur über http(s)
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });

// ------------------------------------------------------------ Start
buildKeys(); syncViewport();
let saved = loadSaved();
const tabProj = tabStartProject(readLib());
{ const l = readLib(); if (tabProj) saved = tabProj; else if (l.current && l.projects[l.current]) saved = l.projects[l.current]; }
if (saved && (saved.classes.length || tabProj)) loadProject(saved);
else { const ex = window.WB_EXAMPLES[0]; loadProject(ex, { benchFrom: ex.bench }); }
taskFromUrl().then((task) => openFromLink(task));
writeConsole('Willkommen! Klicke im Diagramm auf eine Klasse, um Objekte zu erzeugen oder Methoden aufzurufen.\n', 'note');
padWrite('Hier kannst du Java direkt ausprobieren. Pfeiltasten ↑/↓ holen frühere Eingaben zurück.', 'note');
renderBench();
})();
