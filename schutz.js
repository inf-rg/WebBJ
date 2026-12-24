/* Java-Werkbank – Projektdatei mit dem Schlüssel des Schulservers schützen (Stufe G, 41.6).
   Läuft in der Schüler-App (index.html), in der Lehrerversion (offline, nicht im Repository) und unter Node (Tests).

   Solange ein Kurs-Code gilt, speichert die Schüler-App das Projekt nicht als offene ZIP, sondern als
   verschlüsselte .wbj-Datei (AES-256-GCM). Den Schlüssel holt sie vom Schulserver (Schlüsseldatei, siehe
   unten), er steht also nicht im öffentlichen Quelltext. Nur WebBJ und die Lehrerversion öffnen die Datei
   wieder; Entpacken und Bearbeiten der .java-Dateien außerhalb geht nicht.

   Erreichbarkeit: Gespeichert wird immer.
     - Server erreichbar: aktueller Schlüssel vom Server; er wird im Browser gemerkt.
     - Server nicht erreichbar: der zuletzt gemerkte Schlüssel (Quelle „gemerkt“).
     - Noch nie Kontakt zum Server: eingebauter Ersatzschlüssel (Quelle „ersatz“). Er steht im Quelltext
       und ist deshalb nur eine Hürde; die Datei vermerkt das, und beim Öffnen gibt es eine Warnung.
   In der Datei steht nur der Fingerabdruck des Schlüssels (SHA-256, gekürzt), nie der Schlüssel selbst.
   Bei jedem Holen wird geprüft, ob sich der Schlüssel auf dem Server geändert hat (Warnung); frühere
   Schlüssel bleiben gemerkt, damit ältere Dateien weiter aufgehen.

   Schlüsseldatei auf dem Schulserver (JSON, mit werkzeuge/schulschluessel.js erzeugen):
     { "format": "webbj-schulschluessel", "v": 1, "schluessel": ["<32 Byte Base64url>", …] }
   Der erste Eintrag ist der aktuelle; weitere sind frühere Schlüssel, mit denen ältere Dateien aufgehen.

   Grenze: Wer im Browser mitliest, kann den Schlüssel sehen. Das ist eine deutlich höhere Hürde als ein
   Passwort im Quelltext, aber kein Schutz gegen Fachleute. Die Echtheit des Verlaufs sichern weiterhin
   die Verschlüsselung für die Lehrkraft und die Signaturen (verlauf.js).

   Dateiformat: "WBJ-GESCHUETZT 1\n" + Kopf (JSON, eine Zeile) + "\n" + Geheimtext.
   Kopf: { fp, quelle: 'server'|'gemerkt'|'ersatz', iv, t }. Der Kopf ist als zusätzliche Daten in AES-GCM
   eingebunden: Wer ihn verändert (etwa die Quelle), macht die Datei unlesbar. */
'use strict';
(function (root) {
const MAGIC = 'WBJ-GESCHUETZT 1\n';
const FORMAT = 'webbj-schulschluessel';
const URL_STANDARD = 'https://inf-rg.de/webbj/schluessel.json';
const STORE_KEY = 'javawerkbank.schulschluessel.v1';
const ERSATZ_TEXT = 'WebBJ-Ersatzschluessel-v1 (steht im Quelltext, nur eine Huerde)';
const EXT = '.wbj';
const MAX_GEMERKT = 12;

const subtle = () => (root.crypto && root.crypto.subtle) || (typeof require === 'function' ? require('crypto').webcrypto.subtle : null);
const getRandom = (n) => { const a = new Uint8Array(n); ((root.crypto && root.crypto.getRandomValues) ? root.crypto : require('crypto').webcrypto).getRandomValues(a); return a; };
const enc = (s) => new TextEncoder().encode(s);
const dec = (b) => new TextDecoder().decode(b);
function b64(bytes) { let s = ''; const b = new Uint8Array(bytes); for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
const hex = (b) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

async function fingerprint(k) { return hex(await subtle().digest('SHA-256', unb64(k))).slice(0, 16).toUpperCase(); }
async function ersatzKey() { return b64(await subtle().digest('SHA-256', enc(ERSATZ_TEXT))); }
function checkKey(k) { let raw; try { raw = unb64(k); } catch (e) { return false; } return raw.length === 32; }
function generateKey() { return b64(getRandom(32)); }
function keyFile(keys) { return { format: FORMAT, v: 1, erstellt: new Date().toISOString(), schluessel: keys }; }
function parseKeyFile(text) {
  let j; try { j = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { throw new Error('Die Schlüsseldatei des Schulservers ist kein gültiges JSON.'); }
  if (!j || j.format !== FORMAT || !Array.isArray(j.schluessel) || !j.schluessel.length) throw new Error('Die Schlüsseldatei des Schulservers hat das falsche Format.');
  const keys = j.schluessel.filter(checkKey);
  if (!keys.length || !checkKey(j.schluessel[0])) throw new Error('Der Schlüssel in der Schlüsseldatei des Schulservers ist beschädigt.');
  return keys;
}
function toBytes(x) { return x instanceof Uint8Array ? x : new Uint8Array(x); }
function isProtected(bytes) { const b = toBytes(bytes); if (b.length < MAGIC.length) return false; for (let i = 0; i < MAGIC.length; i++) if (b[i] !== MAGIC.charCodeAt(i)) return false; return true; }
function splitFile(bytes) {
  const b = toBytes(bytes); if (!isProtected(b)) throw new Error('Das ist keine geschützte WebBJ-Datei.');
  const nl = b.indexOf(10, MAGIC.length); if (nl < 0) throw new Error('Die geschützte Datei ist beschädigt.');
  const headText = dec(b.subarray(MAGIC.length, nl));
  let head; try { head = JSON.parse(headText); } catch (e) { throw new Error('Die geschützte Datei ist beschädigt.'); }
  return { head, headText, ct: b.subarray(nl + 1) };
}
async function aes(k, usage) { return subtle().importKey('raw', unb64(k), { name: 'AES-GCM' }, false, [usage]); }

// storage: localStorage-ähnlich; fetchFn: fetch; url: Schlüsseldatei; timeout in ms
function create(opts = {}) {
  const storage = opts.storage || null;
  const fetchFn = opts.fetch || (typeof fetch === 'function' ? fetch.bind(root) : null);
  const url = opts.url || URL_STANDARD, timeout = opts.timeout || 5000;
  const load = () => { try { const j = JSON.parse((storage && storage.getItem(STORE_KEY)) || 'null'); if (j && Array.isArray(j.keys)) return j; } catch (e) { } return { keys: [] }; };
  const store = (j) => { try { storage && storage.setItem(STORE_KEY, JSON.stringify(j)); } catch (e) { } };
  let pending = null;
  // Schlüssel holen: { aktuell, alle, quelle: 'server'|'gemerkt'|'ersatz', geaendert, fehler }
  async function keys() {
    if (pending) return pending;
    pending = (async () => {
      const mem = load(); let fehler = '';
      if (fetchFn) {
        try {
          const ctl = typeof AbortController === 'function' ? new AbortController() : null;
          const timer = ctl ? setTimeout(() => ctl.abort(), timeout) : null;
          let r; try { r = await fetchFn(url, { cache: 'no-store', ...(ctl ? { signal: ctl.signal } : {}) }); } finally { if (timer) clearTimeout(timer); }
          if (!r || !r.ok) throw new Error('Der Schulserver antwortet nicht' + (r ? ` (${r.status})` : '') + '.');
          const server = parseKeyFile(await r.text());
          const geaendert = !!(mem.keys.length && mem.keys[0] !== server[0]);
          const alle = [...server, ...mem.keys.filter(k => !server.includes(k))].slice(0, MAX_GEMERKT);
          store({ keys: alle, geholt: Date.now() });
          return { aktuell: server[0], alle, quelle: 'server', geaendert, fehler };
        } catch (e) { fehler = e && e.name === 'AbortError' ? 'Der Schulserver antwortet nicht.' : (e && e.message) || String(e); }
      } else fehler = 'Keine Verbindung möglich.';
      if (mem.keys.length) return { aktuell: mem.keys[0], alle: mem.keys, quelle: 'gemerkt', geaendert: false, fehler, geholt: mem.geholt || 0 };
      const e = await ersatzKey();
      return { aktuell: e, alle: [], quelle: 'ersatz', geaendert: false, fehler };
    })();
    try { return await pending; } finally { pending = null; }
  }
  // Projekt-ZIP verschlüsseln → { bytes, quelle, geaendert, fehler }
  async function protect(zipBytes) {
    const ks = await keys();
    const iv = getRandom(12);
    const head = { fp: await fingerprint(ks.aktuell), quelle: ks.quelle, iv: b64(iv), t: new Date().toISOString() };
    const headText = JSON.stringify(head);
    const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc(headText) }, await aes(ks.aktuell, 'encrypt'), toBytes(zipBytes)));
    const pre = enc(MAGIC + headText + '\n');
    const out = new Uint8Array(pre.length + ct.length); out.set(pre); out.set(ct, pre.length);
    return { bytes: out, quelle: ks.quelle, geaendert: ks.geaendert, fehler: ks.fehler };
  }
  // .wbj-Datei entschlüsseln → { bytes (ZIP), head, warnungen: [] }
  async function unprotect(fileBytes) {
    const { head, headText, ct } = splitFile(fileBytes);
    const ks = await keys();
    const kandidaten = [...ks.alle];
    const ersatz = await ersatzKey(); if (!kandidaten.includes(ersatz)) kandidaten.push(ersatz);
    let key = null;
    for (const k of kandidaten) if (await fingerprint(k) === head.fp) { key = k; break; }
    if (!key) throw new Error(ks.quelle === 'server'
      ? 'Diese Datei wurde mit einem Schlüssel gespeichert, den der Schulserver nicht kennt (andere Schule oder veränderte Datei).'
      : 'Diese Datei wurde mit einem Schulschlüssel gespeichert, den dieser Browser noch nicht kennt. Zum Öffnen braucht WebBJ einmal Verbindung zum Schulserver.');
    let zip;
    try { zip = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: unb64(head.iv), additionalData: enc(headText) }, await aes(key, 'decrypt'), ct)); }
    catch (e) { throw new Error('Die geschützte Datei wurde verändert oder ist beschädigt.'); }
    const warnungen = [];
    if (key === ersatz || head.quelle === 'ersatz') warnungen.push('Die Datei wurde ohne Verbindung zum Schulserver gespeichert (eingebauter Ersatzschlüssel, nur eine Hürde).');
    else if (ks.quelle === 'server' && key !== ks.aktuell) warnungen.push('Die Datei wurde mit einem früheren Schulschlüssel gespeichert.');
    if (ks.geaendert) warnungen.push('Der Schlüssel auf dem Schulserver hat sich seit dem letzten Mal geändert.');
    return { bytes: zip, head, warnungen, quelle: ks.quelle };
  }
  return { keys, protect, unprotect, url };
}

const api = { MAGIC, FORMAT, EXT, URL_STANDARD, STORE_KEY, create, isProtected, splitFile, fingerprint, generateKey, keyFile, parseKeyFile, ersatzKey, b64, unb64 };
if (typeof module === 'object' && module.exports) module.exports = api;
else root.WBSchutz = api;
})(typeof window !== 'undefined' ? window : globalThis);
