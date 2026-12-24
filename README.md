# WebBlueJ – Java-Werkbank im Browser

Eine Lernumgebung für Java, die komplett im Browser läuft. Keine Installation, kein Server, kein JDK nötig.

## Funktionen

- **Klassendiagramm**: Klassen anlegen und verschieben. Pfeile für Vererbung, Interfaces und Benutzung werden automatisch gezeichnet. Mit „Erbt von“ zieht man einen Vererbungspfeil, der `extends`/`implements` in den Quelltext schreibt (Klick auf den Pfeil entfernt ihn wieder). Notizen und die Projektbeschreibung (README.TXT) liegen als Zettel im Diagramm und wandern mit ins ZIP. Zoom (auch `Strg` + Mausrad), „Benutzt“-Pfeile ein-/ausblenden; nicht übersetzte Klassen sind deutlich schraffiert.
- **Editor**: Syntaxhervorhebung, farbige Bereiche wie in BlueJ (Klasse, Methode, Schleife, Verzweigung), Markierung der passenden Klammer, Klammern automatisch schließen, Suchen und Ersetzen (`Strg+F`, `Strg+H`), Gehe zu Zeile (`Strg+G`), ganzen Quelltext neu einrücken (`Strg+Umschalt+F`), Ein-/Auskommentieren (`Strg+#`), Übersetzen mit `Strg+S`. Fehler werden mit Zeile und deutschem Hinweis markiert.
- **Codevervollständigung**: `Strg+Leertaste` bietet nach `konto.` die Methoden und Attribute von `konto` an (auch geerbte, Generics wie `liste.get(0).`, Bibliotheksklassen wie `String`, `Math`, `ArrayList`, `Turtle`), ohne Punkt die Variablen, Methoden und Klassennamen. Die Javadoc-Beschreibung erscheint unter der Liste.
- **Dokumentationsansicht**: Umschalter „Quelltext / Dokumentation“ (oder `Strg+J`) wie in BlueJ. Aus den Javadoc-Kommentaren entsteht eine Übersicht der öffentlichen Attribute, Konstruktoren und Methoden mit `@param`, `@return`, `@throws`, `@author`, `@version`; fehlende Beschreibungen werden markiert.
- **Einstellungen** (⚙): Schriftgröße für Editor und Terminal (auch für den Beamer, im Editor mit `Strg` + `+`/`−`), helles oder dunkles Design, Einrückweite, Bereichsfärbung und automatisches Klammerschließen an/aus.
- **Objekte interaktiv**: Klick auf eine Klasse erzeugt Objekte (`new …`) oder ruft statische Methoden wie `main` auf.
- **Objektleiste**: Methoden an Objekten aufrufen und Objekte inspizieren. **⟲ Zurücksetzen** (auch „Projekt ▾ → Zurücksetzen“) wirkt wie „Virtuelle Maschine zurücksetzen“ in BlueJ: beendet ein laufendes Programm, schließt Grafik- und Swing-Fenster, leert Objektleiste und Direkteingabe-Variablen, und statische Variablen starten beim nächsten Zugriff neu (static-Blöcke laufen erneut). Die Klassen bleiben übersetzt.
- **Terminal wie in BlueJ**: Ausgaben von `System.out` (`System.err` rot) in einem eigenen, verschiebbaren Fenster, das bei Ausgabe oder Eingabe von selbst erscheint (oder unten angedockt). Eingaben für `Scanner` und `Console.readInt()` usw. werden direkt im Terminal getippt. Optionen: bei jedem Methodenaufruf leeren, Methodenaufrufe protokollieren, kopieren, als Textdatei speichern.
- **Direkteingabe**: Java-Ausdrücke und Anweisungen direkt ausprobieren.
- **Beispielprojekte**: Bankkonto, Formen (abstrakte Klasse und Interface), Würfelspiel, Turtle-Grafik und ein Malprogramm mit Maus und Tastatur und ein Rechner mit Swing.
- **Turtle-Grafik und GPanel**: `import ch.aplu.turtle.*;` und `import ch.aplu.util.*;` funktionieren wie mit der Bibliothek `aplu5.jar`, ohne dass eine JAR-Datei nötig ist. `Turtle` (auch als Oberklasse), `GPanel`, `Console`, `InputDialog`, `MessageDialog` sowie `java.awt.Color` und `Font`. Die Zeichnungen erscheinen in verschiebbaren Fenstern mit Animation.
- **Laufende Programme beenden**: Programme laufen in kleinen Zeitscheiben, die Oberfläche bleibt bedienbar und Ausgaben erscheinen sofort. Während ein Aufruf läuft, zeigt die Kopfzeile „Programm läuft …“ mit dem Knopf **■ Beenden** (z. B. bei Endlosschleifen). `Thread.sleep`, `delay` und Endlos-Animationen laufen live.
- **Debugger wie in BlueJ**: Klick oder Tipp auf eine Zeilennummer setzt einen Haltepunkt (roter Punkt, wird mit dem Projekt gespeichert und wandert beim Tippen mit). Das Programm hält vor der Zeile an, die Zeile ist im Editor markiert. Das Debugger-Fenster zeigt die Aufrufliste (Klick springt in die jeweilige Methode) und die statischen, Instanz- und lokalen Variablen; Objekte und Arrays lassen sich inspizieren. Knöpfe **Schritt** (F8), **Schritt hinein** (F7), **Fortsetzen** (F9), **Beenden** und **⏸ Anhalten** (z. B. für Endlosschleifen). Im Touch-Modus ist die Zeilennummern-Spalte breiter und die Knöpfe sind groß.
- **Unit-Tests wie in BlueJ (JUnit)**: Rechtsklick auf eine Klasse → „Testklasse erzeugen“ legt `KlasseTest` an (grün, «unit test»). Testmethoden mit `@Test`, `@BeforeEach`/`@AfterEach` (`setUp`/`tearDown`), `@BeforeAll`/`@AfterAll`, `@DisplayName`, `@Disabled` sowie die JUnit-4-Formen (`@Before`, `@After`, `@Ignore`, `org.junit.Assert`). Zusicherungen aus `org.junit.jupiter.api.Assertions`: `assertEquals` (auch mit Toleranz), `assertNotEquals`, `assertTrue`/`assertFalse`, `assertNull`/`assertNotNull`, `assertSame`/`assertNotSame`, `assertArrayEquals`, `assertThrows(Ausnahme.class, () -> …)`, `assertDoesNotThrow`, `fail`. **▶ Tests** in der Kopfzeile (oder „Alle Tests ausführen“ im Klassen- bzw. Projektmenü, einzelne Tests mit ▶) zeigt ein Ergebnisfenster mit grüner bzw. roter Leiste, Fehlschlägen (Zusicherung verletzt) und Fehlern (Ausnahme), Meldung und Sprung zur Zeile. Wie in BlueJ: **Testmethode aufzeichnen …** (Aufrufe auf der Objektleiste werden zu Testcode, Rückgabewerte wahlweise als Zusicherung), **Objektleiste → Testfixture** (Objekte werden Attribute, ihr Aufbau kommt in `setUp()`) und **Testfixture → Objektleiste**. Dazu allgemein `import static …` (z. B. `import static java.lang.Math.*;`) und Klassenliterale `Klasse.class`. In der ZIP stehen Testklassen als `UnitTestTargetJunit5` mit Zuordnung zur getesteten Klasse.
- **Maus und Tastatur in der Grafik**: `GPanel` und `TurtleFrame` kennen `kbhit()`, `getKey()`, `getKeyCode()` und `getKeyCodeWait()`. Listener wie in Java und APLU: `MouseListener`, `MouseMotionListener`, `KeyListener`, `MouseAdapter`/`KeyAdapter`, `MouseHitListener`, `TurtleHitListener`, `MouseDoubleClickListener`, `ExitListener` (mit `MouseEvent`/`KeyEvent` und den `KeyEvent.VK_…`-Konstanten). `Monitor.putSleep()`/`wakeUp()` lässt das Hauptprogramm auf Ereignisse warten.
- **Bilder und Klänge**: Dateien kommen über „Projekt ▾ → Bilder und Klänge …“ ins Projekt, werden mitgespeichert und im ZIP exportiert/importiert. `GPanel.image(…)`, `new Turtle("hase.gif")` (Sprite), `drawImage`, `drawBkImage`; Töne mit `Turtle.sound(…)`, `beep()` und `SoundPlayer.playSine(…)`, Klangdateien mit `new SoundPlayer("ton.wav")`.
- **Fenster mit Swing**: `import javax.swing.*;` mit `JFrame` (auch als Oberklasse), `JPanel`, `JButton`, `JToggleButton`, `JLabel` (auch mit `ImageIcon`), `JTextField`, `JPasswordField`, `JTextArea`, `JScrollPane`, `JCheckBox`, `JRadioButton` mit `ButtonGroup`, `JComboBox`, `JList` mit `DefaultListModel`, `JSlider`, `JProgressBar`, Menüs (`JMenuBar`, `JMenu`, `JMenuItem`, `JCheckBoxMenuItem`, Separatoren, Tastenkürzel-Anzeige), `JOptionPane`, `javax.swing.Timer`. Layouts: `FlowLayout`, `BorderLayout`, `GridLayout` und `setLayout(null)` mit `setBounds`. **Eigenes Zeichnen** mit `paintComponent(Graphics g)` und `repaint()`: `Graphics`/`Graphics2D` (Linien, Rechtecke, Ovale, Bögen, Polygone, Text, Bilder, `BasicStroke`, `translate`/`rotate`/`scale`, `FontMetrics`). Listener: `ActionListener`, `MouseListener`, `MouseMotionListener`, `KeyListener`, `ItemListener`, `ChangeListener`, `ListSelectionListener`, `WindowListener`/`WindowAdapter` (als Klasse, anonyme Klasse oder Lambda). Beispielprojekt „Fenster mit Swing“ (Rechner, Malprogramm, Zähler).
- **Eingabedialoge**: `InputDialog` und `MessageDialog` aus `ch.aplu.util` erscheinen als Dialog.
- **iPad und Tablet (Touch-Bedienung)**: Die Werkbank erkennt Fingerbedienung über die Geräte-Fähigkeiten (nicht über den Gerätenamen) und schaltet in den Touch-Modus; umschaltbar mit ✋/🖱 in der Kopfzeile, unter ⚙ „Bedienung“ oder per Link `index.html?bedienung=touch` bzw. `?bedienung=maus`. Im Touch-Modus: Tippflächen ab 44 px, Menüs als Auswahlblatt am unteren Rand, langes Tippen statt Rechtsklick (Klassen, Pakete, freie Diagrammfläche, Objekte → Inspektor), Doppeltipp öffnet den Editor, Zwei-Finger-Zoom im Diagramm, waagerecht wischbare Objektleiste. Der Editor hat größere Schrift, eine Sonderzeichen-Leiste über der Bildschirmtastatur (`{ } ( ) [ ] ; = " < > + - * / ! & | .`, Einrücken, Cursor, Rückgängig, Kommentieren) und verwandelt die „intelligente Interpunktion“ von iPadOS („ “ ‚ ‘ — …) zurück. Eingabezeilen bleiben über der Tastatur sichtbar; `JOptionPane` und `InputDialog` nutzen eigene große Dialoge statt `window.prompt`. Im Grafikfenster gibt es ein Steuerkreuz (✥) für Pfeiltasten, Leertaste und Enter sowie einen Tastatur-Knopf (⌨). Projekte lassen sich über „Projekt ▾ → Teilen …“ als ZIP verschicken (AirDrop, Teams, Moodle, IServ), die Werkbank erinnert ans Sichern und bittet den Browser um dauerhaften Speicher.
- **Als Web-App**: Mit Manifest, App-Symbol und Service Worker lässt sich die Werkbank über „Teilen → Zum Home-Bildschirm“ als Vollbild-App anlegen und läuft danach auch offline.
- **Projekte speichern**: Alle Projekte werden automatisch im Browser gespeichert und lassen sich unter „Projekt ▾ → Meine Projekte“ öffnen, kopieren oder löschen. Mit „Neuer Tab“ sind zwei Projekte gleichzeitig offen; jedes Tab behält sein Projekt auch beim Neuladen. Ist dasselbe Projekt in zwei Tabs offen, warnt die Werkbank.
- **Klasse aus anderem Projekt übernehmen**: „Projekt ▾ → Klasse aus anderem Projekt übernehmen …“ kopiert ausgewählte Klassen (mit Paket und den Bildern/Klängen, die im Quelltext vorkommen). Gleichnamige Klassen werden nur ersetzt, wenn man sie ausdrücklich anhakt.
- **Projekt per Link teilen**: „Projekt ▾ → Link zum Projekt / QR-Code …“ erzeugt einen Link, in dem das ganze Projekt steckt (gepackt hinter `#p=`, ohne Server und ohne Anmeldung). Wer ihn öffnet, bekommt eine eigene Kopie unter „Meine Projekte“; öffnet man denselben Link noch einmal, geht es mit der eigenen Fassung weiter. Der **QR-Code** (mit Vollbild für den Beamer und als SVG-Bild zum Speichern) holt eine Aufgabe direkt aufs iPad. Grenzen: Links über etwa 2000 Zeichen kürzen manche Programme; in einen QR-Code passen höchstens 2953 Zeichen, gut scanbar sind etwa 1200 (Bilder und Klänge lassen sich weglassen).
- **Drucken und PDF**: „Projekt ▾ → Drucken / als PDF …“ (oder `Strg+P`, im Editor für die geöffnete Klasse) druckt das Klassendiagramm und den Quelltext ausgewählter Klassen mit Zeilennummern, wahlweise farbig, jede Klasse auf eigener Seite und mit Namen in der Kopfzeile. Im Druckdialog „Als PDF sichern“ wählen.
- **Verschiebbare Trennlinie**: Die Linie zwischen Arbeitsbereich und unterer Leiste lässt sich mit Maus oder Finger ziehen (Pfeiltasten, Doppelklick oder Doppeltipp: zurück auf Standard). Die Höhe wird gemerkt.
- **Nachvollziehbare Abgaben (Entstehungsverlauf)**: Der Kurs-Code der Lehrkraft (`index.html?kurs=…&k=…`, einmal zu Beginn einer Projektphase scannen) schaltet die Aufzeichnung für alle Projekte in diesem Browser ein; der Schlüssel bleibt gespeichert und reist in jeder ZIP mit. Alternativ ein Aufgaben-Link mit Vorlage (`?abgabe=1&a=…&k=…&s=…#p=…`, die Vorlage ist von der Lehrkraft signiert, optional mit Aufgaben-ID `id` und Abgabefrist `frist`), eine Start-ZIP der Lehrkraft (über „Projekt ▾ → Öffnen“ geladen, wirkt wie der Aufgaben-Link) oder „Projekt ▾ → Entstehung aufzeichnen …“ (ohne Verschlüsselung). Die Werkbank speichert dann, wie der Code entsteht (Schreiben, Löschen, Einfügen mit Herkunft, Übersetzen, Methodenaufrufe), und legt den Verlauf als `werkbank-verlauf.json` in die ZIP, bei Aufgaben-Links verschlüsselt für die Lehrkraft. Die rote Anzeige „● Verlauf wird aufgezeichnet“ zeigt den eigenen Verlauf; dort lässt er sich löschen oder die Aufzeichnung beenden (die Abgabe vermerkt das). Wer die ZIP in der nächsten Stunde wieder importiert, arbeitet mit Aufzeichnung weiter; die alten Stunden bleiben in der ZIP erhalten.
- **ZIP-Export und -Import**: „Als ZIP herunterladen“ erzeugt einen Projektordner mit den `.java`-Dateien und einer `package.bluej` (Klassenpositionen), der sich auch in BlueJ öffnen lässt. Beim Import werden ZIP-Dateien und einzelne `.java`-Dateien angenommen, auch echte BlueJ-Projektordner; die Positionen aus `package.bluej` werden übernommen.

## Unterstützte Java-Teilmenge

Klassen, Vererbung, abstrakte Klassen, Interfaces, `enum`, Arrays, Strings, `ArrayList`, `HashMap`, `HashSet`, `Random`, `Math`, `StringBuilder`, Ausnahmen mit `try`/`catch`, `switch`, alle Schleifen. Ganzzahldivision, `int`-Überlauf und `long` verhalten sich wie in echtem Java.

- **java.util**: `ArrayList`, `LinkedList`, `ArrayDeque`, `Stack`, `PriorityQueue` (mit Comparator), `HashSet`/`LinkedHashSet`/`TreeSet` (mit `first`, `floor`, `ceiling` …), `HashMap`/`LinkedHashMap`/`TreeMap` (mit `entrySet`, `Map.Entry`, `getOrDefault`, `merge` …), `Iterator` (auch `remove`), eigene Klassen mit `Iterable` in der for-each-Schleife, `List.of`, `Set.of`, `Map.of`, `Collections` und `Arrays` mit den üblichen Hilfsmethoden. Die Interfaces `List`, `Set`, `Map`, `Queue`, `Deque`, `Collection` lassen sich als Variablentyp verwenden.
- **Geprüfte Ausnahmen** wie in Java: `throws`-Klauseln werden geprüft („Die Ausnahme IOException muss abgefangen oder mit throws weitergegeben werden“), ebenso ein `catch` für eine geprüfte Ausnahme, die im `try` gar nicht auftreten kann. Eigene Ausnahmeklassen mit `extends Exception` bzw. `RuntimeException`.
- **Pakete**: „Projekt ▾ → Neues Paket …“ legt Pakete an, die wie in BlueJ als Ordner im Klassendiagramm erscheinen (Doppelklick öffnet, Leiste oben zeigt den Pfad). `package` und `import` (auch `import paket.*;` und voll qualifizierte Namen wie `geometrie.Kreis`) werden wie in Java geprüft, ebenso `public`, `protected` und Paketsichtbarkeit. Im ZIP liegen Pakete in Unterordnern mit eigener `package.bluej`; BlueJ-Projekte mit Paketen lassen sich importieren.
- **Neuere Sprachmittel**: `switch` mit Pfeil (`case 1, 2 -> …`) als Anweisung und als Ausdruck mit `yield`, `record` (mit kompaktem Konstruktor, `toString`, `equals`, `hashCode`), `var` für lokale Variablen und Textblöcke mit `"""`.

- **Verschachtelte Klassen**: statische und innere Klassen (mit Zugriff auf das äußere Objekt, auch `Aussen.this`), lokale Klassen in Methoden und anonyme Klassen (`new Runnable() { … }`, `new MouseAdapter() { … }`). Eingefangene lokale Variablen müssen wie in Java final oder effektiv final sein.
- **Lambdas und Methodenreferenzen**: `(a, b) -> a + b`, `x -> { … }`, `String::length`, `System.out::println`, `this::methode`, `Klasse::new`. Funktionale Interfaces aus `java.util.function` (`Function`, `Consumer`, `Predicate`, `Supplier`, `BiFunction`, `UnaryOperator` …) und `Comparator` mit `comparing`, `thenComparing`, `reversed`. Listen kennen `sort`, `forEach`, `removeIf`, `replaceAll`; Maps `forEach`, `merge`, `computeIfAbsent`; `Collections.sort`, `Arrays.sort`, `TreeSet`/`TreeMap` nehmen einen Comparator.

## Starten

- Online: https://carstenreinhardt.github.io/WebBlueJ/, oder
- lokal: `index.html` im Browser öffnen.

## Lehrerversion (Abgaben prüfen)

Die Lehrerversion liegt bewusst **nicht** in diesem Repository und nicht online. Sie ist eine einzelne HTML-Datei, die die Lehrkraft offline auf dem Dienstgerät öffnet. Damit erzeugt sie einmal ihr Schlüsselpaar (der private Schlüssel liegt als passwortgeschützte Datei nur bei ihr), gibt zu Beginn einer Projektphase den Kurs-Code mit QR-Code aus und prüft die Abgabe-ZIPs (einzeln, als Sammel-ZIP oder ganzer Ordner): Verlauf entschlüsseln, gegen die `.java`-Dateien nachspielen, signierte Vorlage und Abgabefrist prüfen, Kennzahlen je Klasse, Diagramm über die Zeit und Zeitraffer mit Herkunftsfarben, dazu alle Abgaben untereinander vergleichen (gleiche Programmstruktur trotz Umbenennen und Umformatieren). Prüfsitzungen mit Notizen lassen sich signiert speichern. Für eine Aufgabe erzeugt sie wahlweise einen Aufgaben-Link oder eine Start-ZIP. Sie bettet `verlauf.js`, `schutz.js`, `vergleich.js`, `interp.js` (Lexer), `share.js`, `qr.js` und `lib/jszip.min.js` aus diesem Repository ein.

Grenze: Die Schüler-App läuft auf dem Gerät des Schülers. Wer den öffentlichen Schlüssel aus dem Kurs-Code nimmt, könnte einen erfundenen Verlauf verschlüsseln. Die Ergebnisse sind Anlass für ein Gespräch, kein Beweis.

## Projektdatei mit dem Schlüssel des Schulservers schützen

Solange ein Kurs-Code gilt, speichert „Als ZIP herunterladen“ eine verschlüsselte `.wbj`-Datei statt der offenen ZIP (`schutz.js`). Den Schlüssel holt die Werkbank vom Schulserver; nur die Werkbank und die Lehrerversion öffnen die Datei. Ist der Server nicht erreichbar, nimmt sie den im Browser gemerkten Schlüssel, und auf einem Gerät ohne jeden Kontakt zum Server einen eingebauten Ersatzschlüssel (das wird vermerkt). Gespeichert wird also immer.

Einrichten: `node werkzeuge/schulschluessel.js > schluessel.json` erzeugt die Schlüsseldatei (zum Wechseln die alte Datei als Argument angeben, frühere Schlüssel bleiben gültig). Sie gehört auf den Schulserver, Standard `https://inf-rg.de/webbj/schluessel.json` (`URL_STANDARD` in `schutz.js`), nicht in dieses Repository. Der Ordner braucht eine `.htaccess` mit `Header set Access-Control-Allow-Origin "*"` und `Header set Cache-Control "no-store"`.

Grenze: Wer im Browser mitliest, sieht den Schlüssel. Das ist eine Hürde gegen Entpacken und Bearbeiten außerhalb der Werkbank, kein Fälschungsschutz.

## Auf Schul-iPads verteilen (MDM)

Die Werkbank kann als **Web-Clip** an alle Schüler-iPads verteilt werden. Dann liegt sie als App-Symbol auf dem Home-Bildschirm, startet ohne Safari-Leisten, und ihr Speicher fällt nicht unter die 7-Tage-Löschung von Safari.

- **URL:** die Adresse der Werkbank mit `index.html?quelle=app`, z. B. `https://…github.io/…/index.html?quelle=app` (mit `&bedienung=touch`, falls der Touch-Modus fest sein soll).
- **Symbol:** `icons/apple-touch-icon.png` (180 × 180 px) bzw. `icons/icon-512.png`.
- **Einstellungen:** „Vollbild“ bzw. „Als Vollbild-App öffnen“ einschalten, „Entfernbar“ nach Wunsch.
- **Jamf School:** Profile → Neues Profil → iOS → Web-Clips → URL, Name „Java-Werkbank“, Symbol hochladen, „Vollbild“ an; Profil der Schülergruppe zuweisen.
- **Relution:** Richtlinien → iOS-Richtlinie → Konfiguration hinzufügen → Web-Clip → URL, Bezeichnung, Symbol, „Vollbild“ an; Richtlinie den Schüler-Geräten zuweisen.
- **Mosyle:** Management → Web Clips → Neues Profil → URL, Label, Symbol, „Full Screen“ an; Geräte oder Klassen auswählen.

Tipp für Lehrkräfte: Die „Intelligente Interpunktion“ (typografische Anführungszeichen) fängt die Werkbank ab. Wer sie ganz abschalten will: Einstellungen → Allgemein → Tastatur → „Intelligente Interpunktion“ aus (bei manchen MDM-Lösungen auch als Einschränkung verteilbar).

### Checkliste für echte Geräte

Der automatische Test `tests/ipad.js` emuliert ein iPad in Chromium. Auf echten Geräten sollte zusätzlich einmal geprüft werden:

- [ ] iPad hoch und quer, Split View und Slide Over (schmale Fenster)
- [ ] mit und ohne Tastaturhülle (Befehlstaste wie Strg, Tab bleibt im Editor, Pfeiltasten im Grafikfenster)
- [ ] Apple Pencil: Tippen, Ziehen, Zeichnen im Grafikfenster
- [ ] Editor: Lupe, Cursor ziehen und Auswahlgriffe über der farbigen Hervorhebung; Sonderzeichen-Leiste bleibt über der Tastatur
- [ ] Anführungszeichen-Umwandlung mit der deutschen iPad-Tastatur
- [ ] ZIP-Export, -Import und „Teilen“ mit der Dateien-App (iCloud, OneDrive, Schulserver), AirDrop an die Lehrkraft
- [ ] „Zum Home-Bildschirm“: Start als Vollbild-App, danach im Flugmodus öffnen (offline)
- [ ] dunkles Design
- [ ] Debugger: Haltepunkt per Fingertipp auf die Zeilennummer, Debugger-Fenster verschieben, Schritt/Fortsetzen
- [ ] QR-Code vom Beamer mit der Kamera-App scannen: Link öffnet sich in Safari, Projekt erscheint (auch zweimal öffnen: „Mit meiner Fassung weiterarbeiten“)
- [ ] Projekt-Link per Teams/Moodle/AirDrop verschicken und auf dem iPad öffnen
- [ ] Drucken: Druckdialog von Safari, PDF in „Dateien“ sichern
- [ ] Trennlinie mit dem Finger ziehen (quer und hoch)

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Oberfläche und Gestaltung |
| `app.js` | Logik der Oberfläche (Diagramm, Editor, Dialoge) |
| `interp.js` | Java-Interpreter: Lexer, Parser, Fehlerprüfung, Laufzeit (unterbrechbar über Generator-Funktionen) |
| `aplu.js` | Nachbildung von `ch.aplu.turtle`, `ch.aplu.util`, `java.awt.Color`/`Font` und `Scanner` |
| `swing.js` | Nachbildung einfacher Swing-Oberflächen (`javax.swing`, Layouts aus `java.awt`) |
| `junit.js` | Unit-Tests: `Assertions`/`Assert`, Testlauf, Testfixture |
| `gfx.js` | Grafikfenster: spielt die Zeichenbefehle mit Animation ab und stellt Swing-Fenster dar |
| `examples.js` | Beispielprojekte |
| `edtools.js` | Editor-Hilfen: Bereiche, Klammerpaare, automatisches Einrücken, Kommentieren |
| `doctools.js` | Dokumentationsansicht aus Javadoc-Kommentaren |
| `completion.js` | Codevervollständigung (`Strg+Leertaste`) |
| `diagtools.js` | Diagramm-Hilfen: Vererbungspfeil → `extends`/`implements`, Notizen und README in `package.bluej`/ZIP |
| `touch.js` | Touch-Bedienung: Bedienmodus erkennen, iPad-Anführungszeichen zurückverwandeln |
| `share.js` | Projekt per Link: Projekt packen (deflate-raw, Base64url) und aus `#p=…` wieder auslesen |
| `qr.js` | QR-Code-Erzeuger ohne fremde Bibliothek (Byte-Modus, Version 1 bis 40) |
| `manifest.webmanifest`, `sw.js`, `icons/` | Web-App: Manifest, Service Worker (offline), App-Symbole |
| `tests/regression.js` | Regressionstest für den Interpreter: `node tests/regression.js` (vergleicht mit `tests/erwartet.txt`) |
| `tests/editor-diagramm.js` | Test für Dokumentation, Vervollständigung und Diagramm-Hilfen: `node tests/editor-diagramm.js` |
| `tests/ereignisse.js` | Test für Maus-/Tastaturereignisse, Bilder und Töne: `node tests/ereignisse.js` |
| `tests/debugger.js` | Test des Debuggers im Interpreter (Haltepunkte, Schritte, Aufrufliste, Variablen): `node tests/debugger.js` |
| `tests/debugger-browser.js` | Test des Debuggers in der Oberfläche mit Maus und im emulierten iPad (Playwright): `node tests/debugger-browser.js` |
| `tests/ipad.js` | Test der Touch-Bedienung im emulierten iPad (Playwright): `node tests/ipad.js` |
| `tests/zuruecksetzen.js` | Test für „Zurücksetzen“ im Interpreter: `node tests/zuruecksetzen.js` |
| `tests/stufe-e.js` | Browsertest für Zurücksetzen, Link, QR-Code, Drucken, Klassen übernehmen, Tabs und Trennlinie (Playwright): `node tests/stufe-e.js` |
| `tests/junit.js` | Unit-Tests im Interpreter (Zusicherungen, Testlauf, `import static`, `.class`): `node tests/junit.js` |
| `tests/junit-browser.js` | Unit-Tests und Klassenvorlage in der Oberfläche mit Maus und im emulierten iPad (Playwright): `node tests/junit-browser.js` |
| `vergleich.js` | Abgabenvergleich für die Lehrerversion (Tokens, Winnowing); in der Schüler-App nicht eingebunden |
| `tests/vergleich.js` | Abgabenvergleich ohne Browser: `node tests/vergleich.js` |
| `tests/vergleich-browser.js` | Abgabenvergleich in der Lehrerversion: `LEHRER_HTML=<Pfad> node tests/vergleich-browser.js` |
| `tests/qr.js` | QR-Codes aller Größen mit dem unabhängigen Decoder jsQR einlesen (`npm i jsqr`): `node tests/qr.js` |
| `lib/jszip.min.js` | [JSZip](https://stuk.github.io/jszip/) 3.10.1 für ZIP-Dateien (MIT-Lizenz) |

Inspiriert von den didaktischen Ideen von BlueJ. Unabhängiges Projekt, nicht mit BlueJ verbunden.
