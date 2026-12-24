# Java-Werkbank: Was im Vergleich zu BlueJ noch fehlt

Stand: 04.12.2026, nach den Pull Requests #9 (Stufe B), #10 (Stufe F), #12 (Debugger, Punkt 3 und 32.4) und #14 (2.3 Zurücksetzen, Rest von Stufe E und F) sowie #15 (Stufe G: Grundgerüst mit verschlüsseltem Verlauf und Kurs-Code) und den Pull Requests zu markierten Minuten und Zwischenständen (#17: 40.2, 41.4) und zum Laden nur mit Verlauf (41.5) sowie Pull Request #20 (7 Unit-Tests, 45 schlankere Klassenvorlage) und Pull Request #21 (Rest von Stufe G: 42 Abgabenvergleich, Signaturen, Ausbau der Prüfansicht, Sammelimport, Frist und Start-ZIP) im Repository inf-rg/webbj (erledigte Punkte stehen unten unter „Erledigt“; die Nummern bleiben gleich). Grundlage: Quelltext der Java-Werkbank (interp.js, app.js, aplu.js, gfx.js, swing.js, touch.js u. a.) verglichen mit dem Funktionsumfang von BlueJ 5 (Greenfoot und Stride ausgeklammert).

**Aufwand:** S = eine kurze Sitzung · M = ein bis zwei Sitzungen · L = mehrere Sitzungen · XL = größeres Vorhaben über viele Sitzungen.
**Nutzen:** ★★★ fast jede Unterrichtsstunde · ★★ regelmäßig · ★ gelegentlich / Oberstufe.

## Was schon gut abgedeckt ist

Klassendiagramm mit automatischen Pfeilen, Editor mit Zeilennummern, Hervorhebung, Einrücken und deutschen Fehlermeldungen, Objektleiste (Methoden aufrufen, auch geerbte, Inspizieren, Klassenvariablen), Direkteingabe (Codepad) mit Verlauf, Ergebnis auf die Objektleiste legen, Generics-Syntax, `enum`, Ausnahmen, `printf`/`String.format`, `ArrayList`/`HashMap`/`HashSet`/`TreeMap`/`LinkedList`, Speichern im Browser, ZIP-Austausch mit echtem BlueJ, APLU-Turtle/GPanel mit Maus, Tastatur, Bildern und Klängen, Terminalfenster, innere/anonyme Klassen und Lambdas, Pakete, Swing, Editor mit Bereichsfärbung, Dokumentationsansicht und Codevervollständigung, Bedienung auf Schüler-iPads und Web-App für den Home-Bildschirm, Debugger mit Haltepunkten, Schritten, Aufrufliste und Variablen, Unit-Tests mit JUnit wie in BlueJ, aufgezeichneter Entstehungsverlauf mit Verschlüsselung für die Lehrkraft und Lehrerversion zum Prüfen.

**Hinweis:** Die Lehrerversion liegt seit Pull Request #16 nicht mehr im Repository, sondern nur offline im Projektordner (`lehrerversion/`).

**Noch offen in Kürze:** Programmiervorhaben sind keine mehr offen. Offen sind nur noch Dinge, die sich nicht programmieren lassen: der ausführliche Datenschutz-Textbaustein, abgestimmt mit der bzw. dem Datenschutzbeauftragten (43.4), die Entscheidung über eine Verankerung mit einem Prüfdienst der Schule (41.3) und über verpflichtende Zwischenabgaben (41.4), die Grenzwerte der markierten Minuten nach ersten Erfahrungen (40.2) und die Prüfungen aus Stufe F, die nur auf echten Geräten gehen.

## Der wichtigste Umbau vorab

Erledigt (Punkt 1, siehe unten): Der Interpreter kann jetzt **pausieren und weiterlaufen**. Darauf bauen Debugger (Punkt 3, erledigt mit PR #12), Terminal-Eingabe sowie Maus- und Tastaturereignisse auf.

---

## Stufe A: Grundlage und größter Unterrichtsnutzen

2. **Laufanzeige und „Programm beenden“** (S–M, ★★★) – BlueJ: „Virtuelle Maschine zurücksetzen“, gestreifte Laufanzeige
   1. ~~Anzeige „läuft …“ während der Ausführung.~~ (mit Punkt 1 erledigt)
   2. ~~Knopf „Beenden“ statt Abbruch nach 20 Mio. Schritten.~~ (mit Punkt 1 erledigt)
   3. ~~„Zurücksetzen“: Objektleiste leeren, statische Variablen neu initialisieren.~~ (erledigt mit Pull Request #14, siehe unten)

3. ~~**Debugger**~~ (erledigt mit Pull Request #12, siehe unten)

4. ~~**Terminalfenster wie in BlueJ**~~ (erledigt, siehe unten)

5. ~~**Innere, statische und anonyme Klassen**~~ (erledigt, siehe unten)

6. ~~**Lambdas und Methodenreferenzen**~~ (erledigt, siehe unten)

7. ~~**Unit-Tests (JUnit) wie in BlueJ**~~ (erledigt mit Pull Request #20, siehe unten)

## Stufe B: Editor und Diagramm auf BlueJ-Niveau

Erledigt (Punkte 12 bis 14, siehe unten).

45. ~~**Schlankere Vorlage für neue Klassen**~~ (Carsten, 04.12.2026; erledigt mit Pull Request #20, siehe unten)

## Stufe C: Grafik und interaktive Programme (APLU)

Erledigt (Punkte 16 bis 19, siehe unten). Listener als anonyme Klasse oder Lambda gehen seit PR #5 ebenfalls.

## Stufe D: Java-Sprachumfang und Bibliothek ergänzen

Erledigt (Punkte 20 bis 24, siehe unten).

## Stufe E: Rund um den Unterricht (BlueJ hat das nicht, im Browser aber naheliegend)

25. ~~**Projekt per Link teilen**~~ (erledigt mit Pull Request #14, siehe unten)
26. ~~**Drucken/PDF**~~ (erledigt mit Pull Request #14, siehe unten)
27. ~~**Mehrere Projekte gleichzeitig / Klasse aus anderem Projekt übernehmen**~~ (erledigt mit Pull Request #14, siehe unten)
28. ~~**Tablet-Bedienung**~~ (erledigt mit Stufe F, Punkte 29 bis 36, siehe unten)

Stufe E ist damit erledigt. Der Projekt-Link aus Punkt 25 (`#p=…`) ist die Grundlage für die Aufgaben-Links mit `?abgabe=1` in Stufe G (37.1, 44.4).

## Stufe F: Schüler-iPads (Touch-Bedienung)

Erledigt (Punkte 29 bis 36, siehe unten; 30.6 und 34.5 mit Pull Request #14). Verfeinert Punkt 28. Noch offen:

- ~~30.6 Trennlinie zwischen Arbeitsbereich und unterem Bereich mit dem Finger verschiebbar~~ (erledigt mit Pull Request #14).
- ~~34.5 QR-Code zum Projekt-Link, damit die Klasse eine Aufgabe vom Beamer direkt aufs iPad holt~~ (erledigt mit Pull Request #14).
- Nur auf echten Geräten prüfbar (Checkliste im README): 30.4 Split View/Slide Over, 32.5 Lupe und Auswahlgriffe von iPadOS über der Hervorhebung, 33.6 Fingertipp und Apple Pencil als Mausklick, 34.3 ZIP mit der Dateien-App (iCloud, OneDrive, Schulserver), 36.1 Gerätecheckliste.

---

## Stufe G: Nachvollziehbare Abgaben (kopierter Code, KI)

Ziel: Bei einer Abgabe als ZIP soll die Lehrkraft sehen können, **wie** der Code entstanden ist: getippt, aus dem eigenen Projekt umkopiert oder von außen eingefügt (Mitschüler, Internet, KI). Alles läuft wie bisher ohne Server. Der Verlauf liegt im Browser und wird als zusätzliche Datei (z. B. `werkbank-verlauf.json`) in die ZIP gepackt. BlueJ ignoriert diese Datei, die ZIP bleibt also mit BlueJ kompatibel.

**Stand:** Das Grundgerüst ist gemergt (Pull Request #15, siehe unten unter „Erledigt“): Aufzeichnung, Einfügen mit Herkunft, Verlauf in der ZIP, Verschlüsselung mit dem Schlüssel der Lehrkraft und die Lehrerversion `lehrer.html` mit Nachspielen gegen den Endstand. Mit Pull Request #21 ist auch der Rest programmiert. Durchgestrichen ist, was erledigt ist; offen stehen nur noch Entscheidungen und Abstimmungen (40.2 Grenzwerte, 41.3, 41.4, 43.4).

**Grundsatz:** Die Werkzeuge liefern **Hinweise für ein Gespräch, keine Beweise**. Wer KI-Code von einem zweiten Bildschirm abtippt, erzeugt einen unauffälligen Verlauf. Und ein Schüler, der viel einfügt, kann das aus guten Gründen tun, etwa beim Umbauen des eigenen Codes oder mit Vorlagen der Lehrkraft.

37. **Aufzeichnungsmodus „Abgabe“** (S, ★★★, Grundlage für 38–41)
    1. ~~Projekteinstellung „Entstehung aufzeichnen“, die die Lehrkraft beim Verteilen einer Aufgabe vorgibt (zusammen mit Punkt 25: Link mit `?abgabe=1`) oder die der Schüler selbst einschaltet.~~ (erledigt)
    2. ~~Gut sichtbare Anzeige in der Kopfzeile („● Verlauf wird aufgezeichnet“), die man antippen kann. Sie erklärt in einfachen Worten, was gespeichert wird.~~ (erledigt)
    3. ~~Bei aufgezeichneten Projekten startet die Vorlage der Lehrkraft als Ausgangszustand. Ihr Code zählt später nicht als „eingefügt“.~~ (erledigt)

38. **Einfügen protokollieren** (S–M, ★★★)
    1. ~~Jedes Einfügen (`paste`), Hineinziehen (Drag and Drop) und Importieren von `.java`-Dateien wird mit Zeitpunkt, Klasse, Zeile, Länge in Zeichen und Zeilen und dem eingefügten Text festgehalten.~~ (erledigt; die Stelle ergibt sich aus dem Änderungsschritt danach, auch „Klasse aus anderem Projekt übernehmen“ wird vermerkt)
    2. (erledigt) Herkunft **intern oder extern**: Kopieren und Ausschneiden innerhalb der Werkbank merkt sich einen Fingerabdruck (Prüfsumme) des Textes. Stimmt der eingefügte Text damit überein, gilt er als „aus dem eigenen Projekt“, sonst als „von außen“. Vorlagecode der Lehrkraft gilt als „Vorlage“.
    3. ~~Kennzahlen pro Klasse und Projekt: Anteil eingefügter Zeichen am Endstand, größter einzelner Einfügeblock, Einfügen von außen kurz vor der Abgabe.~~ (erledigt, auch je Klasse)
    4. ~~Im Editor (nur für die Lehrkraft im Prüfmodus, siehe 40) eingefügte Stellen farbig unterlegen: von außen orange, intern grau.~~ (erledigt in der Zeitleiste der Lehrerversion, dazu Vorlage blau)

39. **Entstehungsverlauf aufzeichnen** (M, ★★)
    1. ~~Änderungen am Quelltext als kompakte Schritte speichern (Position, gelöschter und neuer Text, Zeit), gebündelt etwa pro Sekunde. So lässt sich jeder Zwischenstand exakt wiederherstellen.~~ (erledigt; zusammenhängendes Tippen wird bis 5 Sekunden zu einem Schritt gebündelt, sofort wieder gelöschte Zeichen werden mitgezählt)
    2. ~~Zusätzlich festhalten: Übersetzungsversuche mit Ergebnis und Fehlermeldungen, Programmläufe und Methodenaufrufe, Öffnen von Klassen, Rückgängig-Schritte eigens markiert und Schließen von Klassen.~~ (erledigt)
    3. ~~Auswertung: aktive Arbeitszeit, Pausen (z. B. über 2 Minuten), Verhältnis von Löschen zu Schreiben, Zahl der Übersetzungsfehler, dazu Tippgeschwindigkeit und Übersetzungsfehler als Verlauf über die Zeit (Diagramm).~~ (erledigt)
    4. ~~Größe begrenzen: Verlauf komprimiert in der ZIP. Warnung, falls der Speicher im Browser knapp wird. Mehrere Sitzungen und Geräte werden aneinandergehängt, wenn das Projekt per ZIP weitergegeben wird.~~ (erledigt; Warnung ab 1,5 MB, beim Import einer ZIP bleiben die früheren Teile unverändert verschlüsselt und ein neuer Teil beginnt)

40. **Prüfansicht mit Zeitraffer für die Lehrkraft** (M–L, ★★★)
    1. ~~Teil der Lehrerversion (44): Dort öffnet „Abgabe prüfen …“ eine Abgabe-ZIP schreibgeschützt.~~ (erledigt, Bereich „Abgaben prüfen“)
    2. Zeitleiste: ~~Schieberegler über alle Schritte und Liste aller Schritte mit Markierung für Einfügen von außen (rot) und fehlgeschlagenes Übersetzen~~ (erledigt). ~~**Markierte Minuten** (nach dem Texter-Konzept „Arbeitsstatistiken“): große Einfügungen von außen (ab 300 Zeichen, „kurz vor Schluss“ in den letzten 10 Minuten) und Minuten mit viel neuem Code fast ohne Löschen (ab 200 Zeichen pro Minute, höchstens 5 % gelöscht) als Hinweis auf gleichmäßiges Abtippen; Liste in der Prüfansicht, Klick springt in die Zeitleiste, Spalte in der Übersicht~~ (erledigt, siehe unten). ~~Grafische Zeitleiste mit Markierungen für Pausen und Sitzungen~~ (erledigt, Diagramm „Verlauf über die Zeit“). **Offen (keine Programmierung):** Grenzwerte nach ersten Erfahrungen anpassen (300 Zeichen, 200 Zeichen pro Minute, 5 %).
    3. ~~Wiedergabe: „Abspielen“ Schritt für Schritt mit dem Quelltext der jeweiligen Klasse, Geschwindigkeiten 1×, 10×, 60× nach echter Zeit, Pausen überspringen, Anzeige mit Syntaxfarben wie im Editor.~~ (erledigt)
    4. ~~Zusammenfassung auf einer Seite: Arbeitszeit, Zahl der Sitzungen, Anteil eingefügt von außen, größte Einfügungen mit Inhalt. Als PDF oder Ausdruck für die Akte.~~ (erledigt, mit Fehlerverlauf im Diagramm)
    5. ~~Hinweis, wenn eine ZIP **keinen** Verlauf enthält oder der Verlauf nicht zum Code passt (siehe 41).~~ (erledigt)

41. **Manipulationsschutz des Verlaufs** (S–M, ★★)
    1. ~~Hash-Kette~~: Ersetzt durch die authentifizierte Verschlüsselung aus 44.5 (AES-GCM). Ein nachträglich geänderter Teil lässt sich nicht mehr entschlüsseln, die Lehrerversion meldet das. Unverschlüsselte Verläufe (selbst eingeschaltet, ohne Schlüssel) werden in der Lehrerversion als „könnte bearbeitet worden sein“ markiert. Eine eigene Hash-Kette würde darüber hinaus nichts schützen, weil sie in der Schüler-App neu berechnet werden kann.
    2. ~~Stärkste Prüfung ohne Server:~~ (erledigt, dazu Prüfung, dass jeder weitere Teil genau mit dem Endstand des vorigen beginnt) Die Prüfansicht spielt den Verlauf von der Vorlage an vollständig nach und vergleicht das Ergebnis mit den `.java`-Dateien der ZIP. Wurde Code außerhalb der Werkbank geändert (z. B. in einem anderen Editor), passt der Endstand nicht. Die Prüfansicht zeigt dann die abweichenden Stellen.
    3. Ehrliche Grenze: Da alles im Browser des Schülers läuft, kann jemand mit genug Fachwissen einen passenden Verlauf künstlich erzeugen. Eine Prüfsumme allein schützt davor nicht. Echte Fälschungssicherheit bräuchte eine Abgabe an einen Server oder eine Signatur durch die Lehrkraft, was der Grundidee „ohne Server“ widerspricht. Optional später: Prüfsumme des Endstands bei der Abgabe an die Lehrkraft übermitteln, z. B. als kurzer Code zum Abschreiben oder per Schul-Plattform. **Verankerung** wie im Texter-Konzept (Prüfdienst der Schule als PHP-Skript auf dem Schul-Webspace, signierte Zeitquittungen, Prüfung mit eingebautem öffentlichem Schlüssel, die Lehrerversion bliebe offline): nicht eigens für die Werkbank bauen, sondern erst entscheiden, wenn der Prüfdienst für Texter steht, und ihn dann mitnutzen (z. B. eingeschaltet über den Kurs-Code).
    4. ~~**Zwischenstände vergleichen** (nach dem Texter-Konzept): Gibt die Klasse zu jeder Stunde bzw. jedem Beratungstermin eine ZIP ab, muss jede spätere Fassung die frühere unverändert enthalten. Die Lehrerversion erkennt Fassungen derselben Arbeit selbst (gleicher Verlaufsbeginn), zeigt „Fassung 2 von 3“ und prüft jede gegen die vorige; dazu „Mit früherer Fassung vergleichen …“ für eine von Hand gewählte ZIP, z. B. wenn der Verlauf dazwischen gelöscht wurde.~~ (erledigt, siehe unten) **Offen (keine Programmierung):** entscheiden, ob Zwischenabgaben im Kurs verpflichtend sind.
    5. ~~**Nur Dateien mit Verlauf laden** (nach dem Texter-Konzept, zweite Fassung; Carsten 03.12.2026: abweisen statt nur vermerken): Solange in einem Browser ein Kurs-Code gilt, weist die Schüler-App ZIP-Dateien ohne (oder mit beschädigtem) Verlauf und einzelne `.java`-Dateien ab. Sonst stünde Code, der außerhalb der Werkbank entstanden ist, unbemerkt im Ausgangszustand eines neuen Verlaufs. Aufgaben-Links mit Vorlage und ZIPs mit Verlauf funktionieren weiter. Ein Projekt-Link ohne Aufgabe (`#p=…`) wird weiter geöffnet, der Verlauf vermerkt aber „aus einem Projekt-Link geöffnet“, und die Lehrerversion weist auf den übernommenen Code hin.~~ (erledigt, siehe unten) Entschieden (Carsten, 04.12.2026): Projekt-Links ohne Aufgabe werden unter dem Kurs-Code nicht abgewiesen, sondern nur vermerkt, damit geteilte Beispiel-Links weiter funktionieren.
    6. **Projektdatei mit dem Schlüssel des Schulservers schützen** (nach dem Texter, Carsten 18.12.2026; programmiert und mit Pull Request #22 am 24.12.2026 gemergt): Solange ein Kurs-Code gilt, speichert „Als ZIP herunterladen“ eine verschlüsselte `.wbj`-Datei (AES-256-GCM) statt der offenen ZIP. Den Schlüssel holt die Werkbank vom Schulserver (`schluessel.json`, Standard `https://inf-rg.de/webbj/schluessel.json`), er steht nicht im öffentlichen Quelltext; nur Werkbank und Lehrerversion öffnen die Datei. Gespeichert wird immer: ohne Server mit dem im Browser gemerkten Schlüssel, auf einem Gerät ohne jeden Kontakt zum Server mit einem eingebauten Ersatzschlüssel (vermerkt, Warnung beim Öffnen). In der Datei steht nur der Fingerabdruck des Schlüssels; ein Schlüsselwechsel auf dem Server wird gemeldet, frühere Schlüssel bleiben gültig. **Offen:** Ort der Schlüsseldatei bestätigen, Datei auf den Schulserver legen (mit `.htaccess` für CORS), Entscheidung „nur mit Kurs-Code“ oder „immer“. Grenze: Wer im Browser mitliest, sieht den Schlüssel; eine Hürde, kein Fälschungsschutz.

42. ~~**Abgaben untereinander vergleichen**~~ (M–L, ★★★; erledigt mit Pull Request #21, siehe unten)
    1. ~~Teil der Lehrerversion (44): „Abgaben vergleichen …“ lädt mehrere ZIPs auf einmal, z. B. alle Abgaben einer Klasse.~~ (erledigt)
    2. ~~Vergleich auf Ebene der Programmstruktur statt des Textes: Quelltext in Tokens zerlegen (Lexer aus `interp.js` wiederverwenden), Bezeichner, Literale, Kommentare und Leerraum vereinheitlichen. Umbenennen von Variablen, Umformatieren oder neue Kommentare ändern das Ergebnis dann nicht. Dazu Fingerabdrücke über Token-Folgen (Winnowing, wie bei MOSS/JPlag).~~ (erledigt)
    3. ~~Vorlagecode der Lehrkraft und sehr kurze Standardstellen (Getter, `main`-Gerüst) herausrechnen, sonst sind alle Abgaben „ähnlich“.~~ (erledigt)
    4. ~~Ergebnis als Tabelle der auffälligsten Paare mit Prozentwert und Seitenansicht beider Abgaben mit farbig markierten gleichen Abschnitten.~~ (erledigt)
    5. ~~Querbezug zum Verlauf: Wurde der gemeinsame Abschnitt bei einem Schüler getippt und beim anderen von außen eingefügt?~~ (erledigt)
    6. Grenze: Umgestellte Reihenfolge von Methoden wird erkannt, stark umgeschriebene Logik nicht. KI-Code ohne gemeinsame Quelle ist so nicht zu finden, dafür sind 38 und 39 da.

43. **Datenschutz und Transparenz** (S, ★★★, vor dem ersten Einsatz)
    1. ~~Keine heimliche Aufzeichnung: Die Anzeige aus 37.2 ist immer sichtbar. Schüler können den eigenen Verlauf jederzeit in der Schüler-App ansehen (einfache Zeitleiste). Die volle Prüfansicht liegt in der Lehrerversion (44).~~ (erledigt)
    2. (erledigt) Datensparsamkeit: Aufgezeichnet werden nur Änderungen am Projekt. Nicht erfasst werden Tastenanschläge außerhalb des Editors, andere Tabs, Bildschirminhalte, Kamera oder Standort, und es gibt keine Namen außer dem, was im Projekt steht.
    3. ~~Daten bleiben lokal im Browser und in der ZIP. Es gibt keinen Server und keine Übertragung an Dritte. Löschen ist mit dem Projekt bzw. über „Verlauf löschen“ möglich, wobei die Prüfansicht dann „Verlauf gelöscht“ zeigt.~~ (erledigt; dazu „Aufzeichnung beenden“, ebenfalls in der Abgabe vermerkt)
    4. Kurzer Text in der Hilfe ist da. **Offen (keine Programmierung, braucht die Abstimmung):** ausführlicher Textbaustein für Schüler und Eltern (Zweck, Umfang, Speicherdauer, Rechtsgrundlage nach Landesschulrecht und DSGVO) in der Hilfe mitliefern. Vor dem Einsatz mit der bzw. dem Datenschutzbeauftragten der Schule abstimmen.
    5. ~~Hinweis in der Prüfansicht: Auffälligkeiten sind ein Anlass für ein Gespräch, keine Grundlage für eine Note.~~ (erledigt)

44. **Lehrerversion: eigenes Prüfwerkzeug, lokal und offline** (M, ★★★, bündelt 40–42)
    1. ~~Lehrerversion als **einzelne HTML-Datei**, die per Doppelklick ohne Internet läuft.~~ (erledigt) **Auf Carstens Wunsch (03.12.2026) nicht online und nicht im Repository:** Sie liegt nur offline im Projektordner (`lehrerversion/WebBJ-Lehrerversion.html`, Quelle und Bauskript unter `lehrerversion/quelle/`). Prüfansicht (40) und Prüfung des Endstands (41) liegen hier, **nicht** in der Schüler-App; ebenso der Abgabenvergleich (42).
    2. ~~Datenschutz: Die ZIPs werden nur im Browser der Lehrkraft geöffnet. Sie werden nicht hochgeladen, nicht im Speicher der Schüler-App abgelegt und beim Schließen verworfen.~~ (erledigt) ~~Prüfsitzung (Notizen, Ergebnisse) als Datei speichern.~~ (erledigt, signiert)
    3. Sammelimport: ~~mehrere ZIPs auf einmal (Auswahl oder Hineinziehen); Übersicht mit Ampel (Verlauf vorhanden, entschlüsselt, Endstand passt, Anteil von außen eingefügt) und Sortieren~~ (erledigt). ~~Einen ganzen Ordner oder eine Sammel-ZIP laden; Spalte „Ähnlichkeit mit anderen“ (mit 42).~~ (erledigt)
    4. Aufgabe vorbereiten: ~~**Kurs-Code** für eine ganze Projektphase (`index.html?kurs=<Name>&k=<öffentlicher Schlüssel>`, einmal scannen, Schlüssel bleibt im Browser und reist in jeder ZIP mit) und optional ein Aufgaben-Link mit Vorlage (`?abgabe=1&a=…&k=…#p=…`), beides mit QR-Code, auch groß für den Beamer~~ (erledigt; auf Carstens Wunsch kein QR-Code pro Aufgabe nötig). ~~Abgabefrist, Aufgaben-ID und eine Start-ZIP statt Link.~~ (erledigt)
    5. Schlüssel der Lehrkraft (erledigt): Das Werkzeug erzeugt einmalig ein Schlüsselpaar (Web Crypto, z. B. ECDSA/ECDH P-256). Der private Schlüssel bleibt in einer passwortgeschützten Datei auf dem Dienstgerät. Der öffentliche Schlüssel steckt in der Aufgabe. Das bringt drei Dinge:
       - ~~Das Werkzeug erzeugt das Schlüsselpaar (ECDH P-256); der private Schlüssel liegt als passwortgeschützte Datei (PBKDF2 + AES-GCM) auf dem Dienstgerät, nie im Repository.~~ (erledigt)
       - ~~Die **Vorlage ist signiert**. Schüler können den Ausgangszustand nicht unbemerkt ändern, also z. B. eigenen Code nicht als „Vorlage“ tarnen.~~ (erledigt)
       - ~~Der **Verlauf in der Abgabe-ZIP wird für die Lehrkraft verschlüsselt**.~~ (erledigt) Wird eine ZIP unter Schülern weitergegeben, bleibt der Verlauf für andere unlesbar und kann nicht gezielt bearbeitet werden. Die Schülerin oder der Schüler sieht den eigenen Verlauf trotzdem in der App (Transparenz, 43.1).
       - ~~Die Ergebnisse einer Prüfung können als signierter Bericht gespeichert werden.~~ (erledigt, Prüfsitzung)
    6. **Grenzen ehrlich benennen:** Die Schüler-App läuft vollständig auf dem Gerät des Schülers. Was sie verschlüsselt oder mit einer Prüfsumme versieht, könnte ein technisch versierter Schüler im Prinzip auch selbst erzeugen, also einen erfundenen Verlauf mit dem öffentlichen Schlüssel verschlüsseln. Ein geheimer Schlüssel in der Schüler-App wäre auslesbar und damit nutzlos. Verschlüsselung und Signatur heben die Hürde deutlich und schützen vor Weitergabe und einfachem Herumbasteln, garantieren aber keine Fälschungssicherheit. Die wirksamste Prüfung ohne Server bleibt das Nachspielen gegen den Endstand (41.2) zusammen mit dem Gespräch. Wirklich fälschungssicher wäre erst eine Abgabe mit Zeitstempel an einen Server der Schule, was als spätere Option denkbar ist.
    7. „Verborgen“ heißt dabei: nicht in der Schüler-App verlinkt und nicht über deren Menüs erreichbar. Geheim muss das Werkzeug selbst nicht sein, denn es enthält keine Schülerdaten und ohne den privaten Schlüssel der Lehrkraft entschlüsselt es nichts.

**Reihenfolge innerhalb der Stufe:** Zuerst 43 und 37 (Regeln und sichtbare Anzeige), dann 38, weil es wenig Aufwand macht und viel bringt. Danach folgt 44 als Gerüst der Lehrerversion, und darin 39 und 40 zusammen, anschließend 41 und die Schlüssel aus 44.5. Punkt 42 ist unabhängig und kann vorgezogen werden, weil er auch ohne Verlauf funktioniert.

## Vorschlag für die Reihenfolge

1. ~~Schnelle Erfolge ohne Umbau~~ (8, 9, 10, 11, 15 und 20 sind erledigt).
2. ~~Der Umbau **1**~~, ~~**4**~~ und ~~**2.3** Zurücksetzen~~ (erledigt, 2.3 mit Pull Request #14).
3. ~~**3 Debugger** mit 32.4~~ (erledigt, Pull Request #12).
4. ~~**5 und 6**~~, ~~Stufe B (12 bis 14)~~, ~~Stufe C (16 bis 19)~~, ~~Stufe D (20 bis 24)~~ und ~~Stufe F (29 bis 36)~~ (erledigt).
5. ~~**7 JUnit**~~ und ~~**45** schlankere Vorlage für neue Klassen~~ (erledigt, Pull Request #20).
6. ~~**25 Projekt per Link teilen**, 26 und 27~~ sowie ~~30.6 und 34.5~~ (erledigt, Pull Request #14).
7. ~~**Stufe G**~~: Grundgerüst mit Verschlüsselung (Pull Request #15), markierte Minuten und Zwischenstände (#17), der Rest mit Pull Request #21 (erledigt). Offen sind nur noch Entscheidungen: 40.2 Grenzwerte, 41.3 Verankerung, 41.4 Zwischenabgaben, 43.4 Datenschutz-Text.

## Erledigt

Rest von Stufe G (Pull Request #21, 04.12.2026):

- **Punkt 42:** Neue Datei `vergleich.js` (nur in der Lehrerversion eingebunden): Quelltext mit dem Lexer aus `interp.js` in Tokens zerlegen, Namen, Literale, Kommentare und Leerraum vereinheitlichen, Fingerabdrücke über 12er-Token-Folgen mit Winnowing (Fenster 8). Vorlage der Lehrkraft und Standardstellen (in mehr als der Hälfte der Arbeiten, ab 4 Arbeiten) werden herausgerechnet, mehrere Fassungen derselben Arbeit zählen einmal. Lehrerversion: Abschnitt „Abgaben vergleichen“ mit Tabelle der Paare (Grenze wählbar), Spalte „Ähnlichkeit mit anderen“ in der Übersicht, Seitenansicht beider Abgaben mit farbig markierten gleichen Abschnitten und Querbezug zum Verlauf (Anteil, der bei einem von beiden von außen eingefügt wurde).
- **Punkt 44.5:** Der Schlüssel der Lehrkraft signiert jetzt auch (ECDSA P-256 mit demselben Schlüssel). Der Aufgaben-Link trägt die Signatur der Vorlage (`s`, über Aufgabenname, Aufgaben-ID, Frist und Projektdaten); die Schüler-App prüft sie und legt Vorlage und Signatur in den Verlauf, die Lehrerversion prüft Signatur und Ausgangszustand. Ein veränderter Link wird gemeldet.
- **Punkt 44.2:** Prüfsitzung speichern und öffnen: Ergebnisse aller Abgaben mit SHA-256-Prüfsumme der ZIP und Notizen je Abgabe, als signierte JSON-Datei; beim Öffnen wird die Signatur geprüft und die Notizen werden den Abgaben wieder zugeordnet.
- **Punkt 44.3:** Sammel-ZIP (ZIPs oder Projektordner darin, z. B. der Download aus Moodle oder Logineo) und ganzer Ordner (Auswählen oder Hineinziehen) werden in einzelne Abgaben zerlegt.
- **Punkt 44.4:** Aufgaben-ID und Abgabefrist im Aufgaben-Link (`id`, `frist`, beide signiert); die Schüler-App zeigt die Frist und warnt beim Speichern nach Ablauf, beides reist im Verlauf der ZIP mit. Die Lehrerversion zeigt die ID, markiert „nach Frist“ (nach der Uhr des Schülergeräts) und speichert auf Wunsch eine **Start-ZIP** statt eines Links (Vorlage als BlueJ-Projekt plus Verlaufsdatei mit signierter Vorlage), die die Schüler mit „Projekt ▾ → Öffnen“ laden.
- **Punkte 38.3, 38.4, 39.2, 39.3, 40.2–40.4:** Rückgängig/Wiederholen und Schließen von Klassen werden eigens vermerkt. `verlauf.js`: `origins()` (Herkunft je Zeichen), `perClass()` (Kennzahlen je Klasse) und `timeline()` (je aktive Minute). Lehrerversion: Tabelle „Je Klasse“, Diagramm „Verlauf über die Zeit“ (geschrieben, von außen eingefügt, Übersetzen mit und ohne Fehler, Pausen, Sitzungen, markierte Minuten; Klick springt in die Zeitleiste), Zeitleiste mit Syntaxfarben und Herkunft (von außen orange, aus dem Projekt grau, Vorlage blau), Abspielen Schritt für Schritt oder mit 1×, 10×, 60× nach echter Zeit mit übersprungenen Pausen.
- Lehrerversion bettet zusätzlich `interp.js`, `vergleich.js` und `share.js` ein. Service Worker `werkbank-v6`.
- Tests: `node tests/vergleich.js` (14 Prüfungen), `node tests/verlauf.js` (74), mit `LEHRER_HTML=<Pfad>`: `tests/vergleich-browser.js` (14) und `tests/verlauf-browser.js` (76).
- Nicht programmiert, weil es Entscheidungen bzw. Abstimmungen sind: 40.2 Grenzwerte (nach Erfahrung), 41.3 Verankerung über einen Prüfdienst, 41.4 verpflichtende Zwischenabgaben, 43.4 Datenschutz-Textbaustein (mit der bzw. dem Datenschutzbeauftragten), dazu die Gerätetests aus Stufe F.

Unit-Tests und schlankere Klassenvorlage (Punkte 7 und 45, Pull Request #20, 04.12.2026):

- **Punkt 45:** „+ Neue Klasse“ setzt für eine normale Klasse genau die vorgemerkte Vorlage ein (Javadoc mit `@author`, Kommentar „// Attribute“, leerer Konstruktor, keine Beispielmethode). Die Vorlagen für Interface, abstrakte Klasse, enum und Klasse mit main bleiben wie sie waren.
- **Punkt 7.1:** Testklassen werden erkannt (Methoden mit `@Test` oder `import org.junit…`) und stehen grün mit «unit test» im Diagramm. Neue Datei `junit.js`: `org.junit.jupiter.api.Assertions` (`assertEquals` auch mit Toleranz, `assertNotEquals`, `assertTrue`/`assertFalse`, `assertNull`/`assertNotNull`, `assertSame`/`assertNotSame`, `assertArrayEquals`, `assertThrows`, `assertDoesNotThrow`, `fail`, jeweils mit Meldung) und für JUnit 4 `org.junit.Assert` (Meldung zuerst). Zusicherungen werfen `AssertionFailedError` mit deutscher Meldung („erwartet: <70>, erhalten: <69>“). Dafür neu im Interpreter: Annotationen werden gemerkt (`@Test`, `@BeforeEach`, `@DisplayName("…")` …), `import static …` (allgemein, z. B. `import static java.lang.Math.*;`; eine eigene gleichnamige Methode geht vor) und Klassenliterale `Klasse.class`.
- **Punkt 7.2:** „▶ Tests“ in der Kopfzeile (sichtbar, sobald es eine Testklasse gibt), „Alle Tests ausführen“ im Projekt- und Klassenmenü sowie ▶ für einzelne Tests. Der Lauf ist unterbrechbar (Beenden, Haltepunkte im Debugger). Ergebnisfenster mit grüner bzw. roter Leiste, Zahl der Fehlschläge (Zusicherung verletzt) und Fehler (andere Ausnahme), je Test Zeit, Meldung, Aufrufliste und „Zeile N zeigen“ (springt in den Editor). `@BeforeEach`/`@AfterEach` laufen um jeden Test (auch aus Oberklassen), `@BeforeAll`/`@AfterAll` einmal je Klasse, `@Disabled`/`@Ignore` werden übersprungen.
- **Punkt 7.3:** Klassenmenü „Testklasse erzeugen“: `KlasseTest` mit JUnit-5-Vorlage wie in BlueJ (Imports, Konstruktor, `setUp`, `tearDown`), neben der Klasse; „+ Neue Klasse“ kennt zusätzlich die Art „Testklasse (JUnit)“.
- **Punkt 7.4:** „Objektleiste → Testfixture“: Die Objekte der Objektleiste werden Attribute der Testklasse, die Aufrufe, mit denen sie entstanden sind, kommen in `setUp()` (wird bei Bedarf angelegt). „Testfixture → Objektleiste“ erzeugt die Testklasse, führt `setUp()` aus und legt deren Objekte auf die Objektleiste.
- **Punkt 7.5:** „Testmethode aufzeichnen …“: Name eingeben, die Testfixture kommt auf die Objektleiste, dann werden Objekterzeugung, Methodenaufrufe und Direkteingaben zu Zeilen im Test (Leiste „● Testmethode … wird aufgezeichnet“ mit „Fertig“ und „Abbrechen“). Bei Rückgabewerten schlägt der Rückgabe-Dialog eine Zusicherung vor (`assertEquals` mit dem erhaltenen Wert, bei `double` mit Toleranz, bei `boolean` `assertTrue`/`assertFalse`, bei Objekten `assertNotNull`). „Fertig“ fügt die Methode mit `@Test` ein, ergänzt fehlende Imports und übersetzt.
- ZIP für BlueJ: Testklassen stehen in `package.bluej` als `UnitTestTargetJunit5` (bzw. `…Junit4`) mit `association` zur getesteten Klasse. Service Worker `werkbank-v5` mit `junit.js`.
- Tests: `node tests/junit.js` (24 Prüfungen im Interpreter) und `node tests/junit-browser.js` (54 Prüfungen mit Maus und im emulierten iPad, dazu die neue Vorlage).
- Grenzen: keine parametrisierten Tests, kein `assertTimeout`, kein `assertAll`; `Klasse.class` liefert nur ein `Class`-Objekt für `getName()`/`getSimpleName()` und `assertThrows`.

Nur Dateien mit Verlauf laden (41.5, 03.12.2026):

- `app.js`: Bei aktivem Kurs-Code werden ZIPs ohne Verlauf bzw. mit beschädigtem Verlauf und einzelne `.java`-Dateien mit einer Meldung abgewiesen; Bilder und Klänge bleiben erlaubt, ohne Kurs-Code ändert sich nichts. Ein Projekt-Link ohne Aufgabe beginnt den Verlauf mit der Herkunft „geteilt“ (`verlauf.js`, `WHY`). Der Hinweis „Was wird gespeichert?“ nennt die Regel.
- Lehrerversion (offline): Hinweis „Ein Teil beginnt mit Code aus einem Projekt-Link (N Zeichen)“.
- Test: `tests/verlauf-browser.js` (Abweisen von ZIP ohne Verlauf und `.java`, Herkunft „geteilt“, Hinweis in der Lehrerversion, ohne Kurs-Code weiter erlaubt).

Markierte Minuten und Zwischenstände vergleichen (40.2, 41.4; Anregung aus dem Texter-Konzept „Arbeitsstatistiken und Schreibprotokoll“, 03.12.2026):

- `verlauf.js`: `marks()` liefert markierte Minuten (große Einfügung von außen, viel neuer Code fast ohne Löschen). Als geschrieben zählt nur, was weder eingefügt wurde noch kurz zuvor gelöschten Text wiederherstellt (Rückgängig). `containsEarlier()` prüft, ob eine spätere Fassung die frühere unverändert enthält; der letzte Teil der früheren Fassung darf weitergehen (im Browser weitergearbeitet), frühere Teile müssen gleich sein (aus der ZIP fortgesetzt).
- Lehrerversion (offline, nicht im Repository): Spalte „Markierte Minuten“, Abschnitt mit Sprung in die Zeitleiste, markierte Schritte in der Schrittliste hervorgehoben; Fassungen derselben Arbeit werden erkannt und verglichen, eine nicht enthaltene frühere Fassung macht die Abgabe „auffällig“; Knopf „Mit früherer Fassung vergleichen …“.
- Tests: `node tests/verlauf.js` (markierte Minuten, Fassungen) und `LEHRER_HTML=<Pfad> node tests/verlauf-browser.js` (Fassung 2 von 2, Vergleich von Hand, Abtippen wird markiert, Sprung in die Zeitleiste).

Gemergt am 03.12.2026 (Pull Request #16, Lehrerversion nur noch offline):

- `lehrer.html` und `tools/lehrer-einzeldatei.js` aus dem Repository entfernt, damit die Lehrerversion nicht über GitHub Pages erreichbar ist. Der Service Worker nennt sie nicht mehr (Zwischenspeicher `werkbank-v4`, alte Zwischenspeicher mit der Seite werden beim nächsten Start gelöscht).
- Die Lehrerversion liegt offline im Projektordner: `lehrerversion/WebBJ-Lehrerversion.html` (fertige Einzeldatei, per Doppelklick) und `lehrerversion/quelle/` (Quelle `lehrer.html` und Bauskript `lehrer-einzeldatei.js <Pfad zum Repository>`). Neu: Sie merkt sich die zuletzt benutzte Adresse der Werkbank.
- `tests/verlauf-browser.js` braucht dafür `LEHRER_HTML=<Pfad zur Lehrerversion>`, sonst wird er übersprungen.
- In der Git-Historie bleibt `lehrer.html` (Pull Request #15) sichtbar, weil das Repository öffentlich ist. Das ist unkritisch: Die Datei enthält keinen Schlüssel und keine Schülerdaten; ohne die passwortgeschützte Schlüsseldatei der Lehrkraft entschlüsselt sie nichts (44.7). Sie aus der Historie zu entfernen, ginge nur durch Umschreiben von `main` mit erzwungenem Push.

Gemergt am 03.12.2026 (Pull Request #15, Stufe G: Entstehungsverlauf, verschlüsselt für die Lehrkraft):

- **Aufzeichnung (37, 38, 39):** Neue Datei `verlauf.js`. Eingeschaltet wird die Aufzeichnung über den Kurs-Code (siehe unten) oder einen Aufgaben-Link `index.html?abgabe=1&a=<Aufgabe>&k=<öffentlicher Schlüssel>#p=…`, der die Vorlage als eigenes Projekt öffnet. Selbst einschalten geht über „Projekt ▾ → Entstehung aufzeichnen …“. Aufgezeichnet werden Änderungen als kompakte Schritte (Position, gelöschter und neuer Text, Zeit; Tippen gebündelt), neue, entfernte und umbenannte Klassen, Einfügen und Hineinziehen mit Herkunft (aus dem eigenen Projekt per Fingerabdruck beim Kopieren, aus der Vorlage, von außen) und Text, Import von `.java`-Dateien und Übernahmen aus anderen Projekten, Übersetzen mit Ergebnis, Methodenaufrufe und Direkteingabe, Öffnen von Klassen, Sitzungen. Der Verlauf liegt je Projekt im Browser und kommt als `werkbank-verlauf.json` in die ZIP (BlueJ ignoriert die Datei). Beim Import einer solchen ZIP läuft die Aufzeichnung weiter, die früheren Teile bleiben unverändert. „Kopie speichern unter“ nimmt den Verlauf mit.
- **Über mehrere Stunden (39.4):** ZIP am Ende der Stunde speichern, in der nächsten Stunde wieder importieren und weiterarbeiten: Die früheren Teile bleiben unverändert verschlüsselt in der ZIP, jede neue Stunde kommt als eigener Teil dazu. Er beginnt mit dem Endstand der vorigen Stunde und trägt (verschlüsselt) die SHA-256-Prüfsumme des vorigen Teils. Die Lehrerversion hängt alle Teile zu einem Zeitraffer zusammen und meldet, wenn ein Teil fehlt, ausgetauscht wurde oder der Code zwischen zwei Stunden außerhalb der Werkbank geändert wurde.
- **Kurs-Code (Wunsch von Carsten, 29.11.):** Statt eines QR-Codes pro Aufgabe gibt die Lehrkraft zu Beginn einer Projektphase einen einzigen Kurs-Code aus (`index.html?kurs=<Name>&k=<Schlüssel>`). Einmal gescannt, bleibt der Schlüssel im Browser (`javawerkbank.kursschluessel.v1`); ab dann zeichnen alle Projekte auf, auch neue, und jede ZIP ist verschlüsselt. Der Schlüssel steht im Verlauf der ZIP; beim Import auf einem anderen Gerät wird er dort übernommen. Ausdrücklich beendete Aufzeichnungen bleiben aus. In der Schüleransicht steht, seit wann der Kurs-Code gilt; er lässt sich dort auch entfernen (neue Projekte zeichnen dann nicht mehr auf, was in der Abgabe am fehlenden Verlauf auffällt).
- **Verschlüsselung (44.5):** Jeder Teil wird hybrid verschlüsselt (frisches ECDH-P-256-Schlüsselpaar, HKDF-SHA-256, AES-256-GCM, vorher komprimiert). Nur der private Schlüssel der Lehrkraft öffnet ihn; jede Änderung am verschlüsselten Teil fällt auf. Der private Schlüssel entsteht in der Lehrerversion und liegt als passwortgeschützte Datei `werkbank-lehrerschluessel-XXXX-XXXX.json` beim Lehrer (PBKDF2-SHA-256 mit 310 000 Runden, AES-GCM), nie im Repository. Grenze wie in 44.6: Mit dem öffentlichen Schlüssel ließe sich auch ein erfundener Verlauf verschlüsseln.
- **Transparenz (43):** Rote Anzeige „● Verlauf wird aufgezeichnet“ in der Kopfzeile (im Touch-Modus 44 px hoch); Antippen zeigt, was gespeichert wird, ob und für welchen Schlüssel verschlüsselt wird, Kennzahlen und den eigenen Verlauf. Dort lassen sich der Verlauf löschen und die Aufzeichnung beenden; beides steht danach in der Abgabe. Kurzer Text in der Hilfe.
- **Lehrerversion (40, 41, 44):** Seite `lehrer.html`, zunächst im Repository; seit Pull Request #16 nur noch offline (siehe oben). Schlüsselpaar erzeugen bzw. Schlüsseldatei mit Passwort öffnen (bleibt nur im Speicher der Seite), Kurs-Code bzw. Aufgaben-Link mit QR-Code bauen, Abgabe-ZIPs laden (mehrere, auch per Hineinziehen). Übersicht mit Ampel und Sortierung; Detailansicht mit Prüfungen (entschlüsselt und unverändert, Teile lückenlos, nachgespielter Verlauf ergibt genau die `.java`-Dateien, Verlauf gelöscht oder Aufzeichnung beendet, Vorlage als Anfang), Zusammenfassung, größte Einfügungen von außen mit Text, Zeitleiste mit Abspielen und Liste aller Schritte; druckbar.
- **Service Worker:** Zwischenspeicher `werkbank-v3` mit `verlauf.js` (die Ausnahme für `lehrer.html` ist mit Pull Request #16 wieder entfallen).
- Dazu: Tests `tests/verlauf.js` (49 Prüfungen: Verschlüsselung, Schlüsseldatei, Aufzeichnung, Nachspielen, Import über zwei Geräte) und `tests/verlauf-browser.js` (42 Prüfungen: Lehrerversion → Aufgaben-Link → Schüler tippt und fügt ein → ZIP → Prüfung, dazu geänderter Code, manipulierter Verlauf, ZIP ohne Verlauf, falsches Passwort, Weiterarbeiten in der nächsten Stunde, fehlender früherer Teil, Kurs-Code mit neuem Projekt und Leihgerät, iPad).

Gemergt am 29.11.2026 (Pull Request #14, Punkt 2.3, Rest von Stufe E und Rest von Stufe F):

- **Punkt 2.3:** **Zurücksetzen** wie „Virtuelle Maschine zurücksetzen“ in BlueJ – Knopf „⟲ Zurücksetzen“ an der Objektleiste und „Projekt ▾ → Zurücksetzen“: beendet ein laufendes Programm (auch im Debugger), hält Swing-Timer an, schließt Grafik- und Swing-Fenster, leert Objektleiste und Direkteingabe-Variablen; statische Variablen, static-Blöcke und enum-Konstanten werden beim nächsten Zugriff neu initialisiert. Die Klassen bleiben übersetzt, das Terminal bleibt stehen (mit Hinweiszeile).
- **Punkt 25:** **Projekt per Link teilen** – „Projekt ▾ → Link zum Projekt / QR-Code …“: das ganze Projekt steht gepackt im Link hinter `#p=` (deflate-raw, Base64url, neue Datei `share.js`), kein Server und keine Anmeldung nötig; Bilder und Klänge wahlweise mit. Wer den Link öffnet, bekommt eine eigene Kopie unter „Meine Projekte“; beim zweiten Öffnen desselben Links geht es mit der eigenen Fassung weiter (Fingerabdruck des Links im Projekt). Kopieren, „Teilen …“ über das Teilen-Menü des Geräts, Warnung bei Links über 2000 Zeichen und bei als Datei geöffneter Werkbank. `?bedienung=` wird nicht mitgegeben.
- **Punkt 26:** **Drucken/PDF** – „Projekt ▾ → Drucken / als PDF …“, `Strg+P` und „Bearbeiten ▾ → Drucken“ im Editor: Klassendiagramm des angezeigten Pakets (auf die Seite eingepasst) und Quelltext ausgewählter Klassen mit Zeilennummern, wahlweise farbig, jede Klasse auf eigener Seite, Name in der Kopfzeile; immer helles Design. Auch das Drucken über das Browsermenü liefert diese Seiten statt der Oberfläche.
- **Punkt 27:** **Klasse aus anderem Projekt übernehmen** (mit Paket und den Bildern/Klängen, die im Quelltext vorkommen; gleichnamige Klassen nur nach ausdrücklichem Anhaken ersetzen) und **mehrere Projekte gleichzeitig**: „Neuer Tab“ in „Meine Projekte“, jedes Tab behält sein Projekt beim Neuladen, Warnung, wenn dasselbe Projekt in zwei Tabs offen ist.
- **Punkt 30.6:** **Verschiebbare Trennlinie** zwischen Arbeitsbereich und unterer Leiste mit Maus, Finger oder Pfeiltasten (im Touch-Modus 28 px hohe Griffleiste), Doppelklick/Doppeltipp stellt den Standard her; im schmalen Hochformat ändert sie die Diagrammhöhe. Die Höhe wird in den Einstellungen gemerkt.
- **Punkt 34.5:** **QR-Code** zum Projekt-Link, eigener Erzeuger ohne fremde Bibliothek (neue Datei `qr.js`, Versionen 1 bis 40), Vollbild für den Beamer, als SVG speicherbar. Grenze: höchstens 2953 Zeichen; gut scanbar sind etwa 1200 (das Beispiel „Bankkonto“ mit allen Javadoc-Kommentaren ergibt schon Version 32).
- Dazu: Tests `tests/zuruecksetzen.js` (12 Prüfungen), `tests/stufe-e.js` (51 Prüfungen im Browser mit Maus und im emulierten iPad) und `tests/qr.js` (68 QR-Codes, mit dem unabhängigen Decoder jsQR eingelesen); README mit neuen Punkten für die Geräte-Checkliste.

Gemergt am 29.11.2026 (Pull Request #12, Debugger, Punkt 3 und 32.4):

- **Punkt 3:** **Debugger wie in BlueJ**
  1. Haltepunkte per Klick/Tipp auf die Zeilennummer (roter Punkt), nur in Zeilen mit einer Anweisung; gespeichert im Projekt (`bp` je Klasse), wandern beim Einfügen/Löschen von Zeilen mit. „Bearbeiten ▾“: Haltepunkt setzen/entfernen, alle entfernen, Debugger anzeigen.
  2. Anhalten vor der Zeile, Markierung blau im Editor mit Pfeil an der Zeilennummer; Laufanzeige „Angehalten“.
  3. Debugger-Fenster (verschiebbar, Größe änderbar): statische Variablen der Klasse, Instanzvariablen von `this`, lokale Variablen.
  4. Knöpfe „Schritt“ (F8), „Schritt hinein“ (F7), „Fortsetzen“ (F9), „Beenden“, dazu „⏸ Anhalten“ (auch in der Laufanzeige) für laufende Programme und Endlosschleifen.
  5. Aufrufliste; Klick auf einen Eintrag zeigt dessen Variablen und springt im Editor zur Zeile.
  6. Objekte und Arrays per Klick inspizieren (Inspektor wie auf der Objektleiste).
  - Technik: Ist ein Haltepunkt gesetzt oder wird schrittweise ausgeführt, schaltet der Interpreter die schnellen Wege ab und prüft vor jeder Anweisung (und vor jedem Schleifendurchlauf), ob er anhält; ohne Haltepunkte läuft er so schnell wie vorher. Verschachtelte Aufrufe aus Bibliotheksmethoden (z. B. `compareTo` beim Sortieren, `toString` in einer Ausgabe) laufen am Stück. Maus-/Tastaturereignisse während einer Pause fallen weg.
- **Punkt 32.4:** Im Touch-Modus breitere Zeilennummern-Spalte mit großem Haltepunkt-Punkt; Debugger-Knöpfe und Aufrufliste mit 44-px-Tippflächen, Fenster in der unteren Bildschirmhälfte; beim Anhalten öffnet sich der Editor ohne Bildschirmtastatur.
- Dazu: Tests `tests/debugger.js` (29 Prüfungen) und `tests/debugger-browser.js` (37 Prüfungen mit Maus und im emulierten iPad); der Regressionstest läuft zusätzlich im Debugger-Modus.

Gemergt am 29.11.2026 (Pull Request #10, Stufe F):

- **Punkt 29:** **Bedienmodus** – Einstellung „Bedienung: Automatisch / Maus und Tastatur / Touch (Tablet)“, Erkennung über `(pointer: coarse)`, `(hover: none)` und `maxTouchPoints` (ohne User-Agent), Attribut `data-bedienung` am Wurzelelement, Schnellumschalter ✋/🖱 in der Kopfzeile, URL-Parameter `?bedienung=touch|maus`, einmaliger Hinweis bei Fingertipps im Maus-Modus und umgekehrt. Neue Datei `touch.js`.
- **Punkt 30:** **Tippflächen und Layout** – 44-px-Ziele für Knöpfe, Menüeinträge, Objekte und Fensterknöpfe; Hover nur bei `@media (hover: hover)`; Editor im Hochformat als Vollbild mit „← Diagramm“, im Querformat nebeneinander; `touch-action: manipulation` auf Bedienflächen, Pinch-Zoom der Seite bleibt erlaubt. Schwebende Fenster werden in den sichtbaren Bereich zurückgeholt.
- **Punkt 31:** **Diagramm mit dem Finger** – Ziehschwelle 10 px, langes Tippen (0,5 s) als Rechtsklick auf Klassen, Paketen, Notizen, freier Fläche und Objekten (Inspektor), eigene Doppeltipp-Erkennung, „✎ Bearbeiten“ als erster Menüeintrag, Menüs als Auswahlblatt unten, Wischen und Zwei-Finger-Zoom im Diagramm, wischbare Objektleiste, Knopf „+ Paket“ in der Diagramm-Werkzeugleiste (neben „+ Neue Klasse“ in der Kopfzeile).
- **Punkt 32:** **Editor mit Bildschirmtastatur** – Sonderzeichen-Leiste über der Tastatur (Klammern, Operatoren, Einrücken/Ausrücken, Cursor, Rückgängig/Wiederholen, Kommentieren), Höhe über `visualViewport`, typografische Anführungszeichen, Gedankenstrich und Auslassungspunkte werden zurückverwandelt (nicht in Kommentaren), mit Hinweis in der Fehlermeldung; größere Schrift im Touch-Modus. Tasten der Hardwaretastatur wie bisher.
- **Punkt 33:** **Direkteingabe, Terminal, Grafik, Dialoge** – Eingabezeilen über der Tastatur, Terminal im Touch-Modus angedockt, eigene große Dialoge für `JOptionPane` (Meldung, Eingabe, Bestätigung) und `InputDialog`/`MessageDialog` statt `window.prompt`/`confirm`, Steuerkreuz ✥ (Pfeile, Leertaste, Enter, mit Wiederholung beim Halten) und Tastatur-Knopf ⌨ im Grafikfenster.
- **Punkt 34:** **Speichern auf Schul-iPads** – `navigator.storage.persist()` beim Start, Hinweis auf die Safari-Löschung, Erinnerung „Projekt als ZIP sichern“ nach 20 Minuten Arbeit, „Projekt ▾ → Teilen …“ über `navigator.share` mit der ZIP-Datei.
- **Punkt 35:** **Web-App** – `manifest.webmanifest`, App-Symbole in `icons/`, Service Worker `sw.js` (läuft offline, holt Updates im Hintergrund), Anleitung für Web-Clips per MDM (Jamf School, Relution, Mosyle) im README.
- **Punkt 36:** Automatischer Test `tests/ipad.js` mit dem Playwright-Profil „iPad“ (23 Prüfungen: Modus, Tippen, langes Tippen, Ziehen, Doppeltipp, Auswahlblatt, Sonderzeichen-Leiste, Anführungszeichen, Dialoge, Steuerkreuz, Manifest, Service Worker) und Checkliste für echte Geräte im README.
- **Punkt 28** (Tablet-Bedienung) ist damit ebenfalls erledigt.
- **Noch offen:** siehe oben unter Stufe F.

Gemergt am 29.11.2026 (Pull Request #9, Stufe B):

- **Punkt 12:** **Dokumentationsansicht** – Umschalter „Quelltext / Dokumentation“ im Editor (auch `Strg+J`, Klassenmenü „Dokumentation anzeigen“). Aus den Javadoc-Kommentaren entsteht eine Übersicht wie bei javadoc: Klassenbeschreibung mit `@author`/`@version`, Tabellen für Attribute, Konstruktoren und Methoden mit erstem Satz, Details mit `@param`, `@return`, `@throws`, `@see`, `{@code …}`. Fehlende Beschreibungen werden markiert, „Quelltext“ springt zur Zeile, wahlweise auch private Elemente. Neue Datei `doctools.js`.
- **Punkt 13:** **Codevervollständigung** mit `Strg+Leertaste` – nach `objekt.` die Methoden und Attribute des Typs (eigene Klassen mit geerbten Methoden und Javadoc, Bibliotheksklassen wie `String`, `Math`, `ArrayList`, `HashMap`, `Scanner`, `Turtle`, `GPanel`), auch für Ketten wie `liste.get(0).` mit Generics, `new Konto().`, `this.`, `Klasse.` (nur statische) und Arrays (`length`); ohne Punkt Variablen, Methoden, Klassennamen und Schlüsselwörter. Pfeiltasten, Enter/Tab, Esc; bei Methoden mit Parametern steht der Cursor in der Klammer. Neue Datei `completion.js`.
- **Punkt 14:** **Diagramm erweitert** (neue Datei `diagtools.js`, Werkzeugleiste oben rechts im Diagramm):
  1. „Erbt von“: Pfeil von der Unterklasse zur Oberklasse ziehen (oder nacheinander anklicken) setzt `extends` bzw. `implements` im Quelltext; Kreise, enums, records und Interfaces werden wie in Java geprüft, eine vorhandene Oberklasse wird nur nach Rückfrage ersetzt. Klick auf einen Vererbungspfeil entfernt ihn aus dem Quelltext.
  2. Notizen (gelbe Zettel, je Paket, verschiebbar) und die Projektbeschreibung README.TXT als Zettel oben links wie in BlueJ; beides wandert ins ZIP (Notizen als zusätzliche Schlüssel in `package.bluej`, die BlueJ überliest) und wird beim Import wieder eingelesen. Rechtsklick auf eine freie Stelle zeigt die Diagramm-Befehle.
  3. Zoom 50 bis 200 % (auch `Strg` + Mausrad) und „Benutzt“-Pfeile ein-/ausblenden (gemerkt in den Einstellungen, im ZIP als `package.showUses`).
  4. Nicht übersetzte Klassen sind deutlicher schraffiert, der Name bleibt lesbar, Tooltip „Noch nicht übersetzt“; records bekommen «record».
- Dazu: Test `tests/editor-diagramm.js` (51 Prüfungen).

Gemergt am 28.11.2026 (Pull Requests #6 und #7), live auf GitHub Pages:

- **Punkt 20:** **java.util ergänzt** – `LinkedList`, `ArrayDeque`, `Stack`, `PriorityQueue` (mit Comparator), `Queue`/`Deque`, `LinkedHashSet`/`LinkedHashMap`, `TreeSet`/`TreeMap` mit `first`, `floor`, `ceiling` …, `Map.Entry` und `entrySet`, `Iterator` mit `remove`, eigene `Iterable`-Klassen in der for-each-Schleife, `List.of`, `Set.of`, `Map.of`, weitere `Collections`- und `Arrays`-Methoden.
- **Punkt 21:** **Geprüfte Ausnahmen** – fehlendes `throws`/`catch` wird wie bei javac gemeldet (deutsch), ebenso ein `catch` für eine geprüfte Ausnahme, die nie auftreten kann; `IOException`, `FileNotFoundException`, `InterruptedException` bei `Thread.sleep`.
- **Punkt 22:** **Neuere Sprachmittel** – `switch` mit `->` als Anweisung und Ausdruck (mit `yield`, Prüfung auf `default` bzw. alle enum-Werte), `record` (kompakter Konstruktor, `toString`, `equals`, `hashCode`), `var`, Textblöcke `"""`.
- **Punkt 23:** **Pakete** – „Projekt ▾ → Neues Paket …“, Pakete als Ordner im Diagramm (Doppelklick öffnet, `<zurück>`, Pfadleiste), neue Klassen bekommen `package …;`; `import` (einzeln, `.*`, voll qualifizierte Namen) und Sichtbarkeit (`public`, `protected`, paketweit) werden wie in Java geprüft; ZIP mit Unterordnern und eigener `package.bluej` je Paket, BlueJ-Projekte mit Paketen werden importiert.
- **Punkt 24:** **Einfaches Swing** – `JFrame` (auch als Oberklasse), `JPanel`, `JButton`, `JLabel`, `JTextField`, `JPasswordField`, `JTextArea`, `JScrollPane`, `JCheckBox`, `ActionListener` (auch als Lambda), `JOptionPane`, `SwingUtilities.invokeLater`, `javax.swing.Timer`; Layouts `FlowLayout`, `BorderLayout`, `GridLayout` und `setLayout(null)` mit `setBounds`; Farben, Schriften, Rahmen. Neues Beispiel „Fenster mit Swing“ (Rechner, Zähler mit Timer). Mit PR #8 vervollständigt: eigenes Zeichnen mit `paintComponent(Graphics g)` und `repaint()` (`Graphics`/`Graphics2D` mit Linien, Rechtecken, Ovalen, Bögen, Polygonen, Text, Bildern, `BasicStroke`, `translate`/`rotate`/`scale`, `FontMetrics`), Menüs (`JMenuBar`, `JMenu`, `JMenuItem`, `JCheckBoxMenuItem`, Separatoren), `JComboBox`, `JList` mit `DefaultListModel`, `JRadioButton`/`ButtonGroup`, `JToggleButton`, `JSlider`, `JProgressBar`, `ImageIcon`; Maus-, Tastatur-, Item-, Change-, ListSelection- und Window-Listener auf Komponenten und Fenstern. Neues Beispiel „Malfeld“. Nicht enthalten: `JTable`, `JTree`, `JFileChooser`, Kontextmenüs, Drag and Drop.

Gemergt am 28.11.2026 (Pull Request #5), live auf GitHub Pages:

- **Punkt 5:** **Innere, statische und anonyme Klassen** – statische und innere Klassen (Zugriff auf das äußere Objekt, `Aussen.this`), lokale Klassen in Methoden, anonyme Klassen (`new Runnable() { … }`, `new MouseAdapter() { … }`); eingefangene Variablen müssen effektiv final sein (deutsche Fehlermeldung); gleichnamige innere Klassen in verschiedenen Klassen (z. B. `Knoten`) gehen.
- **Punkt 6:** **Lambdas und Methodenreferenzen** – `x -> …`, `(a, b) -> { … }`, `String::length`, `System.out::println`, `this::m`, `Klasse::new`; Zieltyp wird geprüft; `java.util.function` (`Function`, `Consumer`, `Predicate`, `Supplier`, `BiFunction` …) und `Comparator` (`comparing`, `thenComparing`, `reversed`); `list.sort/forEach/removeIf/replaceAll`, `Map.forEach/merge/computeIfAbsent`, Comparator bei `Collections.sort`, `Arrays.sort`, `TreeSet`, `TreeMap`; Lambdas und anonyme Klassen auch als APLU-Listener.

Gemergt am 28.11.2026 (Pull Request #4), live auf GitHub Pages:

- **Punkt 4:** **Terminalfenster wie in BlueJ** – eigenes, verschiebbares Fenster, das bei Ausgabe oder Eingabe erscheint (auch unten andockbar); Eingaben für `Scanner` und `Console` direkt im Terminal (Scanner lässt wie Java nach `nextInt()` den Zeilenrest für `nextLine()` übrig); Optionen „Bei jedem Methodenaufruf leeren“ und „Methodenaufrufe protokollieren“; `System.err` rot, Inhalt kopieren oder als Textdatei speichern.

Gemergt am 28.11.2026 (Pull Request #3), live auf GitHub Pages:

- **Punkt 16:** **Echte Zeitsteuerung** – mit Punkt 1 umgesetzt und jetzt mit typischen Animationsprogrammen (Endlos-Animation mit `delay`, Beenden-Knopf, Pfeiltasten-Turtle) geprüft.
- **Punkt 17:** **Maus- und Tastaturereignisse** – `kbhit()`, `getKey()`, `getKeyCode()`, `getKeyCodeWait()` bei `GPanel` und `TurtleFrame`; Listener wie in Java/APLU (`MouseListener`, `MouseMotionListener`, `KeyListener`, `MouseAdapter`, `KeyAdapter`, `MouseHitListener`, `TurtleHitListener`, `MouseDoubleClickListener`, `ExitListener`) mit `MouseEvent`/`KeyEvent` und `KeyEvent.VK_…`; `TurtleFrame`, `Monitor.putSleep()`/`wakeUp()`. Listener zunächst als eigene Klasse oder mit `implements …` und `this` (anonyme Klassen mit Punkt 5).
- **Punkt 18:** **Bilder** – „Projekt ▾ → Bilder und Klänge …“, Dateien werden im Projekt gespeichert und im ZIP ex-/importiert; `GPanel.image(…)`, Turtle-Sprites (`new Turtle("hase.gif")`), `drawImage`, `drawBkImage`.
- **Punkt 19:** **Sound** – `Turtle.sound(…)`, `beep()`, `SoundPlayer.playSine(…)` und `SoundPlayer` für Klangdateien (wav, mp3, ogg).
- Dazu: Beispiel „Maus und Tastatur“, Test `tests/ereignisse.js`.

Gemergt am 28.11.2026 (Pull Request #2), live auf GitHub Pages:

- **Punkt 1:** **Interpreter unterbrechbar** – Ausführung in Zeitscheiben (Generator-Funktionen), Oberfläche bleibt bedienbar, Ausgabe erscheint sofort. Dazu gleich: Anzeige „Programm läuft …“ mit Knopf „■ Beenden“ (statt Abbruch nach 20 Mio. Schritten), Grafik live statt Aufzeichnung (auch Endlos-Animationen), echtes `Thread.sleep`/`delay`. Regressionstest `tests/regression.js` (alle Beispiele, Ausgaben vorher/nachher gleich); Geschwindigkeit: Schleifen praktisch gleich, Methodenaufrufe ca. 10 % langsamer, maximale Rekursionstiefe ca. 580 statt 650.

Gemergt am 28.11.2026 (Pull Request #1), live auf GitHub Pages:

- **Punkt 8:** **Bereichsfärbung (Scope Highlighting)** (M, ★★★) – farbige Kästen für Klasse, Methode, Schleife, `if`; das Markenzeichen des BlueJ-Editors und sehr hilfreich gegen Klammerfehler.
- **Punkt 9:** **Klammerpaare hervorheben** und passende Klammer automatisch schließen (S, ★★).
- **Punkt 10:** **Suchen und Ersetzen** im Editor, „Gehe zu Zeile“ (S–M, ★★).
- **Punkt 11:** **Code automatisch einrücken** (ganze Klasse neu formatieren, BlueJ „Auto-Layout“) und **Zeilen ein-/auskommentieren** (S, ★★).
- **Punkt 15:** **Einstellungen** (S, ★★): Schriftgröße für Beamer, dunkles Design, Tabulatorweite.

Bewusst weggelassen: Greenfoot, Stride (Rahmen-Editor), Team-/Git-Funktionen, eigene JAR-Bibliotheken einbinden, JAR-Export (im Browser nicht sinnvoll umsetzbar).
