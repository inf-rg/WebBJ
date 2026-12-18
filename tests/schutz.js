// Test für den Schutz der Projektdatei mit dem Schlüssel des Schulservers (41.6, schutz.js).
//   node tests/schutz.js
const S = require('../schutz.js');
let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }
async function throws(name, fn, re) { count++; try { await fn(); fails++; console.log(`FEHLER ${name}: keine Ausnahme`); } catch (e) { if (re.test(e.message)) console.log(`ok   ${name}`); else { fails++; console.log(`FEHLER ${name}: ${e.message}`); } } }
function memStore() { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; }
// Schulserver zum Ein- und Ausschalten
function server() { const sv = { file: null, calls: 0 }; sv.fetch = async (url, o) => { sv.calls++; if (!sv.file) throw new TypeError('Failed to fetch'); return { ok: true, status: 200, text: async () => JSON.stringify(sv.file) }; }; return sv; }
const ZIP = new TextEncoder().encode('PK\u0003\u0004 Projektinhalt mit Konto.java');
const txt = (b) => new TextDecoder().decode(b);

(async () => {
  const k1 = S.generateKey(), k2 = S.generateKey();
  check('Schlüssel: 32 Bytes', S.unb64(k1).length, 32);
  check('Schlüsseldatei lesen', S.parseKeyFile(JSON.stringify(S.keyFile([k1, k2]))), [k1, k2]);
  await throws('falsches Format', () => S.parseKeyFile('{"schluessel":["x"]}'), /falsche Format/);
  await throws('kein JSON', () => S.parseKeyFile('<html>'), /kein gültiges JSON/);

  // Server erreichbar
  const sv = server(); sv.file = S.keyFile([k1]);
  const st = memStore();
  const A = S.create({ storage: st, fetch: sv.fetch });
  const p1 = await A.protect(ZIP);
  check('geschützt: Kennzeichen am Anfang', S.isProtected(p1.bytes), true);
  check('offene ZIP ist nicht geschützt', S.isProtected(ZIP), false);
  check('Quelle server', p1.quelle, 'server');
  const head = S.splitFile(p1.bytes).head;
  check('Kopf: Fingerabdruck, kein Schlüssel', [head.fp === await S.fingerprint(k1), txt(p1.bytes).includes(k1)], [true, false]);
  check('Inhalt nicht im Klartext', txt(p1.bytes).includes('Konto.java'), false);
  const u1 = await A.unprotect(p1.bytes);
  check('entschlüsseln ergibt die ZIP', txt(u1.bytes), txt(ZIP));
  check('keine Warnung', u1.warnungen, []);
  check('Schlüssel gemerkt', JSON.parse(st.getItem(S.STORE_KEY)).keys, [k1]);

  // Server weg: gemerkter Schlüssel, gespeichert wird trotzdem
  sv.file = null;
  const p2 = await A.protect(ZIP);
  check('ohne Server: Quelle gemerkt', p2.quelle, 'gemerkt');
  check('ohne Server: Fehlertext', !!p2.fehler, true);
  check('ohne Server: mit gemerktem Schlüssel lesbar', txt((await A.unprotect(p2.bytes)).bytes), txt(ZIP));

  // Kopf verändern (Quelle umschreiben) macht die Datei unlesbar
  const bad = txt(p2.bytes).includes('"gemerkt"') ? new Uint8Array(p2.bytes) : null;
  const s = new TextDecoder('latin1').decode(bad); const i = s.indexOf('"gemerkt"');
  const fake = new Uint8Array([...bad.subarray(0, i), ...new TextEncoder().encode('"server" '), ...bad.subarray(i + 9)]);
  await throws('veränderter Kopf', () => A.unprotect(fake), /verändert oder ist beschädigt/);
  const flip = new Uint8Array(p2.bytes); flip[flip.length - 1] ^= 1;
  await throws('veränderter Inhalt', () => A.unprotect(flip), /verändert oder ist beschädigt/);

  // Neues Gerät ohne Server: Ersatzschlüssel
  const B = S.create({ storage: memStore(), fetch: sv.fetch });
  const p3 = await B.protect(ZIP);
  check('neues Gerät offline: Quelle ersatz', p3.quelle, 'ersatz');
  await throws('neues Gerät offline: Schulschlüssel-Datei unbekannt', () => B.unprotect(p1.bytes), /noch nicht kennt/);
  const u3 = await A.unprotect(p3.bytes);
  check('Ersatz-Datei geht überall auf, mit Warnung', [txt(u3.bytes), u3.warnungen.length, /Ersatzschlüssel/.test(u3.warnungen[0])], [txt(ZIP), 1, true]);

  // Schlüsselwechsel auf dem Server: Warnung, alte Dateien gehen weiter auf
  sv.file = S.keyFile([k2, k1]);
  const p4 = await A.protect(ZIP);
  check('Wechsel erkannt', [p4.quelle, p4.geaendert], ['server', true]);
  check('neuer Schlüssel benutzt', S.splitFile(p4.bytes).head.fp, await S.fingerprint(k2));
  const u5 = await A.unprotect(p1.bytes);
  check('alte Datei: lesbar mit Hinweis', [txt(u5.bytes), u5.warnungen], [txt(ZIP), ['Die Datei wurde mit einem früheren Schulschlüssel gespeichert.']]);
  check('kein zweites Mal geändert', (await A.protect(ZIP)).geaendert, false);
  // Server nennt den alten Schlüssel nicht mehr: gemerkt bleibt er trotzdem
  sv.file = S.keyFile([k2]);
  check('alter Schlüssel bleibt gemerkt', txt((await A.unprotect(p1.bytes)).bytes), txt(ZIP));
  // fremde Schule
  const C = S.create({ storage: memStore(), fetch: server().fetch }); const svC = server(); svC.file = S.keyFile([S.generateKey()]);
  const D = S.create({ storage: memStore(), fetch: svC.fetch });
  await throws('fremder Schlüssel', () => D.unprotect(p1.bytes), /nicht kennt/);
  check('C (offline, leer) speichert mit Ersatz', (await C.protect(ZIP)).quelle, 'ersatz');

  console.log(`\n${count - fails}/${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})();
