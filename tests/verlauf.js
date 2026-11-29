// Test für den Entstehungsverlauf (Stufe G, verlauf.js): Verschlüsselung für die Lehrkraft,
// Schlüsseldatei mit Passwort, Aufzeichnung, Nachspielen und Auswertung.
//   node tests/verlauf.js
const V = require('../verlauf.js');
let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }
async function throws(name, fn, re) { count++; try { await fn(); fails++; console.log(`FEHLER ${name}: keine Ausnahme`); } catch (e) { if (re.test(e.message)) console.log(`ok   ${name}`); else { fails++; console.log(`FEHLER ${name}: ${e.message}`); } } }
function memStore() { const m = new Map(); return { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; }

(async () => {
  // ---- Schlüssel und Verschlüsselung
  const kp = await V.generateKeyPair();
  check('öffentlicher Schlüssel: 65 Bytes als Base64url', [kp.pub.length, V.unb64(kp.pub).length, V.unb64(kp.pub)[0]], [87, 65, 4]);
  check('Schlüssel-Kennung', /^[0-9A-F]{4}-[0-9A-F]{4}$/.test(kp.kid), true);
  check('Kennung hängt nur vom öffentlichen Schlüssel ab', await V.kidOf(kp.pub), kp.kid);
  const file = await V.protectPrivateKey(kp, 'Lehrer-Passwort', { iter: 2000, name: 'Test' });
  check('Schlüsseldatei enthält keinen offenen privaten Schlüssel', /"d"|BEGIN|pkcs8/i.test(JSON.stringify(file)), false);
  await throws('zu kurzes Passwort', () => V.protectPrivateKey(kp, 'kurz'), /mindestens 8/);
  await throws('falsches Passwort', () => V.unlockKeyFile(JSON.stringify(file), 'falsch!!!'), /Passwort ist falsch/);
  await throws('veränderte Schlüsseldatei', async () => V.unlockKeyFile({ ...file, pub: (await V.generateKeyPair()).pub }, 'Lehrer-Passwort'), /Passwort ist falsch|verändert/);
  const key = await V.unlockKeyFile(JSON.stringify(file), 'Lehrer-Passwort');
  check('Schlüsseldatei öffnen', [key.kid, key.pub, key.name], [kp.kid, kp.pub, 'Test']);
  const obj = { text: 'public class A { } – äöü ß „Zitat“', n: [1, 2, 3], lang: 'x'.repeat(5000) };
  const env = await V.encryptFor(kp.pub, obj);
  check('Umschlag', [env.alg, env.kid, env.z], [V.ALG, kp.kid, 1]);
  check('Klartext steht nicht im Umschlag', JSON.stringify(env).includes('public class'), false);
  check('komprimiert vor dem Verschlüsseln', V.unb64(env.ct).length < 1000, true);
  check('entschlüsseln mit der Datei', await V.decryptWith(key.privateKey, env), obj);
  const env2 = await V.encryptFor(kp.pub, obj);
  check('jedes Mal frischer Schlüssel und IV', [env2.epk !== env.epk, env2.iv !== env.iv, env2.ct !== env.ct], [true, true, true]);
  const other = await V.generateKeyPair();
  await throws('anderer Schlüssel', () => V.decryptWith(other.privateKey, env), /falscher Schlüssel|verändert/);
  const ct = V.unb64(env.ct); ct[10] ^= 1;
  await throws('ein Bit im Geheimtext geändert', () => V.decryptWith(key.privateKey, { ...env, ct: V.b64(ct) }), /verändert/);
  await throws('Kennung geändert', () => V.decryptWith(key.privateKey, { ...env, kid: other.kid }), /verändert/);
  await throws('beschädigter öffentlicher Schlüssel', () => V.encryptFor(kp.pub.slice(0, 40), obj), /beschädigt/);

  // ---- Aufzeichnung
  let t = 1000000; const now = () => t;
  const classes = [{ id: 'c1', name: 'Konto', pkg: '', code: 'public class Konto {\n}\n' }];
  const store = memStore();
  const R = V.createRecorder({ storage: store, now, classes: () => classes });
  const proj = { id: 'p1', name: 'Konto', rec: { a: 'Konto', k: kp.pub, kid: kp.kid } };
  R.attach(proj, 'link');
  check('aktiv nach attach', R.active(), true);
  const code = (s) => { classes[0].code = s; };
  // Tippen: wird zu einem Schritt gebündelt
  let typed = '';
  for (const ch of '    int stnd') { typed += ch; code('public class Konto {\n' + typed + '}\n'); t += 200; R.sync(); }
  typed = typed.slice(0, -2); code('public class Konto {\n' + typed + '}\n'); t += 200; R.sync();   // Tippfehler: 2× Rücktaste
  typed = typed.slice(0, -1); code('public class Konto {\n' + typed + '}\n'); t += 200; R.sync();
  for (const ch of 'tand;\n') { typed += ch; code('public class Konto {\n' + typed + '}\n'); t += 200; R.sync(); }
  let info = R.info();
  check('Tippen gebündelt', info.seg.ev.map((e) => [e.k, e.i, e.x || 0]), [['e', '    int stand;\n', 3]]);
  check('Grund des Teils', info.seg.why, 'link');
  // Einfügen von außen
  t += 180000;
  R.pasted('c1', '    public void einzahlen(int b) { stand += b; }\n');
  code('public class Konto {\n    int stand;\n    public void einzahlen(int b) { stand += b; }\n}\n'); R.sync();
  // Kopieren und intern einfügen
  R.copied('stand += b;'); t += 1000;
  check('Herkunft intern (Fingerabdruck)', R.originOf('stand += b;'), 'intern');
  check('Herkunft Vorlage', R.originOf('public class Konto {'), 'vorlage');
  check('Herkunft extern', R.originOf('System.out.println("KI");'), 'extern');
  // neue Klasse, Umbenennen, Übersetzen, Entfernen
  t += 5000; classes.push({ id: 'c2', name: 'Bank', pkg: '', code: 'public class Bank { }' }); R.sync();
  t += 7000; classes[1].code = 'public class Bank2 { }'; classes[1].name = 'Bank2'; R.sync();
  R.note({ k: 'comp', ok: false, f: 'Zeile 1' }); t += 1000; R.note({ k: 'comp', ok: true });
  t += 1000; classes.push({ id: 'c3', name: 'Weg', pkg: '', code: 'class Weg {}' }); R.sync(); t += 9000; classes.pop(); R.sync();
  info = R.info();
  check('Schrittarten', info.seg.ev.map((e) => e.k), ['e', 'paste', 'e', 'neu', 'e', 'nm', 'comp', 'comp', 'neu', 'weg']);
  const rp = V.replay(info.seg);
  check('Nachspielen ergibt den Endstand', V.asFiles(rp.classes), { Konto: classes[0].code, Bank2: 'public class Bank2 { }' });
  check('Nachspielen ohne unpassende Schritte', rp.bad, []);
  check('Zwischenstand nach Schritt 1', V.replay(info.seg, 1).classes.get('c1').code, 'public class Konto {\n    int stand;\n}\n');
  const st = V.analyse(info.seg);
  check('Kennzahlen', [st.einfuegen.anzahl, st.einfuegen.extern, st.uebersetzt, st.geloescht, st.sitzungen, st.pausen], [1, 49, { ok: 1, fehler: 1 }, 3, 1, 1]);
  check('Anteil von außen', Math.round(st.anteilExtern * 100), Math.round(49 / (classes[0].code.length + 22) * 100));
  check('Beschreibung', V.describe(info.seg.ev[1], () => 'Konto'), 'Eingefügt in Konto: 49 Zeichen, 2 Zeilen (von außen)');
  check('gespeichert unter eigenem Schlüssel', store.m.has('javawerkbank.verlauf.v1.p1'), true);

  // ---- Neue Sitzung, Export, Import auf anderem Gerät
  const R2 = V.createRecorder({ storage: store, now, classes: () => classes });
  t += 3600000; R2.attach(proj);
  check('neue Sitzung', R2.info().seg.ev.slice(-1)[0].k, 'sitzung');
  const out = JSON.parse(await R2.exportFile());
  check('Datei für die ZIP', [out.format, out.v, out.aufgabe, out.kid, out.teile.length, !!out.teile[0].enc, 'plain' in out.teile[0]], ['webbj-verlauf', 1, 'Konto', kp.kid, 1, true, false]);
  check('kein Klartext in der Datei', JSON.stringify(out).includes('einzahlen'), false);
  const opened = await V.openFile(V.parseFile(JSON.stringify(out)), key);
  check('Lehrkraft öffnet den Teil', V.asFiles(V.replay(opened[0].seg).classes), V.asFiles(classes));
  const wrongKey = await V.unlockKeyFile(await V.protectPrivateKey(other, 'andereslehrer', { iter: 1000 }), 'andereslehrer');
  check('anderer Schlüssel: verständlicher Fehler', (await V.openFile(out, wrongKey))[0].fehler, `für einen anderen Schlüssel verschlüsselt (${kp.kid})`);
  // anderes Gerät: ZIP importieren und weiterarbeiten
  const store2 = memStore(); const cls2 = classes.map((c) => ({ ...c, id: 'n' + c.id }));
  const R3 = V.createRecorder({ storage: store2, now, classes: () => cls2 });
  const p2 = { id: 'p2', name: 'Konto' }; R3.importFile(p2, out);
  check('Import übernimmt Aufgabe und Schlüssel', p2.rec, { a: 'Konto', k: kp.pub, kid: kp.kid });
  R3.attach(p2, 'zip'); t += 1000; cls2[0].code += '// weiter\n'; R3.sync();
  const out2 = JSON.parse(await R3.exportFile());
  check('zwei Teile, der frühere unverändert', [out2.teile.length, out2.teile[0].enc.ct === out.teile[0].enc.ct, out2.teile[1].why], [2, true, 'zip']);
  const op2 = await V.openFile(out2, key);
  check('Teile lückenlos', V.compareFiles(V.asFiles(V.replay(op2[0].seg).classes), V.asFiles(op2[1].seg.base)), []);
  check('Teil 2 nennt die Prüfsumme von Teil 1', op2[1].seg.vor, await V.partHash(out2.teile[0]));
  check('erster Teil ohne Vorgänger', op2[0].seg.vor, undefined);
  check('Endstand Teil 2', V.compareFiles(V.asFiles(V.replay(op2[1].seg).classes), V.asFiles(cls2)), []);
  check('Analyse über beide Teile', V.analyse(op2.map((p) => p.seg)).sitzungen, 3);
  // außerhalb geändert: Endstand passt nicht
  check('Änderung außerhalb erkannt', V.compareFiles(V.asFiles(V.replay(op2[1].seg).classes), { ...V.asFiles(cls2), Konto: 'anders' }), [{ name: 'Konto', art: 'anders' }]);

  // ---- Ohne Schlüssel, Löschen, Beenden
  const R4 = V.createRecorder({ storage: memStore(), now, classes: () => classes });
  const p4 = { id: 'p4', name: 'X' }; R4.attach(p4);
  check('ohne rec keine Aufzeichnung', [R4.active(), R4.info()], [false, null]);
  R4.enable(p4, {}, 'neu'); classes[0].code += ' '; R4.sync();
  const o4 = JSON.parse(await R4.exportFile());
  check('ohne Schlüssel: offen in der Datei', [!!o4.teile[0].plain, o4.kid], [true, '']);
  R4.clear();
  check('Löschen hinterlässt Marke', R4.info().seg.ev.map((e) => [e.k, e.n]), [['geloescht', 1]]);
  R4.disable();
  check('Beenden', [R4.active(), p4.rec.off, R4.info().seg.ev.slice(-1)[0].k], [false, true, 'aus']);
  classes[0].code += 'x'; R4.sync();
  check('nach dem Beenden nichts mehr', R4.info().seg.ev.length, 2);

  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})();
