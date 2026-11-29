// Test des Debuggers in der Oberfläche (Roadmap Punkt 3 und 32.4), mit Playwright/Chromium:
//   node tests/debugger-browser.js [--bilder]
// Haltepunkt per Klick auf die Zeilennummer, Anhalten mit Zeilenmarkierung, Debugger-Fenster
// (Aufrufliste, Variablen, Inspizieren), Schritt / Fortsetzen / Beenden, Anhalten einer Endlosschleife,
// Haltepunkte wandern beim Tippen mit und werden gespeichert, große Tippfläche im Touch-Modus.
// Mit --bilder werden Bildschirmfotos in tests/bilder/ abgelegt.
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
const SHOTS = process.argv.includes('--bilder');
const shotDir = path.join(__dirname, 'bilder');

let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const CODE = `public class Rechner {
    private int summe;
    private static int zaehler = 0;
    private int[] werte = { 4, 5 };
    public Rechner() {
        summe = 0;
    }
    public int quadrat(int x) {
        int q = x * x;
        return q;
    }
    public void addiere(int n) {
        for (int i = 1; i <= n; i++) {
            summe = summe + quadrat(i);
        }
        zaehler++;
        System.out.println(summe);
    }
    public static void endlos() {
        int k = 0;
        while (true) {
            k++;
        }
    }
}`;
const PROJECT = { id: 'pdbg', name: 'Debugger-Test', classes: [{ id: 'c1', name: 'Rechner', pkg: '', code: CODE, x: 60, y: 60 }] };

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const shot = async (page, name) => { if (!SHOTS) return; fs.mkdirSync(shotDir, { recursive: true }); await page.screenshot({ path: path.join(shotDir, name) }); };

  // ---------------------------------------------------------------- Maus
  {
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: SHOTS ? 2 : 1 });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    const wait = (ms) => page.waitForTimeout(ms);
    await page.addInitScript((p) => { if (!sessionStorage.getItem('dbg-init')) { sessionStorage.setItem('dbg-init', '1'); localStorage.setItem('javawerkbank.project.v1', JSON.stringify(p)); } }, PROJECT);
    await page.goto(base + 'index.html?bedienung=maus'); await wait(700);
    await page.dblclick('.cbox[data-id="c1"]'); await wait(300);
    check('Editor offen', await page.isVisible('#editorPane'), true);
    // Leerzeile und Klammerzeile: kein Haltepunkt möglich
    await page.click('#edGutter div[data-l="7"]'); await wait(100);
    check('Klammerzeile: kein Haltepunkt', await page.locator('#edGutter div.bp').count(), 0);
    await page.click('#edGutter div[data-l="9"]'); await wait(100);
    check('Haltepunkt gesetzt (rote Markierung)', await page.getAttribute('#edGutter div[data-l="9"]', 'class'), 'bp');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('javawerkbank.project.v1')).classes[0].bp);
    check('Haltepunkt im Projekt gespeichert', saved, [9]);
    // Direkteingabe startet den Aufruf
    await page.click('#tabPad');
    await page.fill('#padInput', 'Rechner r = new Rechner(); r.addiere(3);');
    await page.press('#padInput', 'Enter');
    await page.waitForSelector('#dbgWin:not([hidden])', { timeout: 4000 }); await wait(150);
    check('Debugger-Fenster erscheint', await page.isVisible('#dbgWin'), true);
    check('Status', await page.textContent('#dbgStatus'), 'Angehalten in Rechner.quadrat(…), vor Zeile 9');
    check('Zeile im Editor markiert', await page.evaluate(() => [...document.querySelectorAll('#edLines .l')].findIndex(l => l.classList.contains('dbg')) + 1), 9);
    check('Pfeil an der Zeilennummer', await page.getAttribute('#edGutter div[data-l="9"]', 'class'), 'bp cur');
    check('Aufrufliste', await page.$$eval('#dbgFrames button', (bs) => bs.map(b => b.textContent)), ['Rechner.quadrat(…)Zeile 9', 'Rechner.addiere(…)Zeile 14']);
    const vars = () => page.$$eval('#dbgVars table', (ts) => ts.map(t => [...t.querySelectorAll('tr')].map(r => r.children[1].textContent + '=' + r.children[2].textContent)));
    check('Variablen (statisch, Attribute, lokal)', await vars(), [['zaehler=0'], ['summe=0', 'werte=→ int[] [2]'], ['x=1']]);
    check('Laufanzeige: Angehalten', await page.textContent('#runText'), 'Angehalten');
    await shot(page, 'debugger-haltepunkt.png');
    // Inspizieren aus dem Debugger
    await page.click('#dbgVars .refbtn >> text=int[]'); await wait(200);
    check('Inspektor zeigt das Array', await page.$$eval('.modal table.insp tr td.v', (t) => t.map(x => x.textContent)), ['4', '5']);
    await page.keyboard.press('Escape'); await wait(150);
    // Rahmen in der Aufrufliste wählen
    await page.click('#dbgFrames li:nth-child(2) button'); await wait(150);
    check('Rahmen addiere: lokale Variablen', (await vars())[2], ['n=3', 'i=1']);
    check('Rahmen addiere: Zeile 14 markiert', await page.evaluate(() => [...document.querySelectorAll('#edLines .l')].findIndex(l => l.classList.contains('dbg')) + 1), 14);
    // Schritt
    await page.click('#dbgStep'); await wait(300);
    check('Schritt → Zeile 10', await page.textContent('#dbgStatus'), 'Angehalten in Rechner.quadrat(…), vor Zeile 10');
    check('q ist jetzt da', (await vars())[2], ['x=1', 'q=1']);
    // Fortsetzen (F9)
    await page.keyboard.press('F9'); await wait(300);
    check('Fortsetzen → wieder Zeile 9 mit x = 2', (await vars())[2], ['x=2']);
    // Haltepunkt entfernen und fortsetzen: Programm läuft zu Ende
    await page.click('#edGutter div[data-l="9"]'); await wait(100);
    await page.click('#dbgCont'); await wait(500);
    check('Programm zu Ende', await page.textContent('#dbgStatus'), 'Kein Programm läuft. Setze einen Haltepunkt mit einem Klick auf eine Zeilennummer im Editor und starte dann eine Methode.');
    check('Markierung weg', await page.locator('#edLines .l.dbg').count(), 0);
    check('Ausgabe', ((await page.textContent('#console')) + (await page.textContent('#padLog'))).includes('14'), true);
    // Endlosschleife anhalten
    await page.fill('#padInput', 'Rechner.endlos()'); await page.press('#padInput', 'Enter');
    await wait(400);
    check('Anhalten-Knopf aktiv', await page.isEnabled('#dbgHalt'), true);
    await page.click('#dbgHalt'); await wait(400);
    check('in der Schleife angehalten', /vor Zeile (21|22)$/.test(await page.textContent('#dbgStatus')), true);
    check('Schritt-Knöpfe aktiv', [await page.isEnabled('#dbgStep'), await page.isEnabled('#dbgHalt')], [true, false]);
    await page.click('#dbgStop'); await wait(300);
    check('Beenden', [await page.textContent('#dbgStatus'), await page.isHidden('#runBar')], ['Kein Programm läuft. Setze einen Haltepunkt mit einem Klick auf eine Zeilennummer im Editor und starte dann eine Methode.', true]);
    // Haltepunkt wandert beim Tippen mit
    await page.click('#edGutter div[data-l="14"]'); await wait(100);
    await page.evaluate(() => { const t = document.getElementById('edText'); t.focus(); const i = t.value.indexOf('    public int quadrat'); t.setSelectionRange(i, i); });
    await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await wait(100);
    check('Haltepunkt zwei Zeilen tiefer', await page.$$eval('#edGutter div.bp', (d) => d.map(x => +x.dataset.l)), [16]);
    await page.keyboard.press('Backspace'); await wait(100);
    check('und eine zurück', await page.$$eval('#edGutter div.bp', (d) => d.map(x => +x.dataset.l)), [15]);
    // nach Übersetzen und Neuladen noch da
    await page.keyboard.press('Control+s'); await wait(300);
    await page.reload(); await wait(700);
    await page.dblclick('.cbox[data-id="c1"]'); await wait(300);
    check('Haltepunkt nach dem Neuladen', await page.$$eval('#edGutter div.bp', (d) => d.map(x => +x.dataset.l)), [15]);
    check('keine Skriptfehler', errs, []);
    await ctx.close();
  }

  // ---------------------------------------------------------------- iPad (32.4)
  {
    const device = devices['iPad (gen 7)'] || devices['iPad Pro 11'];
    const ctx = await browser.newContext({ ...device, ...(SHOTS ? {} : {}) });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    const wait = (ms) => page.waitForTimeout(ms);
    await page.addInitScript((p) => { localStorage.setItem('javawerkbank.project.v1', JSON.stringify(p)); }, PROJECT);
    await page.goto(base + 'index.html'); await wait(900);
    check('Touch-Modus', await page.evaluate(() => document.documentElement.dataset.bedienung), 'touch');
    await page.tap('.cbox[data-id="c1"]'); await wait(300);
    await page.tap('.menu button >> text=Bearbeiten'); await wait(400);
    const g = await page.locator('#edGutter').boundingBox();
    check('breite Zeilennummern-Spalte (≥ 60 px)', g.width >= 60, true);
    const row = await page.locator('#edGutter div[data-l="9"]').boundingBox();
    check('Zeilenhöhe ≥ 24 px', row.height >= 24, true);
    await page.tap('#edGutter div[data-l="9"]', { position: { x: 6, y: row.height / 2 } }); await wait(150);
    check('Tipp ganz links setzt den Haltepunkt', await page.getAttribute('#edGutter div[data-l="9"]', 'class'), 'bp');
    check('Bildschirmtastatur bleibt zu (Fokus nicht im Editor)', await page.evaluate(() => document.activeElement.id), '');
    await page.tap('#edBack'); await wait(200);
    await page.tap('#tabPad');
    await page.fill('#padInput', 'new Rechner().quadrat(7)'); await page.tap('#padForm button[type="submit"]');
    await page.waitForSelector('#dbgWin:not([hidden])', { timeout: 4000 }); await wait(200);
    const b = await page.locator('#dbgStep').boundingBox();
    check('große Debugger-Knöpfe (≥ 44 px)', b.height >= 44, true);
    check('lokale Variable', await page.$$eval('#dbgVars table', (ts) => [...ts[2].querySelectorAll('tr')].map(r => r.children[1].textContent + '=' + r.children[2].textContent)), ['x=7']);
    await shot(page, 'debugger-ipad.png');
    await page.tap('#dbgCont'); await wait(400);
    check('Ergebnis 49', (await page.textContent('#padLog')).includes('49'), true);
    check('keine Skriptfehler (iPad)', errs, []);
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(fails ? `${fails} von ${count} Prüfungen fehlgeschlagen.` : `Alle ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
