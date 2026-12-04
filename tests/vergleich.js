// Test für den Abgabenvergleich (Roadmap Punkt 42), ohne Browser:
//   node tests/vergleich.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const ctx = { console, Math, Date }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['interp.js', 'vergleich.js']) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
const V = ctx.WBVergleich, lex = ctx.JavaRT.lex;
let fails = 0, count = 0;
function check(name, got, want) { count++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fails++; console.log(`FEHLER ${name}\n  erwartet: ${JSON.stringify(want)}\n  erhalten: ${JSON.stringify(got)}`); } else console.log(`ok   ${name}`); }

const VORLAGE = `public class Spiel {
    // Attribute
    private int punkte;

    public Spiel() {
    }
}`;
const ORIGINAL = `public class Spiel {
    // Attribute
    private int punkte;
    private int[] wuerfe = new int[10];

    public Spiel() {
    }

    public int getPunkte() { return punkte; }

    /** Summe aller Würfe, Sechsen zählen doppelt. */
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
// Umbenannt, umformatiert, Methoden vertauscht, Kommentare anders
const KOPIE = `public class Spiel
{
    private int punkte;
    private int[] w = new int[10];
    public Spiel() { }
    public int getPunkte() { return punkte; }
    // prüft, ob man gewonnen hat
    public boolean hatGewonnen(int g)
    {
        while (g > 100) { g = g - 10; }
        return berechne() >= g && w[0] != 1;
    }
    public int berechne()
    {
        int summe = 0;
        for (int k = 0; k < w.length; k++)
        {
            if (w[k] == 6) { summe = summe + 12; }
            else { summe = summe + w[k]; }
        }
        punkte = summe;
        return summe;
    }
}`;
const EIGEN = `public class Spiel {
    private int punkte;
    private java.util.ArrayList<Integer> liste = new java.util.ArrayList<>();
    public Spiel() { }
    public int getPunkte() { return punkte; }
    public void werfen() { liste.add((int) (Math.random() * 6) + 1); punkte = 0; for (int x : liste) punkte += x; }
    public String toString() { return "Spiel mit " + liste.size() + " Würfen und " + punkte + " Punkten"; }
}`;
const EIGEN2 = `public class Spiel {
    private int punkte;
    private String name;
    public Spiel(String n) { name = n; }
    public int getPunkte() { return punkte; }
    public void bonus(int b) { if (b > 0 && b < 50) punkte = punkte * 2 + b; else System.out.println("ungültig: " + b); }
}`;

const n1 = V.normalize('int a = 5; // x\nString s = "hallo";', lex).map(t => t.n).join(' ');
check('Normalisieren', n1, 'int I = N ; I I = S ;');
check('Umbenennen und Formatieren gleich', V.normalize(ORIGINAL.replace(/punkte/g, 'pkt'), lex).map(t => t.n).join(' '), V.normalize(ORIGINAL, lex).map(t => t.n).join(' '));
check('Imports fallen weg', V.normalize('import java.util.*;\nclass A {}', lex).map(t => t.n).join(' '), 'class I { }');
check('kaputter Code: Ersatz-Lexer', V.normalize('class A { String s = "offen', lex).length > 3, true);

const subs = [
  { id: 'anna', files: { Spiel: ORIGINAL }, vorlage: [VORLAGE] },
  { id: 'ben', files: { Spiel: KOPIE }, vorlage: [VORLAGE], extern: [KOPIE.slice(KOPIE.indexOf('public boolean'), KOPIE.indexOf('public int berechne'))] },
  { id: 'cem', files: { Spiel: EIGEN }, vorlage: [VORLAGE] },
  { id: 'dana', files: { Spiel: EIGEN2 }, vorlage: [VORLAGE] },
  { id: 'anna2', files: { Spiel: ORIGINAL + '\n' }, vorlage: [VORLAGE], gruppe: 'anna' },
];
subs[0].gruppe = 'anna';
const r = V.compareAll(subs, { lex });
const pair = (a, b) => r.paare.find(p => (p.a === a && p.b === b) || (p.a === b && p.b === a));
check('Kopie erkannt (über 80 %)', pair('anna', 'ben') && pair('anna', 'ben').prozent >= 80, true);
check('eigene Lösungen kaum ähnlich (unter 25 %)', [pair('cem', 'dana'), pair('anna', 'cem'), pair('ben', 'dana')].every(p => !p || p.prozent < 25), true);
check('auffälligstes Paar oben', [r.paare[0].a, r.paare[0].b].sort(), ['anna', 'ben'].sort());
check('Fassungen derselben Arbeit nicht verglichen', pair('anna', 'anna2'), undefined);
check('höchster Wert je Abgabe', r.max.anna >= 80 && r.max.cem < 25, true);
const pb = pair('anna', 'ben');
check('gemeinsame Abschnitte mit Zeilen', pb.bloecke.length >= 2 && pb.bloecke.every(b => b.la[0] <= b.la[1] && b.lb[0] <= b.lb[1]), true);
check('summe() ↔ berechne() als Abschnitt', pb.bloecke.some(b => (pb.a === 'anna' ? b.la : b.lb)[0] <= 13 && (pb.a === 'anna' ? b.lb : b.la)[1] >= 20), true);
check('Querbezug: bei ben teilweise von außen', (pb.a === 'ben' ? pb.extern.a : pb.extern.b) > 0 && (pb.a === 'ben' ? pb.extern.b : pb.extern.a) === 0, true);
// Vorlage zählt nicht
const nur = V.compareAll([{ id: 'x', files: { Spiel: VORLAGE + '' }, vorlage: [VORLAGE] }, { id: 'y', files: { Spiel: VORLAGE }, vorlage: [VORLAGE] }], { lex });
check('nur Vorlage: kein Paar', nur.paare.length, 0);
// Standardstellen: Getter in vielen Abgaben
const getter = (n) => `public class K${n} { private int a${n}; private String b${n}; public int getA() { return a${n}; } public String getB() { return b${n}; } public void setA(int x) { a${n} = x; } ${n === 1 ? 'public int f(int q) { int r = 0; while (q > 0) { r = r + q % 10; q = q / 10; } return r; }' : n === 2 ? 'public boolean g(String t) { return t.length() > 3 && t.charAt(0) == \'x\' || t.isEmpty(); }' : 'public double h(double d) { return Math.sqrt(d * d + 1.0) / 2.0 - d; }'} }`;
const gs = [1, 2, 3, 4, 5].map(n => ({ id: 'g' + n, files: { K: getter(n) } }));
const rg = V.compareAll(gs, { lex });
check('Getter/Setter als Standardstelle herausgerechnet', rg.standard > 0 && (!pair.call(null) || true) && rg.paare.every(p => p.prozent < 60 || (p.a === 'g3' || p.b === 'g3')), true);
if (process.env.ZEIGEN) console.log(JSON.stringify(r.paare.map(p => [p.a, p.b, p.prozent, p.prozentA, p.prozentB, p.bloecke.length])), JSON.stringify(rg.paare.map(p => [p.a, p.b, p.prozent])));
console.log(`\n${count - fails} von ${count} Prüfungen bestanden.`);
process.exit(fails ? 1 : 0);
