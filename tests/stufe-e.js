// Browsertest für Zurücksetzen (2.3), Stufe E (25 Link, 26 Drucken, 27 Klassen übernehmen / Tabs)
// und den Rest von Stufe F (30.6 Trennlinie, 34.5 QR-Code):
//   node tests/stufe-e.js
// Braucht Playwright mit Chromium. Ist zusätzlich das npm-Paket jsqr vorhanden
// (NODE_PATH oder node_modules), wird der QR-Code auch wirklich eingelesen.
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright ist nicht installiert – Test übersprungen.'); process.exit(0); }
let jsQR = null; try { jsQR = require('jsqr'); } catch (e) { }
const { chromium, devices } = pw;
const dir = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(dir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const ZAEHLER = `public class Zaehler {
    private static int anzahl = 0;
    public Zaehler() { anzahl++; }
    public static int getAnzahl() { return anzahl; }
}`;
const LIB = { current: 'pA', projects: {
  pA: { id: 'pA', name: 'Projekt A', savedAt: 2, classes: [{ id: 'a1', name: 'Zaehler', pkg: '', code: ZAEHLER, x: 60, y: 60 }], pkgs: {}, files: [], notes: [], readme: '' },
  pB: { id: 'pB', name: 'Projekt B', savedAt: 1, classes: [
    { id: 'b1', name: 'Hilfe', pkg: '', code: 'public class Hilfe {\n    public static String bild() { return "stern.png"; }\n}', x: 40, y: 40 },
    { id: 'b2', name: 'Zaehler', pkg: '', code: 'public class Zaehler { }', x: 240, y: 40 },
    { id: 'b3', name: 'Punkt', pkg: 'geo', code: 'package geo;\npublic class Punkt { public int x; }', x: 40, y: 40 }],
    pkgs: { geo: { x: 300, y: 200 } }, files: [{ name: 'stern.png', data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' }], notes: [], readme: '' } } };

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 } });
  await ctx.addInitScript((lib) => { if (!localStorage.getItem('e-init')) { localStorage.setItem('e-init', '1'); localStorage.setItem('javawerkbank.library.v1', JSON.stringify(lib)); } }, LIB);
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const wait = (ms) => page.waitForTimeout(ms);
  const menu = async (label) => { await page.click('#btnProject'); await wait(100); await page.click(`#menu button:has-text("${label}")`); await wait(250); };
  const modalBtn = async (label) => { await page.click(`.modal footer button:has-text("${label}")`); await wait(250); };
  await page.goto(base + 'index.html?bedienung=maus'); await wait(800);
  check('Projekt A geöffnet', await page.textContent('#projName'), '· Projekt A');

  // ---- 2.3 Zurücksetzen
  await page.click('#tabPad');
  for (let i = 0; i < 3; i++) { await page.fill('#padInput', 'new Zaehler()'); await page.press('#padInput', 'Enter'); await wait(120); }
  await page.fill('#padInput', 'Zaehler z = new Zaehler();'); await page.press('#padInput', 'Enter'); await wait(120);
  await page.fill('#padInput', 'Zaehler.getAnzahl()'); await page.press('#padInput', 'Enter'); await wait(150);
  check('vorher: anzahl 4', (await page.textContent('#padLog')).includes('4   (int)'), true);
  await page.click('#btnReset'); await wait(200);
  await page.fill('#padInput', 'Zaehler.getAnzahl()'); await page.press('#padInput', 'Enter'); await wait(150);
  check('nach Zurücksetzen: anzahl 0', /Zaehler\.getAnzahl\(\)\s*0\s+\(int\)$/.test((await page.textContent('#padLog')).trim()), true);
  await page.fill('#padInput', 'z'); await page.press('#padInput', 'Enter'); await wait(150);
  check('Direkteingabe-Variable z ist weg', /Variable 'z' nicht gefunden$/.test((await page.textContent('#padLog')).trim()), true);
  check('Hinweis im Terminal', (await page.textContent('#console')).includes('[Zurückgesetzt:'), true);

  // ---- 30.6 Trennlinie
  const lh0 = (await page.locator('.lower').boundingBox()).height;
  const sb = await page.locator('#split').boundingBox();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2 - 100, { steps: 5 }); await page.mouse.up(); await wait(150);
  const lh1 = (await page.locator('.lower').boundingBox()).height;
  check('Trennlinie nach oben gezogen: untere Leiste 100 px höher', Math.round(lh1 - lh0), 100);
  check('Höhe gespeichert', await page.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.settings.v1')).lowerH), Math.round(lh1));
  await page.focus('#split'); await page.keyboard.press('ArrowDown'); await wait(100);
  check('Pfeiltaste: 20 px kleiner', Math.round((await page.locator('.lower').boundingBox()).height), Math.round(lh1 - 20));
  await page.mouse.move(400, 10);
  await page.mouse.move(400, 10);
  await page.dblclick('#split'); await wait(150);
  check('Doppelklick: Standardhöhe', Math.round((await page.locator('.lower').boundingBox()).height), Math.round(lh0));
  await page.mouse.move(sb.x + 40, sb.y + sb.height / 2); await page.mouse.down(); await page.mouse.move(sb.x + 40, 5, { steps: 4 }); await page.mouse.up(); await wait(150);
  check('Grenze: Arbeitsbereich bleibt mindestens 190 px hoch', (await page.locator('main.work').boundingBox()).height >= 190, true);
  await page.dblclick('#split'); await wait(100);

  // ---- 27 Klasse aus anderem Projekt übernehmen
  await menu('Klasse aus anderem Projekt');
  check('Dialog listet Klassen aus Projekt B', await page.locator('#icList .ic-row').count(), 3);
  check('Namensgleiche Klasse nicht vorausgewählt', await page.isChecked('#icList input[value="b2"]'), false);
  check('Hinweis „ersetzt“', await page.locator('#icList .ic-clash').count(), 1);
  await modalBtn('Übernehmen');
  const after = await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('javawerkbank.library.v1')); const p = l.projects.pA; return { cls: p.classes.map(c => (c.pkg ? c.pkg + '.' : '') + c.name).sort(), files: p.files.map(f => f.name), pkgs: Object.keys(p.pkgs).filter(k => k !== '$up'), b: l.projects.pB.classes.length }; });
  check('Klassen übernommen (mit Paket)', after.cls, ['Hilfe', 'Zaehler', 'geo.Punkt']);
  check('Bild mitgenommen', after.files, ['stern.png']);
  check('Paket angelegt', after.pkgs, ['geo']);
  check('Projekt B unverändert', after.b, 3);
  await page.click('#btnCompile'); await wait(300);
  check('übersetzt nach Übernahme', await page.locator('.cbox.dirty').count(), 0);

  // ---- 26 Drucken
  await menu('Drucken / als PDF');
  check('Druckdialog mit Klassenliste', await page.locator('#prList input').count(), 3);
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await modalBtn('Drucken …'); await wait(200);
  check('window.print aufgerufen', await page.evaluate(() => window.__printed), 1);
  check('Druckseite: Diagramm', await page.locator('#printRoot .pr-diagram .cbox').count() > 0, true);
  check('Druckseite: drei Quelltexte', await page.locator('#printRoot .pr-src').count(), 3);
  check('Dateiname mit Paketpfad', await page.locator('#printRoot .pr-src h2').allTextContents(), ['Hilfe.java', 'Zaehler.java', 'geo/Punkt.java']);
  check('Zeilennummern', await page.locator('#printRoot .pr-src').first().locator('.pn').allTextContents(), ['1', '2', '3']);
  await page.emulateMedia({ media: 'print' });
  check('im Druck nur die Druckseite sichtbar', [await page.isVisible('#app'), await page.isVisible('#printRoot')], [false, true]);
  check('keine doppelten Marker-IDs', await page.evaluate(() => document.querySelectorAll('#mInherit').length), 1);
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint'))); await wait(50);
  check('nach dem Druck aufgeräumt', await page.evaluate(() => document.body.classList.contains('printing')), false);

  // ---- 25 Link und 34.5 QR-Code
  await menu('Link zum Projekt');
  await page.waitForFunction(() => document.querySelector('#lkUrl').value.includes('#p='));
  const link = await page.inputValue('#lkUrl');
  check('Link enthält Projekt', /#p=d[A-Za-z0-9_-]+$/.test(link), true);
  check('Bilder standardmäßig dabei (klein)', await page.isChecked('#lkFiles'), true);
  await page.click('#lkFiles'); await page.waitForFunction((l) => document.querySelector('#lkUrl').value !== l, link);
  const linkNoFiles = await page.inputValue('#lkUrl');
  check('ohne Bilder kürzer', linkNoFiles.length < link.length, true);
  await modalBtn('QR-Code');
  check('QR-Code als SVG', await page.locator('.qr-img svg').count(), 1);
  if (jsQR) {
    const decoded = await page.evaluate(async () => {
      const svg = document.querySelector('.qr-img svg').outerHTML;
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = 800; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 800, 800);
      return Array.from(g.getImageData(0, 0, 800, 800).data);
    });
    const r = jsQR(Uint8ClampedArray.from(decoded), 800, 800);
    check('QR-Code lässt sich einlesen und enthält den Link', r && r.data, linkNoFiles);
  } else console.log('(jsqr fehlt – QR-Code wird nicht eingelesen)');
  await modalBtn('Vollbild'); await wait(150);
  check('Vollbild-Ansicht', await page.isVisible('.qr-full'), true);
  await page.keyboard.press('Escape'); await wait(100);
  check('Vollbild geschlossen', await page.locator('.qr-full').count(), 0);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await wait(100);
  while (await page.locator('.modal footer button').count()) { await page.locator('.modal header button').last().click(); await wait(80); }

  // Link in einem neuen Browser (ohne Projekte) öffnen
  const ctx2 = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const p2 = await ctx2.newPage(); p2.on('pageerror', (e) => errs.push('Seite 2: ' + e.message));
  await p2.goto(link); await p2.waitForTimeout(1000);
  check('Link öffnet Kopie', await p2.textContent('#projName'), '· Projekt A');
  check('Klassen aus dem Link', await p2.locator('.cbox').count(), 2);
  check('Bild aus dem Link', await p2.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).files.length), 1);
  check('Link-Teil aus der Adresse entfernt', await p2.evaluate(() => location.hash), '');
  // Weiterarbeiten: zweites Öffnen desselben Links
  await p2.click('#btnProject'); await p2.waitForTimeout(100); await p2.click('#menu button:has-text("Projekt umbenennen")'); await p2.waitForTimeout(200);
  await p2.fill('#pjName', 'Meine Fassung'); await p2.click('.modal footer button:has-text("Speichern")'); await p2.waitForTimeout(200);
  await p2.goto(link); await p2.waitForTimeout(900);
  check('zweites Öffnen: weiter mit der eigenen Fassung', await p2.textContent('#projName'), '· Meine Fassung');
  const before = await p2.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('javawerkbank.library.v1')).projects).length);
  // ein anderes Projekt öffnen, dann den Link: es kommt die Rückfrage
  await p2.evaluate(() => { location.hash = ''; });
  await p2.click('#btnProject'); await p2.waitForTimeout(100); await p2.click('#menu button:has-text("Neues leeres Projekt")'); await p2.waitForTimeout(200); await p2.click('.modal footer button:has-text("Anlegen")'); await p2.waitForTimeout(300);
  await p2.evaluate((l) => { location.hash = l.slice(l.indexOf('#')); }, link); await p2.waitForTimeout(800);
  check('Rückfrage „Mit meiner Fassung weiterarbeiten“', await p2.locator('.modal footer button:has-text("Mit meiner Fassung weiterarbeiten")').count(), 1);
  await p2.click('.modal footer button:has-text("Mit meiner Fassung weiterarbeiten")'); await p2.waitForTimeout(300);
  const libN = await p2.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('javawerkbank.library.v1')).projects).length);
  check('keine weitere Kopie angelegt', libN, before + 1);   // +1 = das neue leere Projekt
  check('eigene Fassung geöffnet', await p2.textContent('#projName'), '· Meine Fassung');
  // beschädigter Link
  await p2.goto(base + 'index.html#p=dAAAA'); await p2.waitForTimeout(700);
  check('beschädigter Link: Meldung', (await p2.locator('.toast').allTextContents()).some(t => t.includes('beschädigt')), true);
  await ctx2.close();

  // ---- 27 Mehrere Projekte in Tabs
  await page.click('#btnProject'); await wait(100); await page.click('#menu button:has-text("Meine Projekte")'); await wait(200);
  const [tab] = await Promise.all([ctx.waitForEvent('page'), page.locator('.prow:has-text("Projekt B") button:has-text("Neuer Tab")').click()]);
  tab.on('pageerror', (e) => errs.push('Tab: ' + e.message));
  await tab.waitForTimeout(1000);
  check('neuer Tab zeigt Projekt B', await tab.textContent('#projName'), '· Projekt B');
  check('erster Tab bleibt bei Projekt A', await page.textContent('#projName'), '· Projekt A');
  await tab.reload(); await tab.waitForTimeout(800);
  check('Tab behält nach Neuladen sein Projekt', await tab.textContent('#projName'), '· Projekt B');
  await page.reload(); await wait(800);
  check('erster Tab nach Neuladen weiter Projekt A', await page.textContent('#projName'), '· Projekt A');
  // dasselbe Projekt in zwei Tabs: Warnung
  await tab.evaluate(() => { location.hash = ''; });
  const tab2 = await ctx.newPage(); await tab2.goto(base + 'index.html?bedienung=maus#open=pA'); await tab2.waitForTimeout(900);
  check('Warnung: Projekt in zwei Tabs', (await tab2.locator('.toast').allTextContents()).concat(await page.locator('.toast').allTextContents()).some(t => t.includes('anderen Tab')), true);

  // ---- Touch: Trennlinie mit dem Finger (iPad im Querformat)
  const dev = devices['iPad (gen 7) landscape'] || devices['iPad Pro 11 landscape'];
  const ctx3 = await browser.newContext({ ...dev });
  const p3 = await ctx3.newPage(); p3.on('pageerror', (e) => errs.push('iPad: ' + e.message));
  await p3.goto(base + 'index.html'); await p3.waitForTimeout(900);
  const cdp = await ctx3.newCDPSession(p3);
  const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const s3 = await p3.locator('#split').boundingBox(), l3 = (await p3.locator('.lower').boundingBox()).height;
  check('Trennlinie im Touch-Modus mindestens 28 px hoch', s3.height >= 28, true);
  await t('touchStart', s3.x + s3.width / 2, s3.y + s3.height / 2);
  for (let k = 1; k <= 6; k++) await t('touchMove', s3.x + s3.width / 2, s3.y + s3.height / 2 - k * 10);
  await t('touchEnd'); await p3.waitForTimeout(200);
  check('mit dem Finger gezogen', Math.round((await p3.locator('.lower').boundingBox()).height - l3), 60);
  await ctx3.close();

  check('keine Skriptfehler', errs, []);
  await browser.close(); server.close();
  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
