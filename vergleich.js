/* Java-Werkbank – Abgaben untereinander vergleichen (Roadmap Punkt 42).
   Wird von der Lehrerversion benutzt (offline); in der Schüler-App nicht eingebunden.
   Verfahren wie MOSS/JPlag: Quelltext in Tokens zerlegen (Lexer aus interp.js), Namen, Literale,
   Kommentare und Leerraum vereinheitlichen, Fingerabdrücke über Token-Folgen (k-Gramme) bilden
   und per Winnowing auswählen. Umbenennen, Umformatieren und neue Kommentare ändern das Ergebnis
   dann nicht; umgestellte Methoden werden erkannt, stark umgeschriebene Logik nicht. */
(function (global) {
'use strict';
const K = 12;     // Länge der Token-Folgen
const W = 8;      // Fenster für Winnowing (garantiert: gleiche Abschnitte ab K + W - 1 Tokens werden gefunden)

function fallbackLex(code) {
  // Grobe Zerlegung, falls der Lexer an einer Stelle scheitert (z. B. unvollständige Zeichenkette)
  const toks = []; const re = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|[A-Za-z_$À-ɏ][\w$À-ɏ]*|\d[\w.]*|\S/g;
  let m; let line = 1, last = 0;
  while ((m = re.exec(code))) {
    for (let i = last; i < m.index; i++) if (code.charCodeAt(i) === 10) line++;
    last = m.index;
    const v = m[0];
    if (v.startsWith('//') || v.startsWith('/*')) { for (const ch of v) if (ch === '\n') line++; last = m.index + v.length; continue; }
    const t = v[0] === '"' ? 'str' : v[0] === "'" ? 'char' : /^\d/.test(v) ? 'num' : /^[A-Za-z_$À-ɏ]/.test(v) ? (KW.has(v) ? 'kw' : 'id') : 'op';
    toks.push({ t, v, line, pos: m.index });
  }
  return toks;
}
const KW = new Set('abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new package private protected public return short static super switch this throw throws try void while null true false var record yield'.split(' '));

// Tokens eines Quelltexts, vereinheitlicht: Namen → I, Zeichenketten → S, Zahlen → N, Zeichen → C.
// package- und import-Zeilen und Annotationen fallen weg. Jedes Token behält Zeile und Position.
function normalize(code, lex) {
  let toks;
  try { toks = lex ? lex(code).toks : fallbackLex(code); } catch (e) { toks = fallbackLex(code); }
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === 'eof') break;
    if (t.t === 'kw' && (t.v === 'import' || t.v === 'package')) { while (i < toks.length && toks[i].v !== ';') i++; continue; }
    if (t.v === '@' && toks[i + 1] && toks[i + 1].t === 'id') { i++; continue; }
    const n = t.t === 'id' ? 'I' : t.t === 'str' ? 'S' : t.t === 'num' ? 'N' : t.t === 'char' ? 'C' : String(t.v);
    out.push({ n, line: t.line, pos: t.pos });
  }
  return out;
}
// 32-Bit-FNV-1a über die k-Gramme
function hashGrams(toks, k) {
  const hs = [];
  for (let i = 0; i + k <= toks.length; i++) {
    let h = 0x811c9dc5;
    for (let j = i; j < i + k; j++) { const s = toks[j].n; for (let c = 0; c < s.length; c++) { h ^= s.charCodeAt(c); h = Math.imul(h, 16777619); } h ^= 0x1f; h = Math.imul(h, 16777619); }
    hs.push(h >>> 0);
  }
  return hs;
}
// Winnowing: in jedem Fenster aus W Hashwerten den kleinsten (bei Gleichstand den rechten) nehmen
function winnow(hs, w) {
  const pick = new Map();   // Hash -> [Positionen]
  if (!hs.length) return pick;
  if (hs.length < w) { let m = 0; for (let i = 1; i < hs.length; i++) if (hs[i] <= hs[m]) m = i; pick.set(hs[m], [m]); return pick; }
  let last = -1;
  for (let s = 0; s + w <= hs.length; s++) {
    let m = s; for (let i = s + 1; i < s + w; i++) if (hs[i] <= hs[m]) m = i;
    if (m !== last) { last = m; const a = pick.get(hs[m]); if (a) a.push(m); else pick.set(hs[m], [m]); }
  }
  return pick;
}
// Abdruck einer Abgabe: files = { "paket.Klasse": Quelltext }
function fingerprint(files, opts = {}) {
  const k = opts.k || K, w = opts.w || W;
  const fp = { files: {}, hashes: new Map(), total: 0, tokens: 0 };   // hashes: Hash -> [{ f, i }]
  for (const [name, code] of Object.entries(files || {})) {
    const toks = normalize(code, opts.lex);
    const hs = hashGrams(toks, k);
    fp.files[name] = { toks, hs, code };
    fp.tokens += toks.length;
    for (const [h, ps] of winnow(hs, w)) { let a = fp.hashes.get(h); if (!a) fp.hashes.set(h, a = []); for (const i of ps) a.push({ f: name, i }); }
  }
  fp.total = fp.hashes.size;
  return fp;
}
// Menge aller k-Gramm-Hashes eines Textes (für Vorlage und eingefügte Texte: alle, nicht nur die ausgewählten)
function gramSet(codes, opts = {}) {
  const set = new Set();
  for (const code of codes) for (const h of hashGrams(normalize(code, opts.lex), opts.k || K)) set.add(h);
  return set;
}
/* Alle Abgaben paarweise vergleichen.
   subs: [{ id, files, vorlage?: [Quelltexte], extern?: [eingefügte Texte von außen], gruppe? }]
   opts: { lex, k, w, haeufig (Anteil der Abgaben, ab dem ein Abdruck als Standardstelle gilt; 0.5),
           minHaeufig (ab so vielen Abgaben gilt die Häufigkeitsregel; 4) }
   Ergebnis: { paare: [{ a, b, prozent, prozentA, prozentB, gemeinsam, bloecke: [...] }], max: { id: prozent } } */
function compareAll(subs, opts = {}) {
  const k = opts.k || K;
  const fps = subs.map((s) => fingerprint(s.files, opts));
  // Vorlage der Lehrkraft herausrechnen
  const vorlage = gramSet(subs.flatMap((s) => s.vorlage || []), opts);
  // Standardstellen: Abdrücke, die in vielen Abgaben vorkommen (Getter, main-Gerüst …)
  // (gezählt je Arbeit: mehrere Fassungen derselben Arbeit zählen einmal)
  const count = new Map(), arbeiten = new Set();
  fps.forEach((fp, i) => { const g = subs[i].gruppe || '#' + subs[i].id; arbeiten.add(g); for (const h of fp.hashes.keys()) { let s = count.get(h); if (!s) count.set(h, s = new Set()); s.add(g); } });
  const n = subs.length, na = arbeiten.size, haeufig = opts.haeufig ?? 0.5, minH = opts.minHaeufig ?? 4;
  const common = new Set();
  if (na >= minH) for (const [h, c] of count) if (c.size / na > haeufig) common.add(h);
  const useful = fps.map((fp) => { const s = new Set(); for (const h of fp.hashes.keys()) if (!vorlage.has(h) && !common.has(h)) s.add(h); return s; });
  const externs = subs.map((s) => gramSet(s.extern || [], opts));
  const paare = [], max = {};
  for (const s of subs) max[s.id] = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (subs[i].gruppe && subs[i].gruppe === subs[j].gruppe) continue;   // Fassungen derselben Arbeit
    const A = useful[i], B = useful[j];
    if (!A.size || !B.size) continue;
    const shared = []; for (const h of A) if (B.has(h)) shared.push(h);
    if (!shared.length) continue;
    const pA = shared.length / A.size, pB = shared.length / B.size;
    const p = {
      a: subs[i].id, b: subs[j].id, gemeinsam: shared.length,
      prozentA: Math.round(pA * 100), prozentB: Math.round(pB * 100), prozent: Math.round(Math.max(pA, pB) * 100),
      bloecke: blocks(fps[i], fps[j], new Set(shared), k),
    };
    // Querbezug zum Verlauf (42.5): gemeinsame Abdrücke, die bei einem von beiden von außen eingefügt wurden
    const xa = shared.filter((h) => externs[i].has(h)).length, xb = shared.filter((h) => externs[j].has(h)).length;
    p.extern = { a: xa ? Math.round(xa / shared.length * 100) : 0, b: xb ? Math.round(xb / shared.length * 100) : 0 };
    paare.push(p);
    max[p.a] = Math.max(max[p.a], p.prozent); max[p.b] = Math.max(max[p.b], p.prozent);
  }
  paare.sort((x, y) => y.prozent - x.prozent || y.gemeinsam - x.gemeinsam);
  return { paare, max, standard: common.size, vorlage: vorlage.size };
}
// Gemeinsame Abschnitte als Zeilenbereiche je Datei. Ein Abschnitt wächst über alle aufeinander
// folgenden k-Gramme, deren Hash bei beiden vorkommt (nicht nur die ausgewählten).
function blocks(fa, fb, shared, k) {
  const allB = new Map();   // Hash -> [{ f, i }] über alle k-Gramme von B
  for (const [name, d] of Object.entries(fb.files)) d.hs.forEach((h, i) => { let a = allB.get(h); if (!a) allB.set(h, a = []); a.push({ f: name, i }); });
  const out = [];
  for (const [name, d] of Object.entries(fa.files)) {
    let i = 0;
    while (i < d.hs.length) {
      if (!shared.has(d.hs[i])) { i++; continue; }
      // Anfang: rückwärts erweitern, solange beide übereinstimmen
      const starts = allB.get(d.hs[i]) || [];
      let best = null;
      for (const st of starts) {
        const eb = fb.files[st.f];
        let a0 = i, b0 = st.i; while (a0 > 0 && b0 > 0 && d.hs[a0 - 1] === eb.hs[b0 - 1]) { a0--; b0--; }
        let a1 = i, b1 = st.i; while (a1 + 1 < d.hs.length && b1 + 1 < eb.hs.length && d.hs[a1 + 1] === eb.hs[b1 + 1]) { a1++; b1++; }
        if (!best || a1 - a0 > best.a1 - best.a0) best = { f: st.f, a0, a1, b0, b1 };
      }
      if (!best) { i++; continue; }
      const ta = d.toks, tb = fb.files[best.f].toks;
      out.push({ fa: name, fb: best.f, la: [ta[best.a0].line, ta[best.a1 + k - 1].line], lb: [tb[best.b0].line, tb[best.b1 + k - 1].line], tokens: best.a1 - best.a0 + k });
      i = best.a1 + 1;
    }
  }
  // überlappende bzw. doppelte Abschnitte zusammenfassen
  out.sort((x, y) => x.fa.localeCompare(y.fa) || x.la[0] - y.la[0]);
  const merged = [];
  for (const b of out) {
    const m = merged[merged.length - 1];
    if (m && m.fa === b.fa && m.fb === b.fb && b.la[0] <= m.la[1] && b.lb[0] <= m.lb[1] + 1 && b.lb[1] >= m.lb[0] - 1) { m.la[1] = Math.max(m.la[1], b.la[1]); m.lb[0] = Math.min(m.lb[0], b.lb[0]); m.lb[1] = Math.max(m.lb[1], b.lb[1]); m.tokens += b.tokens; }
    else merged.push({ ...b, la: [...b.la], lb: [...b.lb] });
  }
  return merged;
}

global.WBVergleich = { normalize, fingerprint, compareAll, K, W };
})(typeof window !== 'undefined' ? window : globalThis);
