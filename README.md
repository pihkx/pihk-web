# PIHK-Web, der Prüfungs-Simulator

Rechnet für die Abschlussprüfung der Fachinformatiker und beantwortet die Frage „Wie viele Punkte braucht er denn?“: für die Präsentation, für die mündliche Ergänzungsprüfung (MEP) und für beide zusammen.

- Punkte eintippen oder Prüflinge anlegen, als Datei speichern und wieder laden (gleiches Format wie PIHKX)
- Heatmap Präsentation × MEP, in beiden Reihenfolgen nutzbar
- PIHKX-konform: Der Rechenkern wird bei jedem Start mit Ergebnissen von [PIHKX](https://github.com/effzett/pihkx) 1.5.0 verglichen
- Rechenweg wie in der IHK-Niederschrift Hannover, jede Stufe gerundet
- läuft vollständig im Browser und sendet nichts; Prüflinge liegen nur in den selbst gespeicherten Dateien

In Arbeit. Privates Projekt, kein Angebot der IHK. Maßgeblich ist immer die Niederschrift.

**Zur Seite: https://pihkx.github.io/pihk-web/**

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
| `src/herausgabe.ts` | Name, Herausgeber und Änderungshinweis dieser Fassung |
| `src/selbsttest.ts`, `src/kennung.ts` | Selbsttest beim Start, Kopf und Fuß der Seite |
| `src/main.ts` | Eingabe und Bedienung |
| `tests/referenz.txt` | Vergleichswerte aus dem C++-Kern von PIHKX |

Regeln ändern: [docs/anpassen.md](docs/anpassen.md). Stand und offene Punkte: [docs/STAND.md](docs/STAND.md).

**Echte Prüflingsdateien gehören nie ins Repository.** Der Ordner `prueflinge/` ist dafür von Git ausgeschlossen.

## Lizenz

GPL-3.0, siehe [LICENSE](LICENSE). Zusätzliche Bedingungen stehen in [NOTICE](NOTICE). Die Schriften Inter und Outfit stehen unter der SIL Open Font License.

Kopieren, anpassen und weitergeben ist ausdrücklich erwünscht. **Wer die Fassung ändert und weitergibt:**

1. wählt einen anderen Namen, zum Beispiel „Prüfungsrechner Musterstadt“,
2. trägt Name, Herausgeber, eigene Quelltext-Adresse und Änderung in `src/herausgabe.ts` ein,
3. bietet den geänderten Quelltext ebenfalls unter der GPL-3.0 an.

**Eigene Seite aus einem Fork:** im Fork unter „Actions“ die Workflows einschalten, unter „Settings → Pages“ als Quelle „GitHub Actions“ wählen, dann einmal pushen. Die Seite liegt danach unter `https://<name>.github.io/<repo>/`.

Prüfsummen der Originalversionen: [docs/pruefsummen.md](docs/pruefsummen.md).
