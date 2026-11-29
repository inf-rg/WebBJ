// Test des Debuggers im Interpreter (Roadmap Punkt 3), ohne Browser:
//   node tests/debugger.js
// Haltepunkte, Schritt / Schritt hinein / Fortsetzen / Beenden, Aufrufliste, Variablen.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const ctx = { console, setTimeout, clearTimeout, setImmediate, performance, Date, Promise, MessageChannel, queueMicrotask, Math };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['interp.js', 'aplu.js', 'swing.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const R = ctx.JavaRT;

let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const CODE = `public class Rechner {
    private int summe;
    private static int zaehler = 0;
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
    public static void main(String[] args) {
        Rechner r = new Rechner();
        r.addiere(3);
        String s = "fertig";
        System.out.println(s);
    }
}`;
const out = [];
let onPause = null;
const rt = new R.Runtime({ out: (s) => out.push(s), onDebugPause: (st) => onPause && onPause(st) });
const res = rt.compile([{ id: 'f1', code: CODE, pkg: '' }]);
check('übersetzt', res.ok, true);
const main = rt.cls('Rechner').methodList.find(m => m.name === 'main');
const start = () => rt.runAsync(() => rt.callMethodG(null, main, [new R.JArray(R.T('String'), [])]));
const nextPause = () => new Promise((res) => { onPause = (st) => { onPause = null; res(st); }; });
const vars = (st, i = 0) => { const v = rt.debugVars(st.frames[i].index); return Object.fromEntries(v.locals.map(l => [l.name, rt.isRef(l.value) ? '<' + rt.typeNameOf(l.value) + '>' : rt.displayValue(l.value)])); };
const where = (st) => st.frames.map(f => `${f.cls}.${f.method}:${f.line}`).join(' < ');

(async () => {
  check('Zeilen mit Anweisungen', [...rt.statementLines('f1')].sort((a, b) => a - b), [5, 8, 9, 12, 13, 15, 16, 19, 20, 21, 22]);
  // 1. Haltepunkt in quadrat (Zeile 8): hält dreimal an, Aufrufliste und Variablen stimmen
  rt.setBreakpoints('f1', new Set([8]));
  let p = nextPause(); let run = start();
  let st = await p;
  check('Halt an Zeile 8', [st.line, st.fileId], [8, 'f1']);
  check('Aufrufliste', where(st), 'Rechner.quadrat:8 < Rechner.addiere:13 < Rechner.main:20');
  check('Variablen in quadrat', vars(st), { x: '1' });
  check('Variablen in addiere (Rahmen 2)', vars(st, 1), { n: '3', i: '1' });
  const dv = rt.debugVars(st.frames[0].index);
  check('Attribute von this', dv.selfRows.map(r => r.name + '=' + rt.displayValue(r.value)), ['summe=0']);
  check('statische Variablen', dv.statics.map(r => r.name + '=' + rt.displayValue(r.value)), ['zaehler=0']);
  check('Ereignisse während der Pause fallen weg', (rt.fireGen(() => { throw new Error('darf nicht laufen'); }, 'x'), true), true);
  // 2. Schritt (über): nächste Zeile 9 in derselben Methode
  p = nextPause(); rt.debugContinue('over'); st = await p;
  check('Schritt → Zeile 9', st.line, 9);
  check('q ist jetzt bekannt', vars(st), { x: '1', q: '1' });
  // 3. Fortsetzen: wieder Haltepunkt, jetzt mit x = 2
  p = nextPause(); rt.debugContinue('run'); st = await p;
  check('Fortsetzen → wieder Zeile 8 mit x=2', [st.line, vars(st).x], [8, '2']);
  // 4. Haltepunkt entfernen, Schritt aus der Methode heraus: zurück in addiere
  rt.setBreakpoints('f1', new Set());
  p = nextPause(); rt.debugContinue('over'); st = await p;   // Zeile 9
  p = nextPause(); rt.debugContinue('over'); st = await p;   // zurück in addiere: Schleifenkopf
  check('nach return zurück in addiere', [st.line, st.frames.length], [12, 2]);
  check('summe nach zwei Runden', rt.debugVars(st.frames[0].index).selfRows.map(r => rt.displayValue(r.value)), ['5']);
  // 5. Schritt über einen Aufruf hinweg (Zeile 13 ruft quadrat auf, hält nicht darin an)
  p = nextPause(); rt.debugContinue('over'); st = await p;
  check('Schritt → Zeile 13', st.line, 13);
  p = nextPause(); rt.debugContinue('over'); st = await p;
  check('Schritt über quadrat hinweg → Schleifenkopf 12', [st.line, st.frames.length], [12, 2]);
  // 6. Schritt hinein geht in quadrat
  p = nextPause(); rt.debugContinue('over'); st = await p;    // Zeile 12 → Schleife endet? i=4 > 3 → Zeile 15
  check('Schleife fertig → Zeile 15', st.line, 15);
  p = nextPause(); rt.debugContinue('over'); st = await p;
  check('Zeile 16', st.line, 16);
  p = nextPause(); rt.debugContinue('over'); st = await p;
  check('zurück in main → Zeile 21', [st.line, where(st)], [21, 'Rechner.main:21']);
  check('Variablen in main', vars(st), { args: '<String[]>', r: '<Rechner>' });
  rt.debugContinue('run');
  const r = await run;
  check('Programm läuft zu Ende', [r.ok, out.join('')], [true, '14\nfertig\n']);

  // 7. Schritt hinein vom Haltepunkt in main
  out.length = 0;
  rt.setBreakpoints('f1', new Set([20]));
  p = nextPause(); run = start(); st = await p;
  check('Halt an Zeile 20', st.line, 20);
  p = nextPause(); rt.debugContinue('into'); st = await p;
  check('Schritt hinein → addiere Zeile 12', [st.line, st.frames.length], [12, 2]);
  p = nextPause(); rt.debugContinue('into'); st = await p;
  p = nextPause(); rt.debugContinue('into'); st = await p;
  check('Schritt hinein → quadrat Zeile 8', [st.line, where(st)], [8, 'Rechner.quadrat:8 < Rechner.addiere:13 < Rechner.main:20']);
  // 8. Beenden
  rt.stop();
  const r2 = await run;
  check('Beenden', [r2.ok, r2.stopped, rt.paused, rt.dbgOn], [false, true, null, true]);
  rt.clearBreakpoints();
  check('ohne Haltepunkte wieder schnell', rt.dbgOn, false);

  // 9. Anhalten in einer Endlosschleife
  const LOOP = `public class Schleife {
    public static void main(String[] args) {
        int k = 0;
        while (true) {
            k++;
        }
    }
}`;
  rt.compile([{ id: 'f2', code: LOOP, pkg: '' }]);
  const lm = rt.cls('Schleife').methodList.find(m => m.name === 'main');
  run = rt.runAsync(() => rt.callMethodG(null, lm, [null]));
  await new Promise(r => setTimeout(r, 60));
  p = nextPause(); check('Anhalten möglich', rt.debugHalt(), true); st = await p;
  const k1 = +vars(st).k;
  check('angehalten in der Schleife', [st.fileId, [4, 5].includes(st.line), k1 > 0], ['f2', true, true]);
  p = nextPause(); rt.debugContinue('over'); st = await p;
  p = nextPause(); rt.debugContinue('over'); st = await p;
  check('Schritt in der Schleife zählt weiter', +vars(st).k, k1 + 1);
  rt.stop(); await run;

  console.log(`\n${count - fails} von ${count} Prüfungen bestanden`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
