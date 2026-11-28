// Test der Touch-Bedienung mit dem Playwright-Geräteprofil „iPad“ (Stufe F, Punkt 36.2):
//   node tests/ipad.js
// Braucht Playwright mit Chromium (npm i -D playwright; npx playwright install chromium).
// Startet einen kleinen Webserver für den Projektordner und prüft im emulierten iPad:
// Bedienmodus, Tippen/langes Tippen/Doppeltipp/Ziehen, Menü als Auswahlblatt, Sonderzeichen-Leiste,
// iPad-Anführungszeichen, eigene Eingabedialoge, Steuerkreuz im Grafikfenster, Web-App (Manifest, Service Worker).
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright ist nicht installiert – Test übersprungen.'); process.exit(0); }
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

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const device = devices['iPad (gen 7)'] || devices['iPad Pro 11'];
  const ctx = await browser.newContext({ ...device, serviceWorkers: 'allow' });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const wait = (ms) => page.waitForTimeout(ms);
  const center = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const longPress = async (sel) => { const c = await center(sel); await touch('touchStart', c.x, c.y); await wait(700); await touch('touchEnd'); await wait(150); };
  const closeMenu = async () => { await page.keyboard.press('Escape'); await wait(100); };

  await page.goto(base + 'index.html'); await wait(900);
  check('Bedienmodus automatisch: touch', await page.evaluate(() => document.documentElement.dataset.bedienung), 'touch');
  check('Schalter in der Kopfzeile', await page.textContent('#btnMode'), '✋');

  // Tippen öffnet das Klassenmenü als Auswahlblatt am unteren Rand
  await page.tap('.cbox >> nth=0'); await wait(200);
  const menu = await page.locator('#menu').boundingBox();
  const vh = page.viewportSize().height;
  check('Tippen öffnet Menü', await page.isVisible('#menu'), true);
  check('Menü als Auswahlblatt unten', Math.round(menu.y + menu.height) >= vh - 2, true);
  const itemH = await page.$$eval('#menu button', (bs) => Math.min(...bs.map(b => b.getBoundingClientRect().height)));
  check('Menüeinträge mindestens 44 px hoch', itemH >= 44, true);
  await closeMenu();

  // Langes Tippen: Klassenmenü; auf einem Objekt: Inspektor
  await longPress('.cbox >> nth=1'); check('langes Tippen auf Klasse öffnet Menü', await page.isVisible('#menu'), true); await closeMenu();
  await longPress('.obj >> nth=0'); check('langes Tippen auf Objekt öffnet Inspektor', ((await page.$$eval('.modal h3', (h) => h.map(x => x.textContent)))[0] || '').includes('konto1 : Konto'), true);
  await page.keyboard.press('Escape'); await wait(100);

  // Ziehen mit dem Finger verschiebt eine Klasse
  const before = await page.locator('.cbox >> nth=0').boundingBox();
  await touch('touchStart', before.x + 40, before.y + 30);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', before.x + 40 + i * 15, before.y + 30 + i * 8); await wait(16); }
  await touch('touchEnd'); await wait(200);
  const after = await page.locator('.cbox >> nth=0').boundingBox();
  check('Ziehen verschiebt die Klasse', Math.round(after.x - before.x) >= 80, true);
  check('nach dem Ziehen kein Menü', await page.isVisible('#menu'), false);

  // Doppeltipp öffnet den Editor
  const c0 = await center('.cbox >> nth=0');
  await page.touchscreen.tap(c0.x, c0.y); await wait(90); await page.touchscreen.tap(c0.x, c0.y); await wait(300);
  check('Doppeltipp öffnet Editor', await page.isVisible('#editorPane'), true);
  check('Sonderzeichen-Leiste', await page.$$eval('#edKeys button', (b) => b.length > 20), true);

  // Sonderzeichen-Leiste fügt ein (mit Klammer-Schließen) und hält den Fokus im Editor
  await page.evaluate(() => { const t = document.getElementById('edText'); t.focus(); const i = t.value.indexOf('{') + 1; t.setSelectionRange(i, i); });
  await page.keyboard.press('Enter');
  await page.tap('#edKeys button[aria-label="Zeichen ("]'); await wait(50);
  await page.tap('#edKeys button[aria-label="Zeichen ;"]'); await wait(50);
  const line = await page.evaluate(() => { const t = document.getElementById('edText'); const s = t.selectionStart; const ls = t.value.lastIndexOf('\n', s - 1) + 1; let le = t.value.indexOf('\n', s); return t.value.slice(ls, le).trim(); });
  check('Leiste: ( schließt die Klammer, ; wird eingefügt', line, '(;)');
  check('Fokus bleibt im Editor', await page.evaluate(() => document.activeElement.id), 'edText');
  // iPad-Anführungszeichen werden zu "
  await page.keyboard.insertText('„Hallo“'); await wait(50);
  const line2 = await page.evaluate(() => { const t = document.getElementById('edText'); const s = t.selectionStart; const ls = t.value.lastIndexOf('\n', s - 1) + 1; return t.value.slice(ls, s).trim(); });
  check('typografische Anführungszeichen umgewandelt', line2, '(;"Hallo"');
  for (let i = 0; i < 6; i++) await page.tap('#edKeys button[aria-label="Rückgängig"]');
  await page.tap('#edBack'); await wait(150);
  check('„← Diagramm“ schließt den Editor', await page.isVisible('#editorPane'), false);

  // Eigene Eingabedialoge statt window.prompt (Direkteingabe mit JOptionPane)
  await page.tap('#tabPad');
  await page.fill('#padInput', 'javax.swing.JOptionPane.showInputDialog("Wie heißt du?")');
  await page.tap('#padForm button[type="submit"]'); await wait(400);
  check('Eingabedialog erscheint', (await page.$$eval('.modal p', (p) => p.map(x => x.textContent)))[0] || '', 'Wie heißt du?');
  await page.fill('.modal input', 'Ada'); await page.tap('.modal footer .btn.primary'); await wait(400);
  check('Ergebnis in der Direkteingabe', (await page.textContent('#padLog')).includes('"Ada"'), true);

  // Grafikfenster: Steuerkreuz schickt Pfeiltasten an das Programm
  await page.fill('#padInput', 'ch.aplu.util.GPanel p = new ch.aplu.util.GPanel();');
  await page.tap('#padForm button[type="submit"]'); await wait(600);
  check('Steuerkreuz-Knopf im Grafikfenster', await page.isVisible('.gfx-win .gfx-padbtn'), true);
  await page.tap('.gfx-win .gfx-padbtn'); await wait(100);
  await page.tap('.gfx-pad .left'); await wait(150);
  await page.fill('#padInput', 'p.getKeyCode()'); await page.tap('#padForm button[type="submit"]'); await wait(500);
  check('Pfeil links kommt an (getKeyCode = 37)', (await page.textContent('#padLog')).includes('37'), true);

  // Umschalten per URL-Parameter und Web-App
  await page.goto(base + 'index.html?bedienung=maus'); await wait(700);
  check('?bedienung=maus', await page.evaluate(() => document.documentElement.dataset.bedienung), 'maus');
  const man = await page.evaluate(async () => (await (await fetch('manifest.webmanifest')).json()).display);
  check('Manifest', man, 'standalone');
  const sw = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 4000))]));
  check('Service Worker aktiv', sw, true);
  check('keine Skriptfehler', errs, []);

  await browser.close(); server.close();
  console.log(fails ? `${fails} von ${count} Prüfungen fehlgeschlagen.` : `Alle ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
