# Stand

26.12.2026, Version 1.1.1: Läuft auch in älteren Browsern ab Safari 14.1. Vorher brach dort die Anzeige ab, Rechenweg, „Eintragen“, „Neuer Prüfling“ und „Dateien laden“ fielen aus.

1.1.0: Zwei Ampeln in der Simulation, „Ohne MEP“ und „Mit MEP“, machen die Bestehensgrenze sofort sichtbar.

1.0.1: Fehler und Vorschläge lassen sich von der Seite aus per E-Mail oder über GitHub melden, ohne Anspruch auf Reaktion.

1.0.0: Erste fertige Version. Impressum, Datenschutzhinweise, Infoblatt, README für Prüfer, Vorlage für Meldungen.

0.8.0: Eingetragene und simulierte Punkte sind getrennt: eigener Bereich „Was wäre, wenn?“, feste blaue Markierung für Eingetragenes, MEP-Feld unter der Klausur, Rechenweg zum Aufklappen.

0.7.0: Bei übernommenem Projekt genügt die gedruckte Projektpunktzahl.

0.6.0: Wiederholer mit übernommenen Bereichen, Rechenweg in der Reihenfolge der Niederschrift.

0.5.0: Rechenweg als Abschreibvorlage für die gedruckte Niederschrift: von Hand einzutragende Werte rot, mit MEP überholte Werte gestrichen.

0.4.1: „Nicht bestanden“ nennt, ab welcher Präsentation es mit und ohne MEP reichen würde; Simulation heißt „Angenommen“.

0.4.0: Name, GPL-3.0, Selbsttest gegen PIHKX, Fingerabdruck.

0.3.1: Unter dem Feld steht die schriftliche Note gestrichen und die Note mit MEP darunter.

0.3.0: Speichern überschreibt dieselbe Datei (Chrome, Edge), Neuladen löscht nichts mehr.

0.2.1: Simulation und eingetragene Punkte deutlich unterschieden.

0.2.0: Prüflinge anlegen und als Datei speichern.

0.1.0: Gerüst aus dem Entwurf der Hauptseite.

## Festlegungen

- Eigenes Programm. PIHKX ist nur Lesequelle und Referenz, verbindlich gleich sind die Rechenergebnisse. Abweichungen melden, nicht still anpassen.
- Name: „PIHK-Web, der Prüfungs-Simulator“. Lizenz: GPL-3.0 mit Zusatz zu Kennzeichnung und Namen (`NOTICE`).
- „PIHKX-konform“ erscheint nur, wenn der Selbsttest beim Start fehlerfrei ist. Es bedeutet: gleiche Ergebnisse wie PIHKX, nicht von der IHK geprüft.
- Bei jeder neuen Version den Fingerabdruck in `docs/pruefsummen.md` eintragen, ein Test besteht darauf.
- Referenz: PIHKX 1.5.0, Commit 69657b1.
- Eine 0 in einer PIHKX-Datei gilt als „offen“, weil PIHKX nicht eingetragene Punkte als 0 speichert. PIHK-Web schreibt für offene Punkte `null` (PIHKX liest das als 0), eine 0 aus PIHK-Web ist eine echte 0.
- Gespeichert wird im Dateiformat 1 von PIHKX. Unbekannte Angaben (Ausschuss, Prüfer, Prüfungszeit, Wiederholung) bleiben erhalten.
- Speichern: Chrome und Edge überschreiben dieselbe Datei (File System Access API). Safari und Firefox lehnen diese Schnittstelle ab, dort bleibt nur der Download, der meist eine Nummer anhängt.
- Eingaben werden je Browser-Tab gemerkt (`sessionStorage`), also auch Namen. Mit dem Schließen des Tabs verwirft der Browser sie. Dauerhaft liegt nichts im Browser.
- Ist schon ohne MEP bestanden, wird eine abgelegte MEP nicht eingerechnet (wie PIHKX).
- Die gebaute Seite verbietet dem Browser jede Verbindung nach draußen (Content-Security-Policy in `vite.config.ts`).
- Älteste unterstützte Browser: Safari 14.1, Chrome und Edge 111, Firefox 114 (`build.target` in `vite.config.ts`). Vite übersetzt nur Schreibweisen. Zu neue JavaScript-Funktionen wie `.at()` oder `Object.hasOwn` meldet `npm run build`, weil in `tsconfig.json` bei `lib` ES2021 steht; das nicht hochsetzen.
- Beispiele sind nur bei `npm run dev` sichtbar.

- Hosting: GitHub Pages, https://pihkx.github.io/pihk-web/. Jeder Push auf `main` veröffentlicht, aber nur, wenn alle Tests bestehen (`.github/workflows/ci.yml`).

- Rot im Rechenweg wie im Ausgabeblatt von PIHKX (`src/daten/ausgabeblatt.cpp`): Übernommene Bereiche druckt die IHK vor. Die Summen sind handschriftlich, wenn das Projekt neu bewertet wurde oder eine MEP dazukam. An der Rechnung ändert eine Wiederholung nichts.
- Übernommenes Projekt: Gedruckt ist meist nur die Projektpunktzahl, Dokumentation und Präsentation sind leer. Die Seite zeigt dann ein Feld „Projekt“. In der Datei steht die Zahl bei Dokumentation und Präsentation, weil PIHKX beide Werte braucht; Projektpunkte und Note stimmen dadurch genau. Abweichende Einzelwerte aus einer geladenen Datei bleiben erhalten, solange niemand das Feld ändert.
- Einsatz in der Prüfung: Laut Frank Zimmermann (24.12.2026) hat der Prüfungsausschuss auch während der Prüfung vollen Zugriff auf Internet und Hilfsmittel.
- Impressum mit Name und E-Mail, ohne Anschrift (Entscheidung des Herausgebers). Beides kommt aus `src/herausgabe.ts`.
- Infoblatt: Vorlage `tools/infoblatt/infoblatt.html`, im Browser als PDF drucken und als `public/PIHK-Web-Infoblatt.pdf` ablegen.

## Offen

- Erst MEP, danach reicht die Präsentation auch ohne sie: Zählt die MEP für die Gesamtpunkte?
- Eine Tabelle für den ganzen Prüfungstag einlesen?
