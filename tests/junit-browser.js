// Browsertest für Unit-Tests wie in BlueJ (Roadmap Punkt 7) und die neue Klassenvorlage (Punkt 45):
//   node tests/junit-browser.js
// Braucht Playwright mit Chromium.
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

const KONTO = `public class Konto {
    private int stand;
    private String inhaber;
    public Konto(String inhaber) { this.inhaber = inhaber; }
    public void einzahlen(int betrag) { stand += betrag; }
    public void abheben(int betrag) { stand -= betrag + 1; }
    public int getStand() { return stand; }
}`;
const LIB = { current: 'pK', projects: { pK: { id: 'pK', name: 'Bank', savedAt: 2, classes: [{ id: 'k1', name: 'Konto', pkg: '', code: KONTO, x: 60, y: 60 }], pkgs: {}, files: [], notes: [], readme: '' } } };
const NEU = `/**
 * Beschreibe hier die Klasse Neu.
 *
 * @author (dein Name)
 */
public class Neu {
    // Attribute
    
    /**
     * Konstruktor für Objekte der Klasse Neu.
     */
    public Neu() {
       
    }
}
`;

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  for (const mode of ['maus', 'touch']) {
    const ctx = await browser.newContext(mode === 'touch' ? { ...devices['iPad (gen 7)'] } : { viewport: { width: 1360, height: 860 } });
    await ctx.addInitScript((lib) => { if (!localStorage.getItem('j-init')) { localStorage.setItem('j-init', '1'); localStorage.setItem('javawerkbank.library.v1', JSON.stringify(lib)); } }, LIB);
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    const wait = (ms) => page.waitForTimeout(ms);
    const T = mode + ': ';
    const ctxMenu = async (sel) => { if (mode === 'touch') { const b = await page.locator(sel).boundingBox(); await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: x, clientY: y })); }, [b.x + b.width / 2, b.y + b.height / 2]); } else await page.click(sel, { button: 'right' }); await wait(200); };
    const pick = async (label) => { await page.locator('#menu button', { hasText: label }).first().click(); await wait(300); };
    const modalBtn = async (label) => { await page.locator('.modal footer button', { hasText: label }).last().click(); await wait(300); };
    const cls = (n) => page.evaluate((n) => { const l = JSON.parse(localStorage.getItem('javawerkbank.library.v1')); const p = l.projects[l.current]; return p.classes.find(c => c.name === n) || null; }, n);
    const code = async (n) => { const c = await cls(n); return c && c.code; };
    const bench = () => page.evaluate(() => [...document.querySelectorAll('#bench .obj')].map(b => b.dataset.name));
    const closeEditor = async () => { if (await page.isVisible('#edClose')) await page.click('#edClose'); else if (await page.isVisible('#edBack')) await page.click('#edBack'); await wait(200); };
    await page.goto(base + 'index.html?bedienung=' + mode); await wait(900);

    if (mode === 'maus') {
      // ---- 45 Vorlage
      await page.click('#btnNewClass'); await wait(200);
      await page.fill('#ncName', 'Neu'); await modalBtn('Anlegen');
      check(T + '45: neue Klasse genau mit der schlanken Vorlage', await code('Neu'), NEU);
      const nid = (await cls('Neu')).id;
      await ctxMenu(`.cbox[data-id="${nid}"]`); await pick('Entfernen'); await modalBtn('Entfernen');
      check(T + 'Neu wieder entfernt', await cls('Neu'), null);
    }
    check(T + 'ohne Testklasse kein ▶ Tests', await page.isHidden('#btnTests'), true);

    // ---- 7.3 Testklasse erzeugen
    await ctxMenu('.cbox[data-id="k1"]');
    await pick('Testklasse erzeugen');
    const tid = (await cls('KontoTest') || {}).id;
    check(T + 'KontoTest angelegt', !!tid, true);
    check(T + 'grün mit «unit test»', await page.evaluate((id) => { const el = document.querySelector(`.cbox[data-id="${id}"]`); return [el.classList.contains('test'), el.querySelector('.chead').textContent]; }, tid), [true, '«unit test»']);
    check(T + 'Vorlage mit @BeforeEach', /@BeforeEach\n    public void setUp\(\)/.test(await code('KontoTest')), true);
    check(T + '▶ Tests sichtbar', await page.isVisible('#btnTests'), true);
    await page.click('#btnCompile'); await wait(300);

    // ---- 7.5 Testmethode aufzeichnen
    await ctxMenu(`.cbox[data-id="${tid}"]`);
    await pick('Testmethode aufzeichnen');
    await page.fill('#trName', 'testEinzahlen'); await modalBtn('Aufzeichnen'); await wait(300);
    check(T + 'Aufzeichnungsleiste', (await page.textContent('#testRecBar')).includes('testEinzahlen'), true);
    await ctxMenu('.cbox[data-id="k1"]');
    await pick('Konto(String');
    await page.fill('#dlgP0', '"Ada"'); await modalBtn('OK'); await wait(300);
    check(T + 'konto1 auf der Objektleiste', await bench(), ['konto1']);
    await page.click('.obj[data-name="konto1"]'); await wait(200);
    await pick('einzahlen'); await page.fill('#dlgP0', '50'); await modalBtn('OK'); await wait(300);
    await page.click('.obj[data-name="konto1"]'); await wait(200);
    await pick('getStand'); await wait(300);
    check(T + 'Rückgabe-Dialog mit Zusicherung', [await page.inputValue('#taKind'), await page.inputValue('#taVal')], ['assertEquals', '50']);
    await modalBtn('Schließen');
    check(T + '3 Zeilen aufgezeichnet', (await page.textContent('#testRecBar')).includes('3 Zeilen'), true);
    await page.locator('#testRecBar button', { hasText: 'Fertig' }).click(); await wait(500);
    const kt = await code('KontoTest');
    check(T + 'Testmethode im Quelltext', kt.includes(`    @Test
    public void testEinzahlen() {
        Konto konto1 = new Konto("Ada");
        konto1.einzahlen(50);
        assertEquals(50, konto1.getStand());
    }
}`), true);
    check(T + 'übersetzt nach dem Aufzeichnen', await page.evaluate((id) => document.querySelector(`.cbox[data-id="${id}"]`).classList.contains('dirty'), tid), false);
    check(T + 'Leiste weg', await page.$('#testRecBar'), null);

    // ---- 7.2 Tests ausführen
    await page.click('#btnTests'); await wait(600);
    check(T + 'alle grün', (await page.textContent('.testres .tbar')).startsWith('1 von 1 Test bestanden'), true);
    check(T + 'grüne Leiste', await page.evaluate(() => document.querySelector('.testres .tbar').classList.contains('good')), true);
    await modalBtn('Schließen');
    // fehlschlagender Test dazu
    await page.dblclick(`.cbox[data-id="${tid}"]`).catch(() => {}); await wait(300);
    if (!(await page.isVisible('#edText'))) { await ctxMenu(`.cbox[data-id="${tid}"]`); await pick('Bearbeiten'); }
    await page.evaluate(() => { const t = document.getElementById('edText'); t.value = t.value.replace(/\n}\s*$/, '\n\n    @Test\n    public void testAbheben() {\n        Konto k = new Konto("Bo");\n        k.einzahlen(100);\n        k.abheben(30);\n        assertEquals(70, k.getStand());\n    }\n}\n'); t.dispatchEvent(new Event('input')); });
    await wait(200); await closeEditor();
    await page.click('#btnTests'); await wait(600);
    check(T + 'rot: 1 von 2', (await page.textContent('.testres .tbar')).startsWith('1 von 2 Tests bestanden'), true);
    check(T + 'Fehlschlag ausgewählt mit Meldung', (await page.textContent('.testres .tdet')).includes('erwartet: <70>, erhalten: <69>'), true);
    await page.locator('.testres .tdet button', { hasText: 'Zeile' }).click(); await wait(400);
    check(T + 'Editor springt zur Zeile', await page.evaluate(() => { const t = document.getElementById('edText'); const n = t.value.slice(0, t.selectionStart).split('\n').length; return [document.getElementById('edTitle').textContent.startsWith('KontoTest'), t.value.split('\n')[n - 1].trim()]; }), [true, 'assertEquals(70, k.getStand());']);
    await closeEditor();
    // einzelner Test über das Klassenmenü
    await ctxMenu(`.cbox[data-id="${tid}"]`);
    await pick('▶ testEinzahlen'); await wait(500);
    check(T + 'einzelner Test', (await page.textContent('.testres .tbar')).startsWith('1 von 1 Test bestanden'), true);
    await modalBtn('Schließen');

    // ---- 7.4 Objektleiste → Testfixture und zurück
    await ctxMenu('.cbox[data-id="k1"]'); await pick('Konto(String');
    await page.fill('#dlgObjName', 'giro'); await page.fill('#dlgP0', '"Bo"'); await modalBtn('OK'); await wait(300);
    await page.click('.obj[data-name="giro"]'); await wait(200); await pick('einzahlen'); await page.fill('#dlgP0', '10'); await modalBtn('OK'); await wait(300);
    await ctxMenu(`.cbox[data-id="${tid}"]`); await pick('Objektleiste → Testfixture'); await wait(300);
    const kt2 = await code('KontoTest');
    check(T + 'Attribut ergänzt', kt2.includes('public class KontoTest {\n    private Konto giro;\n'), true);
    check(T + 'setUp ergänzt', kt2.includes('    public void setUp() {\n        giro = new Konto("Bo");\n        giro.einzahlen(10);\n    }'), true);
    check(T + 'Objektleiste geleert', await bench(), []);
    await page.click('#btnCompile'); await wait(300);
    await ctxMenu(`.cbox[data-id="${tid}"]`); await pick('Testfixture → Objektleiste'); await wait(400);
    check(T + 'Testfixture auf der Objektleiste', await bench(), ['giro']);
    await page.click('.obj[data-name="giro"]'); await wait(200); await pick('getStand'); await wait(300);
    check(T + 'Stand der Fixture 10', (await page.textContent('.modal .result')).includes('10'), true);
    check(T + 'ohne Aufzeichnung keine Zusicherung', await page.$('#taKind'), null);
    await modalBtn('Schließen');

    // ---- ZIP für BlueJ
    const [dl] = await Promise.all([page.waitForEvent('download'), (async () => { await page.click('#btnProject'); await wait(150); await pick('Als ZIP herunterladen'); })()]);
    const buf = fs.readFileSync(await dl.path()).toString('base64');
    const pb = await page.evaluate(async (b) => { const j = await JSZip.loadAsync(b, { base64: true }); const f = Object.keys(j.files).find(n => n.endsWith('package.bluej')); return j.file(f).async('string'); }, buf);
    check(T + 'package.bluej: UnitTestTargetJunit5 mit association', /target\d\.type=UnitTestTargetJunit5/.test(pb) && /target\d\.association=Konto/.test(pb), true);
    check(T + 'keine Seitenfehler', errs, []);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
