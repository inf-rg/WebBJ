// Test für Unit-Tests wie in BlueJ (Roadmap Punkt 7) im Interpreter, ohne Browser:
//   node tests/junit.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const ctx = { console, setTimeout, clearTimeout, setInterval, clearInterval, setImmediate, performance, Date, Promise, MessageChannel, queueMicrotask, Math };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['interp.js', 'aplu.js', 'swing.js', 'junit.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const R = ctx.JavaRT;

let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const KONTO = `public class Konto {
    private int stand;
    private String inhaber;
    public Konto(String inhaber) { this.inhaber = inhaber; }
    public void einzahlen(int b) { if (b <= 0) throw new IllegalArgumentException("Betrag muss positiv sein"); stand += b; }
    public void abheben(int b) { stand -= b + 1; }   // Fehler: eins zu viel
    public int getStand() { return stand; }
    public String getInhaber() { return inhaber; }
    public double zinsen() { return stand * 0.015; }
    public int[] verlauf() { return new int[] { 1, 2, stand }; }
}`;
const TEST5 = `import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

public class KontoTest {
    private Konto konto1;
    private static int laeufe = 0;

    public KontoTest() { }

    @BeforeEach
    public void setUp() {
        konto1 = new Konto("Ada");
        konto1.einzahlen(100);
        laeufe++;
    }

    @AfterEach
    public void tearDown() { konto1 = null; }

    @Test
    public void testEinzahlen() {
        konto1.einzahlen(50);
        assertEquals(150, konto1.getStand());
    }

    @Test
    @DisplayName("Abheben verringert den Stand")
    public void testAbheben() {
        konto1.abheben(30);
        assertEquals(70, konto1.getStand(), "Stand nach dem Abheben");
    }

    @Test
    public void testFehler() {
        Konto k = null;
        k.getStand();
    }

    @Test
    public void testAusnahme() {
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class, () -> konto1.einzahlen(-5));
        assertEquals("Betrag muss positiv sein", e.getMessage());
        assertThrows(ArithmeticException.class, () -> konto1.einzahlen(5));
    }

    @Test
    public void testVieles() {
        assertTrue(konto1.getStand() > 0);
        assertFalse(konto1.getStand() < 0);
        assertNotNull(konto1);
        assertNull(null);
        assertEquals("Ada", konto1.getInhaber());
        assertEquals(1.5, konto1.zinsen(), 0.001);
        assertEquals(100L, konto1.getStand());
        assertNotEquals(5, konto1.getStand());
        assertSame(konto1, konto1);
        assertArrayEquals(new int[] { 1, 2, 100 }, konto1.verlauf());
        assertEquals('a', 'a');
    }

    @Test
    public void testArray() {
        assertArrayEquals(new int[] { 1, 2, 99 }, konto1.verlauf());
    }

    public void keinTest() { }
}`;
const TEST4 = `import org.junit.*;
import static org.junit.Assert.*;

public class Konto4Test {
    private Konto k;
    @Before public void setUp() { k = new Konto("Bo"); }
    @Test public void leer() { assertEquals("Stand am Anfang", 0, k.getStand()); }
    @Test public void falsch() { assertTrue("soll positiv sein", k.getStand() > 0); }
    @Ignore @Test public void spaeter() { fail("nie"); }
    @Test public void zinsen() { assertEquals(0.0, k.zinsen(), 0.0001); }
}`;

const out = [];
const rt = new R.Runtime({ out: (s) => out.push(s) });
const res = rt.compile([{ id: 'k', code: KONTO, pkg: '' }, { id: 't', code: TEST5, pkg: '' }, { id: 't4', code: TEST4, pkg: '' }]);
check('übersetzt', res.ok ? true : res.errors, true);
check('quickInfo erkennt Testklasse', R.quickInfo(TEST5).test, true);
check('quickInfo: Testmethoden', R.quickInfo(TEST5).tests, ['testEinzahlen', 'testAbheben', 'testFehler', 'testAusnahme', 'testVieles', 'testArray']);
check('quickInfo: normale Klasse ist keine Testklasse', R.quickInfo(KONTO).test, false);
check('isTestClass', [rt.isTestClass('KontoTest'), rt.isTestClass('Konto')], [true, false]);
const info = rt.testInfo('KontoTest');
check('testInfo', [info.tests.map(t => t.label), info.before.map(m => m.name), info.after.map(m => m.name)], [['testEinzahlen()', 'Abheben verringert den Stand', 'testFehler()', 'testAusnahme()', 'testVieles()', 'testArray()'], ['setUp'], ['tearDown']]);

(async () => {
  const r = await rt.runAsync(() => rt.runTestsG([{ cls: 'KontoTest' }, { cls: 'Konto4Test' }]));
  check('Lauf ok', r.ok, true);
  const by = Object.fromEntries(r.value.map(x => [x.cls + '.' + x.name, x]));
  const st = (k) => by[k] && by[k].status;
  check('testEinzahlen grün', st('KontoTest.testEinzahlen'), 'ok');
  check('testAbheben Fehlschlag', [st('KontoTest.testAbheben'), by['KontoTest.testAbheben'].message, by['KontoTest.testAbheben'].line], ['fail', 'Stand nach dem Abheben ==> erwartet: <70>, erhalten: <69>', 33]);
  check('testFehler ist Fehler (NullPointerException)', [st('KontoTest.testFehler'), by['KontoTest.testFehler'].exClass, by['KontoTest.testFehler'].line], ['error', 'NullPointerException', 39]);
  check('assertThrows: zweite Zusicherung schlägt fehl', [st('KontoTest.testAusnahme'), by['KontoTest.testAusnahme'].message, by['KontoTest.testAusnahme'].line], ['fail', 'erwartet: ArithmeticException, es wurde aber keine Ausnahme geworfen', 46]);
  check('viele Zusicherungen grün', [st('KontoTest.testVieles'), by['KontoTest.testVieles'].message], ['ok', undefined]);
  check('assertArrayEquals Fehlschlag', [st('KontoTest.testArray'), by['KontoTest.testArray'].message], ['fail', 'Die Arrays unterscheiden sich ab Index 2: erwartet <99>, erhalten <100>']);
  check('JUnit 4: Meldung zuerst', [st('Konto4Test.leer'), st('Konto4Test.falsch'), by['Konto4Test.falsch'].message], ['ok', 'fail', 'soll positiv sein ==> erwartet: <true>, erhalten: <false>']);
  check('JUnit 4: @Ignore', st('Konto4Test.spaeter'), 'skip');
  check('JUnit 4: Toleranz', st('Konto4Test.zinsen'), 'ok');
  check('Aufrufstapel danach leer', [rt.callStack.length, rt.depth], [0, 0]);
  // Einzelner Test
  const r2 = await rt.runAsync(() => rt.runTestsG([{ cls: 'KontoTest', only: ['testEinzahlen'] }]));
  check('einzelner Test', r2.value.map(x => x.name + ':' + x.status), ['testEinzahlen:ok']);
  // Fixture
  const f = await rt.runAsync(() => rt.fixtureG('KontoTest'));
  check('Testfixture → Objektleiste', f.value.map(x => x.name + ':' + x.type + ':' + rt.typeNameOf(x.value)), ['konto1:Konto:Konto']);
  // Übersetzungsfehler
  const bad = (code) => { const r = new R.Runtime({}); const x = r.compile([{ id: 'k', code: KONTO, pkg: '' }, { id: 't', code, pkg: '' }]); return x.ok ? 'ok' : x.errors[0].line + ': ' + x.errors[0].message; };
  check('import static fehlt → Methode unbekannt', /assertEquals/.test(bad(`public class T { public void t() { assertEquals(1, 1); } }`)), true);
  check('.class auf unbekannte Klasse', bad(`import static org.junit.jupiter.api.Assertions.*;\npublic class T { public void t() { assertThrows(Gibtsnicht.class, () -> {}); } }`).startsWith('2: Klasse \'Gibtsnicht\' nicht gefunden'), true);
  check('import static java.lang.Math.*', (() => { const r = new R.Runtime({}); const x = r.compile([{ id: 'm', code: `import static java.lang.Math.*;\npublic class M { public static double f() { return max(2, 3) + sqrt(16) + abs(-1); } }`, pkg: '' }]); if (!x.ok) return x.errors; const v = r.evalSnippet('M.f()', new R.Env(null)); return r.displayValue(v.value); })(), '8.0');
  check('eigene Methode geht vor statischem Import', (() => { const r = new R.Runtime({}); const x = r.compile([{ id: 'm', code: `import static java.lang.Math.*;\npublic class M { static int max(int a, int b) { return 42; } public static int f() { return max(2, 3); } }`, pkg: '' }]); if (!x.ok) return x.errors; return r.displayValue(r.evalSnippet('M.f()', new R.Env(null)).value); })(), '42');
  check('Klasse namens Assert erlaubt', (() => { const r = new R.Runtime({}); const x = r.compile([{ id: 'm', code: `public class Assert { public static int f() { return 1; } }`, pkg: '' }]); return x.ok; })(), true);
  console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
  process.exit(fails ? 1 : 0);
})();
