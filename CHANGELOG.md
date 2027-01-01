# Changelog

## Unveröffentlicht

- Der manuelle Flächeneditor wurde vollständig aus Oberfläche, Projektformat,
  IPC-Brücke, Worker und Relief-Engine entfernt.
- Transparente Schriftkonturen erzeugen keine zusätzliche äußere Zellreihe
  mehr. Damit enthält der Textkörper keinen modellierten Rand, der im Slicer
  wie ein Brim erscheint.
- Flächen werden im Dickeneditor jetzt direkt am 3D-Modell angeklickt. Die
  separate 2D-Auswahlansicht wurde entfernt.
- Ausgewählte 3D-Flächen leuchten grün; Umschalt-Klick ermöglicht weiterhin
  eine gezielte Mehrfachauswahl.
- Regler und Aktionen heißen nun eindeutig **Dicke**, **Dicker** und **Dünner**.
  Verändert wird ausschließlich die Materialstärke der ausgewählten Fläche.
- Der Flächeneditor ist bewusst auf seinen Kern reduziert: erkannte Fläche
  anklicken, Höhe einstellen, anheben oder absenken.
- Pinsel, Radierer, Farbpinsel, Auswahl-Automatik, Verbinden/Trennen, Glätten
  und weitere Spezialwerkzeuge wurden aus dem normalen Editor entfernt.
- Die Live-3D-Vorschau im Flächeneditor verwendet jetzt bis zu 320 statt nur
  etwa 90 Abtastpunkte. Schrift, Rundungen und diagonale Logo-Kanten erscheinen
  dadurch erheblich sauberer.
- Kamera, Kantenglättung, Pixeldichte und Beleuchtung der Editor-Vorschau passen
  sich an die tatsächliche Modellauflösung an.
- Der missverständliche, redundante Button **Projekt öffnen** wurde aus dem
  unteren Bereich der Werkzeugauswahl entfernt. Projektdateien bleiben bei
  Bedarf direkt im jeweiligen Arbeitsbereich verfügbar.
- **Prompt zu 3D** ist im Werkzeugmenü, im Arbeitsbereich und im Dialog klar
  als Beta gekennzeichnet. Der Text weist auf vereinfachte Ergebnisse hin.
- Der Flächeneditor übernimmt beim Öffnen jetzt exakt die Höhenkarte des
  bereits berechneten Modells. Er erzeugt nicht länger eine abweichende Form
  aus einer zweiten, unabhängigen Bildschätzung.
- Transparente und entfernte Bildbereiche werden auch in der Live-Vorschau des
  Editors ausgeblendet. Höhe und Maßstab entsprechen der Export-Höhenkarte.
- Bereits vorhandene Höhen- und AMS-Farbkorrekturen werden beim erneuten Öffnen
  wiederhergestellt. Das bloße Öffnen des Editors verwirft kein fertiges Modell.
- Höhenregler, Vertiefen, gleiche Höhe, Trennen, Glätten, Abrunden sowie
  Auswahl-Erweitern und -Reduzieren wurden neu verdrahtet und durch zusätzliche
  Editor-Tests abgesichert.
- Fehlgeschlagene Prompt-zu-3D-Aufträge zeigen jetzt Diagnose-ID, letzte Phase,
  Modell, Laufzeit und die technische Netzwerkursache direkt im Dialog.
- Ein datensparsames JSONL-Protokoll kann aus der Fehlermeldung im Finder
  geöffnet werden. API-Schlüssel und Promptinhalt werden nicht protokolliert.
- Netzwerkfehler werden nicht mehr als unverständliches `fetch failed`
  ausgegeben. Eine bewusste Wiederholung ist möglich; automatische
  Wiederholungen bleiben zum Schutz vor doppelten API-Kosten deaktiviert.
- **Prompt zu 3D** bietet ein Modell-Dropdown mit GPT-5.6 Sol, Terra und Luna.
  Qualitätsschwerpunkt, Beschreibung, offizielle Tokenpreise und ein typischer
  Eurobetrag werden direkt vor der Erstellung angezeigt.
- Terra ist als ausgewogene Standardauswahl voreingestellt. Die letzte Auswahl
  bleibt lokal erhalten und wird serverseitig gegen die unterstützte
  Modellliste validiert.
- **Prompt zu 3D** verarbeitet OpenAI-Antworten jetzt als Stream. Ein
  Fortschrittsbalken zeigt den geschätzten Arbeitsabschnitt von Verbindung,
  Konstruktion, Validierung und lokalem STL-Export.
- Die laufende Kostenanzeige schätzt den Eurobetrag während der Antwort aus
  Eingabe- und Ausgabetoken. Nach Abschluss wird sie mit den von OpenAI
  gemeldeten Token korrigiert und zeigt die Werte neben dem Ergebnis.
- Fortschritt und Kosten sind bewusst als Schätzwerte gekennzeichnet: OpenAI
  liefert keinen exakten Gesamtfortschritt, und die Euroanzeige verwendet einen
  festen USD/EUR-Schätzkurs.
- **Prompt zu 3D** erkennt einen gespeicherten, nach dem App-Neustart noch
  gesperrten OpenAI-Schlüssel und zeigt das Passwortfeld jetzt direkt im
  Prompt-Dialog. Nach dem Entsperren kann das Modell ohne Umweg erstellt werden.
- Fehlermeldungen unterscheiden eindeutig zwischen „nicht eingerichtet“ und
  „verschlüsselt gespeichert, aber für diese Sitzung gesperrt“.
- Die neue neutrale Exportoption **Auf 250.000 Dreiecke reduzieren** passt die
  Auflösung nur bei Bedarf automatisch an und erleichtert den Import in
  Programme mit begrenzter Meshgröße.
- Der Druckscore kennzeichnet Modelle über 250.000 Dreiecken jetzt sichtbar,
  statt trotz möglicher Importgrenzen 100/100 anzuzeigen.
- Erhabene Bereiche von Logos mit Hintergrund werden als echte gestufte
  Extrusion mit senkrechten Wänden aufgebaut. Schräge Übergangsdreiecke und
  dadurch sichtbare Spitzen an Motivenden entfallen in Vorschau, STL und 3MF.
- Logo-Hintergründe werden nicht mehr nur aus vier Eckfarben geschätzt: Ein
  robustes quadratisches Flächenmodell erkennt jetzt auch radiale Verläufe und
  Vignetten, sodass deren Bildmitte nicht versehentlich erhaben wird.
- Die Prozentanzeige der Reliefberechnung besitzt neben dem Fortschrittsbalken
  einen festen Platz und bleibt auch bei 100 % vollständig lesbar.
- Studio-Stände lassen sich als portable `.aips`-Projektdateien speichern und
  mit Quelle, Einstellungen, AMS-Farben und manuellen Korrekturen wieder öffnen.
- Der Druckscore bietet eine bestätigungspflichtige automatische Reparatur:
  Mindestbreiten werden auf 0,8 mm optimiert, die Grundplatte stabilisiert,
  zusammengehörige Logo-Elemente verbunden und übergroße Meshes reduziert.
- Eine lokale Schichtsimulation zeigt Schichtzahl, geschätzte Druckzeit,
  Filamentlänge, Materialgewicht und Farbwechsel ohne Cloud- oder API-Aufruf.
- Der Flächeneditor besitzt freie Pinsel- und Radierwerkzeuge für Höhe und
  AMS-Farbe sowie sichtbare Aktionen zum Verbinden und Trennen von Bereichen.
- **Automatisch** erkennt Verlaufslogos jetzt selbstständig als Logo mit
  Hintergrund, aktiviert die 0,8-mm-Mindestbreite und verwendet eine
  slicerfreundliche Logoauflösung. Beim Referenzlogo sinkt das Mesh von rund
  833.000 auf 590.000 Dreiecke und wird zu einem zusammenhängenden Körper.
- Ein positionsabhängiges Hintergrundmodell trennt Logo-Motive jetzt auch bei
  vertikalen und diagonalen Farbverläufen klar von der Grundfläche.
- Logos mit aktiviertem Hintergrund werden auch in der 3D-Vorschau als
  vollständiger massiver Körper mit Boden und Seitenwänden dargestellt.
- Eine robustere Vordergrundschwelle trennt Schrift und Signet klarer von
  typischen grauen Hintergrundverläufen und Schatten.
- Die feste Seitenleiste zeigt live die CPU-Last und den RAM-Verbrauch aller
  AI-Print-Studio-Prozesse. Die Messung aktualisiert sich alle 1,5 Sekunden und
  kennzeichnet laufende Berechnungen.
- Der Kostenhinweis besitzt einen eigenen Layoutplatz und überlappt nicht mehr
  mit **Mehrfoto-Scan** oder anderen Einstellungen.
- Toggle-Schalter zeigen ihren Schaltpunkt in beiden Zuständen zuverlässig.
- **Logo mit Text** kann feine Stege standardmäßig auf 0,8 mm verstärken. Das
  entspricht zwei Linien mit der üblichen 0,4-mm-Düse und lässt sich vor der
  Erstellung bewusst deaktivieren.
- 3MF-Dateien dokumentieren 0,4 mm als bevorzugte Düsengröße; STL und 3MF
  erhalten dieselbe druckoptimierte Geometrie.
- **Logo mit Text** bietet jetzt den Schalter **Hintergrund mitdrucken**.
  Vorschau, STL und 3MF verwenden gemeinsam entweder eine geschlossene
  Grundplatte oder ein freigestelltes Motiv.
- Einfarbige Textlogos mit Hintergrund erhalten klare, binäre Höhen: Die
  Grundfläche bleibt auf der eingestellten Plattendicke, Signet und Schrift
  werden um die vollständige Reliefhöhe angehoben.
- Die AMS-Vorschau zeigt bei Wappen für Nicht-Trägerfarben nur noch die
  tatsächlichen Deckflächen. Unterseiten und innere Seitenwände bleiben dadurch
  vollständig in der gewählten Trägerfarbe geschlossen.
- Fortschritt, Abbruch und Exportergebnis stehen jetzt durchgehend direkt unter
  der 3D-Vorschau; nach Abschluss erscheint dort der Finder-Button.
- Reliefberechnungen laufen in einem eigenen Worker und können über einen
  sichtbaren **Abbrechen**-Button tatsächlich beendet werden.
- Ein animierter 3D-Spinner zeigt Phase, Beschreibung und prozentualen
  Fortschritt von Analyse, Meshaufbau, Prüfung und Export.
- Große Mehrfarben-Wappen werden ohne riesige Spread-Aufrufe aufgebaut; dadurch
  tritt `Maximum call stack size exceeded` nicht mehr auf.
- Die Wappen-Unterseite zeigt nur den vollständig gefüllten Tragkörper.
  Interne Unterseiten der Farbdecklagen werden in der Vorschau ausgeblendet.
- Auch mehrfarbige Textlogos werden in der Vorschau als vollständige Körper mit
  Boden und Seitenflächen angezeigt und liegen sichtbar auf dem Raster.
- Die 0,4-mm-AMS-Farbdecklage liegt innerhalb der gewählten Reliefhöhe statt
  diese um weitere 0,4 mm zu überschreiten.
- Freigestellte Textlogos sind insgesamt exakt so hoch wie der eingestellte
  Reliefwert; die Grundplattendicke wird ohne vorhandene Platte nicht addiert.
- Die 3D-Vorschau zeigt bei flachen Logos jetzt Deckfläche, Seiten und Boden,
  sodass das Modell sichtbar auf dem Raster steht statt zu schweben.
- STL und 3MF spiegeln die Bild-Y-Achse beim Export korrekt, sodass Schrift und
  Logos im Slicer genauso aufrecht liegen wie in der 3D-Vorschau.
- Die Dreiecksorientierung wird bei der Achsenkorrektur mitgedreht; Ober- und
  Unterseiten behalten gültige Normalen.
- **Wappen & Emblem** und **Logo mit Text** sind getrennte Ergebnisarten:
  Wappen behalten eingeschlossene Flächen, Textlogos öffnen Buchstabenräume.
- Hintergrundfarbene Innenräume von a, e, d, o, ö und ähnlichen Zeichen werden
  im Textlogo-Modus zuverlässig aus dem Mesh entfernt.
- Filigrane Wort- und Signet-Logos werden als gemeinsame ebene Reliefhöhe
  rekonstruiert; Kantenglättungsfarben erzeugen keine Spitzen mehr.
- Dünne Buchstaben und geschwungene Linien bleiben in der Logo-Maske erhalten.
- Ein Regressionstest bildet ein mehrfarbiges medizinisches Wortlogo mit
  dünner Schreibschrift und Signet nach.
- Offizielle macOS-Releases verlangen jetzt zwingend eine echte
  Developer-ID-Signatur und überschreiben sie nicht mehr versehentlich mit
  einer Ad-hoc-Signatur.
- Hardened Runtime und die benötigten Electron-Entitlements sind konfiguriert.
- Die Release-Pipeline notarisiert das DMG bei Apple, heftet das Ticket an und
  prüft Signatur sowie Gatekeeper vor der Veröffentlichung.
- Fehlen Zertifikat oder Notarisierungszugang, wird kein unsicherer offizieller
  Release mehr erzeugt.

## 0.31.66 – 2026-12-06

- Die Fußzeile zeigt keine fest eingetragenen 0,00 € mehr. Sie kennzeichnet
  Druckkosten als nicht berechnet; KI-Anfragekosten bleiben separat im KI-Dialog.
- Schwarzes PLA und überwiegend dunkle Originalmodelle erhalten automatisch
  einen weißen Vorschauhintergrund. Manuelles Umschalten bleibt möglich.
- Ein neues Modell oder eine andere Materialansicht erhält wieder den
  passenden Standardhintergrund. Exportfarben bleiben unverändert.

## 0.31.65 – 2026-12-05

- Studio in zwei unabhängige Bereiche geteilt: Der Ablauf links scrollt,
  die große 3D-Vorschau bleibt rechts dauerhaft sichtbar.
- Modellprüfung und Datei-Export sind eigene Abschnitte im linken Ablauf.
  Nach der Berechnung springt dieser zur Modellprüfung, ohne die Vorschau zu verschieben.
- Die zusätzliche Leiste mit den Schritten 1–4 entfällt. Der aktive Abschnitt
  wird heller, erledigte und noch nicht verfügbare Bereiche werden dunkler dargestellt.
- Die Vorschau bleibt auch in kleineren unterstützten App-Fenstern neben
  den Einstellungen sichtbar; technische Details erweitern nur den linken Scrollbereich.

## 0.31.64 – 2026-12-05

- Geführtes Studio mit vier Schritten und klar getrennten Bereichen für
  Vorlage, Druckeinstellungen, Modellprüfung und Speichern.
- Einstellungen bleiben links erreichbar, Vorschau und Export stehen rechts.
  Die Vorschau verdeckt beim Scrollen keine Bedienelemente mehr.
- Nach Änderungen wird eine alte Vorschau markiert; Export ist bis zur
  Neuberechnung gesperrt. Während der Berechnung sind Eingaben gesperrt.
- 3MF mit Farben, STL als Geometrie und Projekte zum Weiterarbeiten werden
  direkt an der jeweiligen Aktion erklärt. Technische Details sind einklappbar.
- Qualitätsvergleich erhält die gewählte Plattendicke. Zahleneingaben lassen
  sich vollständig neu tippen, ohne beim ersten Zeichen an Grenzwerte zu springen.

## 0.31.63 – 2026-12-05

- Runde und rechteckige Untersetzer erhalten auch an den oberen und unteren
  umlaufenden Kanten eine echte Rundung mit bis zu 0,4 mm Radius.
- Die großen Auflageflächen bleiben eben; Außenmaße, Dicke und Drucklage
  mit Motivseite auf dem Druckbett bleiben erhalten.
- Der schmale gerundete Rand hat die Hintergrundfarbe. Die geschlossenen
  Motivvolumen liegen in der ebenen Fläche und bleiben 0,6 mm tief.
- Regressionstests prüfen die Kreisprofile der Rundungen, ebene Flächen auf
  beiden Seiten, Materialvolumen, Ausrichtung und verschiedene Plattendicken.

## 0.31.62 – 2026-12-05

- Rechteckige Untersetzer erhalten leicht gerundete Ecken mit 2 mm Radius.
  Breite und Höhe bleiben die Außenmaße; beide großen Flächen bleiben eben.
- Rundung, Motivschicht und Drucklage stimmen in Vorschau, STL und 3MF
  überein. Die Motivseite liegt beim Druck weiterhin auf dem Druckbett.
- Regressionstests prüfen die vier Eckradien auf beiden Flächen sowie
  Außenmaße, Volumen, geschlossene Geometrie und Farbzuordnung.

## 0.31.61 – 2026-12-05

- Runde und rechteckige Untersetzer werden automatisch mit der Motivseite
  nach unten exportiert. Die Motivfarben liegen in den ersten 0,6 mm;
  danach wird nur noch der Körper in Hintergrundfarbe gedruckt.
- Das ganze Modell wird um 180° gedreht. Schrift und asymmetrische Motive
  bleiben nach dem Wenden richtig ausgerichtet; die Flächennormalen bleiben erhalten.
- Die Vorschau zeigt weiterhin die fertige Motivseite. Hinweise und
  Druckprüfung erklären die Drucklage auf dem Druckbett.
- Regressionstests prüfen die ersten Farbschichten, Ausrichtung, geschlossene
  Materialvolumen und verschiedene Untersetzerformen und Dicken.

## 0.31.60 – 2026-12-05

- Untersetzer bieten die Auswahl **Rund** oder **Rechteckig**. Runde Platten
  verwenden einen Durchmesser, rechteckige Platten getrennte Breite und Höhe.
- Das Motiv wird in beiden Formen ohne Verzerrung eingepasst. Die ebene
  0,6-mm-Decklage und der Unterbau in Hintergrundfarbe bleiben erhalten.
- Projekte und automatische Wiederherstellung speichern Form und Maße;
  ältere Untersetzerprojekte bleiben rund.
- Regressionstests prüfen rechteckige STL-/3MF-Exporte im Hoch- und Querformat,
  quadratische Platten, die Farbdecklage und die gespeicherten Einstellungen.

## 0.31.59 – 2026-12-05

- Untersetzerflächen sind in der Vorschau wieder nach außen ausgerichtet.
  Das Druckbett-Raster scheint dadurch nicht mehr durch die Hintergrundflächen.
- Ein Regressionstest prüft die Ausrichtung von Ober- und Unterseiten.
  Die STL- und 3MF-Exportgeometrie bleibt unverändert.

## 0.31.58 – 2026-12-05

- Farbflächen an der kreisförmigen Untersetzerkante lassen eine 0,004 mm
  schmale Hintergrundwand stehen. So entstehen am Boden der Farbtaschen
  keine mehrfach belegten Kanten durch Rundungsfehler.
- Die Exportprüfung bleibt unverändert aktiv. Ein Regressionstest prüft
  mehrfarbige Motive, die den runden Außenrand kreuzen.
- Motivtiefe (0,6 mm), ebene Oberfläche, Gesamtdicke und Farbpalette bleiben
  erhalten. Gespeicherte Vorschauen werden mit der korrigierten Engine neu erstellt.

## 0.31.57 – 2026-12-04

- Untersetzer erhalten eine echte 0,6-mm-Farbdecklage statt einer alleinigen
  Oberflächenbemalung. Bei 0,2-mm-Schichten entspricht das drei Motivlagen.
- Der Körper darunter verwendet durchgehend die Hintergrundfarbe; beim
  3-mm-Untersetzer sind das 2,4 mm. Die Oberfläche bleibt eben.
- Geschlossene, nicht überlappende Materialvolumen erhalten eigene
  Filamentzuordnungen in einem gemeinsamen 3MF-Bauobjekt. Die Farbpalette
  wird nicht erweitert; die Schichtgrenze ist geometrisch festgelegt.
- Druckschätzung und Vorschau berücksichtigen die dünne Decklage. Die
  Oberfläche erklärt Motivtiefe und Hintergrundfarbe.

## 0.31.56 – 2026-12-04

- „Auf gut Glück“ berücksichtigt beim Export die Float32-Genauigkeit von
  binären STL-Dateien. Kollabierende Kleinstflächen werden mit erhaltener
  Topologie und Materialzuordnung neu trianguliert und erneut geprüft.
- STL, 3MF und Vorschau verwenden nach dieser Korrektur dieselbe Geometrie.
  Offene oder tatsächlich beschädigte Eingangsmeshes bleiben gesperrt.
- Neue Ergebnisart **Untersetzer**: runde Platte mit ebener, farbiger Oberseite,
  standardmäßig 100 mm Durchmesser und 3 mm Dicke. Rechteckige Bilder werden
  zentriert eingepasst; transparente Bereiche erhalten die hellste Motivfarbe.
- Durchmesser und Dicke sind einstellbar; die gespeicherten Projekte und
  Wiederherstellungsstände unterstützen die neue Ergebnisart.

## 0.31.55 – 2026-11-14

- Geglättete Wappenkonturen erhalten ihre Farben aus derselben Reliefstufe.
  Weiße Nachbarfelder und graue Antialias-Pixel färben schwarze Konturen an
  roten Rollen nicht mehr weiß. Vorschau und 3MF verwenden dieselbe Zuordnung.
- **Über & Technik** beschreibt die aktuelle SVG-Volumenbildung, lokale
  Tiefenschätzung ab macOS 14, Slicer-Einstellungen und veröffentlichte Updates.
- Falsche Angaben zum Passwortschutz des API-Schlüssels wurden korrigiert:
  Neue Schlüssel werden derzeit ohne App-Passwort unverschlüsselt lokal gespeichert.
- Komponentenlizenzen und die nichtkommerzielle App-Lizenz sind präzisiert.

## 0.31.54 – 2026-11-14

- App-Updates bereiten die neue Version vor dem Beenden vor, behalten ein
  Backup und stellen bei fehlgeschlagenem Austausch die bisherige App wieder her.
- Offizielle Releases brechen bei fehlenden Apple-Zugangsdaten ab; automatische
  Updates prüfen zusätzlich die macOS-Vertrauensbewertung.
- Geometrieprüfung blockiert offene, nicht-manifold und widersprüchlich orientierte
  Netze. STL und 3MF werden auch anhand der tatsächlichen gespeicherten Geometrie geprüft.
- SVG-Flächen werden unter Beachtung der Zeichenreihenfolge zu Volumenkörpern
  vereinigt; weiße Hintergrundrechtecke bleiben bei freigestellten Logos weg.
- Ausgeschalteter AMS-Farbdruck bleibt auch bei SVGs einfarbig.
- EXIF-Drehungen werden bei Modellmaßen und Bildraster berücksichtigt.
- Gemeinsames Projektschema für Bild, Text und Lithophan; Original-SVGs bleiben
  in neuen Projekten und Wiederherstellungsständen erhalten.
- Gespeicherte Farbzuordnungen werden beim Laden nicht erneut automatisch überschrieben.
- 3MF-Prüfung löst Paket-, Objekt-, Komponenten-, Dreiecks- und Materialreferenzen auf.

## 0.31.53 – 2026-10-23

- Direkte und nachgezeichnete SVGs verwenden ausschließlich die in der App
  gewählte Filamentpalette und Farbzuordnung. Zusätzliche Grau- und Schwarztöne
  erzeugen keine weiteren Filamentplätze im 3MF-Export.
- Regressionstest für sechs SVG-Farbtöne mit vier App-Filamenten ergänzt.

## 0.31.52 – 2026-10-21

- 3MF-Import in Anycubic Slicer Next korrigiert: vollständiger Mesh-/Part-Eintrag
  und explizite Filamentfarbmarkierungen statt offener Farbteilmeshes.
- Das Motiv erscheint nur auf der Oberseite. Rückseite und Seiten bleiben in
  der gewählten Körperfarbe (beim Wappen Schwarz), auch bei direkten SVGs.
- Identische SVG-Farben teilen sich einen Filamentplatz statt dutzende
  scheinbar unterschiedliche Materialien zu erzeugen.
- SVG-Dateien werden vor der KI-Tiefenanalyse als RGB-PNG vorbereitet. Das
  verhindert den Apple-Vision-Fehler „zero-dimensioned image (0 x 0)“.
- Reparaturwerkzeug für ältere AI-Print-Studio-3MF-Dateien ergänzt.


## 0.15.1

- Die 3D-Vorschau behält bei Logo-Modellen die volle Rasterauflösung bei,
  sodass Rundungen nicht erneut durch Vorschau-Downsampling kantig werden.
- Sidebar und macOS-Titelleiste bleiben auf allen Hauptseiten fixiert; nur der
  rechte Inhaltsbereich scrollt.
- Ein Regressionstest schützt die hochauflösende Logo-Vorschau.

## 0.15.0

- Der neue Hauptmenüpunkt **Über & Technik** erklärt Bild-, Schrift- und
  Prompt-Workflows sowie die fünfstufige Verarbeitungspipeline.
- Eine technische Übersicht nennt die tatsächlich verwendeten Frameworks,
  Modelle, Werkzeuge und Lizenzen.
- Datenschutz, lokale Verarbeitung, optionale OpenAI-Nutzung und fachliche
  Grenzen werden direkt in der App verständlich beschrieben.
- Eine separate Mac-App-Store-Checkliste dokumentiert rechtliche Pflichtfelder,
  Datenschutz, EU-Händlerstatus, Verschlüsselung und technische Store-Arbeiten.

## 0.14.3

- Beim Wechsel zwischen Studio, Verlauf und Einstellungen bleiben Bild,
  Parameter, Farbauswahl, Editoränderungen und Ergebnis erhalten.
- Ein erneuter Klick auf Studio kehrt zum zuletzt geöffneten Werkzeug zurück,
  statt ungefragt die Werkzeugübersicht zu öffnen.
- Vor **Alle Werkzeuge** warnt die App, wenn dadurch ein aktueller Studio-Stand
  verworfen würde.

## 0.14.2

- Die native macOS-Farbpalette bleibt beim Verschieben und Anklicken geöffnet.
- Farbfelder behalten beim Ändern des Farbwerts ihre stabile React-Identität
  und werden nicht mehr nach jeder Eingabe neu erzeugt.

## 0.14.1

- Außenkonturen durchlaufen mehr sanfte Glättungsschritte, sodass regelmäßige
  Pixelwellen und Zähne an geraden sowie gerundeten Rändern verschwinden.
- Die 3D-Vorschau verwendet eine deutlich höhere Konturauflösung und erzeugt
  beim Downsampling keine neuen sichtbaren Wellen mehr.
- Der Regressionstest für kreisförmige Konturen akzeptiert nur noch halb so
  große Radiusabweichungen wie zuvor.

## 0.14.0

- Der OpenAI-Key kann dauerhaft lokal gespeichert werden, ohne auf den
  macOS-Schlüsselbund oder das Mac-Passwort zuzugreifen.
- Ein selbst gewähltes AI-Print-Studio-Passwort wird mit `scrypt` in einen
  Schlüssel abgeleitet; AES-256-GCM verschlüsselt und authentifiziert den API-Key.
- Gespeichert werden ausschließlich Salt, Nonce, Authentifizierungstag und
  Chiffretext. Das App-Passwort wird nie gespeichert.
- Nach einem Neustart entsperrt der Nutzer den Tresor mit seinem App-Passwort.
- Der Einrichtungsdialog erklärt vor der Eingabe eindeutig Speicherung,
  Passwortverlust und den Verzicht auf den macOS-Schlüsselbund.
- Falsche Passwörter und veränderte Tresordaten werden mit einer einheitlichen
  Fehlermeldung abgewiesen.

## 0.13.9

- Der OpenAI-API-Schlüssel wird nicht mehr im macOS-Schlüsselbund gespeichert.
- Der Schlüssel bleibt ausschließlich im Arbeitsspeicher der aktuellen
  App-Sitzung und wird beim Beenden verworfen.
- Dadurch benötigt AI Print Studio keinen Zugriff auf gespeicherte Passwörter
  und macOS zeigt keine Schlüsselbund-Passwortabfrage mehr an.
- Die Einstellungen erklären vor der Eingabe klar die Sitzungsspeicherung und
  weisen darauf hin, dass der Schlüssel nach einem Neustart erneut einzugeben ist.
- Alte verschlüsselte Schlüsselwerte werden ohne Entschlüsselung aus der lokalen
  App-Konfiguration entfernt.

## 0.13.8

- Ein lokaler Systemcheck prüft vor dem Laden des Studios Plattform,
  Apple-Silicon-Architektur, macOS-Version, RAM, freien Speicher und native
  KI-Komponenten.
- Nicht unterstützte Systeme erhalten eine konkrete Abbruchmeldung; bei knappen
  Ressourcen kann der Nutzer bewusst fortfahren oder die App beenden.
- Die README enthält vor der Funktionsbeschreibung eine übersichtliche
  Kompatibilitätsmatrix und eine einfache Schnellprüfung.
- Native Core-ML- und Object-Capture-Worker werden ausdrücklich für macOS 13
  statt versehentlich für die SDK-Version des Build-Macs kompiliert.
- Das App-Bundle deklariert macOS 13.0 als Mindestversion.

## 0.13.7

- Filament-Presets in Anycubic-/Orca-basierten Slicern heißen jetzt
  **AI Print Studio** statt wie die importierte 3MF-Datei.
- Auch das eingebettete Prozessprofil verwendet den kurzen Namen
  **AI Print Studio**.

## 0.13.6

- Mehrfarbige 3MF-Projekte heißen im Slicer einheitlich und kompakt
  **AI Print Studio**.
- Der lange Name der Bilddatei wird nicht mehr als sichtbarer Modell- oder
  Profilname in den 3MF-Metadaten verwendet.

## 0.13.5

- Sekundäre Aktionen wie **Alle Werkzeuge**, **Erweiterte Einstellungen** und
  **Motivbereiche manuell korrigieren** besitzen größere Klickflächen,
  kontrastreiche Hintergründe und klar erkennbare Rahmen.
- Primäre, sekundäre und Einstellungsbuttons verwenden einheitliche
  Hover-, Fokus- und Aktivzustände.
- Werkzeuge im Flächeneditor sind größer und leichter lesbar.
- Die linke Hauptnavigation hebt Studio, Verlauf und Einstellungen deutlicher
  als interaktive Bereiche hervor.
- Die stärkere Buttonhierarchie kommt ohne zusätzliche Inhaltsblöcke aus und
  vergrößert den Scrollumfang nur minimal.

## 0.13.4

- Mehrfarbige 3MF-Dateien enthalten zusätzlich zur Objektfarbe eine explizite
  Materialreferenz an jedem Dreieck.
- Anycubic-/Orca-Projektmetadaten ordnen jeden Farbkörper dem richtigen
  Extruder beziehungsweise Filamentplatz zu.
- Die in AI Print Studio gewählte Palette wird als Projektpalette übernommen,
  sodass Anycubic Slicer Next Rot, Weiß, Schwarz und Gelb nicht mehr gesammelt
  als Filament 1 lädt.
- Ein echter Roundtrip mit dem lokal installierten Anycubic-Slicer-Parser
  bestätigt vier erhaltene Farben und die Extruderzuordnung 1–4.

## 0.13.3

- Original und 3D-Vorschau bleiben nach der Modellerstellung beim Scrollen
  sichtbar; die Vorschaufläche wurde für kleinere Displays kompakter gestaltet.
- Druckscore, Modellmaße, Prüfungen und Finder-Aktion stehen jetzt unmittelbar
  unter der 3D-Vorschau statt am Seitenende.
- Prompt zu 3D zeigt transparent an, dass jede Erstellung und Folgeänderung über
  den eigenen OpenAI-API-Account abgerechnet wird.
- Transparente, monochrome Schrift wird als plane Extrusion erkannt.
  Halbtransparente Antialias-Randpixel erzeugen keine welligen Höhen oder
  abgesenkten Buchstabenkanten mehr.
- Ein Integrationstest prüft die einheitliche Deckhöhe antialiaster Schrift.

## 0.13.2

- Mehrfarbige 3MF-Dateien werden als ein gemeinsames Assembly mit mehreren
  Materialkomponenten exportiert, statt jeden Farbkörper als separates
  Hauptobjekt zu laden.
- Der 3MF-Build-Bereich enthält genau ein Modell und weist Millimeter explizit
  als Einheit aus. Dadurch entfallen die Anycubic-Rückfragen zu Skalierung und
  getrennt positionierten Objekten.
- Farbige Deckkörper sind nun 0,4 mm stark und damit bei einer üblichen
  Schichthöhe von 0,2 mm zuverlässig druck- und slicebar.
- Regressionstests prüfen Assembly-Struktur, Komponentenanzahl und die neue
  Farbkörperstärke.

## 0.13.1

- Das neue AI-Print-Studio-Logo wird als offizielles macOS-App- und Finder-Icon verwendet.
- Die Seitenleiste verwendet das abgeleitete grün-blaue Bild-/Würfel-Signet statt des bisherigen generischen Ebenen-Symbols.
- Das hochauflösende 1024×1024-Original wird beim macOS-Paketbau explizit als Iconquelle verwendet.

## 0.13.0

- Prompt zu 3D zeigt das erzeugte CAD-Modell unmittelbar als dreh- und zoombare lokale 3D-Vorschau.
- Folgeanweisungen überarbeiten den bestehenden CAD-Bauplan, statt ein neues Modell ohne Kontext zu erzeugen.
- Nicht ausdrücklich geänderte Bauteile sollen bei Revisionen erhalten bleiben; jede Antwort liefert einen vollständig validierten Ersatzplan.
- Frühere Revisionen lassen sich im geöffneten Dialog schrittweise wiederherstellen.
- Bauteile wie Dächer, Fenster und Türen erhalten in der Vorschau unterscheidbare Materialien.
- Jede Revision erzeugt lokal eine neue STL und kann direkt im Finder geöffnet werden.
- Datenschutztext und CAD-Validierung berücksichtigen den bei Folgeanweisungen übertragenen Ausgangsplan.

## 0.12.4

- Lokal gerenderte Schrift wird in der Originalvorschau reinweiß statt fast schwarz dargestellt.
- Der Hintergrund der Schriftvorlage bleibt vollständig transparent.
- Antialias-Randpixel werden vor der Reliefverarbeitung in eine saubere binäre Alphakontur überführt.
- Einfarbige Schrift erhält eine einheitliche Reliefhöhe, damit an diagonalen Buchstabenenden wie beim „M“ keine erhöhten Spitzen entstehen.
- Neue Regressionstests prüfen weiße Pixel, transparente Binärkonturen und einheitliche Schrifthöhen.

## 0.12.3

- Die vereinfachte 3D-Vorschau stabilisiert Randfarben erst nach dem Herunterskalieren des Meshrasters.
- Außenwände bleiben dadurch auch bei hochauflösenden und gekrümmten Motiven vollständig in der gewählten Farbe „Seiten & Tragkörper“.
- Diagonale Randkontakte werden zusätzlich berücksichtigt, damit an schrägen Konturen keine einzelnen Fremdfarben sichtbar bleiben.
- Ein Regressionstest prüft, dass eine farbige Innenfläche erhalten bleibt, während die Vorschau-Außenkante einfarbig dargestellt wird.

## 0.12.2

- Außenkanten und Farbübergänge werden konsequent der gewählten Farbe „Seiten & Tragkörper“ zugewiesen.
- Der einfarbige Tragkörper reicht nun bis zur vollständigen Motivhöhe statt 0,6 mm unter der Oberfläche zu enden.
- AMS-Farben bilden nur noch eine 0,04 mm dünne Decklage auf horizontalen Oberflächen.
- Sichtbare rot-weiß-schwarze Streifen und überlappende Farbflächen an senkrechten Kanten werden vermieden.
- Die 3D-Vorschau verwendet dieselbe stabilisierte Farbzuordnung wie der 3MF-Export.
- Ein neuer Regressionstest schützt einfarbige Außen- und Motivkanten.
- README, Architektur-, Entwicklungs-, Sicherheits- und Roadmap-Dokumentation wurden auf den aktuellen Studio-, OpenAI-, AMS- und Release-Stand gebracht.

## 0.12.1

- Info-Symbole verwenden ein optisch exakt zentriertes „i“ statt eines innerhalb kleiner Kreise versetzten SVG-Icons.
- Der Höhenregler aktualisiert die 3D-Vorschau flüssig während des Ziehens.
- Eine komplette Reglerbewegung erzeugt nur noch einen Undo-Schritt statt einer Änderung pro Pixel.
- Pointer-Cancel und Tastaturbedienung schließen eine Regleränderung zuverlässig ab.
- Der größere interaktive Reglerbereich verbessert Treffen und Ziehen mit Maus oder Trackpad.
- Ohne aktive Auswahl erklärt die Statuszeile eindeutig, warum der Regler deaktiviert ist.
- „Motiv automatisch auswählen“ aktiviert mit einem Klick alle erkannten Motivflächen.

## 0.12.0

- Meshy wurde vollständig aus Konfiguration, Oberfläche und aktivem Netzwerkpfad entfernt.
- „Prompt zu 3D“ benötigt nur noch den bereits vorhandenen OpenAI API-Schlüssel.
- GPT-5.6 Sol erzeugt über Structured Outputs einen strikt validierten, druckgerechten CAD-Bauplan.
- Die App konstruiert Geometrie und Binär-STL anschließend vollständig lokal.
- Der lokale CAD-Kern unterstützt Quader, hochauflösende Zylinder und Satteldach-Prismen.
- OpenAI-Ausgaben werden auf Bauteilzahl, Koordinaten, Gesamtgröße und mindestens 1,2 mm Materialstärke geprüft.
- Prompt-Dialog, Datenschutztext und Einstellungen erklären den OpenAI-only-Workflow eindeutig.
- 31 Tests prüfen jetzt zusätzlich CAD-Validierung und STL-Erzeugung.

## 0.11.0

- „Studio“ öffnet jetzt eine übersichtliche Werkzeug-Zentrale statt sofort alle Relief-Einstellungen anzuzeigen.
- Drei klar getrennte Einstiege führen zu „Bild zu 3D“, „Schrift zu 3D“ und „Prompt zu 3D“.
- Jede Werkzeugkarte erklärt Ergebnis, Verarbeitung und wichtigste Möglichkeiten vor dem Start.
- Bild zu 3D behält Foto-, Logo-, Tiefen- und AMS-Werkzeuge in einem fokussierten Workflow.
- Schrift zu 3D verwendet automatisch die passende Kontur-Engine und blendet ungeeignete Foto- und Tiefenmodi aus.
- Die Prozessschritte, Überschriften und Upload-Flächen passen sich dem ausgewählten Werkzeug an.
- Eine sichtbare Rückkehr zu „Alle Werkzeuge“ verhindert Sackgassen und macht den Wechsel zwischen Funktionen eindeutig.
- Die neue Startzentrale wurde in Desktopbreite und kompaktem Layout visuell geprüft.

## 0.10.0

- Neuer „Prompt zu 3D“-Workflow für vollständige STL-Objekte über die offizielle Meshy Text-to-3D-API.
- OpenAI optimiert den eingegebenen Prompt optional auf zusammenhängende, wasserdichte und FDM-taugliche Geometrie.
- Meshy API-Schlüssel werden getrennt vom OpenAI-Schlüssel verschlüsselt gespeichert und können in den Einstellungen verwaltet werden.
- „Text zu STL“ heißt präziser „Schrift zu STL“ und rendert eng zugeschnittene, transparente Vorlagen ohne aggressive Erosion dünner Buchstaben.
- Der Flächeneditor weist ausgewählten Motivbereichen gezielt einen AMS-Slot zu; die Korrekturen werden in Vorschau und 3MF-Objekten übernommen.
- Neue Baukastenaktion für Vertiefungen sowie die vorhandenen Höhen-, Glättungs- und Abrundungswerkzeuge stehen direkt an der Auswahl bereit.
- Der Druckscore prüft jetzt zusätzlich Mindestbreiten und getrennte Kleinteile und zeigt die Einzelprüfungen sichtbar an.
- 29 Tests sichern unter anderem den vollständigen Schrift-zu-Mesh-Workflow ab.

## 0.9.0

- Neuer Einstieg „Text zu STL“ für bis zu sechs Textzeilen mit Schriftart, Fett/Kursiv und Ausrichtung.
- Text wird vollständig lokal als transparente, hochauflösende Vorlage gerendert und anschließend über den bewährten Logo-Reliefpfad exportiert.
- Mehrfarbige Reliefs besitzen jetzt einen zusammenhängenden, einfarbigen Tragkörper; nur die oberen 0,6 mm bilden die farbigen Deckschichten.
- Seitenflächen und Grundstruktur lassen sich gezielt einem AMS-Slot zuweisen, standardmäßig der dunkelsten erkannten Farbe.
- Erkannte Oberflächenfarben bleiben unabhängig von der gewählten Seitenfarbe.
- Sichtbare Info-Tooltips erklären Farbanzahl und Seitenfarbe.
- Neue Tests prüfen sichere Textdarstellung, transparente Hintergründe, einfarbige Seitenkörper und dünne Farbdeckschichten.

## 0.8.0

- Neuer AMS-Farbdruck-Modus mit frei wählbaren zwei bis acht Farben.
- Dominante Bildfarben werden lokal automatisch erkannt und als editierbare AMS-Palette angezeigt.
- Erkannte Bildfarben und gewünschte Filamentfarben bleiben getrennt, sodass ein Filamentwechsel die Flächenerkennung nicht verändert.
- Die 3D-Vorschau zeigt die erkannte Mehrfarben-Aufteilung direkt am Relief.
- Mehrfarbige 3MF-Dateien enthalten pro Farbe einen eigenen, passgenauen und benannten Körper mit 3MF-Basismaterial.
- Die Grundplatte wird mit AMS-Farbe 1 kombiniert, sodass keine zusätzliche Farbe und kein zusätzliches Grundplattenobjekt entsteht.
- STL bleibt als einfarbiger Fallback erhalten.
- Neue Tests prüfen Palettenerkennung, Farbzuordnung und den mehrteiligen 3MF-Materialexport.

## 0.7.4

- Logos werden mit höherer Mesh-Auflösung verarbeitet, damit runde Außenkonturen weniger polygonal wirken.
- Die Silhouetten-Glättung arbeitet mit zusätzlichen Konturpässen, ohne innere Schrift- und Motivdetails weichzuzeichnen.
- Die 3D-Vorschau tastet Außenkanten feiner ab und zeigt Rundungen näher am exportierten Modell.
- Ein geometrischer Regressionstest schützt kreisförmige Konturen vor erneutem Treppeneffekt.

## 0.7.3

- Tooltips öffnen jetzt ausschließlich über gut sichtbare Info-Symbole statt beim Überfahren kompletter Felder.
- Der Flächeneditor arbeitet mit höherer Auflösung, kräftiger Auswahlmarkierung und einer direkten Millimeter-Eingabe.
- Höhenregler und Flächenauswahl reagieren zuverlässig per Pointer; eine klare Statuszeile erklärt die Übernahme ins neue Relief.
- Die Hauptvorschau wird nach einer Flächenänderung bewusst verworfen, damit kein veraltetes Ergebnis angezeigt wird.
- Die 3D-Vorschau verwendet eine feinere Konturabtastung für sichtbar ruhigere Logo- und Wappenkanten.
- Der macOS-Build wird nach dem Paketieren erneut geprüft und gültig lokal signiert.

## 0.7.2

- Behebt „Maximum call stack size exceeded“ bei hochauflösenden Reliefvorschauen
- Ermittelt die Grundplattenhöhe speichersicher ohne hunderttausende Funktionsargumente
- Neuer Regressionstest deckt Vorschauen mit 384 × 442 Höhenpunkten ab

## 0.7.1

- Stark vereinfachter Standardworkflow mit nur Automatisch, Logo/Wappen und Foto/3D-Tiefe
- Automatik verwendet für Logos direkt den Konturmodus und für Fotos direkt Depth Anything
- Qualitätsprofil wird optimal gewählt statt als zusätzliche 5-fache Auswahl angezeigt
- Sichtbar bleiben nur Breite, Grundplatte und Reliefhöhe; Sonderoptionen liegen unter „Erweitert“
- Kompaktere Überschrift, Vorschau, Workflowleiste und Einstellungsfläche für eine vollständige Bildschirmansicht
- Sofort-Tooltips für alle Werkzeuge des Flächeneditors ergänzt
- Vorschaurand wird auf Grundplattenhöhe fixiert und erzeugt keine langen Sägezahnspitzen mehr

## 0.7.0

- Neuer interaktiver Flächeneditor für Logos, Wappen und andere flächige Motive
- Sichtbare grüne Auswahl mit Umschalt-Mehrfachauswahl, angrenzender Erweiterung, Reduktion, Farbauswahl und Umkehrung
- Höhenwerkzeuge zum Anheben, Absenken, Glätten, Abrunden und Zurücksetzen auf die Grundfläche
- Rückgängig/Wiederholen und direkte 3D-Vorschau während der Bearbeitung
- Manuelle Höhenkarten werden ohne erneute Normalisierung an STL und 3MF übergeben
- Direkter SVG-Import mit sicher gerasterter Bearbeitungsvorschau
- Neues selbsterklärendes DMG-Layout mit deutscher Installationsanweisung
- Erweiterte Druckanalyse als nächster Entwicklungsschritt dokumentiert

## 0.6.4

- Eigene schwarze macOS-Titelleiste als geschützter Bereich für die Fensterknöpfe
- Sidebar und Hauptinhalt beginnen vollständig unterhalb der Titelleiste
- Fensterknöpfe werden innerhalb des neuen Titelbereichs sauber ausgerichtet

## 0.6.3

- Sofort sichtbare Tooltips für alle Verarbeitungsarten, Qualitätsprofile und Reliefparameter
- Jeder Hinweis erklärt die Wirkung der Einstellung und nennt ein konkretes Anwendungsbeispiel
- Tooltips funktionieren per Maus und Tastaturfokus und bleiben an den äußeren Karten vollständig sichtbar

## 0.6.2

- Glättet die tatsächliche Außenkontur des Export- und Vorschaumeshes statt nur die Randhöhe
- Erkennt bei Logos und Wappen getrennte Motivflächen nach ihrer Größe und hebt Objekte wie Rollen gezielt an
- Stuft antialiaste Logos zuverlässiger als Logo statt als Foto ein
- Gleicht die vereinfachte 3D-Vorschau an die Kontur des exportierten Modells an

## 0.6.1

- Erkennt beim Start alte oder doppelte App-Kopien außerhalb von „Programme“
- Öffnet automatisch die bereits installierte neuere Version
- Kann eine gestartete DMG-/Download-Kopie selbst nach „Programme“ verschieben

## 0.6.0

- Neuer Konturmodus clustert Logo- und Wappenfarben zu stabilen Höhenebenen
- Depth Anything V2 Small läuft als gebündeltes Core-ML-Modell vollständig lokal
- Automatische Verarbeitung wählt für flächige Grafiken den Konturmodus
- Apple Object Capture rekonstruiert vollständige USDZ-Modelle aus 12–300 Fotos
- Neue Modusauswahl und geführter Mehrfoto-Workflow im Studio

## 0.5.3

- Erkennt veröffentlichte Updates zuverlässig über GitHub Releases
- Öffnet verfügbare DMG-Dateien direkt aus den App-Einstellungen
- Veröffentlicht erfolgreiche Release-Builds automatisch statt als Entwurf

## 0.5.2

- Glättet transparente Motivkonturen und entfernt gezackte Außenwände
- Fügt einen flachen Sicherheitsrand zwischen Relief und Außenwand ein
- Erkennt flächige Grafiken automatisch und empfiehlt das Logo-Profil
- Passt die 3D-Kamera dynamisch an die Modellabmessungen an

## 0.5.1

- Korrigiert den ungültigen Blur-Wert des Logo-Qualitätsprofils

## 0.5.0

- Mehrstufige, profilabhängige Höhenverarbeitung mit Glättung und Detailrückführung
- Qualitätsprofile für schnelle Entwürfe, Fotos, Logos und feine Modelle
- Einstellbare Modellmaße, Reliefhöhe, Glättung und Detailstärke
- Höhenkarten-Vorschau, Druckscore und geschätztes Modellvolumen
- Lokaler Modellverlauf und manuelle Update-Prüfung über GitHub Releases

Alle wesentlichen Änderungen werden in dieser Datei dokumentiert. Das Format
orientiert sich an Keep a Changelog; Versionen folgen Semantic Versioning.

## [Unreleased]

### Added

- Interaktive 3D-Vorschau rechts neben dem Originalbild
- Drehen und Zoomen der Vorschau direkt im Studio
- Konturmaske aus Transparenz oder automatisch erkanntem Randhintergrund
- Umschaltung zwischen hellen und dunklen erhabenen Bereichen
- Kostenanzeige für die lokale Umwandlung

### Changed

- Exportauflösung von 128 auf 256 erhöht
- Kontrastnormalisierung und 32 Höhenstufen für klarere Konturen
- Separates leichtes Vorschaumesh bei voller Exportqualität

### Fixed

- Relief-Export speichert ohne verwirrenden zweiten Dateidialog automatisch unter `Downloads/AI Print Studio`
- Gepackte App lädt die Electron-Desktop-Brücke nun zuverlässig als Sandbox-kompatibles CommonJS-Preload
- Paket-Smoke-Test prüft Bildauswahl und Einstellungs-IPC in der tatsächlichen `.app`
- GitHub-Release-Build versucht nicht mehr doppelt über `electron-builder` zu veröffentlichen
- Updatefeste Speicherung des OpenAI-Schlüssels in einem stabilen Bundle-ID-Ordner
- Automatische Migration aus früheren Electron-Datenordnern
- Sofortige Lese- und Entschlüsselungsprüfung nach dem Speichern
- Sichtbarer OpenAI-Konfigurationsstatus in den Einstellungen
- Robuste Bildvalidierung mit verständlichen Fehlermeldungen
- Explizite Zustände für Dateiauswahl, Abbruch, Verarbeitung und Export

## [0.2.0] - 2026-07-27

### Added

- Electron-, React- und TypeScript-Grundstruktur
- Desktopoptimiertes Studio mit Drag-and-drop und Bildvorschau
- Verlauf, Einstellungen und lokale Datenschutzanzeige
- Rechtsansichten und Footer mit automatischer Revision
- Funktionsfähige Einrichtungsdialoge für OpenAI und das lokale 3D-Modell
- Verschlüsselte lokale Ablage des OpenAI-Schlüssels
- Projektweiter GitHub-Link
- Vollständig lokale Bild-zu-Relief-Pipeline
- Wasserdichte Mesh-Erzeugung und STL-/3MF-Export
- Ergebnisanzeige mit direkter Finder-Integration
- Architektur-, Entwicklungs-, Sicherheits- und Beitragsdokumentation

## [0.1.0] - 2026-07-27

### Added

- Erstes Projektfundament

## 0.31.67

- Projektbezogene Filamentfarben, manuelle und automatische Zuordnung, Zusammenlegen ähnlicher Farben und Auswahl am Modell.
- Druckraumprofile aus Anycubic Slicer Next, Düsen- und Schichthöhenwahl, Modellquerschnitte, Materialanteile und Druckprüfung mit Korrekturvorschlägen.
- Untersetzer optional mit zwei Motivschichten. Die Druckschätzung zählt nur verwendete Farbkörper.

## 0.31.68

- Drucker, Düse und Schichthöhe nutzen die volle Breite. Die Lithophanformen stehen in zwei Reihen.
- Einfarbige Lithophane mit radial erhaltener Wandstärke, Schichtzahl nach Exporthöhe und Materialbedarf aus dem Modellvolumen.
- Kreis mit mittigem Zuschnitt, Aufhängeloch innerhalb der Kontur und frühzeitige Begrenzung der Bildauflösung für den Export.

## 0.31.69

- Lithophane stehen in STL, 3MF und Vorschau auf ihrer Unterkante. Bauraum und Schichten orientieren sich an der tatsächlichen Drucklage.
- Hinweise zu Druckbetthaftung und schmalen Standflächen.

## 0.31.70

- Textplatten mit drei gleich breiten Formschaltflächen, geglätteten Schriftkonturen und kontrastreicher Vorschau.
- Schrift wird in ovale Platten eingepasst. Neue Schilder übernehmen keine Lithophan-Einstellungen.

## 0.31.71

- Die Automatik erhält Zwischenräume in freigestellten Logos. Vorschau und Export verwenden dieselben geglätteten Konturen.

## 0.31.72

- Bild zu 3D bietet Logo & Grafik, Foto & 3D-Tiefe und Untersetzer. Der Hintergrund lässt sich bei Grafiken als Grundplatte mitdrucken.

## 0.31.73

- Prompt zu 3D lädt die Modelle des aktiven API-Zugangs und erlaubt den Wechsel auch bei Folgeänderungen.

## 0.31.74

- Prompt zu 3D berücksichtigt Drehungen, vereint überlappende Körper und unterstützt Kegel, Ellipsoide, Bohrungen und Aussparungen. Maße und Vorschau stammen aus der Exportgeometrie.

## 0.31.75

- Der Abbruch stoppt den API-Abruf und die lokale CAD-Berechnung. Auch bei Folgeänderungen bleibt die vorherige Vorschau erhalten. Abgebrochene Bildaufträge starten keine weiteren Optimierungsschritte.

## 0.31.76

- Für Tierfiguren stehen abgerundete, verjüngte Gliedmaßen und Ohren mit Innenmulde bereit. Die Anweisungen zur KI-Erstellung berücksichtigen Blickrichtung und Körperhaltung.
