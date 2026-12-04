/* Java-Werkbank – Entstehungsverlauf für nachvollziehbare Abgaben (Stufe G).
   Läuft in der Schüler-App (index.html), in der Lehrerversion (offline, nicht im Repository) und unter Node (Tests).

   Aufzeichnung (37–39): Der Verlauf eines Projekts besteht aus Teilen. Ein Teil beginnt mit einem
   Ausgangszustand („base“, z. B. die Vorlage der Lehrkraft) und enthält danach kompakte Schritte:
     e     Änderung am Quelltext: Klasse c, Position p, gelöschter Text r, neuer Text i
           (aufeinanderfolgendes Tippen wird gebündelt; x zählt dabei sofort wieder gelöschte Zeichen)
     neu / weg / nm / pk   Klasse angelegt (mit Quelltext), entfernt, umbenannt, Paket geändert
     paste Einfügen oder Hineinziehen mit Herkunft o ('intern', 'extern', 'vorlage'), Länge, Text
     imp   Import von .java-Dateien bzw. Übernahme aus einem anderen Projekt
     comp  Übersetzen mit Ergebnis (ok, Fehler), lauf: Methodenaufruf/Programmstart
     sitzung, open, aus, an, geloescht
   Zeiten t sind Millisekunden seit Beginn des Teils. Aus base und den Schritten lässt sich jeder
   Zwischenstand exakt wiederherstellen (replay); die Lehrerversion vergleicht den Endstand mit den
   .java-Dateien der ZIP (41.2).

   Verschlüsselung (44.5): Die Lehrkraft erzeugt ein Schlüsselpaar (ECDH P-256). Der öffentliche
   Schlüssel steckt im Aufgaben-Link. Die Schüler-App verschlüsselt jeden Teil hybrid: frisches
   ECDH-Schlüsselpaar → gemeinsames Geheimnis mit dem Lehrerschlüssel → HKDF-SHA-256 → AES-256-GCM.
   Nur der private Schlüssel der Lehrkraft (passwortgeschützte Datei, PBKDF2 + AES-GCM) kann das
   wieder öffnen. AES-GCM ist authentifiziert: Jede Änderung an einem verschlüsselten Teil lässt
   das Entschlüsseln scheitern. Grenze (44.6): Wer den öffentlichen Schlüssel hat, kann auch einen
   erfundenen Verlauf verschlüsseln – deshalb bleibt das Nachspielen gegen den Endstand wichtig. */
(function (root) {
'use strict';
const FILE = 'werkbank-verlauf.json';
const FORMAT = 'webbj-verlauf', KEYFORMAT = 'webbj-lehrerschluessel';
const ALG = 'ECDH-P256+HKDF-SHA256+A256GCM';
const INFO = 'WebBJ-Verlauf v1';
const PBKDF2_ITER = 310000;
const subtle = () => { const c = root.crypto || (typeof globalThis !== 'undefined' && globalThis.crypto); if (!c || !c.subtle) throw new Error('Dieser Browser kann nicht verschlüsseln (Web Crypto fehlt; die Seite muss über https oder als Datei geöffnet sein).'); return c.subtle; };
const rnd = (n) => (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));
const enc = (s) => new TextEncoder().encode(s), dec = (b) => new TextDecoder().decode(b);
function b64(bytes) {
  bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64(s) {
  s = String(s || '').trim();
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('Ungültige Zeichen im Schlüssel.');
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) out[i] = t.charCodeAt(i); return out;
}
const canZip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
async function pipe(bytes, stream) {
  const s = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// ------------------------------------------------------------ Schlüssel
const EC = { name: 'ECDH', namedCurve: 'P-256' };
async function kidOf(pub) {
  const h = new Uint8Array(await subtle().digest('SHA-256', unb64(pub)));
  const hex = [...h.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return hex.slice(0, 4) + '-' + hex.slice(4);
}
async function importPublic(pub) {
  let raw; try { raw = unb64(pub); } catch (e) { throw new Error('Der öffentliche Schlüssel der Lehrkraft ist beschädigt.'); }
  if (raw.length !== 65 || raw[0] !== 4) throw new Error('Der öffentliche Schlüssel der Lehrkraft ist beschädigt (falsche Länge).');
  try { return await subtle().importKey('raw', raw, EC, false, []); } catch (e) { throw new Error('Der öffentliche Schlüssel der Lehrkraft ist ungültig.'); }
}
// Neues Schlüsselpaar der Lehrkraft: { pub (Base64url, 65 Bytes), kid, privateKey (CryptoKey) }
async function generateKeyPair() {
  const kp = await subtle().generateKey(EC, true, ['deriveBits']);
  const pub = b64(await subtle().exportKey('raw', kp.publicKey));
  const signKey = await signKeyOf(new Uint8Array(await subtle().exportKey('pkcs8', kp.privateKey)));
  return { pub, kid: await kidOf(pub), privateKey: kp.privateKey, signKey };
}
// Signaturen (44.5): derselbe P-256-Schlüssel signiert mit ECDSA-SHA-256 (Vorlage im Aufgaben-Link,
// Prüfberichte). So bleibt es bei einem Schlüssel im Kurs-Code bzw. Aufgaben-Link.
const ES = { name: 'ECDSA', namedCurve: 'P-256' }, ESH = { name: 'ECDSA', hash: 'SHA-256' };
async function signKeyOf(pkcs8) { return subtle().importKey('pkcs8', pkcs8, ES, false, ['sign']); }
async function sign(signKey, text) { return b64(await subtle().sign(ESH, signKey, enc(text))); }
async function verify(pub, text, sig) {
  try { const k = await subtle().importKey('raw', unb64(pub), ES, false, ['verify']); return await subtle().verify(ESH, k, unb64(sig), enc(text)); } catch (e) { return false; }
}
// Vorlage im Aufgaben-Link: signiert werden Aufgabenname und Projektdaten hinter #p=,
// mit Aufgaben-ID oder Abgabefrist (44.4) auch diese: meta = { id, frist }
const VORLAGE_TAG = 'webbj-vorlage-v1', VORLAGE_TAG2 = 'webbj-vorlage-v2';
const templateText = (aufgabe, p, meta) => meta && (meta.id || meta.frist)
  ? [VORLAGE_TAG2, String(aufgabe || ''), String(meta.id || ''), String(meta.frist || ''), String(p || '')].join('\n')
  : VORLAGE_TAG + '\n' + String(aufgabe || '') + '\n' + String(p || '');
const signTemplate = (signKey, aufgabe, p, meta) => sign(signKey, templateText(aufgabe, p, meta));
const verifyTemplate = (pub, aufgabe, p, sig, meta) => verify(pub, templateText(aufgabe, p, meta), sig);
// Start-ZIP (44.4): Verlaufsdatei ohne Teile, mit der signierten Vorlage. Die Schüler-App beginnt damit
// eine Aufgabe genau wie mit dem Aufgaben-Link.
function startFile({ projekt, aufgabe, id, frist, kurs, kid, schluessel, p, s }) {
  return JSON.stringify({ format: FORMAT, v: 1, projekt: projekt || aufgabe || '', aufgabe: aufgabe || '', ...(id ? { aufgabeId: id } : {}), ...(frist ? { frist } : {}),
    kurs: kurs || '', kid: kid || '', schluessel: schluessel || '', erstellt: new Date().toISOString(), aufgezeichnet: true, teile: [], start: { p, s } });
}
// Prüfbericht: Objekt ohne das Feld „signatur“, mit sortierten Schlüsseln
function canon(o) { if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']'; if (o && typeof o === 'object') return '{' + Object.keys(o).filter((k) => k !== 'signatur' && o[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}'; return JSON.stringify(o); }
async function signReport(key, obj) { const o = { ...obj, schluessel: key.pub, kid: key.kid }; o.signatur = await sign(key.signKey, 'webbj-bericht-v1\n' + canon(o)); return o; }
async function verifyReport(obj) { if (!obj || !obj.signatur || !obj.schluessel) return false; return verify(obj.schluessel, 'webbj-bericht-v1\n' + canon(obj), obj.signatur); }
async function pwKey(password, salt, iter, usage) {
  const base = await subtle().importKey('raw', enc(password), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, [usage]);
}
// Privaten Schlüssel mit Passwort schützen → Objekt für die Schlüsseldatei
async function protectPrivateKey(kp, password, { iter = PBKDF2_ITER, name = '' } = {}) {
  if (!password || password.length < 8) throw new Error('Das Passwort muss mindestens 8 Zeichen haben.');
  const pkcs8 = new Uint8Array(await subtle().exportKey('pkcs8', kp.privateKey));
  const salt = rnd(16), iv = rnd(12);
  const k = await pwKey(password, salt, iter, 'encrypt');
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc(KEYFORMAT + '|' + kp.pub) }, k, pkcs8);
  return { format: KEYFORMAT, v: 1, name, kid: kp.kid, pub: kp.pub, erstellt: new Date().toISOString(), kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), key: b64(ct),
    hinweis: 'Privater Schlüssel der Lehrkraft für die Java-Werkbank. Nur auf dem Dienstgerät aufbewahren, nicht weitergeben und nicht ins Repository legen.' };
}
// Schlüsseldatei mit Passwort öffnen → { pub, kid, privateKey }
async function unlockKeyFile(file, password) {
  const f = typeof file === 'string' ? JSON.parse(file) : file;
  if (!f || f.format !== KEYFORMAT || f.v !== 1) throw new Error('Das ist keine Schlüsseldatei der Java-Werkbank.');
  const k = await pwKey(password, unb64(f.salt), f.iter || PBKDF2_ITER, 'decrypt');
  let pkcs8;
  try { pkcs8 = await subtle().decrypt({ name: 'AES-GCM', iv: unb64(f.iv), additionalData: enc(KEYFORMAT + '|' + f.pub) }, k, unb64(f.key)); }
  catch (e) { throw new Error('Das Passwort ist falsch (oder die Schlüsseldatei wurde verändert).'); }
  const privateKey = await subtle().importKey('pkcs8', pkcs8, EC, false, ['deriveBits']);
  const signKey = await signKeyOf(new Uint8Array(pkcs8));
  const kid = await kidOf(f.pub);
  return { pub: f.pub, kid, name: f.name || '', privateKey, signKey };
}
async function aesKey(bits, salt, usage) {
  const hk = await subtle().importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: enc(INFO) }, hk, { name: 'AES-GCM', length: 256 }, false, [usage]);
}
// Beliebiges JSON-Objekt für die Lehrkraft verschlüsseln
async function encryptFor(pub, obj) {
  const pk = await importPublic(pub), kid = await kidOf(pub);
  const eph = await subtle().generateKey(EC, true, ['deriveBits']);
  const epk = new Uint8Array(await subtle().exportKey('raw', eph.publicKey));
  const bits = await subtle().deriveBits({ name: 'ECDH', public: pk }, eph.privateKey, 256);
  const key = await aesKey(bits, epk, 'encrypt');
  let data = enc(JSON.stringify(obj)), z = 0;
  if (canZip()) { data = await pipe(data, new CompressionStream('deflate-raw')); z = 1; }
  const iv = rnd(12);
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc(ALG + '|' + kid) }, key, data);
  return { alg: ALG, kid, epk: b64(epk), iv: b64(iv), z, ct: b64(ct) };
}
async function decryptWith(privateKey, env) {
  if (!env || env.alg !== ALG) throw new Error('Unbekanntes Verschlüsselungsverfahren.');
  let epk, bits, data;
  try {
    epk = unb64(env.epk);
    const pk = await subtle().importKey('raw', epk, EC, false, []);
    bits = await subtle().deriveBits({ name: 'ECDH', public: pk }, privateKey, 256);
  } catch (e) { throw new Error('Der verschlüsselte Teil ist beschädigt.'); }
  const key = await aesKey(bits, epk, 'decrypt');
  try { data = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: unb64(env.iv), additionalData: enc(ALG + '|' + env.kid) }, key, unb64(env.ct))); }
  catch (e) { throw new Error('Entschlüsseln fehlgeschlagen: falscher Schlüssel oder der Teil wurde nachträglich verändert.'); }
  if (env.z) {
    if (!canZip()) throw new Error('Dieser Browser kann den Verlauf nicht entpacken (aktuellen Browser verwenden).');
    data = await pipe(data, new DecompressionStream('deflate-raw'));
  }
  return JSON.parse(dec(data));
}

// ------------------------------------------------------------ Nachspielen und Auswerten
// Kleinste Änderung zwischen zwei Texten (gemeinsamer Anfang und gemeinsames Ende)
function diff(a, b) {
  if (a === b) return null;
  let s = 0; const n = Math.min(a.length, b.length);
  while (s < n && a.charCodeAt(s) === b.charCodeAt(s)) s++;
  let ea = a.length, eb = b.length;
  while (ea > s && eb > s && a.charCodeAt(ea - 1) === b.charCodeAt(eb - 1)) { ea--; eb--; }
  return { p: s, r: a.slice(s, ea), i: b.slice(s, eb) };
}
const cloneCls = (c) => ({ id: c.id, name: c.name, pkg: c.pkg || '', code: c.code });
// Schritt auf einen Zustand (Map id → Klasse) anwenden; liefert false, wenn er nicht passt
function applyStep(m, e) {
  switch (e.k) {
    case 'e': {
      const c = m.get(e.c); if (!c) return false;
      if (c.code.substr(e.p, e.r.length) !== e.r) return false;
      c.code = c.code.slice(0, e.p) + e.i + c.code.slice(e.p + e.r.length); return true;
    }
    case 'neu': m.set(e.c, { id: e.c, name: e.n, pkg: e.pkg || '', code: e.code || '' }); return true;
    case 'weg': return m.delete(e.c);
    case 'nm': { const c = m.get(e.c); if (!c) return false; c.name = e.n; return true; }
    case 'pk': { const c = m.get(e.c); if (!c) return false; c.pkg = e.pkg || ''; return true; }
    default: return true;
  }
}
// Zustand nach den ersten upto Schritten (Standard: alle). bad: Nummern nicht passender Schritte
function replay(seg, upto = Infinity) {
  const m = new Map((seg.base || []).map((c) => [c.id, cloneCls(c)])); const bad = [];
  const ev = seg.ev || [];
  for (let n = 0; n < ev.length && n < upto; n++) if (!applyStep(m, ev[n])) bad.push(n);
  return { classes: m, bad };
}
const keyOf = (c) => (c.pkg ? c.pkg + '.' : '') + c.name;
function asFiles(classes) { const o = {}; for (const c of classes.values ? classes.values() : classes) o[keyOf(c)] = c.code; return o; }
// Unterschiede zweier Stände { 'paket.Klasse': code } → [{ name, art: 'fehlt'|'neu'|'anders' }]
function compareFiles(want, got) {
  const norm = (s) => String(s).replace(/\r\n?/g, '\n');
  const out = [];
  for (const k of Object.keys(want)) if (!(k in got)) out.push({ name: k, art: 'fehlt' }); else if (norm(want[k]) !== norm(got[k])) out.push({ name: k, art: 'anders' });
  for (const k of Object.keys(got)) if (!(k in want)) out.push({ name: k, art: 'neu' });
  return out;
}
const lines = (s) => s ? s.split('\n').length : 0;
// Kennzahlen eines oder mehrerer Teile (39.3, 38.3)
function analyse(segs, { pauseMs = 120000 } = {}) {
  segs = Array.isArray(segs) ? segs : [segs];
  const st = { teile: segs.length, sitzungen: 0, aktivMs: 0, pausen: 0, beginn: null, ende: null, geschrieben: 0, geloescht: 0, schritte: 0,
    einfuegen: { extern: 0, intern: 0, vorlage: 0, anzahl: 0, groesster: null }, uebersetzt: { ok: 0, fehler: 0 }, laeufe: 0, importe: 0, endZeichen: 0, externAmEnde: 0, geloeschtMarke: 0, aus: 0, rueckgaengig: 0 };
  let lastAbs = null;
  for (const seg of segs) {
    st.sitzungen++;
    const t0 = seg.start || 0; let prev = null;
    if (st.beginn === null || t0 < st.beginn) st.beginn = t0;
    for (const e of seg.ev || []) {
      const abs = t0 + (e.t || 0);
      if (prev !== null) { const d = abs - prev; if (d > pauseMs) st.pausen++; else if (d > 0) st.aktivMs += d; }
      prev = abs; lastAbs = Math.max(lastAbs || 0, abs);
      if (e.k === 'sitzung') st.sitzungen++;
      else if (e.k === 'e' && e.u) { st.schritte++; st.rueckgaengig++; }
      else if (e.k === 'e') { st.schritte++; st.geschrieben += e.i.length; st.geloescht += e.r.length + (e.x || 0); }
      else if (e.k === 'paste') {
        st.einfuegen.anzahl++; const o = e.o || 'extern'; st.einfuegen[o] = (st.einfuegen[o] || 0) + (e.n || 0);
        if (o === 'extern' && (!st.einfuegen.groesster || e.n > st.einfuegen.groesster.n)) st.einfuegen.groesster = { n: e.n, z: e.z, t: abs, text: e.x || '' };
      }
      else if (e.k === 'imp') st.importe++;
      else if (e.k === 'comp') st.uebersetzt[e.ok ? 'ok' : 'fehler']++;
      else if (e.k === 'lauf') st.laeufe++;
      else if (e.k === 'geloescht') st.geloeschtMarke++;
      else if (e.k === 'aus') st.aus++;
    }
    if (prev === null) lastAbs = Math.max(lastAbs || 0, t0);
  }
  st.ende = lastAbs;
  // Einfügen von außen in den letzten 10 Minuten vor dem letzten Schritt
  for (const seg of segs) for (const e of seg.ev || []) if (e.k === 'paste' && (e.o || 'extern') === 'extern' && (seg.start || 0) + e.t >= lastAbs - 600000) st.externAmEnde += e.n || 0;
  const last = segs[segs.length - 1];
  if (last) for (const c of replay(last).classes.values()) st.endZeichen += c.code.length;
  st.anteilExtern = st.endZeichen ? Math.min(1, st.einfuegen.extern / st.endZeichen) : 0;
  return st;
}
/* Herkunft jedes Zeichens (38.4): '' geschrieben, 'v' aus der Vorlage, 'i' aus dem eigenen Projekt eingefügt,
   'x' von außen eingefügt bzw. importiert. Ein Einfügen-Schritt (paste) steht vor dem Änderungsschritt, der den
   Text einsetzt. Über mehrere Teile hinweg bleibt die Herkunft erhalten, solange der Code dazwischen gleich ist.
   upto = { si, n }: Stand nach Schritt n von Teil si (Standard: Ende). Ergebnis: Map id → { id, name, pkg, code, o } */
function origins(segs, upto) {
  segs = Array.isArray(segs) ? segs : [segs];
  let m = null;
  const stopSi = upto ? upto.si : segs.length - 1;
  for (let si = 0; si < segs.length && si <= stopSi; si++) {
    const seg = segs[si], prev = m; m = new Map();
    const baseO = seg.why === 'link' ? 'v' : '';
    for (const c of seg.base || []) { const p = prev && prev.get(c.id); m.set(c.id, { ...cloneCls(c), o: p && p.code === c.code ? p.o.slice() : new Array(c.code.length).fill(baseO) }); }
    let pend = null, imp = false;
    const ev = seg.ev || [], stopN = upto && si === stopSi ? upto.n : Infinity;
    for (let n = 0; n < ev.length && n < stopN; n++) {
      const e = ev[n];
      if (e.k === 'paste') { pend = { c: e.c, x: String(e.x || ''), o: e.o === 'intern' ? 'i' : e.o === 'vorlage' ? 'v' : 'x' }; continue; }
      if (e.k === 'imp') { imp = true; continue; }
      if (e.k === 'neu') { m.set(e.c, { id: e.c, name: e.n, pkg: e.pkg || '', code: e.code || '', o: new Array((e.code || '').length).fill(imp ? 'x' : '') }); continue; }
      if (e.k === 'weg') { m.delete(e.c); continue; }
      if (e.k === 'nm' || e.k === 'pk') { const c = m.get(e.c); if (c) { if (e.k === 'nm') c.name = e.n; else c.pkg = e.pkg || ''; } continue; }
      if (e.k !== 'e') { if (e.k !== 'sitzung') imp = false; continue; }
      imp = false;
      const c = m.get(e.c); if (!c || c.code.substr(e.p, e.r.length) !== e.r) continue;
      const no = new Array(e.i.length).fill('');
      if (pend && pend.c === e.c && pend.x) { const k = e.i.indexOf(pend.x); if (k >= 0) no.fill(pend.o, k, k + pend.x.length); else if (pend.x.includes(e.i) && e.i.length) no.fill(pend.o); }
      pend = null;
      c.code = c.code.slice(0, e.p) + e.i + c.code.slice(e.p + e.r.length);
      c.o.splice(e.p, e.r.length, ...no);
    }
  }
  return m || new Map();
}
// Kennzahlen je Klasse (38.3): Endstand, davon von außen / intern / aus der Vorlage, größte Einfügung von außen,
// Einfügen von außen in den letzten 10 Minuten
function perClass(segs, { endeMs = 600000 } = {}) {
  segs = Array.isArray(segs) ? segs : [segs];
  const fin = origins(segs), out = new Map();
  for (const c of fin.values()) {
    const r = { id: c.id, name: c.name, pkg: c.pkg, zeichen: c.code.length, extern: 0, intern: 0, vorlage: 0, groesster: 0, spaet: 0 };
    for (const x of c.o) if (x === 'x') r.extern++; else if (x === 'i') r.intern++; else if (x === 'v') r.vorlage++;
    out.set(c.id, r);
  }
  let last = 0; for (const seg of segs) for (const e of seg.ev || []) last = Math.max(last, (seg.start || 0) + (e.t || 0));
  for (const seg of segs) for (const e of seg.ev || []) {
    if (e.k !== 'paste' || (e.o || 'extern') !== 'extern') continue;
    const r = out.get(e.c); if (!r) continue;
    r.groesster = Math.max(r.groesster, e.n || 0);
    if ((seg.start || 0) + e.t >= last - endeMs) r.spaet += e.n || 0;
  }
  for (const r of out.values()) r.anteilExtern = r.zeichen ? r.extern / r.zeichen : 0;
  return [...out.values()].sort((a, b) => keyOf(a).localeCompare(keyOf(b)));
}
/* Verlauf über die Zeit (39.3, 40.2, 40.4): eine Zeile je Minute mit Aktivität.
   { t, si, n (erster Schritt der Minute, Stand danach), neu, del, extern, fehler, ok, sitzung (beginnt hier), pause (ms davor) } */
function timeline(segs, { pauseMs = 120000 } = {}) {
  segs = Array.isArray(segs) ? segs : [segs];
  const out = []; let cur = null, lastAbs = null;
  segs.forEach((seg, si) => {
    const t0 = seg.start || 0;
    const open = (abs, n, sitzung) => {
      const key = Math.floor(abs / 60000);
      if (cur && cur.key === key && !sitzung) return cur;
      cur = { key, t: abs, si, n, neu: 0, del: 0, extern: 0, fehler: 0, ok: 0, sitzung: !!sitzung, pause: lastAbs === null ? 0 : Math.max(0, abs - lastAbs) };
      out.push(cur); return cur;
    };
    open(t0, 0, true);
    lastAbs = t0;
    const pend = new Map();
    (seg.ev || []).forEach((e, i) => {
      const abs = t0 + (e.t || 0);
      const b = open(abs, i + 1, e.k === 'sitzung' || (lastAbs !== null && abs - lastAbs > pauseMs));
      if (e.k === 'sitzung') b.sitzung = true;
      if (e.k === 'e' && !e.u) { const p = Math.min(pend.get(e.c) || 0, e.i.length); pend.delete(e.c); b.neu += e.i.length - p; b.del += e.r.length + (e.x || 0); }
      else if (e.k === 'paste') { pend.set(e.c, (pend.get(e.c) || 0) + (e.n || 0)); if ((e.o || 'extern') === 'extern') b.extern += e.n || 0; }
      else if (e.k === 'comp') b[e.ok ? 'ok' : 'fehler']++;
      lastAbs = abs;
    });
  });
  return out;   // eingefügter Text zählt nicht als geschrieben (er steckt im nächsten Änderungsschritt)
}
/* Markierte Minuten (40.2, nach dem Texter-Konzept): Hinweise für das Gespräch, keine Befunde.
   - extern:   Einfügen von außen ab grossAb Zeichen (spaet: in den letzten endeMs vor dem letzten Schritt)
   - abtippen: in einer Minute mindestens abtippenAb neu geschriebene Zeichen bei höchstens loeschQuote
               gelöschten (gleichmäßiges Abtippen ohne Korrekturen); aufeinanderfolgende Minuten werden
               zu einem Abschnitt zusammengefasst.
   Als geschrieben zählt nur, was nicht eingefügt wurde und nicht kurz zuvor gelöschten Text wiederherstellt
   (Rückgängig). Ergebnis: [{ art, si, n, t, bis, zeichen, geloescht, spaet, text }], si = Teil, n = Schritt
   (1-basiert, Stand nach dem Schritt), t/bis = Zeitpunkte in ms. */
function marks(segs, { grossAb = 300, abtippenAb = 200, loeschQuote = 0.05, endeMs = 600000 } = {}) {
  segs = Array.isArray(segs) ? segs : [segs];
  const out = [], mins = new Map(); let lastAbs = 0;
  segs.forEach((seg, si) => {
    const t0 = seg.start || 0, pend = new Map(), gone = new Map();
    (seg.ev || []).forEach((e, i) => {
      const abs = t0 + (e.t || 0); lastAbs = Math.max(lastAbs, abs);
      if (e.k === 'paste') {
        pend.set(e.c, (pend.get(e.c) || 0) + (e.n || 0));
        if ((e.o || 'extern') === 'extern' && (e.n || 0) >= grossAb) out.push({ art: 'extern', si, n: i + 1, t: abs, zeichen: e.n, zeilen: e.z, text: e.x || '' });
        return;
      }
      if (e.k !== 'e' || e.u) return;   // Rückgängig/Wiederholen ist kein Schreiben
      let neu = e.i.length;
      neu -= Math.min(pend.get(e.c) || 0, neu); pend.delete(e.c);   // nur der nächste Schritt enthält den eingefügten Text
      const g = gone.get(e.c) || [];
      if (neu >= 20 && g.some((r) => r.includes(e.i))) neu = 0;   // Rückgängig oder wieder eingefügt
      if (e.r.length >= 20) { g.push(e.r); if (g.length > 50) g.shift(); gone.set(e.c, g); }
      const del = e.r.length + (e.x || 0);
      if (!neu && !del) return;
      const key = Math.floor(abs / 60000);
      const m = mins.get(key) || { si, n: i + 1, t: abs, bis: abs, neu: 0, del: 0 };
      m.neu += neu; m.del += del; m.bis = abs; mins.set(key, m);
    });
  });
  let run = null;
  const flush = () => { if (run) out.push(run); run = null; };
  for (const k of [...mins.keys()].sort((a, b) => a - b)) {
    const m = mins.get(k);
    if (m.neu >= abtippenAb && m.del <= m.neu * loeschQuote) {
      if (run && run.k === k - 1) { run.k = k; run.bis = m.bis; run.zeichen += m.neu; run.geloescht += m.del; run.minuten++; }
      else { flush(); run = { art: 'abtippen', si: m.si, n: m.n, t: m.t, bis: m.bis, zeichen: m.neu, geloescht: m.del, minuten: 1, k }; }
    } else flush();
  }
  flush();
  for (const o of out) { if (o.art === 'extern') o.spaet = o.t >= lastAbs - endeMs; delete o.k; }
  return out.sort((a, b) => a.t - b.t);
}

/* Zwischenstände vergleichen (nach dem Texter-Konzept): Eine spätere Abgabe muss die frühere unverändert
   enthalten. Frühere Teile stehen wörtlich darin; der letzte Teil der früheren Fassung darf in der späteren
   weitergehen (gleicher Teil, dieselben Schritte, danach weitere). early, late: geöffnete Teile (seg) in
   Reihenfolge; null für einen Teil, der sich nicht öffnen ließ.
   → { ok: true|false|null, fehler: [Text], neueSchritte, neueTeile } */
const lineage = (segs) => segs && segs[0] ? segs[0].id + '@' + segs[0].start : null;
function containsEarlier(early, late) {
  const res = { ok: null, fehler: [], neueSchritte: 0, neueTeile: 0 };
  if (!early.length || !late.length || early.some((s) => !s) || late.some((s) => !s)) { res.fehler.push('Nicht alle Teile ließen sich öffnen.'); return res; }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (lineage(early) !== lineage(late)) res.fehler.push('Der Verlauf beginnt anders als in der früheren Fassung (anderes Projekt, oder der Verlauf wurde gelöscht bzw. neu begonnen).');
  else if (late.length < early.length) res.fehler.push(`Die spätere Fassung hat weniger Teile (${late.length}) als die frühere (${early.length}).`);
  else for (let i = 0; i < early.length; i++) {
    const E = early[i], L = late[i], last = i === early.length - 1, nr = `Teil ${i + 1}`;
    if (E.id !== L.id || E.start !== L.start) { res.fehler.push(`${nr} wurde durch einen anderen ersetzt.`); break; }
    if (!same(E.base, L.base)) { res.fehler.push(`Der Ausgangszustand von ${nr} wurde verändert.`); break; }
    const ee = E.ev || [], le = L.ev || [];
    if (!last && ee.length !== le.length) { res.fehler.push(`${nr} hat jetzt ${le.length} statt ${ee.length} Schritte.`); break; }
    if (le.length < ee.length) { res.fehler.push(`In ${nr} fehlen ${ee.length - le.length} Schritte der früheren Fassung.`); break; }
    const k = last ? ee.length - 1 : ee.length;
    const j = ee.findIndex((e, n) => n < k && !same(e, le[n]));
    if (j >= 0) { res.fehler.push(`${nr}, Schritt ${j + 1} wurde nachträglich verändert.`); break; }
    if (last && ee.length) {
      // der letzte Schritt darf durch Weitertippen noch gewachsen sein
      const a = ee[ee.length - 1], b = le[ee.length - 1];
      const ok = a.k === b.k && (a.k === 'e' ? a.c === b.c && a.p === b.p && a.r === b.r && b.t >= a.t : same(a, b));
      if (!ok) { res.fehler.push(`${nr}, Schritt ${ee.length} wurde nachträglich verändert.`); break; }
    }
  }
  if (!res.fehler.length) {
    res.ok = true; res.neueTeile = late.length - early.length;
    for (let i = 0; i < late.length; i++) res.neueSchritte += (late[i].ev || []).length - (early[i] ? (early[i].ev || []).length : 0);
  } else res.ok = false;
  return res;
}
// Schritt in einfachen Worten (für Schüler- und Lehreransicht)
function describe(e, nameOf = (id) => id) {
  const n = (x) => x === 1 ? '1 Zeichen' : x + ' Zeichen';
  switch (e.k) {
    case 'e': if (e.u) return `${nameOf(e.c)}: ${e.u === 'redo' ? 'Wiederholen' : 'Rückgängig'} (${e.i ? n(e.i.length) + ' eingesetzt' : ''}${e.i && e.r ? ', ' : ''}${e.r ? n(e.r.length) + ' entfernt' : ''})`;
      return e.r && e.i ? `${nameOf(e.c)}: ${n(e.r.length)} ersetzt durch ${n(e.i.length)}` : e.i ? `${nameOf(e.c)}: ${n(e.i.length)} geschrieben${e.x ? ` (${e.x} gleich wieder gelöscht)` : ''}` : `${nameOf(e.c)}: ${n(e.r.length)} gelöscht`;
    case 'neu': return `Klasse ${e.n} angelegt`;
    case 'weg': return `Klasse ${nameOf(e.c)} entfernt`;
    case 'nm': return `Klasse heißt jetzt ${e.n}`;
    case 'pk': return `${nameOf(e.c)} liegt jetzt im Paket ${e.pkg || '(Standardpaket)'}`;
    case 'paste': return `${e.via === 'drop' ? 'Hineingezogen' : 'Eingefügt'} in ${nameOf(e.c)}: ${n(e.n)}, ${e.z} Zeile${e.z === 1 ? '' : 'n'} (${({ intern: 'aus dem eigenen Projekt', extern: 'von außen', vorlage: 'aus der Vorlage' })[e.o] || e.o})`;
    case 'imp': return e.o === 'projekt' ? `Aus anderem Projekt übernommen: ${(e.n || []).join(', ')}` : `Datei importiert: ${(e.n || []).join(', ')}`;
    case 'comp': return e.ok ? 'Übersetzt ohne Fehler' : `Übersetzen fehlgeschlagen${e.f ? ` (${e.f})` : ''}`;
    case 'lauf': return `Ausgeführt: ${e.x || ''}`;
    case 'sitzung': return 'Neue Sitzung (Werkbank geöffnet)';
    case 'open': return `${nameOf(e.c)} im Editor geöffnet`;
    case 'zu': return `${nameOf(e.c)} im Editor geschlossen`;
    case 'aus': return 'Aufzeichnung beendet';
    case 'an': return 'Aufzeichnung wieder eingeschaltet';
    case 'geloescht': return `Verlauf gelöscht (${e.n || 0} Schritte)`;
    default: return e.k;
  }
}
const WHY = { link: 'Aufgabe der Lehrkraft (Vorlage)', zip: 'aus einer ZIP-Datei fortgesetzt', kopie: 'Kopie eines aufgezeichneten Projekts', neu: 'selbst eingeschaltet', geteilt: 'aus einem Projekt-Link geöffnet', geloescht: 'nach dem Löschen des Verlaufs', an: 'wieder eingeschaltet' };

// ------------------------------------------------------------ Datei in der ZIP
// Prüfsumme eines Teils so, wie er in der Datei steht: Jeder neue Teil trägt (verschlüsselt) die
// Prüfsumme des vorigen in „vor“. Fehlt ein Teil, wurde einer ausgetauscht oder umgestellt, fällt das auf.
async function partHash(t) { return b64(await subtle().digest('SHA-256', enc(JSON.stringify(t)))); }
// { format, v, projekt, aufgabe, kid, erstellt, teile: [{ enc: … } | { plain: Teil }] }
function parseFile(text) {
  let f; try { f = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { throw new Error('Die Verlaufsdatei ist beschädigt.'); }
  if (!f || f.format !== FORMAT || f.v !== 1 || !Array.isArray(f.teile)) throw new Error('Die Verlaufsdatei hat ein unbekanntes Format.');
  return f;
}
// Alle Teile öffnen: → [{ seg, enc: bool, fehler }]
async function openFile(f, key) {
  const out = [];
  for (const t of f.teile) {
    if (t && t.plain) { out.push({ seg: t.plain, enc: false }); continue; }
    if (!t || !t.enc) { out.push({ seg: null, enc: false, fehler: 'Teil ohne Inhalt' }); continue; }
    if (!key) { out.push({ seg: null, enc: true, kid: t.enc.kid, fehler: 'Schlüssel der Lehrkraft nicht geladen' }); continue; }
    if (t.enc.kid !== key.kid) { out.push({ seg: null, enc: true, kid: t.enc.kid, fehler: `für einen anderen Schlüssel verschlüsselt (${t.enc.kid})` }); continue; }
    try { out.push({ seg: await decryptWith(key.privateKey, t.enc), enc: true, kid: t.enc.kid }); }
    catch (e) { out.push({ seg: null, enc: true, kid: t.enc.kid, fehler: e.message }); }
  }
  return out;
}

// ------------------------------------------------------------ Aufzeichnung (Schüler-App)
const STORE_PREFIX = 'javawerkbank.verlauf.v1.';
const MERGE_MS = 5000, MAX_PASTE_TEXT = 20000, MAX_FP = 300, WARN_SIZE = 1.5e6;
function fp(s) { s = String(s).replace(/\r\n?/g, '\n').trim(); let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + ':' + s.length.toString(36); }
/* createRecorder({ storage, now, classes, onWarn })
   classes(): aktueller Stand [{ id, name, pkg, code }] (mit dem Text im Editor)
   Ein Projekt zeichnet auf, wenn project.rec gesetzt ist und rec.off nicht. */
function createRecorder({ storage, now = () => Date.now(), classes, onWarn = () => { } }) {
  let proj = null, data = null, cur = null, timer = null, warned = false;
  const key = (id) => STORE_PREFIX + id;
  const read = (id) => { try { const d = JSON.parse(storage.getItem(key(id)) || 'null'); if (d && d.v === 1) return d; } catch (e) { } return null; };
  function write() {
    if (!proj || !data) return;
    const s = JSON.stringify(data);
    try { storage.setItem(key(proj.id), s); } catch (e) { if (!warned) { warned = true; onWarn('Der Browser-Speicher ist voll – der Verlauf konnte nicht gespeichert werden. Sichere das Projekt als ZIP.'); } return; }
    if (s.length > WARN_SIZE && !warned) { warned = true; onWarn('Der Verlauf ist sehr groß geworden. Sichere das Projekt bald als ZIP und gib es ab.'); }
  }
  const active = () => !!(proj && proj.rec && !proj.rec.off && data);
  const snap = () => classes().map(cloneCls);
  function newSeg(why) {
    const base = snap();
    data.seg = { id: b64(rnd(6)), start: now(), why, base, ev: [] };
    // signierte Vorlage aus dem Aufgaben-Link (44.5): Projektdaten und Signatur der Lehrkraft
    if (why === 'link' && proj && proj.rec && proj.rec.vs) data.seg.vorlage = { p: proj.rec.vs.p, s: proj.rec.vs.s };
    cur = new Map(base.map((c) => [c.id, cloneCls(c)]));
  }
  function push(e) { e.t = Math.max(0, now() - data.seg.start); data.seg.ev.push(e); return e; }
  let undoKind = null;   // Rückgängig/Wiederholen (39.2): der nächste Schritt wird markiert
  function pushEdit(c, d) {
    if (undoKind) { push({ k: 'e', c, p: d.p, r: d.r, i: d.i, u: undoKind }); return; }
    const ev = data.seg.ev, last = ev[ev.length - 1], t = now() - data.seg.start;
    if (last && last.k === 'e' && !last.u && last.c === c && t - last.t < MERGE_MS && !last.r) {
      // weitergetippt direkt hinter dem gerade Geschriebenen
      if (!d.r && d.p === last.p + last.i.length) { last.i += d.i; last.t = t; return; }
      // gerade Geschriebenes vom Ende her wieder gelöscht (Tippfehler)
      if (!d.i && d.p >= last.p && d.p + d.r.length === last.p + last.i.length) { last.i = last.i.slice(0, d.p - last.p); last.x = (last.x || 0) + d.r.length; last.t = t; return; }
    }
    push({ k: 'e', c, p: d.p, r: d.r, i: d.i });
  }
  // Aktuellen Stand mit dem aufgezeichneten vergleichen und die Unterschiede als Schritte festhalten
  function sync() {
    clearTimeout(timer); timer = null;
    if (!active()) return;
    const now_ = snap(); let changed = false;
    const ids = new Set(now_.map((c) => c.id));
    for (const [id] of cur) if (!ids.has(id)) { push({ k: 'weg', c: id }); cur.delete(id); changed = true; }
    for (const c of now_) {
      const o = cur.get(c.id);
      if (!o) { push({ k: 'neu', c: c.id, n: c.name, pkg: c.pkg, code: c.code }); cur.set(c.id, cloneCls(c)); changed = true; continue; }
      const d = diff(o.code, c.code);
      if (d) { pushEdit(c.id, d); o.code = c.code; changed = true; }
      if (o.name !== c.name) { push({ k: 'nm', c: c.id, n: c.name }); o.name = c.name; changed = true; }
      if ((o.pkg || '') !== (c.pkg || '')) { push({ k: 'pk', c: c.id, pkg: c.pkg || '' }); o.pkg = c.pkg || ''; changed = true; }
    }
    if (changed) write();
  }
  function touch() { if (active() && !timer) timer = setTimeout(sync, 1000); }
  // Rückgängig/Wiederholen im Editor: vorher den Stand festhalten (before), danach den Schritt markiert aufzeichnen
  function undo(kind, before) { if (!active()) return; if (before) { sync(); return; } undoKind = kind === 'redo' ? 'redo' : 'undo'; try { sync(); } finally { undoKind = null; } }
  function note(e) { if (!active()) return; sync(); push(e); write(); }
  // Projekt binden (bei jedem Laden). why: Grund für einen neuen Teil
  function attach(p, why = 'neu') {
    if (timer) sync();
    proj = p; data = null; cur = null;
    if (!p || !p.rec) return;
    data = read(p.id);
    if (!data || !data.seg) {
      data = { v: 1, prev: (data && data.prev) || [], fps: (data && data.fps) || [], seg: null };
      if (p.rec.off) { write(); return; }
      newSeg(why); write(); return;
    }
    cur = replay(data.seg).classes;
    if (p.rec.off) return;
    push({ k: 'sitzung' }); sync(); write();
  }
  function enable(p, cfg, why) {
    p.rec = { ...(p.rec || {}), ...cfg }; delete p.rec.off;
    const had = read(p.id);
    proj = p; data = had || { v: 1, prev: [], fps: [], seg: null };
    if (data.seg) {
      cur = replay(data.seg).classes;
      push({ k: 'an' }); sync();
    } else newSeg(why || 'neu');
    write();
  }
  function disable() { if (!active()) return; sync(); push({ k: 'aus' }); write(); proj.rec.off = true; }
  // Verlauf löschen (43.3): alles weg, ein neuer Teil merkt sich nur, dass gelöscht wurde
  function clear() {
    if (!proj || !proj.rec) return;
    let n = data && data.seg ? data.seg.ev.length : 0;
    for (const t of (data && data.prev) || []) n += t.n || 0;
    data = { v: 1, prev: [], fps: [], seg: null };
    if (proj.rec.off) { try { storage.removeItem(key(proj.id)); } catch (e) { } data = null; return; }
    newSeg('geloescht'); push({ k: 'geloescht', n }); write();
  }
  function forget(id) { try { storage.removeItem(key(id)); } catch (e) { } }
  function copyStore(from, to) { const d = read(from); if (d) try { storage.setItem(key(to), JSON.stringify(d)); } catch (e) { } }
  function copied(text) { if (!active() || !text || !text.trim()) return; const f = fp(text); const a = data.fps; if (!a.includes(f)) { a.push(f); if (a.length > MAX_FP) a.splice(0, a.length - MAX_FP); write(); } }
  // Herkunft eines eingefügten Textes (38.2)
  function originOf(text) {
    if (!data) return 'extern';
    const f = fp(text);
    if (data.fps.includes(f)) return 'intern';
    const t = String(text).replace(/\r\n?/g, '\n').trim();
    if (t && data.seg && data.seg.why === 'link' && data.seg.base.some((c) => c.code.includes(t))) return 'vorlage';
    if (t.length && cur) for (const c of cur.values()) if (c.code.includes(t)) return 'intern';
    return 'extern';
  }
  function pasted(cid, text, via = 'paste') {
    if (!active()) return;
    const t = String(text).replace(/\r\n?/g, '\n');
    note({ k: 'paste', via, c: cid, n: t.length, z: lines(t), o: originOf(t), x: t.length > MAX_PASTE_TEXT ? t.slice(0, MAX_PASTE_TEXT) : t });
  }
  // Für die ZIP: frühere Teile unverändert, aktueller Teil verschlüsselt (oder offen ohne Schlüssel)
  async function exportFile() {
    if (!proj || !proj.rec || !data) return null;
    sync();
    const teile = [...data.prev];
    if (data.seg) {
      const meta = { n: data.seg.ev.length, start: data.seg.start, why: data.seg.why };
      const seg = teile.length ? { ...data.seg, vor: await partHash(teile[teile.length - 1]) } : data.seg;
      teile.push(proj.rec.k ? { ...meta, enc: await encryptFor(proj.rec.k, seg) } : { ...meta, plain: seg });
    }
    return JSON.stringify({ format: FORMAT, v: 1, projekt: proj.name, aufgabe: proj.rec.a || '', ...(proj.rec.id ? { aufgabeId: proj.rec.id } : {}), ...(proj.rec.frist ? { frist: proj.rec.frist } : {}), kurs: proj.rec.kurs || '', kid: proj.rec.kid || '', schluessel: proj.rec.k || '', erstellt: new Date(now()).toISOString(), aufgezeichnet: !proj.rec.off, teile });
  }
  // Beim Import einer ZIP mit Verlauf: frühere Teile übernehmen und einen neuen Teil beginnen
  function importFile(p, f) {
    p.rec = { a: f.aufgabe || '', ...(f.schluessel ? { k: f.schluessel, kid: f.kid } : {}), ...(f.kurs ? { kurs: f.kurs } : {}), ...(f.aufgabeId ? { id: f.aufgabeId } : {}), ...(f.frist ? { frist: f.frist } : {}) };
    if (f.aufgezeichnet === false) p.rec.off = true;
    const prev = f.teile.map((t) => t.plain ? { n: t.plain.ev.length, start: t.plain.start, why: t.plain.why, plain: t.plain } : t);
    try { storage.setItem(key(p.id), JSON.stringify({ v: 1, prev, fps: [], seg: null })); } catch (e) { }
  }
  function info() {
    if (!proj || !proj.rec) return null;
    return { on: active(), rec: proj.rec, seg: data && data.seg, prev: (data && data.prev) || [], size: data ? JSON.stringify(data).length : 0 };
  }
  return { attach, enable, disable, clear, forget, copyStore, sync, touch, undo, note, copied, pasted, originOf, exportFile, importFile, info, active };
}

root.WBVerlauf = { FILE, FORMAT, KEYFORMAT, ALG, WHY, b64, unb64, kidOf, importPublic, generateKeyPair, protectPrivateKey, unlockKeyFile, encryptFor, decryptWith,
  sign, verify, signTemplate, verifyTemplate, startFile, signReport, verifyReport, canon,
  partHash, diff, replay, applyStep, asFiles, compareFiles, analyse, origins, perClass, timeline, marks, lineage, containsEarlier, describe, parseFile, openFile, createRecorder, fp };
if (typeof module !== 'undefined' && module.exports) module.exports = root.WBVerlauf;
})(typeof window !== 'undefined' ? window : globalThis);
