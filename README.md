# PIHK-Web, der Prüfungs-Simulator

„Wie viele Punkte braucht er denn?“ PIHK-Web beantwortet das in der Abschlussprüfung der Fachinformatiker: für Präsentation und Fachgespräch, für die mündliche Ergänzungsprüfung (MEP) und für beide zusammen.

**[Seite öffnen](https://pihkx.github.io/pihk-web/)** · [Infoblatt zum Weitergeben (PDF)](https://pihkx.github.io/pihk-web/PIHK-Web-Infoblatt.pdf)

![Eingetragene Punkte, darunter die Antwort „MEP in T22 möglich, nötig 62 Punkte“](docs/bild.png)

## So geht es

1. **Punkte eintragen:** Teil 1, Dokumentation, T22, T23 und WiSo. Präsentation und MEP dürfen offen bleiben.
2. **Antwort lesen:** Darunter steht, was zum Bestehen nötig ist und in welchem Bereich eine MEP möglich ist.
3. **Ausprobieren:** „Was wäre, wenn?“ zeigt jede Kombination aus Präsentation und MEP. Die eingetragenen Punkte ändern sich dadurch nicht.

Außerdem:

- **Prüflinge vorbereiten:** anlegen, als Datei speichern und am Prüfungstag laden. Das Format ist dasselbe wie bei [PIHKX](https://github.com/effzett/pihkx).
- **Rechenweg für die Niederschrift:** Rot ist, was von Hand einzutragen ist, gestrichen, was mit der MEP nicht mehr gilt. Vorlage ist die Niederschrift der IHK Hannover.
- **Wiederholungsprüfung:** übernommene Bereiche ankreuzen.

## Gut zu wissen

- **Datenschutz:** Eingaben bleiben im Browser und werden nicht übertragen. Einzelheiten stehen unten auf der Seite.
- **Geprüfte Rechnung:** Die Seite vergleicht sich bei jedem Start mit Ergebnissen von PIHKX 1.5.0. Nur wenn alle stimmen, erscheint „PIHKX-konform“.
- **Speichern:** Chrome und Edge überschreiben dieselbe Datei. Safari und Firefox legen jedes Mal einen neuen Download an.
- **Privates Projekt,** kein Angebot der IHK. Maßgeblich ist immer die Niederschrift.

## Fehler oder Vorschlag melden

- **Ohne GitHub-Konto:** per E-Mail, der Link steht unten auf der [Seite](https://pihkx.github.io/pihk-web/#melden).
- **Mit GitHub-Konto:** über das [Formular](https://github.com/pihkx/pihk-web/issues/new/choose). Die Meldung ist öffentlich.

**Bitte keine Daten echter Prüflinge.** PIHK-Web wird freiwillig und unentgeltlich entwickelt. Hinweise sind willkommen, es besteht aber kein Anspruch auf Antwort, Fehlerbehebung, Weiterentwicklung oder Unterstützung.

# Für Entwickler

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
2. trägt Name, Herausgeber, Kontakt, eigene Quelltext-Adresse und Änderung in `src/herausgabe.ts` ein,
3. bietet den geänderten Quelltext ebenfalls unter der GPL-3.0 an.

**Eigene Seite aus einem Fork:** im Fork unter „Actions“ die Workflows einschalten, unter „Settings → Pages“ als Quelle „GitHub Actions“ wählen, dann einmal pushen. Die Seite liegt danach unter `https://<name>.github.io/<repo>/`.

Prüfsummen der Originalversionen: [docs/pruefsummen.md](docs/pruefsummen.md).
