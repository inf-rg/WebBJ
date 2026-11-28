// Test für Dokumentationsansicht, Codevervollständigung und Diagramm-Hilfen (Node.js, ohne Browser):
//   node tests/editor-diagramm.js
// Prüft die reinen Funktionen aus doctools.js, completion.js und diagtools.js.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const ctx = { console, setTimeout, clearTimeout, setImmediate, performance, Date, Promise, MessageChannel, queueMicrotask, Math };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['interp.js', 'aplu.js', 'swing.js', 'doctools.js', 'completion.js', 'diagtools.js', 'examples.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const R = ctx.JavaRT, Doc = ctx.WBDoc, Cmp = ctx.WBComplete, Dia = ctx.WBDiag;

let fails = 0, count = 0;
function check(name, got, want) {
  count++;
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g !== w) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${w}\n  erhalten: ${g}`); }
}
function group(title, fn) { const before = fails; fn(); console.log(`${title}: ${fails === before ? 'OK' : 'FEHLER'}`); }

// ------------------------------------------------------------ Dokumentationsansicht (Punkt 12)
group('Dokumentation (Javadoc)', () => {
  const code = `package bank;
/**
 * Ein Bankkonto mit {@code kontostand}.
 * Zweiter Satz.
 * @author Anna
 * @version 1.0
 */
public class Konto {
  /** Der Stand. */
  public int stand;
  private int geheim;
  /** Erzeugt ein Konto. @param s Startwert */
  public Konto(int s) { stand = s; }
  /**
   * Zahlt ein. Danach ist der Stand höher.
   * @param betrag der Betrag
   * @return neuer Stand
   * @throws IllegalArgumentException wenn negativ
   */
  public int einzahlen(int betrag) { return stand += betrag; }
  protected void intern() {}
  void paket() {}
  private void privat() {}
  /** Innen. */
  public static class Innen {}
}`;
  const deps = { Parser: R.Parser, typeStr: R.typeStr };
  const r = Doc.build(code, deps);
  check('ok', r.ok, true);
  check('Paket', r.cls.pkg, 'bank');
  check('Autor/Version', [r.cls.doc.author, r.cls.doc.version], [['Anna'], '1.0']);
  check('öffentliche Attribute', r.cls.fields.map(f => f.name), ['stand']);
  check('Konstruktor mit Tag in derselben Zeile', [r.cls.ctors[0].doc.text, r.cls.ctors[0].doc.params], ['Erzeugt ein Konto.', [{ name: 's', text: 'Startwert' }]]);
  check('Methoden public+protected', r.cls.methods.map(m => m.sig), ['einzahlen(int betrag)', 'intern()']);
  const m = r.cls.methods[0];
  check('@param/@return/@throws', [m.doc.params, m.doc.ret, m.doc.throws], [[{ name: 'betrag', text: 'der Betrag' }], 'neuer Stand', [{ name: 'IllegalArgumentException', text: 'wenn negativ' }]]);
  check('erster Satz', Doc.firstSentence(m.doc.text), 'Zahlt ein.');
  check('undokumentiert', r.cls.undocumented, ['intern()']);
  check('verschachtelte Klasse', r.cls.nested.map(n => n.name), ['Innen']);
  const all = Doc.build(code, deps, { all: true });
  check('alle Elemente', all.cls.methods.map(x => x.name), ['einzahlen', 'intern', 'paket', 'privat']);
  const h = Doc.html(r);
  check('HTML: {@code} und Rückgabe', [h.includes('<code>kontostand</code>'), h.includes('Rückgabe:'), h.includes('data-line="20"')], [true, true, true]);
  check('HTML wird escaped', Doc.docHtml('a < b <b>fett</b> <script>'), '<p>a &lt; b <b>fett</b> &lt;script&gt;</p>');
  const bad = Doc.build('public class X { void f( }', deps);
  check('Syntaxfehler', [bad.ok, bad.line > 0], [false, true]);
  // alle Beispielprojekte lassen sich dokumentieren
  let n = 0;
  for (const ex of ctx.WB_EXAMPLES) for (const c of ex.classes) { const d = Doc.build(c.code, deps); if (!d.ok) console.log('  nicht dokumentierbar:', ex.name, c.name, d.error); else { Doc.html(d); n++; } }
  check('Beispiele', n, ctx.WB_EXAMPLES.reduce((s, e) => s + e.classes.length, 0));
});

// ------------------------------------------------------------ Codevervollständigung (Punkt 13)
group('Codevervollständigung', () => {
  const rt = new R.Runtime({ out() {}, gfx: {} });
  const src = {
    Konto: `/** Ein Konto */ public class Konto { private int stand; /** Liefert den Stand. */ public int getStand(){return stand;} public Konto partner(){return this;} public static int zahl(){return 1;} }`,
    Spar: `public class Spar extends Konto { public double zins; }`,
    Farbe: `public enum Farbe { ROT, GRUEN }`,
  };
  const code = `import java.util.*;
public class Bank {
  private ArrayList<Konto> konten = new ArrayList<>();
  private HashMap<String, Spar> map;
  private int geheim;
  public void test(String name, int[] zahlen) {
    Spar s = new Spar();
    var t = new Konto();
    #
  }
}`;
  const parse = (c) => { try { return new R.Parser(c).parseUnit()[0]; } catch (e) { return null; } };
  const C = Cmp.create({ decl: (n) => n === 'Bank' ? parse(code.replace('#', '')) : src[n] ? parse(src[n]) : null, rt, typeStr: R.typeStr, lex: R.lex, current: 'Bank', classNames: () => ['Konto', 'Spar', 'Bank', 'Farbe'] });
  const at = (t) => { const c = code.replace('#', t); return C.suggest(c, c.indexOf(t) + t.length); };
  const names = (r) => r.items.map(i => i.name);
  check('Unterklasse: eigene + geerbte', names(at('s.')).slice(0, 3), ['zins', 'equals', 'getClass']);
  check('private Attribute fremder Klassen fehlen', names(at('s.')).includes('stand'), false);
  check('Präfix', at('s.get').items.map(i => i.label), ['getClass()', 'getStand()']);
  check('var mit new', at('t.').type, 'Konto');
  check('Generics: ArrayList<Konto>', at('konten.get').items.map(i => i.label + ':' + i.detail).slice(0, 1), ['get(int index):Konto']);
  check('Kette über get()', at('konten.get(0).').type, 'Konto');
  check('Map<String, Spar>.get', at('map.get("a").').type, 'Spar');
  check('Parameter String', at('name.sub').items.map(i => i.label), ['substring(int beginIndex)', 'substring(int beginIndex, int endIndex)']);
  check('Array', names(at('zahlen.')).includes('length'), true);
  check('Math statisch', names(at('Math.sq')), ['sqrt']);
  check('System.out', names(at('System.out.pr')), ['print', 'printf', 'println', 'println']);
  check('statische Methoden der Klasse', names(at('Konto.')), ['zahl']);
  check('enum-Werte', names(at('Farbe.')), ['GRUEN', 'ROT']);
  check('this mit privaten Attributen', names(at('this.')).slice(0, 4), ['geheim', 'konten', 'map', 'test']);
  check('new Konto().', at('new Konto().').type, 'Konto');
  check('String-Literal', at('"abc".len').items.map(i => i.label), ['length()']);
  check('Turtle (APLU)', names(at('new Turtle().fo')).includes('forward'), true);
  check('ohne Punkt: Variablen, Attribute, Klassen', at('kon').items.map(i => i.kind + ':' + i.name), ['var:konten', 'class:Konto']);
  check('Javadoc im Vorschlag', at('t.getSt').items[0].doc, '/** Liefert den Stand. */');
  check('unbekannter Typ', at('nix.').reason, 'Der Typ von „nix“ ist nicht bekannt.');
  check('Kontext', [Cmp.context('a.b(1, x).c', 11).chain.map(g => g.name + (g.call ? '()' : '')), Cmp.context('a.b(1, x).c', 11).prefix, Cmp.context('x = 3.', 6).dot], [['a', 'b()'], 'c', false]);
});

// ------------------------------------------------------------ Diagramm (Punkt 14)
group('Diagramm: Vererbung ziehen, Notizen, README', () => {
  const lex = R.lex;
  const head = (r) => r.error || r.code.split('\n').find(l => /^(public |abstract |final )*(class|interface|enum|record) /.test(l.trim()));
  check('extends setzen', head(Dia.setRelation('/** class im Kommentar */\npublic class Hund {\n}\n', 'Tier', 'class', lex)), 'public class Hund extends Tier {');
  const rep = Dia.setRelation('public class Hund extends Tier implements Comparable<Hund>, Runnable {}', 'Lebewesen', 'class', lex);
  check('extends ersetzen', [head(rep), rep.replaced], ['public class Hund extends Lebewesen implements Comparable<Hund>, Runnable {}', 'Tier']);
  check('implements anhängen (Typparameter bleiben)', head(Dia.setRelation('public class Box<T extends Comparable<T>> extends Tier {}', 'Runnable', 'interface', lex)), 'public class Box<T extends Comparable<T>> extends Tier implements Runnable {}');
  check('Interface erweitert Interface', head(Dia.setRelation('public interface A extends X {}', 'B', 'interface', lex)), 'public interface A extends X, B {}');
  check('Interface von Klasse', head(Dia.setRelation('public interface A {}', 'B', 'class', lex)), 'Ein Interface kann nur andere Interfaces erweitern, B ist eine Klasse.');
  check('enum implementiert', head(Dia.setRelation('public enum E { A }', 'B', 'interface', lex)), 'public enum E implements B { A }');
  check('enum erbt nicht', head(Dia.setRelation('public enum E { A }', 'B', 'class', lex)), 'E ist ein enum und kann nicht mit extends erben (nur Interfaces implementieren).');
  check('record implementiert', head(Dia.setRelation('public record P(int x, int y) {}', 'B', 'interface', lex)), 'public record P(int x, int y) implements B {}');
  check('von enum erben geht nicht', head(Dia.setRelation('public class A {}', 'E', 'enum', lex)), 'E ist ein enum – von einer Aufzählung kann man nicht erben.');
  check('schon vorhanden', Dia.setRelation('public class A extends B {}', 'B', 'class', lex).change, 'none');
  check('Klammer in eigener Zeile', Dia.setRelation('public class Hund\n{\n}', 'Tier', 'class', lex).code, 'public class Hund extends Tier\n{\n}');
  check('implements entfernen', head(Dia.removeRelation('public class Hund extends Tier implements Comparable<Hund>, Runnable {}', 'Comparable', lex)), 'public class Hund extends Tier implements Runnable {}');
  check('extends entfernen', head(Dia.removeRelation('public class Hund extends Tier implements Runnable {}', 'Tier', lex)), 'public class Hund implements Runnable {}');
  // Ergebnis lässt sich übersetzen
  const rt = new R.Runtime({ out() {}, gfx: {} });
  const sub = Dia.setRelation('public class Hund {\n  public String laut() { return "Wuff"; }\n}', 'Tier', 'class', lex).code;
  const res = rt.compile([{ id: 'a', code: 'public class Tier { public String name() { return "Tier"; } }' }, { id: 'b', code: sub }]);
  check('übersetzbar', res.ok, true);
  const lines = Dia.notesLines([{ x: 10, y: 20, text: 'Hallo = Welt\nZeile 2 \\ ok' }]);
  const back = Dia.parseBluej(lines.join('\n') + '\npackage.showUses=false\nreadme.x=12\nreadme.y=14\ntarget1.name=A\ntarget1.x=5\ntarget1.y=6');
  check('Notizen in package.bluej', back, { pos: { A: { x: 5, y: 6 } }, notes: [{ x: 10, y: 20, w: 180, text: 'Hallo = Welt\nZeile 2 \\ ok' }], showUses: false, readme: { x: 12, y: 14 } });
});

console.log(fails ? `${fails} von ${count} Prüfungen fehlgeschlagen.` : `Alle ${count} Prüfungen bestanden.`);
process.exit(fails ? 1 : 0);
