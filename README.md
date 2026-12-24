# PIHK-Web

Prüfungs-Simulator für die Abschlussprüfung der Fachinformatiker. Er beantwortet die Frage „Wie viele Punkte braucht er denn?“: für die Präsentation, für die mündliche Ergänzungsprüfung (MEP) und für beide zusammen.

- Punkte eintippen oder Prüflinge anlegen, als Datei speichern und wieder laden (gleiches Format wie PIHKX)
- Heatmap Präsentation × MEP, in beiden Reihenfolgen nutzbar
- Rechenweg wie in der IHK-Niederschrift Hannover, jede Stufe gerundet
- läuft vollständig im Browser und sendet nichts; Prüflinge liegen nur in den selbst gespeicherten Dateien

In Arbeit. Privates Projekt, kein Angebot der IHK. Maßgeblich ist immer die Niederschrift.

## Starten

Nötig ist Node.js 22 oder neuer.

```bash
npm install      # einmalig
npm run dev      # Seite mit Beispielen unter http://localhost:5173
npm test         # Rechenkern, Antworten, Dateileser
npm run build    # fertige Seite in dist/
npm run preview  # fertige Seite ansehen
```

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/regeln.ts` | Gewichte, Grenzen, Notenschlüssel, Fachrichtungen |
| `src/rechner.ts` | Rechenkern, übertragen aus PIHKX |
| `src/antwort.ts` | macht aus den Eingaben die Antwort oben auf der Seite |
| `src/pruefling.ts` | liest und schreibt Prüflingsdateien |
| `src/karte.ts`, `src/stufen.ts`, `src/rechenweg.ts`, `src/liste.ts` | Teile der Oberfläche |
| `src/main.ts` | Eingabe und Bedienung |
| `tests/referenz.txt` | Vergleichswerte aus dem C++-Kern von PIHKX |

Regeln ändern: [docs/anpassen.md](docs/anpassen.md). Stand und offene Punkte: [docs/STAND.md](docs/STAND.md).

**Echte Prüflingsdateien gehören nie ins Repository.** Der Ordner `prueflinge/` ist dafür von Git ausgeschlossen.
