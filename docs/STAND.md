# Stand

24.12.2026, Version 0.2.0: Prüflinge anlegen und als Datei speichern.

0.1.0: Gerüst aus dem Entwurf der Hauptseite.

## Festlegungen

- Eigenes Programm. PIHKX ist nur Lesequelle und Referenz, verbindlich gleich sind die Rechenergebnisse. Abweichungen melden, nicht still anpassen.
- Referenz: PIHKX 1.5.0, Commit 69657b1.
- Eine 0 in einer PIHKX-Datei gilt als „offen“, weil PIHKX nicht eingetragene Punkte als 0 speichert. PIHK-Web schreibt für offene Punkte `null` (PIHKX liest das als 0), eine 0 aus PIHK-Web ist eine echte 0.
- Gespeichert wird im Dateiformat 1 von PIHKX. Unbekannte Angaben (Ausschuss, Prüfer, Prüfungszeit, Wiederholung) bleiben erhalten.
- Speichern geht über den Download des Browsers. Er überschreibt vorhandene Dateien meist nicht, sondern hängt eine Nummer an.
- Ist schon ohne MEP bestanden, wird eine abgelegte MEP nicht eingerechnet (wie PIHKX).
- Die gebaute Seite verbietet dem Browser jede Verbindung nach draußen (Content-Security-Policy in `vite.config.ts`).
- Beispiele sind nur bei `npm run dev` sichtbar.

## Offen

- Endgültiger Name (Arbeitstitel „Prüfungs-Simulator“)
- Lizenz
- Erst MEP, danach reicht die Präsentation auch ohne sie: Zählt die MEP für die Gesamtpunkte?
- Eine Tabelle für den ganzen Prüfungstag einlesen?
- Hosting
