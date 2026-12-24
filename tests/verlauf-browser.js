// Browsertest für Stufe G: Aufgaben-Link der Lehrerversion, Aufzeichnung in der Schüler-App,
// verschlüsselter Verlauf in der Abgabe-ZIP und Prüfung in der Lehrerversion.
// Die Lehrerversion liegt nicht im Repository; ihren Pfad (Quelle lehrer.html) angeben:
//   LEHRER_HTML=/pfad/zu/lehrer.html node tests/verlauf-browser.js
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright ist nicht installiert – Test übersprungen.'); process.exit(0); }
const JSZip = require('../lib/jszip.min.js');
const WBSchutz = require('../schutz.js');
// Schulserver mit Testschlüssel (41.6): in jedem Browser-Kontext und für das Entschlüsseln hier im Test
const SCHULKEY = WBSchutz.keyFile([WBSchutz.generateKey()]);
const SCHUTZ = WBSchutz.create({ fetch: async () => ({ ok: true, status: 200, text: async () => JSON.stringify(SCHULKEY) }) });
const { chromium, devices } = pw;
const dir = path.join(__dirname, '..');
const LEHRER = process.env.LEHRER_HTML;
if (!LEHRER || !fs.existsSync(LEHRER)) { console.log('LEHRER_HTML ist nicht gesetzt (Lehrerversion liegt nicht im Repository) – Test übersprungen.'); process.exit(0); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
  if (rel === 'lehrer.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream(LEHRER).pipe(res); return; }
  const p = path.join(dir, rel || 'index.html');
  if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verlauf-'));
const VORLAGE = 'public class Konto {\n    private int stand;\n\n}\n';
const KI = 'public void einzahlen(int betrag) {\n        stand = stand + betrag;\n    }\n';

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const newCtx = browser.newContext.bind(browser);
  browser.newContext = async (o) => { const c = await newCtx(o); await c.route(WBSchutz.URL_STANDARD, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(SCHULKEY) })); return c; };
  const errs = [];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---- Lehrerversion: Schlüssel erzeugen, Aufgaben-Link bauen
  const tctx = await browser.newContext({ acceptDownloads: true, serviceWorkers: 'block' });   // der Service Worker kennt die Lehrerversion nicht
  const tp = await tctx.newPage(); tp.on('pageerror', (e) => errs.push('lehrer: ' + e.message));
  await tp.goto(base + 'lehrer.html');
  check('Lehrerversion: ohne Schlüssel kein Aufgaben-Link', await tp.isDisabled('#btnTask'), true);
  await tp.click('#btnKeyNew');
  await tp.fill('#keyName', 'Testlehrkraft'); await tp.fill('#pwNew1', 'sehr-geheim-1'); await tp.fill('#pwNew2', 'sehr-geheim-1');
  const [dl] = await Promise.all([tp.waitForEvent('download'), tp.click('#formNew button[type=submit]')]);
  const keyPath = path.join(tmp, dl.suggestedFilename()); await dl.saveAs(keyPath);
  const keyFile = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  check('Schlüsseldatei', [keyFile.format, /^werkbank-lehrerschluessel-[0-9A-F]{4}-[0-9A-F]{4}\.json$/.test(dl.suggestedFilename()), 'key' in keyFile, 'd' in keyFile], ['webbj-lehrerschluessel', true, true, false]);
  const pub = (await tp.textContent('#pubKey')).trim();
  check('öffentlicher Schlüssel angezeigt', pub, keyFile.pub);
  // Vorlage als Projekt-Link (wie „Link zum Projekt“ in der Werkbank)
  const sp = await tctx.newPage(); await sp.goto(base + 'index.html');
  const data = await sp.evaluate((code) => WBShare.encode({ name: 'Vorlage', classes: [{ name: 'Konto', pkg: '', code, x: 60, y: 60 }], pkgs: {}, notes: [], files: [] }), VORLAGE);
  await sp.close();
  await tp.fill('#taskName', 'Konto erweitern'); await tp.fill('#taskLink', base + 'index.html#p=' + data);
  await tp.click('#btnTask');
  const link = await tp.inputValue('#taskUrl');
  const lu = new URL(link);
  check('Aufgaben-Link', [lu.searchParams.get('abgabe'), lu.searchParams.get('a'), lu.searchParams.get('k'), lu.hash.startsWith('#p=')], ['1', 'Konto erweitern', pub, true]);
  check('QR-Code zum Aufgaben-Link', await tp.$$eval('#taskQr svg', (a) => a.length), 1);
  check('Vorlage signiert (Parameter s)', /^[A-Za-z0-9_-]{60,}$/.test(lu.searchParams.get('s') || ''), true);

  // ---- Schüler-App: Link öffnen, tippen, einfügen, übersetzen, abgeben
  const sctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1360, height: 860 } });
  await sctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
  const page = await sctx.newPage(); page.on('pageerror', (e) => errs.push('schüler: ' + e.message));
  await page.goto(link); await wait(800);
  check('Anzeige „Verlauf wird aufgezeichnet“', await page.isVisible('#recBadge'), true);
  check('Parameter aus der Adresse entfernt', [page.url().includes('k='), page.url().includes('abgabe'), page.url().includes('#p=')], [false, false, false]);
  const proj = await page.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')));
  check('Projekt heißt wie die Aufgabe, Schlüssel gespeichert', [proj.name, proj.rec.a, proj.rec.k === pub, proj.rec.kid], ['Konto erweitern', 'Konto erweitern', true, keyFile.kid]);
  const cid = proj.classes[0].id;
  await page.dblclick(`.cbox[data-id="${cid}"]`); await wait(300);
  // ans Ende der Zeile „private int stand;“ und eine Zeile tippen (mit Tippfehler)
  await page.evaluate(() => { const t = document.getElementById('edText'); const p = t.value.indexOf('\n\n') + 1; t.focus(); t.setSelectionRange(p, p); });
  await page.keyboard.type('    private Strnig name;', { delay: 15 });
  for (let i = 0; i < 9; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('ing name;', { delay: 15 }); await page.keyboard.press('Enter');
  await wait(1300);
  // von außen einfügen
  await page.evaluate((t) => navigator.clipboard.writeText(t), KI);
  await page.keyboard.press('Control+V'); await wait(1300);
  // eigenen Code kopieren und wieder einfügen
  await page.evaluate(() => { const t = document.getElementById('edText'); const p = t.value.indexOf('stand = stand + betrag;'); t.focus(); t.setSelectionRange(p, p + 'stand = stand + betrag;'.length); });
  await page.keyboard.press('Control+C');
  await page.evaluate(() => { const t = document.getElementById('edText'); const p = t.value.lastIndexOf('}'); t.setSelectionRange(p, p); });
  await page.keyboard.press('Control+V'); await wait(300);
  await page.click('#btnCompile'); await wait(400);   // Fehler: Anweisung außerhalb einer Methode
  await page.keyboard.press('Control+Z'); await wait(1300);
  await page.click('#btnCompile'); await wait(400);
  const code = await page.inputValue('#edText');
  check('Quelltext im Editor', code, 'public class Konto {\n    private int stand;\n    private String name;\n    ' + KI + '\n}\n');
  // eigene Ansicht (43.1)
  await page.click('#recBadge'); await wait(300);
  const view = await page.textContent('.modal');
  check('Schüleransicht: verschlüsselt, Einfügen von außen sichtbar', [view.includes('Verschlüsselt für die Lehrkraft'), view.includes(keyFile.kid), view.includes('(von außen)'), view.includes('(aus dem eigenen Projekt)'), view.includes('Übersetzen fehlgeschlagen'), view.includes('Übersetzt ohne Fehler')], [true, true, true, true, true, true]);
  await page.click('.modal footer button:has-text("Schließen")'); await wait(150);
  // ZIP herunterladen
  const zipOf = async (pg) => { await pg.click('#btnProject'); await wait(100); const [d] = await Promise.all([pg.waitForEvent('download'), pg.click('#menu button:has-text("Als ZIP herunterladen")')]); const p = path.join(tmp, Date.now() + '-' + d.suggestedFilename()); await d.saveAs(p);
    // mit Kurs-Code geschützt (.wbj): hier entschlüsselt als ZIP weiterverwenden, die .wbj bleibt daneben liegen
    if (!/\.wbj$/.test(p)) return p;
    const u = await SCHUTZ.unprotect(fs.readFileSync(p)); const zp = p.replace(/\.wbj$/, '.zip'); fs.writeFileSync(zp, u.bytes); lastWbj = p; return zp; };
  let lastWbj = null;
  const zipPath = await zipOf(page);
  const wbjPath = lastWbj;
  check('Mit Kurs-Code: geschützte .wbj-Datei, keine offene ZIP', [!!wbjPath, WBSchutz.isProtected(fs.readFileSync(wbjPath)), WBSchutz.splitFile(fs.readFileSync(wbjPath)).head.quelle], [true, true, 'server']);
  check('.wbj: Quelltext nicht lesbar', fs.readFileSync(wbjPath).includes('stand = stand + betrag'), false);
  const zip = await JSZip.loadAsync(fs.readFileSync(zipPath));
  const names = Object.keys(zip.files);
  check('ZIP enthält Verlauf und Quelltext', [names.includes('Konto erweitern/werkbank-verlauf.json'), names.includes('Konto erweitern/Konto.java')], [true, true]);
  const vtext = await zip.file('Konto erweitern/werkbank-verlauf.json').async('string');
  const vf = JSON.parse(vtext);
  check('Verlauf in der ZIP verschlüsselt', [vf.teile.length, !!vf.teile[0].enc, vtext.includes('einzahlen'), vtext.includes('Strnig')], [1, true, false, false]);

  // ---- Lehrerversion prüft die Abgabe
  await tp.setInputFiles('#zipFiles', wbjPath); await wait(600);
  const row = async () => tp.$$eval('#tbl tbody tr', (rs) => rs.map((r) => [...r.cells].map((c) => c.innerText.trim().replace(/\s+/g, ' '))));
  let rows = await row();
  check('Übersicht: Verlauf vorhanden, Endstand passt', [rows.length, rows[0][1], rows[0][2]], [1, 'vorhanden', 'passt']);
  check('Übersicht: Übersetzt 1/1, Einfügen von außen', [rows[0][6], rows[0][5].startsWith(KI.length + ' Zeichen')], ['1 / 1', true]);
  await tp.click('#tbl tbody tr'); await wait(300);
  const det = await tp.textContent('#detail');
  check('Detail: entschlüsselt, nachgespielt, Tippfehler gezählt', [det.includes('mit deinem Schlüssel entschlüsselt'), det.includes('ergibt genau die .java-Dateien'), det.includes('Größte Einfügungen von außen'), det.includes('stand = stand + betrag;'), det.includes('Geschützte Datei mit dem Schulschlüssel geöffnet')], [true, true, true, true, true]);
  // Zeitleiste: Anfang = Vorlage
  await tp.$eval('#tl', (e) => { e.value = '0'; e.dispatchEvent(new Event('input')); });
  check('Zeitleiste: Ausgangszustand ist die Vorlage', await tp.textContent('#tlCode'), VORLAGE);
  const steps = await tp.$$eval('#stepList li', (l) => l.map((x) => x.textContent));
  check('Schrittliste enthält Korrekturen', steps.some((s) => /gleich wieder gelöscht|ersetzt durch|Zeichen gelöscht|Rückgängig/.test(s)), true);
  // Je Klasse (38.3), Diagramm (39.3/40.2/40.4), Herkunft im Code (38.4), Tempo (40.3)
  const pc = await tp.$$eval('#detail table.pc tbody tr', (trs) => trs.map((t) => [...t.children].map((c) => c.textContent.trim())));
  check('Je Klasse: Konto mit Einfügung von außen', pc.length === 1 && pc[0][0] === 'Konto' && /^74 /.test(pc[0][2]), true);
  check('Diagramm: Balken und Übersetzungspunkte', await tp.evaluate(() => [document.querySelectorAll('#chart svg rect').length > 0, document.querySelectorAll('#chart svg circle').length >= 2]), [true, true]);
  await tp.$eval('#tl', (e) => { e.value = e.max; e.dispatchEvent(new Event('input')); }); await wait(100);
  check('Endstand: Einfügung von außen farbig markiert', await tp.evaluate(() => [...document.querySelectorAll('#tlCode .ox')].map((e) => e.textContent).join('').replace(/\s/g, '').length >= 40), true);
  check('Tempo-Auswahl', await tp.$$eval('#tlSpeed option', (o) => o.map((x) => x.value)), ['0', '1', '10', '60']);
  await tp.click('#chart svg rect'); await wait(100);
  check('Klick ins Diagramm springt in der Zeitleiste', await tp.$eval('#tl', (e) => +e.value < +e.max), true);
  if (process.env.SHOTS) await tp.locator('#detail').screenshot({ path: process.env.SHOTS + '/detail.png' });
  check('Vorlage signiert und Ausgangszustand stimmt (44.5)', det.includes('Die Vorlage ist von dir signiert'), true);
  // Prüfsitzung mit Notiz speichern (44.2), signiert (44.5), wieder öffnen
  await tp.fill('#notiz', 'Gespräch am Montag: KI-Hilfe angegeben.');
  const [sdl] = await Promise.all([tp.waitForEvent('download'), tp.click('#btnSessSave')]);
  const sessPath = path.join(tmp, 'sitzung.json'); await sdl.saveAs(sessPath);
  const sess = JSON.parse(fs.readFileSync(sessPath, 'utf8'));
  check('Prüfsitzung: signiert, mit Notiz und Prüfsumme', [!!sess.signatur, sess.kid, sess.abgaben[0].notiz, sess.abgaben[0].sha256.length > 40], [true, keyFile.kid, 'Gespräch am Montag: KI-Hilfe angegeben.', true]);
  await tp.setInputFiles('#sessFile', sessPath); await wait(600);
  check('Prüfsitzung geöffnet: Signatur gültig', (await tp.textContent('#sessBox')).includes('signiert mit Schlüssel ' + keyFile.kid + ' (dein geladener Schlüssel)'), true);
  sess.abgaben[0].notiz = 'nachträglich geändert'; const sess2Path = path.join(tmp, 'sitzung2.json'); fs.writeFileSync(sess2Path, JSON.stringify(sess));
  await tp.setInputFiles('#sessFile', sess2Path); await wait(600);
  check('Prüfsitzung verändert: Signatur ungültig', (await tp.textContent('#sessBox')).includes('Signatur ungültig'), true);
  // außerhalb der Werkbank geändert
  zip.file('Konto erweitern/Konto.java', 'public class Konto { /* ganz anders */ }\n');
  const badPath = path.join(tmp, 'geaendert.zip'); fs.writeFileSync(badPath, await zip.generateAsync({ type: 'nodebuffer' }));
  await tp.setInputFiles('#zipFiles', badPath); await wait(600);
  rows = await row();
  const bad = rows.find((r) => r[0].includes('geaendert.zip'));
  check('Geänderter Quelltext: Endstand passt nicht', [bad[1], bad[2]], ['auffällig', 'passt nicht']);
  // Verlauf manipuliert: ein Zeichen im Geheimtext
  const vf2 = JSON.parse(vtext); const ct = Buffer.from(vf2.teile[0].enc.ct.replace(/-/g, '+').replace(/_/g, '/'), 'base64'); ct[5] ^= 1;
  vf2.teile[0].enc.ct = ct.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const z3 = await JSZip.loadAsync(fs.readFileSync(zipPath)); z3.file('Konto erweitern/werkbank-verlauf.json', JSON.stringify(vf2));
  const manPath = path.join(tmp, 'manipuliert.zip'); fs.writeFileSync(manPath, await z3.generateAsync({ type: 'nodebuffer' }));
  await tp.setInputFiles('#zipFiles', manPath); await wait(600);
  const man = (await row()).find((r) => r[0].includes('manipuliert.zip'));
  check('Veränderter Verlauf lässt sich nicht öffnen', man[1], 'nicht lesbar');
  // ohne Verlauf
  const z4 = await JSZip.loadAsync(fs.readFileSync(zipPath)); z4.remove('Konto erweitern/werkbank-verlauf.json');
  const nvPath = path.join(tmp, 'ohne.zip'); fs.writeFileSync(nvPath, await z4.generateAsync({ type: 'nodebuffer' }));
  await tp.setInputFiles('#zipFiles', nvPath); await wait(400);
  check('ZIP ohne Verlauf', (await row()).find((r) => r[0].includes('ohne.zip'))[1], 'kein Verlauf');

  // ---- Zweite Lehrer-Seite: erst ohne Schlüssel, dann Schlüsseldatei mit Passwort öffnen
  const tp2 = await tctx.newPage(); tp2.on('pageerror', (e) => errs.push('lehrer2: ' + e.message));
  await tp2.goto(base + 'lehrer.html');
  await tp2.setInputFiles('#zipFiles', zipPath); await wait(400);
  check('ohne Schlüssel: Hinweis', (await tp2.$$eval('#tbl tbody tr td:nth-child(2)', (a) => a.map((x) => x.innerText.trim())))[0], 'Schlüssel fehlt');
  await tp2.setInputFiles('#keyFile', keyPath); await wait(200);
  await tp2.fill('#pwUnlock', 'falsch-falsch'); await tp2.click('#formUnlock button[type=submit]'); await wait(1500);
  check('falsches Passwort', [await tp2.textContent('#toast'), await tp2.isVisible('#formUnlock')], ['Das Passwort ist falsch (oder die Schlüsseldatei wurde verändert).', true]);
  await tp2.fill('#pwUnlock', 'sehr-geheim-1'); await tp2.click('#formUnlock button[type=submit]'); await wait(1500);
  check('mit Passwort entsperrt, Abgabe jetzt lesbar', (await tp2.$$eval('#tbl tbody tr td', (a) => a.map((x) => x.innerText.trim())))[1], 'vorhanden');
  await tp2.click('#tbl tbody tr'); await wait(300);
  check('Schlüsseldatei: Signatur der Vorlage geprüft', (await tp2.textContent('#detail')).includes('Die Vorlage ist von dir signiert'), true);
  await tp2.setInputFiles('#sessFile', sessPath); await wait(600);
  check('Notiz aus der Prüfsitzung übernommen', await tp2.inputValue('#notiz'), 'Gespräch am Montag: KI-Hilfe angegeben.');

  // ---- Weiterarbeiten auf einem anderen Gerät: ZIP importieren, dann wieder abgeben
  const octx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1360, height: 860 } });
  const op = await octx.newPage(); op.on('pageerror', (e) => errs.push('gerät2: ' + e.message));
  await op.goto(base + 'index.html'); await wait(400);
  await op.setInputFiles('#fileInput', wbjPath); await wait(800);
  check('Import einer Abgabe: Aufzeichnung läuft weiter', await op.isVisible('#recBadge'), true);
  const p2 = await op.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')));
  await op.dblclick(`.cbox[data-id="${p2.classes[0].id}"]`); await wait(300);
  await op.evaluate(() => { const t = document.getElementById('edText'); const p = t.value.lastIndexOf('}'); t.focus(); t.setSelectionRange(p, p); });
  await op.keyboard.type('    // fertig\n', { delay: 10 }); await wait(1200);
  const zip2 = await zipOf(op);
  await tp.setInputFiles('#zipFiles', zip2); await wait(700);
  const r2 = (await row()).find((r) => r[0].includes(path.basename(zip2)));
  check('zwei Teile, lückenlos, Endstand passt', [r2[1], r2[2], r2[4]], ['vorhanden', 'passt', '2']);
  await tp.click(`#tbl tbody tr:has-text("${path.basename(zip2)}")`); await wait(300);
  check('Detail: Teile lückenlos aneinandergehängt', (await tp.textContent('#detail')).includes('2 Teile (Stunden bzw. Geräte) lückenlos'), true);
  // Zwischenstände: die frühere Abgabe (erste ZIP) steckt unverändert in der späteren
  check('Fassungen erkannt', [r2[0].includes('Fassung 2 von 2'), (await tp.textContent('#detail')).includes('Enthält die frühere Fassung')], [true, true]);
  check('Spalte „Markierte Minuten“', (await tp.$$eval('#tbl thead th', (a) => a.map((x) => x.textContent))).includes('Markierte Minuten'), true);
  check('Abschnitt „Markierte Minuten“', (await tp.textContent('#detail')).includes('Keine Minute markiert.'), true);
  await tp.setInputFiles('#cmpFile', zipPath); await wait(600);
  check('von Hand mit früherer Fassung verglichen', (await tp.textContent('#cmpOut')).includes('unverändert, dazu'), true);
  await tp.$eval('#tl', (e) => { e.value = '0'; e.dispatchEvent(new Event('input')); });
  check('Zeitraffer über beide Teile beginnt mit der Vorlage', await tp.textContent('#tlCode'), VORLAGE);
  // dritte Stunde: Teil 1 weglassen → Kette bricht
  const zz = await JSZip.loadAsync(fs.readFileSync(zip2)); const vn = Object.keys(zz.files).find((n) => n.endsWith('werkbank-verlauf.json'));
  const vj = JSON.parse(await zz.file(vn).async('string')); vj.teile.shift(); zz.file(vn, JSON.stringify(vj));
  const cutPath = path.join(tmp, 'ohne-teil1.zip'); fs.writeFileSync(cutPath, await zz.generateAsync({ type: 'nodebuffer' }));
  await tp.setInputFiles('#zipFiles', cutPath); await wait(600);
  await tp.click('#tbl tbody tr:has-text("ohne-teil1.zip")'); await wait(300);
  check('fehlender früherer Teil fällt auf', (await tp.textContent('#detail')).includes('Ein früherer Teil fehlt'), true);
  await tp.setInputFiles('#cmpFile', zipPath); await wait(600);
  check('Vergleich mit früherer Fassung: nicht enthalten', (await tp.textContent('#cmpOut')).includes('nicht unverändert: Der Verlauf beginnt anders'), true);

  // ---- Aufgaben-ID, Abgabefrist und Start-ZIP (44.4)
  await tp.fill('#taskName', 'Konto erweitern'); await tp.fill('#taskLink', base + 'index.html#p=' + data);
  await tp.fill('#taskId', 'bank-3'); await tp.fill('#taskFrist', '2026-01-01T10:00');
  await tp.click('#btnTask');
  const fl = new URL(await tp.inputValue('#taskUrl'));
  check('Link mit Aufgaben-ID und Frist', [fl.searchParams.get('id'), /^2026-01-01T\d\d:00:00\.000Z$/.test(fl.searchParams.get('frist') || '')], ['bank-3', true]);
  // Frist im Link verändert: Signatur passt nicht mehr
  const fake = new URL(fl.href); fake.searchParams.set('frist', '2027-01-01T10:00:00.000Z');
  const fxctx = await browser.newContext({ viewport: { width: 1360, height: 860 } });
  const fxpg = await fxctx.newPage(); fxpg.on('pageerror', (e) => errs.push('frist: ' + e.message));
  await fxpg.goto(fake.href); await wait(800);
  check('veränderte Frist: Signatur passt nicht', [(await fxpg.$$eval('.toast', (a) => a.map((x) => x.textContent).join(' | '))).includes('Signatur der Lehrkraft passt nicht'), !!(await fxpg.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).rec.vs))], [true, false]);
  await fxctx.close();
  check('Start-ZIP erst mit Vorlage', await tp.isEnabled('#btnStartZip'), true);
  const [sdl2] = await Promise.all([tp.waitForEvent('download'), tp.click('#btnStartZip')]);
  const startPath = path.join(tmp, sdl2.suggestedFilename()); await sdl2.saveAs(startPath);
  const sz = await JSZip.loadAsync(fs.readFileSync(startPath));
  const sv = JSON.parse(await sz.file('Konto erweitern/werkbank-verlauf.json').async('string'));
  check('Start-ZIP: Vorlage, Verlauf ohne Teile, signiert', [sdl2.suggestedFilename(), await sz.file('Konto erweitern/Konto.java').async('string'), sv.teile.length, sv.aufgabeId, !!sv.start.s, sv.schluessel === pub], ['Konto erweitern-bank-3-start.zip', VORLAGE, 0, 'bank-3', true, true]);
  const zctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1360, height: 860 } });
  const zp = await zctx.newPage(); zp.on('pageerror', (e) => errs.push('startzip: ' + e.message));
  await zp.goto(base + 'index.html'); await wait(400);
  await zp.setInputFiles('#fileInput', startPath); await wait(900);
  const zr = await zp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')));
  check('Start-ZIP in der Schüler-App: Aufgabe mit signierter Vorlage', [await zp.isVisible('#recBadge'), zr.name, zr.rec.id, zr.rec.frist === sv.frist, !!zr.rec.vs, zr.rec.kid], [true, 'Konto erweitern', 'bank-3', true, true, keyFile.kid]);
  check('Kurs-Schlüssel aus der Start-ZIP übernommen', await zp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.kursschluessel.v1')).kid), keyFile.kid);
  await zp.dblclick(`.cbox[data-id="${zr.classes[0].id}"]`); await wait(300);
  await zp.evaluate(() => { const t = document.getElementById('edText'); const p = t.value.indexOf('\n\n') + 1; t.focus(); t.setSelectionRange(p, p); });
  await zp.keyboard.type('    private int zinsen;\n', { delay: 10 }); await wait(1200);
  const lateZip = await zipOf(zp);
  check('Abgabe nach der Frist: Hinweis beim Speichern', (await zp.$$eval('.toast', (a) => a.map((x) => x.textContent).join(' | '))).includes('Abgabefrist'), true);
  const lv = JSON.parse(await (await JSZip.loadAsync(fs.readFileSync(lateZip))).file(/werkbank-verlauf\.json$/)[0].async('string'));
  check('Abgabe-ZIP: Aufgaben-ID und Frist', [lv.aufgabeId, lv.frist === sv.frist, lv.teile.length], ['bank-3', true, 1]);
  await tp.setInputFiles('#zipFiles', lateZip); await wait(700);
  const lr = (await row()).find((r) => r[0].includes(path.basename(lateZip)));
  check('Übersicht: Aufgaben-ID und „nach Frist“', [lr[0].includes('Aufgabe bank-3'), lr[0].includes('nach Frist'), lr[2]], [true, true, 'passt']);
  await tp.click(`#tbl tbody tr:has-text("${path.basename(lateZip)}")`); await wait(300);
  const ld = await tp.textContent('#detail');
  check('Detail: Frist überschritten, Vorlage mit ID und Frist signiert', [ld.includes('Nach der Abgabefrist'), ld.includes('Die Vorlage ist von dir signiert'), ld.includes('ID bank-3')], [true, true, true]);
  await zctx.close();
  await tp.fill('#taskId', ''); await tp.fill('#taskFrist', '');

  // ---- Kurs-Code: einmal scannen, danach zeichnen alle Projekte verschlüsselt auf
  await tp.fill('#taskName', 'EF Projektphase'); await tp.fill('#taskLink', ''); await tp.click('#btnTask');
  const kurs = new URL(await tp.inputValue('#taskUrl'));
  check('Kurs-Code ohne Vorlage', [kurs.pathname.endsWith('/index.html'), kurs.searchParams.get('kurs'), kurs.searchParams.get('k') === pub, kurs.searchParams.has('abgabe'), kurs.hash], [true, 'EF Projektphase', true, false, '']);
  const kctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1360, height: 860 } });
  const kp = await kctx.newPage(); kp.on('pageerror', (e) => errs.push('kurs: ' + e.message));
  await kp.goto(kurs.href); await wait(800);
  check('Kurs-Code: Aufzeichnung im geöffneten Projekt', await kp.isVisible('#recBadge'), true);
  check('Kurs-Code im Browser gespeichert', await kp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.kursschluessel.v1')).kurs), 'EF Projektphase');
  await kp.click('#btnProject'); await wait(100); await kp.click('#menu button:has-text("Neues leeres Projekt")'); await wait(200); await kp.click('.modal footer button:has-text("Anlegen")'); await wait(400);
  check('neues Projekt zeichnet ohne erneutes Scannen auf', [await kp.isVisible('#recBadge'), (await kp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).rec)).kid], [true, keyFile.kid]);
  await kp.reload(); await wait(600);
  check('nach dem Neuladen weiter aktiv', await kp.isVisible('#recBadge'), true);
  await kp.click('#btnNewClass'); await wait(200); await kp.fill('.modal input', 'Kunde'); await kp.click('.modal footer button.primary'); await wait(400);
  // schnell und ohne Korrektur „abgetippt“: soll als markierte Minute erscheinen
  const kid_ = await kp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).classes.find((c) => c.name === 'Kunde').id);
  await kp.dblclick(`.cbox[data-id="${kid_}"]`); await wait(300);
  await kp.evaluate(() => { const t = document.getElementById('edText'); const p = t.value.lastIndexOf('}'); t.focus(); t.setSelectionRange(p, p); });
  await kp.keyboard.type('    // Dieser Kommentar wurde in einem Zug ohne jede Korrektur abgetippt, wie von einem zweiten Bildschirm.\n'.repeat(3), { delay: 3 }); await wait(1300);
  const kzip = await zipOf(kp);
  const kv = JSON.parse(await (await JSZip.loadAsync(fs.readFileSync(kzip))).file(/werkbank-verlauf\.json$/)[0].async('string'));
  check('ZIP: Kurs und verschlüsselter Verlauf', [kv.kurs, kv.kid, !!kv.teile[0].enc], ['EF Projektphase', keyFile.kid, true]);
  await tp.setInputFiles('#zipFiles', kzip); await wait(600);
  const kr = (await row()).find((r) => r[0].includes(path.basename(kzip)));
  check('Lehrerversion liest den Kurs-Verlauf', [kr[1], kr[2]], ['vorhanden', 'passt']);
  check('Abtippen als markierte Minute', kr[7], '1');
  await tp.click(`#tbl tbody tr:has-text("${path.basename(kzip)}")`); await wait(300);
  await tp.click('#detail [data-mark="0"]'); await wait(300);
  check('Klick auf die Markierung springt in die Zeitleiste', [(await tp.textContent('#detail .marks')).includes('fast ohne Löschen'), (await tp.textContent('#tlInfo')).includes('Kunde:'), await tp.$$eval('#stepList li.mk', (a) => a.length > 0)], [true, true, true]);
  await tp.screenshot({ path: path.join(tmp, 'markiert.png'), fullPage: true }); console.log('Bildschirmfoto: ' + path.join(tmp, 'markiert.png'));
  // nächste Stunde auf einem Leihgerät: ZIP importieren übernimmt den Kurs-Code
  const lctx = await browser.newContext({ viewport: { width: 1360, height: 860 } });
  const lp = await lctx.newPage(); lp.on('pageerror', (e) => errs.push('leihgerät: ' + e.message));
  await lp.goto(base + 'index.html'); await wait(400);
  check('Leihgerät: vorher keine Aufzeichnung', await lp.isVisible('#recBadge'), false);
  await lp.setInputFiles('#fileInput', kzip); await wait(800);
  check('Leihgerät: Kurs-Code aus der ZIP übernommen', [await lp.isVisible('#recBadge'), await lp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.kursschluessel.v1')).kid)], [true, keyFile.kid]);
  // Kurs-Code aktiv: ZIP ohne Verlauf und einzelne .java-Dateien werden abgewiesen
  const toasts = () => lp.$$eval('.toast', (a) => a.map((x) => x.textContent).join(' | '));
  const projName = () => lp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).name);
  const before = await projName();
  await lp.setInputFiles('#fileInput', nvPath); await wait(800);
  check('ZIP ohne Verlauf abgewiesen', [(await toasts()).includes('nur ZIP-Dateien laden, die die Werkbank mit Verlauf'), await projName()], [true, before]);
  const javaPath = path.join(tmp, 'Fremd.java'); fs.writeFileSync(javaPath, 'public class Fremd { int x; }\n');
  await lp.setInputFiles('#fileInput', javaPath); await wait(600);
  check('.java-Datei abgewiesen', [(await toasts()).includes('keine einzelnen .java-Dateien'), await lp.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).classes.some((c) => c.name === 'Fremd'))], [true, false]);
  // Projekt-Link ohne Aufgabe: lädt, der Verlauf vermerkt die Herkunft
  await lp.evaluate((d) => { location.hash = 'p=' + d; }, data); await wait(1000);
  const gp = await lp.evaluate(() => { const p = JSON.parse(localStorage.getItem('javawerkbank.project.v1')); return JSON.parse(localStorage.getItem('javawerkbank.verlauf.v1.' + p.id)).seg.why; });
  check('Projekt-Link unter Kurs-Code: Herkunft „geteilt“', gp, 'geteilt');
  const gzip = await zipOf(lp);
  await tp.setInputFiles('#zipFiles', gzip); await wait(700);
  await tp.click(`#tbl tbody tr:has-text("${path.basename(gzip)}")`); await wait(300);
  check('Lehrerversion: Code aus einem Projekt-Link', (await tp.textContent('#detail')).includes('Code aus einem Projekt-Link'), true);
  // ohne Kurs-Code bleiben .java-Importe erlaubt
  const frctx = await browser.newContext({ viewport: { width: 1360, height: 860 } });
  const frpg = await frctx.newPage(); frpg.on('pageerror', (e) => errs.push('frei: ' + e.message));
  await frpg.goto(base + 'index.html'); await wait(400);
  await frpg.setInputFiles('#fileInput', javaPath); await wait(600);
  check('ohne Kurs-Code: .java-Import erlaubt', await frpg.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).classes.some((c) => c.name === 'Fremd')), true);

  // ---- Selbst eingeschaltet (ohne Schlüssel) und auf dem iPad
  const ictx = await browser.newContext({ ...devices['iPad (gen 7)'] });
  const ip = await ictx.newPage(); ip.on('pageerror', (e) => errs.push('ipad: ' + e.message));
  await ip.goto(base + 'index.html'); await wait(500);
  check('ohne Aufzeichnung keine Anzeige', await ip.isVisible('#recBadge'), false);
  await ip.tap('#btnProject'); await wait(150); await ip.tap('#menu button:has-text("Entstehung aufzeichnen")'); await wait(200);
  await ip.tap('.modal footer button:has-text("Aufzeichnung starten")'); await wait(200);
  const bb = await ip.$eval('#recBadge', (b) => { const r = b.getBoundingClientRect(); return { vis: !b.hidden, h: r.height }; });
  check('iPad: Anzeige sichtbar und groß genug', [bb.vis, bb.h >= 44], [true, true]);
  await ip.tap('#recBadge'); await wait(200);
  check('iPad: unverschlüsselt angezeigt', (await ip.textContent('.modal')).includes('Unverschlüsselt'), true);
  await ip.tap('.modal footer button:has-text("Aufzeichnung beenden")'); await wait(150);
  await ip.tap('.modal footer button:has-text("Beenden")'); await wait(200);
  check('iPad: beendet, Anzeige weg', await ip.isVisible('#recBadge'), false);

  // Sammel-ZIP mit geschützten .wbj-Dateien (z. B. aus Moodle) in der Lehrerversion
  const wz = new JSZip(); wz.file('Abgabe Anna_1_assignsubmission_file_/' + path.basename(wbjPath), fs.readFileSync(wbjPath));
  const wzPath = path.join(tmp, 'alle-wbj.zip'); fs.writeFileSync(wzPath, await wz.generateAsync({ type: 'nodebuffer' }));
  const wctx = await browser.newContext({ serviceWorkers: 'block' }); const wp = await wctx.newPage(); wp.on('pageerror', (e) => errs.push('lehrer-wbj: ' + e.message));
  await wp.goto(base + 'lehrer.html'); await wp.setInputFiles('#zipFiles', wzPath); await wait(800);
  const wrows = await wp.$$eval('#tbl tbody tr', (rs) => rs.map((r) => [...r.cells].map((c) => c.innerText.trim().replace(/\s+/g, ' '))));
  check('Lehrerversion: .wbj in einer Sammel-ZIP', [wrows.length, wrows[0] && wrows[0][1]], [1, 'Schlüssel fehlt']);
  await wctx.close();
  check('keine Fehler in den Seiten', errs, []);
  await browser.close(); server.close();
  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
