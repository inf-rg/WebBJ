// Browsertest für den Abgabenvergleich in der Lehrerversion (Roadmap Punkt 42):
//   LEHRER_HTML=<Pfad zur Lehrerversion> node tests/vergleich-browser.js
// Die Lehrerversion liegt nicht im Repository; ohne LEHRER_HTML wird der Test übersprungen.
const fs = require('fs'), path = require('path'), os = require('os');
let pw; try { pw = require('playwright'); } catch (e) { console.log('Playwright ist nicht installiert – Test übersprungen.'); process.exit(0); }
const LEHRER = process.env.LEHRER_HTML;
if (!LEHRER || !fs.existsSync(LEHRER)) { console.log('LEHRER_HTML fehlt – Test übersprungen.'); process.exit(0); }
const JSZip = require(path.join(__dirname, '..', 'lib', 'jszip.min.js'));
let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const ORIGINAL = `public class Spiel {
    private int punkte;
    private int[] wuerfe = new int[10];
    public Spiel() { }
    public int summe() {
        int s = 0;
        for (int i = 0; i < wuerfe.length; i++) {
            if (wuerfe[i] == 6) { s = s + 12; } else { s = s + wuerfe[i]; }
        }
        punkte = s;
        return s;
    }
    public boolean gewonnen(int grenze) {
        while (grenze > 100) { grenze = grenze - 10; }
        return summe() >= grenze && wuerfe[0] != 1;
    }
}`;
const KOPIE = ORIGINAL.replace(/wuerfe/g, 'w').replace(/summe/g, 'berechne').replace(/grenze/g, 'g').replace(/    /g, '  ');
const EIGEN = `public class Spiel {
    private int punkte;
    private String name;
    public Spiel(String n) { name = n; }
    public void bonus(int b) { if (b > 0 && b < 50) punkte = punkte * 2 + b; else System.out.println("ungültig: " + b); }
    public String toString() { return name + ": " + punkte + " Punkte"; }
}`;
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vergleich-'));
  const zips = [];
  for (const [name, code] of [['anna', ORIGINAL], ['ben', KOPIE], ['cem', EIGEN]]) {
    const z = new JSZip(); z.file(`${name}/Spiel.java`, code); z.file(`${name}/package.bluej`, '#BlueJ package file\n');
    const p = path.join(tmp, name + '.zip'); fs.writeFileSync(p, await z.generateAsync({ type: 'nodebuffer' })); zips.push(p);
  }
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + path.resolve(LEHRER)); await page.waitForTimeout(300);
  check('Abschnitt ohne Abgaben verborgen', await page.isHidden('#secCmp'), true);
  await page.setInputFiles('#zipFiles', zips); await page.waitForTimeout(800);
  check('Abschnitt sichtbar', await page.isVisible('#secCmp'), true);
  const rows = await page.$$eval('#cmpTbl tbody tr', (trs) => trs.map((t) => [...t.children].map((c) => c.textContent.trim())));
  check('ein Paar über 25 %: anna/ben', rows.length === 1 && /anna/.test(rows[0][0] + rows[0][1]) && /ben/.test(rows[0][0] + rows[0][1]), true);
  check('hoher Wert', parseInt(rows[0][2], 10) >= 80, true);
  const sim = await page.$$eval('#tbl tbody tr', (trs) => trs.map((t) => [t.children[0].textContent, t.lastElementChild.textContent]));
  check('Spalte „Ähnlichkeit mit anderen“', sim.filter(([n]) => /anna|ben/.test(n)).every(([, v]) => /^\d+ %mit /.test(v)), true);
  await page.click('#cmpTbl tbody tr'); await page.waitForTimeout(200);
  check('Seitenansicht mit markierten Zeilen', await page.evaluate(() => [document.querySelectorAll('#cmpView .code[data-side="a"] div[class^="h"]').length > 5, document.querySelectorAll('#cmpView .code[data-side="b"] div[class^="h"]').length > 5]), [true, true]);
  await page.click('#cmpView [data-b="0"]'); await page.waitForTimeout(100);
  check('Klick auf Abschnitt hebt Zeile hervor', await page.evaluate(() => document.querySelectorAll('#cmpView .flash').length), 2);
  await page.selectOption('#cmpMin', '0'); await page.waitForTimeout(100);
  check('Grenze „allen“ zeigt mindestens so viele Paare', (await page.$$('#cmpTbl tbody tr')).length >= 1, true);
  if (process.env.SHOTS) { await page.selectOption('#cmpMin', '25'); await page.click('#cmpTbl tbody tr'); await page.waitForTimeout(100); await page.locator('#secCmp').screenshot({ path: process.env.SHOTS + '/vergleich.png' }); }
  // Sammelimport (44.3): Sammel-ZIP mit ZIPs, Sammel-ZIP mit Projektordnern, gewählter Ordner
  const rowsAfter = async (fn) => { await page.reload(); await page.waitForTimeout(300); await fn(); await page.waitForTimeout(900); return page.$$eval('#tbl tbody tr', (trs) => trs.map((t) => t.children[0].querySelector('b').textContent)); };
  const sz = new JSZip(); for (const p of zips) sz.file('Abgabe ' + path.basename(p, '.zip') + '_1234_assignsubmission_file_/' + path.basename(p), fs.readFileSync(p));
  const szPath = path.join(tmp, 'alle-abgaben.zip'); fs.writeFileSync(szPath, await sz.generateAsync({ type: 'nodebuffer' }));
  check('Sammel-ZIP mit ZIPs: drei Abgaben', (await rowsAfter(() => page.setInputFiles('#zipFiles', szPath))).sort(), ['anna', 'ben', 'cem']);
  check('Sammel-ZIP: Vergleich läuft mit', (await page.$$('#cmpTbl tbody tr')).length, 1);
  const pz = new JSZip(); const dir = path.join(tmp, 'ordner');
  for (const [name, code] of [['anna', ORIGINAL], ['ben', KOPIE], ['cem', EIGEN]]) {
    pz.file(`kurs/${name}/Spiel.java`, code); pz.file(`kurs/${name}/package.bluej`, '#BlueJ package file\n');
    fs.mkdirSync(path.join(dir, name), { recursive: true }); fs.writeFileSync(path.join(dir, name, 'Spiel.java'), code); fs.writeFileSync(path.join(dir, name, 'package.bluej'), '#BlueJ package file\n');
  }
  const pzPath = path.join(tmp, 'kurs.zip'); fs.writeFileSync(pzPath, await pz.generateAsync({ type: 'nodebuffer' }));
  check('Sammel-ZIP mit Projektordnern: drei Abgaben', (await rowsAfter(() => page.setInputFiles('#zipFiles', pzPath))).sort(), ['anna', 'ben', 'cem']);
  check('Ordner mit Projektordnern: drei Abgaben', (await rowsAfter(() => page.setInputFiles('#dirFiles', dir))).sort(), ['anna', 'ben', 'cem']);
  check('Ordner: Vergleich findet anna/ben', (await page.$$('#cmpTbl tbody tr')).length, 1);
  check('keine Seitenfehler', errs, []);
  await browser.close();
  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
