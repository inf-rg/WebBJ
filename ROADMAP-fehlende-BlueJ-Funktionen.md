# Java-Werkbank: Was im Vergleich zu BlueJ noch fehlt

Stand: 28.11.2026, nach dem Pull Request zu Stufe B (erledigte Punkte stehen unten unter „Erledigt“; die Nummern bleiben gleich). Grundlage: Quelltext der Java-Werkbank (interp.js, app.js, aplu.js, gfx.js) verglichen mit dem Funktionsumfang von BlueJ 5 (Greenfoot und Stride ausgeklammert).

**Aufwand:** S = eine kurze Sitzung · M = ein bis zwei Sitzungen · L = mehrere Sitzungen · XL = größeres Vorhaben über viele Sitzungen.
**Nutzen:** ★★★ fast jede Unterrichtsstunde · ★★ regelmäßig · ★ gelegentlich / Oberstufe.

## Was schon gut abgedeckt ist

Klassendiagramm mit automatischen Pfeilen, Editor mit Zeilennummern, Hervorhebung, Einrücken und deutschen Fehlermeldungen, Objektleiste (Methoden aufrufen, auch geerbte, Inspizieren, Klassenvariablen), Direkteingabe (Codepad) mit Verlauf, Ergebnis auf die Objektleiste legen, Generics-Syntax, `enum`, Ausnahmen, `printf`/`String.format`, `ArrayList`/`HashMap`/`HashSet`/`TreeMap`/`LinkedList`, Speichern im Browser, ZIP-Austausch mit echtem BlueJ, APLU-Turtle/GPanel.

## Der wichtigste Umbau vorab

Erledigt (Punkt 1, siehe unten): Der Interpreter kann jetzt **pausieren und weiterlaufen**. Darauf bauen Debugger, Terminal-Eingabe sowie Maus- und Tastaturereignisse auf.

---

## Stufe A: Grundlage und größter Unterrichtsnutzen

2. **Laufanzeige und „Programm beenden“** (S–M, ★★★) – BlueJ: „Virtuelle Maschine zurücksetzen“, gestreifte Laufanzeige
   1. ~~Anzeige „läuft …“ während der Ausführung.~~ (mit Punkt 1 erledigt)
   2. ~~Knopf „Beenden“ statt Abbruch nach 20 Mio. Schritten.~~ (mit Punkt 1 erledigt)
   3. „Zurücksetzen“: Objektleiste leeren, statische Variablen neu initialisieren.

3. **Debugger** (L, ★★★) – im Unterricht eines der wichtigsten BlueJ-Werkzeuge
   1. Haltepunkte per Klick auf die Zeilennummer setzen/entfernen (rote Markierung, mit Projekt gespeichert).
   2. Am Haltepunkt anhalten, aktuelle Zeile im Editor hervorheben.
   3. Debugger-Fenster: lokale Variablen, Attribute von `this`, statische Variablen.
   4. Knöpfe „Schritt“, „Schritt hinein“, „Fortsetzen“, „Beenden“.
   5. Aufrufliste (Call Stack) anzeigen, Klick springt in die jeweilige Methode.
   6. Objekte aus dem Debugger inspizieren.

4. ~~**Terminalfenster wie in BlueJ**~~ (erledigt, siehe unten)

5. ~~**Innere, statische und anonyme Klassen**~~ (erledigt, siehe unten)

6. ~~**Lambdas und Methodenreferenzen**~~ (erledigt, siehe unten)

7. **Unit-Tests (JUnit) wie in BlueJ** (L, ★★, besonders Oberstufe)
   1. Testklassen erkennen (`@Test`, `assertEquals`, `assertTrue`, `assertNull` …) und im Diagramm grün darstellen.
   2. „Alle Tests ausführen“ mit Ergebnisfenster (grün/rot, Meldung, Zeile).
   3. Testklasse zu einer Klasse anlegen (Rechtsklick „Testklasse erzeugen“).
   4. `@BeforeEach`/`setUp` und „Objektleiste → Testfixture“ bzw. „Testfixture → Objektleiste“.
   5. „Testmethode aufzeichnen“: Aufrufe auf der Objektleiste werden zu Testcode.

## Stufe B: Editor und Diagramm auf BlueJ-Niveau

Erledigt (Punkte 12 bis 14, siehe unten).

## Stufe C: Grafik und interaktive Programme (APLU)

Erledigt (Punkte 16 bis 19, siehe unten). Listener als anonyme Klasse oder Lambda gehen seit PR #5 ebenfalls.

## Stufe D: Java-Sprachumfang und Bibliothek ergänzen

Erledigt (Punkte 20 bis 24, siehe unten).

## Stufe E: Rund um den Unterricht (BlueJ hat das nicht, im Browser aber naheliegend)

25. **Projekt per Link teilen** (M): Projekt in die URL kodieren, damit Schülerinnen und Schüler eine Aufgabe mit einem Klick öffnen.
26. **Drucken/PDF** von Quelltext und Klassendiagramm (S–M, BlueJ kann das auch).
27. **Mehrere Projekte gleichzeitig / Klasse aus anderem Projekt übernehmen** (S–M).
28. **Tablet-Bedienung** (M): Rechtsklick-Menüs per langem Tippen, größere Bedienelemente.

## Stufe F: Schüler-iPads (Touch-Bedienung)

Verfeinert Punkt 28 in kleine Schritte. Ausgangslage im Code: Diagramm, Fenster und Grafik nutzen schon Pointer-Events (Antippen einer Klasse öffnet ihr Menü, Ziehen verschiebt sie), der Editor hat `autocorrect`/`autocapitalize` aus. Es fehlen vor allem eine Umschaltung, größere Tippflächen, Hilfen für die Bildschirmtastatur und sicheres Speichern.

**Geräteerkennung:** Ja, aber über Fähigkeiten statt über den Gerätenamen. iPadOS meldet sich in Safari als Mac, der User-Agent taugt also nicht. Zuverlässig sind `matchMedia('(pointer: coarse)')` und `(hover: none)` (Hauptbedienung ist der Finger) sowie `navigator.maxTouchPoints > 1` (erkennt auch das „Mac“-iPad). Nicht erkennbar ist, ob eine Tastaturhülle angeschlossen ist; ein iPad mit Trackpad kann auch wie ein Mausgerät wirken. Deshalb: automatisch vorschlagen, manuell umschaltbar.

29. **Bedienmodus: automatisch erkennen und manuell umschalten** (S, ★★★)
    1. Einstellung „Bedienung: Automatisch / Maus und Tastatur / Touch (Tablet)“ im Einstellungsdialog, gespeichert mit den übrigen Einstellungen.
    2. „Automatisch“ per Feature-Erkennung wie oben beschrieben, ohne User-Agent.
    3. Modus als Attribut am Wurzelelement (`data-bedienung="touch"`); alle Touch-Anpassungen hängen nur daran. Umschalten wirkt sofort, ohne Neuladen.
    4. Schnellumschalter in der Kopfzeile (Symbol Hand/Maus) und URL-Parameter `?bedienung=touch` für Lehrer-Links (passt zu Punkt 25).
    5. Einmaliger Hinweis „Tablet-Modus einschalten?“, wenn im Maus-Modus Fingertipps erkannt werden (`pointerType === 'touch'`), und umgekehrt.

30. **Größere Bedienelemente und iPad-Layout** (S–M, ★★★)
    1. Im Touch-Modus mindestens 44 × 44 px Tippfläche für Knöpfe, Menüeinträge, Objekte auf der Objektleiste und Fensterknöpfe (Schließen bei Terminal, Grafik, Swing).
    2. Hover-Effekte nur bei `@media (hover: hover)`, sonst „kleben“ Hervorhebungen nach dem Tippen.
    3. Umbruchgrenze prüfen: Das iPad im Hochformat (820–834 px) fällt heute unter die Handy-Ansicht (< 860 px). Hochformat: Diagramm oben, Editor als Vollbild mit deutlichem „← Diagramm“-Knopf. Querformat (1080–1366 px): Diagramm und Editor nebeneinander.
    4. Split View und Slide Over (Fensterbreite ca. 320–700 px) prüfen.
    5. Doppeltipp-Zoom und versehentliches Markieren auf Bedienflächen verhindern (`touch-action: manipulation`, `user-select: none` an Knöpfen), Pinch-Zoom der Seite aber erlauben (Barrierefreiheit).
    6. Optional: Trennlinie zwischen Arbeitsbereich und unterem Bereich mit dem Finger verschiebbar.

31. **Diagramm und Objektleiste mit dem Finger** (M, ★★★)
    1. Ziehschwelle bei Fingerbedienung von 5 auf ca. 10 px erhöhen, damit ein Tipp nicht als Verschieben zählt (Tippen öffnet das Menü schon heute).
    2. Langes Tippen (ca. 0,5 s) als Ersatz für den Rechtsklick überall, wo es ein Kontextmenü gibt (Klassen, Pakete, Objekte); iPadOS löst `contextmenu` nicht zuverlässig aus, daher eigener Zeitgeber über Pointer-Events.
    3. Doppeltipp zum Öffnen des Editors mit eigener Erkennung statt `dblclick`; „Bearbeiten“ als erster, großer Eintrag im Klassenmenü.
    4. Menüs im Touch-Modus als großes Auswahlblatt (unten bzw. am Finger), mit Schließen durch Tippen daneben.
    5. Freie Diagrammfläche mit einem Finger verschieben, mit zwei Fingern zoomen (gemeinsam mit Punkt 14.3).
    6. Objektleiste waagerecht wischbar; Inspektor per langem Tippen auf ein Objekt.
    7. Gut sichtbarer Knopf „+ Klasse“ (und „+ Paket“) statt nur über Menüs.

32. **Editor mit Bildschirmtastatur** (M–L, ★★★)
    1. Symbolleiste über der Tastatur mit `{ } ( ) [ ] ; = " < > + - * / ! & | .`, Einrücken/Ausrücken, Cursor ← →, Rückgängig/Wiederholen und Ein-/Auskommentieren. Auf der deutschen iPad-Tastatur liegen Klammern und Semikolon nur auf der Zahlen-/Symbolebene, die Leiste spart also viele Umschaltungen.
    2. Editorhöhe an die eingeblendete Tastatur anpassen (`visualViewport`), damit die Cursorzeile sichtbar bleibt.
    3. „Intelligente Interpunktion“ von iPadOS abfangen: typografische Anführungszeichen („ “ ‚ ‘) zu `"` und `'` sowie Gedankenstrich (aus `--`, z. B. bei `i--`) zurückverwandeln (`beforeinput`/`input`), mit deutscher Meldung, falls es doch durchrutscht. Hinweis für Lehrkräfte: per Einstellungen oder MDM abschaltbar.
    4. Im Touch-Modus größere Schrift und Zeilenhöhe als Voreinstellung; Zeilennummern mit großer Tippfläche (wichtig für Haltepunkte, Punkt 3).
    5. Prüfen, dass die farbige Hervorhebung über dem Textfeld Lupe, Cursorziehen und Auswahlgriffe von iPadOS nicht stört.
    6. Fehlermeldung antippen springt in die Zeile; Codevervollständigung (Punkt 13) als antippbare Vorschlagsleiste.
    7. Hardwaretastatur (Smart/Magic Keyboard): Befehlstaste wie Strg testen, Tab-Taste darf den Fokus nicht verlassen.

33. **Direkteingabe, Terminal, Grafik und Dialoge auf dem iPad** (S–M, ★★)
    1. Eingabezeilen von Direkteingabe und Terminal bleiben über der Tastatur sichtbar (`visualViewport`).
    2. Fenster (Terminal, Grafik, Swing) im Touch-Modus angedockt oder als Vollbild-Blatt; schwebende Fenster dürfen nie aus dem sichtbaren Bereich geraten.
    3. `window.prompt`/`window.confirm` (Scanner-Ausweichweg, `JOptionPane`) durch eigene, große Dialoge ersetzen.
    4. Einblendbares Steuerkreuz und Leertaste im Grafikfenster für Programme mit `getKeyCode()`/`KeyListener` – ohne Tastaturhülle gibt es keine Pfeiltasten.
    5. Knopf „⌨“ im Grafikfenster, der die Bildschirmtastatur für `getKey()`/`kbhit()` öffnet.
    6. Fingertipp und Apple Pencil kommen als Mausklick an (geht über Pointer-Events), auf echtem Gerät prüfen.

34. **Speichern und Dateien auf Schul-iPads** (S–M, ★★★)
    1. Safari löscht Website-Daten nach 7 Tagen ohne Besuch, auf geteilten iPads (Shared iPad) oft beim Abmelden. Beim Start `navigator.storage.persist()` anfragen und im Touch-Modus darauf hinweisen.
    2. Erinnerung „Projekt als ZIP sichern“ (z. B. nach 20 Minuten Arbeit oder beim Verlassen der Seite).
    3. ZIP-Export und -Import mit der Dateien-App prüfen (iCloud, OneDrive, Schulserver).
    4. Knopf „Teilen“ über `navigator.share` mit der ZIP-Datei (AirDrop an die Lehrkraft, Teams, Moodle, IServ).
    5. Mit Punkt 25: QR-Code zum Projekt-Link, damit die Klasse eine Aufgabe vom Beamer direkt aufs iPad holt.

35. **Als Web-App auf dem Home-Bildschirm** (M, ★★)
    1. Web-App-Manifest und App-Symbol: „Zum Home-Bildschirm“ ergibt eine Vollbild-App ohne Safari-Leisten (mehr Platz); deren Speicher fällt nicht unter die 7-Tage-Löschung.
    2. Service Worker: die Werkbank läuft auch bei wackligem Schul-WLAN offline.
    3. Kurzanleitung im README, wie die Web-App per MDM (z. B. Jamf School, Relution, Mosyle) als Web-Clip an alle Schüler-iPads verteilt wird.

36. **Auf echten Geräten prüfen** (S, ★★)
    1. Checkliste: iPad hoch/quer, Split View, mit und ohne Tastaturhülle, Apple Pencil, dunkles Design.
    2. Automatischer Test mit dem Playwright-Geräteprofil „iPad“ (Touch, Bildschirmgröße): Tippen öffnet Menü, langes Tippen, Ziehen, Symbolleiste fügt Zeichen ein.

**Vorschlag für die Reihenfolge in Stufe F:** 29 → 30.1–30.3 → 31.1–31.3 → 32.1–32.3 → 34.1–34.2 → 33.4 → Rest nach Bedarf. Die ersten vier Schritte zusammen sind etwa ein mittelgroßer Pull Request und machen die Werkbank schon gut mit dem Finger bedienbar.

---

## Stufe G: Nachvollziehbare Abgaben (kopierter Code, KI)

Ziel: Bei einer Abgabe als ZIP soll die Lehrkraft sehen können, **wie** der Code entstanden ist: getippt, aus dem eigenen Projekt umkopiert oder von außen eingefügt (Mitschüler, Internet, KI). Alles läuft wie bisher ohne Server. Der Verlauf liegt im Browser und wird als zusätzliche Datei (z. B. `werkbank-verlauf.json`) in die ZIP gepackt. BlueJ ignoriert diese Datei, die ZIP bleibt also mit BlueJ kompatibel.

**Grundsatz:** Die Werkzeuge liefern **Hinweise für ein Gespräch, keine Beweise**. Wer KI-Code von einem zweiten Bildschirm abtippt, erzeugt einen unauffälligen Verlauf. Und ein Schüler, der viel einfügt, kann das aus guten Gründen tun, etwa beim Umbauen des eigenen Codes oder mit Vorlagen der Lehrkraft.

37. **Aufzeichnungsmodus „Abgabe“** (S, ★★★, Grundlage für 38–41)
    1. Projekteinstellung „Entstehung aufzeichnen“, die die Lehrkraft beim Verteilen einer Aufgabe vorgibt (zusammen mit Punkt 25: Link mit `?abgabe=1`) oder die der Schüler selbst einschaltet.
    2. Gut sichtbare Anzeige in der Kopfzeile („● Verlauf wird aufgezeichnet“), die man antippen kann. Sie erklärt in einfachen Worten, was gespeichert wird.
    3. Bei aufgezeichneten Projekten startet die Vorlage der Lehrkraft als Ausgangszustand. Ihr Code zählt später nicht als „eingefügt“.

38. **Einfügen protokollieren** (S–M, ★★★)
    1. Jedes Einfügen (`paste`), Hineinziehen (Drag and Drop) und Importieren von `.java`-Dateien wird mit Zeitpunkt, Klasse, Zeile, Länge in Zeichen und Zeilen und dem eingefügten Text festgehalten.
    2. Herkunft **intern oder extern**: Kopieren und Ausschneiden innerhalb der Werkbank merkt sich einen Fingerabdruck (Prüfsumme) des Textes. Stimmt der eingefügte Text damit überein, gilt er als „aus dem eigenen Projekt“, sonst als „von außen“. Vorlagecode der Lehrkraft gilt als „Vorlage“.
    3. Kennzahlen pro Klasse und Projekt: Anteil eingefügter Zeichen am Endstand, größter einzelner Einfügeblock, Einfügen von außen kurz vor der Abgabe.
    4. Im Editor (nur für die Lehrkraft im Prüfmodus, siehe 40) eingefügte Stellen farbig unterlegen: von außen orange, intern grau.

39. **Entstehungsverlauf aufzeichnen** (M, ★★)
    1. Änderungen am Quelltext als kompakte Schritte speichern (Position, gelöschter und neuer Text, Zeit), gebündelt etwa pro Sekunde. So lässt sich jeder Zwischenstand exakt wiederherstellen.
    2. Zusätzlich festhalten: Übersetzungsversuche mit Ergebnis und Fehlermeldungen, Programmläufe und Methodenaufrufe, Rückgängig-Schritte, Öffnen und Schließen von Klassen.
    3. Auswertung: aktive Arbeitszeit, Pausen (z. B. über 2 Minuten), Tippgeschwindigkeit, Verhältnis von Löschen zu Schreiben und Zahl der Übersetzungsfehler über die Zeit. Auffällig ist z. B. viel fertiger Code ohne Tippfehler, ohne Korrekturen und ohne Übersetzungsfehler dazwischen.
    4. Größe begrenzen: Verlauf komprimiert in der ZIP (JSZip ist vorhanden). Warnung, falls der Speicher im Browser knapp wird. Mehrere Sitzungen und Geräte werden aneinandergehängt, wenn das Projekt per ZIP weitergegeben wird.

40. **Prüfansicht mit Zeitraffer für die Lehrkraft** (M–L, ★★★)
    1. Teil der Lehrerversion (44): Dort öffnet „Abgabe prüfen …“ eine Abgabe-ZIP schreibgeschützt.
    2. Zeitleiste mit Markierungen für Einfügen (intern/extern), Übersetzungen (grün/rot), Pausen und Sitzungen. Klick springt zum Zwischenstand.
    3. Wiedergabe als Zeitraffer (1×, 10×, 60×, Pausen überspringen), dabei sieht man den Editor so, wie er damals aussah.
    4. Zusammenfassung auf einer Seite: Arbeitszeit, Zahl der Sitzungen, Anteil eingefügt von außen, größte Einfügungen mit Inhalt, Fehlerverlauf. Als PDF oder Ausdruck (Punkt 26) für die Akte.
    5. Hinweis, wenn eine ZIP **keinen** Verlauf enthält oder der Verlauf nicht zum Code passt (siehe 41).

41. **Manipulationsschutz des Verlaufs** (S–M, ★★)
    1. Hash-Kette: Jeder Eintrag enthält die SHA-256-Prüfsumme des vorigen (Web Crypto API). Ein nachträglich gelöschter oder geänderter Eintrag bricht die Kette.
    2. Stärkste Prüfung ohne Server: Die Prüfansicht spielt den Verlauf von der Vorlage an vollständig nach und vergleicht das Ergebnis mit den `.java`-Dateien der ZIP. Wurde Code außerhalb der Werkbank geändert (z. B. in einem anderen Editor), passt der Endstand nicht. Die Prüfansicht zeigt dann die abweichenden Stellen.
    3. Ehrliche Grenze: Da alles im Browser des Schülers läuft, kann jemand mit genug Fachwissen einen passenden Verlauf künstlich erzeugen. Eine Prüfsumme allein schützt davor nicht. Echte Fälschungssicherheit bräuchte eine Abgabe an einen Server oder eine Signatur durch die Lehrkraft, was der Grundidee „ohne Server“ widerspricht. Optional später: Prüfsumme des Endstands bei der Abgabe an die Lehrkraft übermitteln, z. B. als kurzer Code zum Abschreiben oder per Schul-Plattform.

42. **Abgaben untereinander vergleichen** (M–L, ★★★)
    1. Teil der Lehrerversion (44): „Abgaben vergleichen …“ lädt mehrere ZIPs auf einmal, z. B. alle Abgaben einer Klasse.
    2. Vergleich auf Ebene der Programmstruktur statt des Textes: Quelltext in Tokens zerlegen (Lexer aus `interp.js` wiederverwenden), Bezeichner, Literale, Kommentare und Leerraum vereinheitlichen. Umbenennen von Variablen, Umformatieren oder neue Kommentare ändern das Ergebnis dann nicht. Dazu Fingerabdrücke über Token-Folgen (Winnowing, wie bei MOSS/JPlag).
    3. Vorlagecode der Lehrkraft und sehr kurze Standardstellen (Getter, `main`-Gerüst) herausrechnen, sonst sind alle Abgaben „ähnlich“.
    4. Ergebnis als Tabelle der auffälligsten Paare mit Prozentwert und Seitenansicht beider Abgaben mit farbig markierten gleichen Abschnitten.
    5. Querbezug zum Verlauf: Wurde der gemeinsame Abschnitt bei einem Schüler getippt und beim anderen von außen eingefügt?
    6. Grenze: Umgestellte Reihenfolge von Methoden wird erkannt, stark umgeschriebene Logik nicht. KI-Code ohne gemeinsame Quelle ist so nicht zu finden, dafür sind 38 und 39 da.

43. **Datenschutz und Transparenz** (S, ★★★, vor dem ersten Einsatz)
    1. Keine heimliche Aufzeichnung: Die Anzeige aus 37.2 ist immer sichtbar. Schüler können den eigenen Verlauf jederzeit in der Schüler-App ansehen (einfache Zeitleiste). Die volle Prüfansicht liegt in der Lehrerversion (44).
    2. Datensparsamkeit: Aufgezeichnet werden nur Änderungen am Projekt. Nicht erfasst werden Tastenanschläge außerhalb des Editors, andere Tabs, Bildschirminhalte, Kamera oder Standort, und es gibt keine Namen außer dem, was im Projekt steht.
    3. Daten bleiben lokal im Browser und in der ZIP. Es gibt keinen Server und keine Übertragung an Dritte. Löschen ist mit dem Projekt bzw. über „Verlauf löschen“ möglich, wobei die Prüfansicht dann „Verlauf gelöscht“ zeigt.
    4. Textbaustein für Schüler und Eltern (Zweck, Umfang, Speicherdauer, Rechtsgrundlage nach Landesschulrecht und DSGVO) in der Hilfe mitliefern. Vor dem Einsatz mit der bzw. dem Datenschutzbeauftragten der Schule abstimmen.
    5. Hinweis in der Prüfansicht: Auffälligkeiten sind ein Anlass für ein Gespräch, keine Grundlage für eine Note.

44. **Lehrerversion: eigenes Prüfwerkzeug, lokal und offline** (M, ★★★, bündelt 40–42)
    1. Eigene Seite `lehrer.html` im Repo und zusätzlich als **einzelne HTML-Datei zum Herunterladen**, die per Doppelklick ohne Internet läuft. Der Code ist eingebettet, nichts wird nachgeladen. Prüfansicht mit Zeitraffer (40), Prüfung von Hash-Kette und Endstand (41) und Abgabenvergleich (42) liegen hier, **nicht** in der Schüler-App. Die Schüler-App zeigt nur den eigenen Verlauf (43.1).
    2. Datenschutz: Die ZIPs werden nur im Browser der Lehrkraft geöffnet. Sie werden nicht hochgeladen, nicht im Speicher der Schüler-App abgelegt und beim Schließen verworfen. Optional lässt sich eine Prüfsitzung (Notizen, Ergebnisse) als Datei auf dem Dienstgerät speichern.
    3. Sammelimport: einen Ordner oder eine ZIP mit allen Abgaben einer Klasse laden. Die Übersicht zeigt alle Abgaben mit Ampel (Verlauf vorhanden, Kette intakt, Endstand passt, Anteil von außen eingefügt, Ähnlichkeit mit anderen) und lässt sich sortieren.
    4. Aufgabe vorbereiten: Vorlage-Projekt laden und als Aufgabe exportieren, mit Aufgaben-ID, Abgabefrist und eingeschaltetem Aufzeichnungsmodus (37). Daraus entsteht ein Link (Punkt 25) bzw. eine Start-ZIP für die Schüler.
    5. Schlüssel der Lehrkraft: Das Werkzeug erzeugt einmalig ein Schlüsselpaar (Web Crypto, z. B. ECDSA/ECDH P-256). Der private Schlüssel bleibt in einer passwortgeschützten Datei auf dem Dienstgerät. Der öffentliche Schlüssel steckt in der Aufgabe. Das bringt drei Dinge:
       - Die **Vorlage ist signiert**. Schüler können den Ausgangszustand nicht unbemerkt ändern, also z. B. eigenen Code nicht als „Vorlage“ tarnen.
       - Der **Verlauf in der Abgabe-ZIP wird für die Lehrkraft verschlüsselt**. Wird eine ZIP unter Schülern weitergegeben, bleibt der Verlauf für andere unlesbar und kann nicht gezielt bearbeitet werden. Die Schülerin oder der Schüler sieht den eigenen Verlauf trotzdem in der App (Transparenz, 43.1).
       - Die Ergebnisse einer Prüfung können als signierter Bericht gespeichert werden.
    6. **Grenzen ehrlich benennen:** Die Schüler-App läuft vollständig auf dem Gerät des Schülers. Was sie verschlüsselt oder mit einer Prüfsumme versieht, könnte ein technisch versierter Schüler im Prinzip auch selbst erzeugen, also einen erfundenen Verlauf mit dem öffentlichen Schlüssel verschlüsseln. Ein geheimer Schlüssel in der Schüler-App wäre auslesbar und damit nutzlos. Verschlüsselung und Signatur heben die Hürde deutlich und schützen vor Weitergabe und einfachem Herumbasteln, garantieren aber keine Fälschungssicherheit. Die wirksamste Prüfung ohne Server bleibt das Nachspielen gegen den Endstand (41.2) zusammen mit dem Gespräch. Wirklich fälschungssicher wäre erst eine Abgabe mit Zeitstempel an einen Server der Schule, was als spätere Option denkbar ist.
    7. „Verborgen“ heißt dabei: nicht in der Schüler-App verlinkt und nicht über deren Menüs erreichbar. Geheim muss das Werkzeug selbst nicht sein, denn es enthält keine Schülerdaten und ohne den privaten Schlüssel der Lehrkraft entschlüsselt es nichts.

**Reihenfolge innerhalb der Stufe:** Zuerst 43 und 37 (Regeln und sichtbare Anzeige), dann 38, weil es wenig Aufwand macht und viel bringt. Danach folgt 44 als Gerüst der Lehrerversion, und darin 39 und 40 zusammen, anschließend 41 und die Schlüssel aus 44.5. Punkt 42 ist unabhängig und kann vorgezogen werden, weil er auch ohne Verlauf funktioniert.

## Vorschlag für die Reihenfolge

1. ~~Schnelle Erfolge ohne Umbau~~ (8, 9, 10, 11, 15 und 20 sind erledigt).
2. ~~Der Umbau **1**~~ und ~~**4**~~ (erledigt), jetzt **2** (Rest: Zurücksetzen).
3. **3 Debugger** (größter didaktischer Gewinn).
4. ~~**5 und 6**~~ und ~~Stufe D (20 bis 24)~~ (erledigt).
5. **7 JUnit**, danach nach Bedarf der Rest (~~12~~, ~~13~~, ~~14~~ und Stufe F erledigt).

## Erledigt

Pull Request zu Stufe F (28.11.2026):

- **Punkt 29:** **Bedienmodus** – Einstellung „Bedienung: Automatisch / Maus und Tastatur / Touch (Tablet)“, Erkennung über `(pointer: coarse)`, `(hover: none)` und `maxTouchPoints` (ohne User-Agent), Attribut `data-bedienung` am Wurzelelement, Schnellumschalter ✋/🖱 in der Kopfzeile, URL-Parameter `?bedienung=touch|maus`, einmaliger Hinweis bei Fingertipps im Maus-Modus und umgekehrt. Neue Datei `touch.js`.
- **Punkt 30:** **Tippflächen und Layout** – 44-px-Ziele für Knöpfe, Menüeinträge, Objekte und Fensterknöpfe; Hover nur bei `@media (hover: hover)`; Editor im Hochformat als Vollbild mit „← Diagramm“, im Querformat nebeneinander; `touch-action: manipulation` auf Bedienflächen, Pinch-Zoom der Seite bleibt erlaubt. Schwebende Fenster werden in den sichtbaren Bereich zurückgeholt.
- **Punkt 31:** **Diagramm mit dem Finger** – Ziehschwelle 10 px, langes Tippen (0,5 s) als Rechtsklick auf Klassen, Paketen, Notizen, freier Fläche und Objekten (Inspektor), eigene Doppeltipp-Erkennung, „✎ Bearbeiten“ als erster Menüeintrag, Menüs als Auswahlblatt unten, Wischen und Zwei-Finger-Zoom im Diagramm, wischbare Objektleiste, Knopf „+ Paket“ in der Diagramm-Werkzeugleiste (neben „+ Neue Klasse“ in der Kopfzeile).
- **Punkt 32:** **Editor mit Bildschirmtastatur** – Sonderzeichen-Leiste über der Tastatur (Klammern, Operatoren, Einrücken/Ausrücken, Cursor, Rückgängig/Wiederholen, Kommentieren), Höhe über `visualViewport`, typografische Anführungszeichen, Gedankenstrich und Auslassungspunkte werden zurückverwandelt (nicht in Kommentaren), mit Hinweis in der Fehlermeldung; größere Schrift im Touch-Modus. Tasten der Hardwaretastatur wie bisher.
- **Punkt 33:** **Direkteingabe, Terminal, Grafik, Dialoge** – Eingabezeilen über der Tastatur, Terminal im Touch-Modus angedockt, eigene große Dialoge für `JOptionPane` (Meldung, Eingabe, Bestätigung) und `InputDialog`/`MessageDialog` statt `window.prompt`/`confirm`, Steuerkreuz ✥ (Pfeile, Leertaste, Enter, mit Wiederholung beim Halten) und Tastatur-Knopf ⌨ im Grafikfenster.
- **Punkt 34:** **Speichern auf Schul-iPads** – `navigator.storage.persist()` beim Start, Hinweis auf die Safari-Löschung, Erinnerung „Projekt als ZIP sichern“ nach 20 Minuten Arbeit, „Projekt ▾ → Teilen …“ über `navigator.share` mit der ZIP-Datei.
- **Punkt 35:** **Web-App** – `manifest.webmanifest`, App-Symbole in `icons/`, Service Worker `sw.js` (läuft offline, holt Updates im Hintergrund), Anleitung für Web-Clips per MDM (Jamf School, Relution, Mosyle) im README.
- **Punkt 36:** Automatischer Test `tests/ipad.js` mit dem Playwright-Profil „iPad“ (23 Prüfungen: Modus, Tippen, langes Tippen, Ziehen, Doppeltipp, Auswahlblatt, Sonderzeichen-Leiste, Anführungszeichen, Dialoge, Steuerkreuz, Manifest, Service Worker) und Checkliste für echte Geräte im README.
- **Noch offen:** 30.4 Split View/Slide Over und 32.5, 33.6, 34.3, 36.1 nur auf echten Geräten prüfbar (Checkliste im README); 30.6 verschiebbare Trennlinie (optional); 34.5 QR-Code zum Projekt-Link (wartet auf Punkt 25).

Pull Request zu Stufe B (28.11.2026):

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
