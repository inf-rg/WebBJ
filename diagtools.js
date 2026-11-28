/* Java-Werkbank – Hilfen für das Klassendiagramm
   - Vererbungspfeil ziehen: extends/implements im Quelltext setzen oder entfernen
   - Notizen und Projektbeschreibung (README.TXT) für package.bluej bzw. ZIP
   Reine Funktionen ohne DOM (unter Node testbar). */
(function (global) {
'use strict';

// Kopf der ersten (äußeren) Typdeklaration finden: Name, Art, extends-/implements-Listen mit Positionen
function header(code, lex) {
  let toks; try { toks = lex(code).toks; } catch (e) { return null; }
  let depth = 0, i = 0;
  for (; i < toks.length; i++) {
    const t = toks[i];
    if (t.v === '{' && t.t === 'op') depth++; else if (t.v === '}' && t.t === 'op') depth--;
    if (depth) continue;
    if ((t.t === 'kw' && (t.v === 'class' || t.v === 'interface' || t.v === 'enum')) || (t.t === 'id' && t.v === 'record' && toks[i + 1] && toks[i + 1].t === 'id')) {
      if (toks[i - 1] && toks[i - 1].v === '@') continue;   // @interface
      break;
    }
  }
  if (i >= toks.length) return null;
  const kind = toks[i].v, nameTok = toks[i + 1];
  if (!nameTok || nameTok.t !== 'id') return null;
  let k = i + 2;
  const skipBal = (open, close) => { let d = 0; for (; k < toks.length; k++) { const v = toks[k].v; if (v === open) d++; else if (v === close) d--; else if (open === '<' && v === '>>') d -= 2; else if (open === '<' && v === '>>>') d -= 3; if (d <= 0) { k++; return; } } };
  if (toks[k] && toks[k].v === '<') skipBal('<', '>');
  if (kind === 'record' && toks[k] && toks[k].v === '(') skipBal('(', ')');
  const afterName = toks[k - 1].end;
  const clauses = { extends: [], implements: [] };
  let cur = null;
  for (; k < toks.length && toks[k].v !== '{'; k++) {
    const t = toks[k];
    if (t.t === 'kw' && (t.v === 'extends' || t.v === 'implements')) { cur = clauses[t.v]; cur.push({ s: -1, e: -1 }); continue; }
    if (!cur) return null;
    if (t.v === ',' ) { cur.push({ s: -1, e: -1 }); continue; }
    const last = cur[cur.length - 1];
    if (t.v === '<') { const st = last.s; skipBal('<', '>'); k--; last.e = toks[k].end; if (st < 0) last.s = toks[k].pos; continue; }
    if (last.s < 0) last.s = t.pos; last.e = t.end;
  }
  if (k >= toks.length) return null;
  const brace = toks[k].pos;
  const txt = (list) => list.filter(x => x.s >= 0).map(x => code.slice(x.s, x.e));
  const base = (s) => s.replace(/<[\s\S]*$/, '').split('.').pop().trim();
  return { kind, name: nameTok.v, afterName, brace, extends: txt(clauses.extends), implements: txt(clauses.implements), base };
}
function rebuild(code, h, ext, impl) {
  const iface = h.kind === 'interface';
  let s = '';
  if (iface) { if (impl.length) s += ' extends ' + impl.join(', '); }
  else { if (ext) s += ' extends ' + ext; if (impl.length) s += ' implements ' + impl.join(', '); }
  const between = code.slice(h.afterName, h.brace);
  const ws = /\n[ \t]*$/.test(between) ? between.match(/\s*$/)[0] : ' ';
  return code.slice(0, h.afterName) + s + ws + code.slice(h.brace);
}
// sub (Quelltext der Unterklasse) erbt von superName (Art superKind: class/interface/enum/record, abstract)
function setRelation(code, superName, superKind, lex) {
  const h = header(code, lex);
  if (!h) return { error: 'Der Kopf der Klasse konnte nicht gelesen werden. Behebe zuerst Fehler im Quelltext.' };
  if (h.name === superName) return { error: 'Eine Klasse kann nicht von sich selbst erben.' };
  if (superKind === 'enum') return { error: `${superName} ist ein enum – von einer Aufzählung kann man nicht erben.` };
  if (superKind === 'record') return { error: `${superName} ist ein record – von einem record kann man nicht erben.` };
  const has = (list) => list.some(x => h.base(x) === superName);
  if (h.kind === 'interface') {
    if (superKind !== 'interface') return { error: `Ein Interface kann nur andere Interfaces erweitern, ${superName} ist eine Klasse.` };
    if (has(h.extends)) return { code, change: 'none', clause: 'extends' };
    return { code: rebuild(code, h, null, [...h.extends, superName]), change: 'extends', clause: 'extends' };
  }
  if (superKind === 'interface') {
    if (has(h.implements)) return { code, change: 'none', clause: 'implements' };
    return { code: rebuild(code, h, h.extends[0] || null, [...h.implements, superName]), change: 'implements', clause: 'implements' };
  }
  if (h.kind === 'enum') return { error: `${h.name} ist ein enum und kann nicht mit extends erben (nur Interfaces implementieren).` };
  if (h.kind === 'record') return { error: `${h.name} ist ein record und kann nicht mit extends erben (nur Interfaces implementieren).` };
  if (has(h.extends)) return { code, change: 'none', clause: 'extends' };
  return { code: rebuild(code, h, superName, h.implements), change: 'extends', clause: 'extends', replaced: h.extends[0] ? h.base(h.extends[0]) : null };
}
function removeRelation(code, superName, lex) {
  const h = header(code, lex); if (!h) return { error: 'Der Kopf der Klasse konnte nicht gelesen werden.' };
  const keep = (list) => list.filter(x => h.base(x) !== superName);
  if (h.kind === 'interface') return { code: rebuild(code, h, null, keep(h.extends)) };
  return { code: rebuild(code, h, keep(h.extends)[0] || null, keep(h.implements)) };
}

// ---------------------------------------------------------------- Notizen in package.bluej
// BlueJ kennt die Schlüssel nicht und überliest sie; die Werkbank liest sie beim Import wieder ein.
const escProp = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/=/g, '\\u003d');
const unescProp = (s) => String(s).replace(/\\(u([0-9a-fA-F]{4})|n|\\)/g, (m, x, hex) => hex ? String.fromCharCode(parseInt(hex, 16)) : x === 'n' ? '\n' : '\\');
function notesLines(notes) {
  const L = [`werkbank.numNotes=${notes.length}`];
  notes.forEach((n, i) => L.push(`werkbank.note${i + 1}.x=${Math.round(n.x)}`, `werkbank.note${i + 1}.y=${Math.round(n.y)}`, `werkbank.note${i + 1}.width=${Math.round(n.w || 180)}`, `werkbank.note${i + 1}.text=${escProp(n.text || '')}`));
  return L;
}
function parseBluej(text) {
  const props = {};
  for (const line of String(text).split(/\r?\n/)) { const m = /^([^#=][^=]*)=(.*)$/.exec(line.trim()); if (m) props[m[1].trim()] = m[2].trim(); }
  const pos = {};
  for (const k of Object.keys(props)) { const m = /^target(\d+)\.name$/.exec(k); if (m) { const x = parseInt(props[`target${m[1]}.x`]), y = parseInt(props[`target${m[1]}.y`]); if (!isNaN(x) && !isNaN(y)) pos[props[k]] = { x, y }; } }
  const notes = [];
  const n = parseInt(props['werkbank.numNotes']) || 0;
  for (let i = 1; i <= n; i++) {
    const x = parseInt(props[`werkbank.note${i}.x`]), y = parseInt(props[`werkbank.note${i}.y`]);
    if (isNaN(x) || isNaN(y)) continue;
    notes.push({ x, y, w: parseInt(props[`werkbank.note${i}.width`]) || 180, text: unescProp(props[`werkbank.note${i}.text`] || '') });
  }
  const showUses = props['package.showUses'] === undefined ? null : props['package.showUses'] !== 'false';
  const rx = parseInt(props['readme.x']), ry = parseInt(props['readme.y']);
  const readme = isNaN(rx) || isNaN(ry) ? null : { x: rx, y: ry };
  return { pos, notes, showUses, readme };
}

const README_TEMPLATE = `------------------------------------------------------------------------
Dies ist die README-Datei des Projekts. Hier sollte das Projekt
beschrieben werden: worum es geht, wie man es startet und benutzt.
------------------------------------------------------------------------

PROJEKTBEZEICHNUNG:
ZWECK DES PROJEKTS:
VERSION oder DATUM:
WIE IST DAS PROJEKT ZU STARTEN:
AUTOR(EN):
BENUTZERHINWEISE:
`;

global.WBDiag = { header, setRelation, removeRelation, notesLines, parseBluej, escProp, unescProp, README_TEMPLATE };
})(typeof window !== 'undefined' ? window : globalThis);
