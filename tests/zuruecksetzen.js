// Test für „Zurücksetzen“ (Roadmap Punkt 2.3) im Interpreter, ohne Browser:
//   node tests/zuruecksetzen.js
// Statische Variablen, static-Blöcke und enum-Konstanten starten nach rt.resetVM() neu;
// ein laufendes Programm wird beendet.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, setImmediate, performance, Date, Promise, MessageChannel, queueMicrotask, Math };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['interp.js', 'aplu.js', 'swing.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const R = ctx.JavaRT;

let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const CODE = `public class Zaehler {
    private static int anzahl = 0;
    private static String log;
    static { log = "init"; }
    public Zaehler() { anzahl++; log = log + "+"; }
    public static int getAnzahl() { return anzahl; }
    public static String getLog() { return log; }
    public static void endlos() { while (true) { anzahl++; } }
}`;
const ENUM = `public enum Farbe { ROT, GRUEN; }`;
const out = [];
const rt = new R.Runtime({ out: (s) => out.push(s) });
const res = rt.compile([{ id: 'f1', code: CODE, pkg: '' }, { id: 'f2', code: ENUM, pkg: '' }]);
check('übersetzt', res.ok, true);
const Z = rt.cls('Zaehler');
(async () => {
  const ev = (src) => { const r = rt.evalSnippet(src, new R.Env(null)); return r.ok ? rt.displayValue(r.value) : 'FEHLER ' + r.message; };
  ev('new Zaehler()'); ev('new Zaehler()'); ev('new Zaehler()');
  check('vor dem Zurücksetzen: anzahl', ev('Zaehler.getAnzahl()'), '3');
  check('vor dem Zurücksetzen: log', ev('Zaehler.getLog()'), '"init+++"');
  const rot1 = rt.evalSnippet('Farbe.ROT', new R.Env(null)).value;
  rt.resetVM();
  check('nach dem Zurücksetzen: anzahl wieder 0', ev('Zaehler.getAnzahl()'), '0');
  check('static-Block läuft erneut', ev('Zaehler.getLog()'), '"init"');
  ev('new Zaehler()');
  check('danach zählt es neu', ev('Zaehler.getAnzahl()'), '1');
  const rot2 = rt.evalSnippet('Farbe.ROT', new R.Env(null)).value;
  check('enum-Konstanten neu angelegt', rot1 !== rot2, true);
  check('enum values() ohne Doppelte', ev('Farbe.values().length'), '2');
  check('enum ordinal', ev('Farbe.GRUEN.ordinal()'), '1');
  // Laufendes Programm wird beendet
  const m = Z.methodList.find(x => x.name === 'endlos');
  const p = rt.runAsync(() => rt.callMethodG(null, m, []));
  await new Promise((r) => setTimeout(r, 50));
  check('Endlosschleife läuft', !!rt.running, true);
  rt.resetVM();
  const r = await p;
  check('Programm beendet', [!!rt.running, !!r.stopped], [false, true]);
  check('Klassenvariable nach Abbruch neu', ev('Zaehler.getAnzahl()'), '0');
  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})();
