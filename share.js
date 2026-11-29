/* Java-Werkbank – Projekt per Link teilen (Punkt 25).
   Das ganze Projekt steht im Link hinter „#p=“: JSON mit kurzen Schlüsseln, mit deflate-raw
   gepackt (CompressionStream) und Base64url-kodiert. Der Teil hinter # wird nie an einen
   Server geschickt; ein Server oder Konto ist nicht nötig.
   Format: „d“ + Base64url(deflate-raw(JSON)) oder (ohne CompressionStream) „j“ + Base64url(JSON). */
(function (root) {
'use strict';
const enc = (s) => new TextEncoder().encode(s), dec = (b) => new TextDecoder().decode(b);
function b64url(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) out[i] = t.charCodeAt(i); return out;
}
async function pipe(bytes, stream) {
  const s = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(s).arrayBuffer());
}
const canZip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

// Projekt (wie projectData() in app.js) → kompaktes Objekt
function pack(p, { files = true } = {}) {
  const o = { v: 1, n: p.name, c: p.classes.map((c) => [c.name, c.pkg || '', c.code, Math.round(c.x || 0), Math.round(c.y || 0)]) };
  const pk = {}; for (const [k, v] of Object.entries(p.pkgs || {})) if (k !== '$up' && v && v.x !== undefined) pk[k] = [Math.round(v.x), Math.round(v.y)];
  if (Object.keys(pk).length) o.p = pk;
  if (p.notes && p.notes.length) o.o = p.notes.map((n) => [n.pkg || '', Math.round(n.x), Math.round(n.y), n.w || 180, n.text || '']);
  if (p.readme) o.r = p.readme;
  if (p.readmePos) o.rp = [Math.round(p.readmePos.x), Math.round(p.readmePos.y)];
  if (files && p.files && p.files.length) o.f = p.files.map((f) => [f.name, f.data]);
  return o;
}
function unpack(o) {
  if (!o || o.v !== 1 || !Array.isArray(o.c)) throw new Error('Der Link enthält kein Projekt der Java-Werkbank.');
  const pkgs = {}; for (const [k, v] of Object.entries(o.p || {})) pkgs[k] = { x: v[0], y: v[1] };
  return {
    name: String(o.n || 'Projekt aus Link'),
    classes: o.c.map((c) => ({ name: String(c[0]), pkg: String(c[1] || ''), code: String(c[2] || ''), x: +c[3] || 0, y: +c[4] || 0 })),
    pkgs,
    notes: (o.o || []).map((n) => ({ pkg: String(n[0] || ''), x: +n[1] || 0, y: +n[2] || 0, w: +n[3] || 180, text: String(n[4] || '') })),
    readme: String(o.r || ''), readmePos: o.rp ? { x: o.rp[0], y: o.rp[1] } : null,
    files: (o.f || []).filter((f) => /^data:/.test(f[1])).map((f) => ({ name: String(f[0]), data: String(f[1]) })),
  };
}
async function encode(project, opts) {
  const json = enc(JSON.stringify(pack(project, opts)));
  if (canZip()) return 'd' + b64url(await pipe(json, new CompressionStream('deflate-raw')));
  return 'j' + b64url(json);
}
async function decode(str) {
  const kind = str[0], body = str.slice(1);
  let bytes;
  try { bytes = unb64url(body); } catch (e) { throw new Error('Der Link ist beschädigt (unvollständig kopiert?).'); }
  if (kind === 'd') {
    if (!canZip()) throw new Error('Dieser Browser kann den Projekt-Link nicht entpacken. Bitte Safari/iPadOS ab 16.4, Chrome, Edge oder Firefox in einer aktuellen Version verwenden.');
    try { bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); } catch (e) { throw new Error('Der Link ist beschädigt (unvollständig kopiert?).'); }
  } else if (kind !== 'j') throw new Error('Unbekanntes Link-Format.');
  let o; try { o = JSON.parse(dec(bytes)); } catch (e) { throw new Error('Der Link ist beschädigt (unvollständig kopiert?).'); }
  return unpack(o);
}
// Daten aus „#p=…“ (auch „#…&p=…“) holen
function fromHash(hash) { const m = /(?:^#|&)p=([A-Za-z0-9_-]+)/.exec(hash || ''); return m ? m[1] : null; }
// Kurzer Fingerabdruck (FNV-1a) der Link-Daten: erkennt, ob ein Link schon einmal geöffnet wurde
function fingerprint(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + ':' + s.length.toString(36); }
root.WBShare = { encode, decode, fromHash, fingerprint, pack, unpack };
})(typeof window !== 'undefined' ? window : globalThis);
