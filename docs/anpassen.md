# Anpassen

## Gewichte, Grenzen, Bezeichnungen

Alles steht in `src/regeln.ts`. Danach:

1. `npm test` ausführen. Nach einer echten Regeländerung schlagen Tests fehl, das ist gewollt.
2. Neue Grenzfälle **von Hand** nachrechnen und in `src/rechner.test.ts` eintragen.
3. Der Vergleich mit PIHKX gilt nur, solange PIHKX dieselben Regeln hat. Weichen die Regeln bewusst ab, den Block „Vergleich mit dem C++-Kern“ entfernen und das in `docs/STAND.md` notieren.

Erwartete Werte nie einfach an das anpassen, was das Programm ausgibt.

## Referenzwerte neu erzeugen

Nötig sind ein C++17-Compiler und PIHKX als Quelltext. PIHKX wird nur gelesen.

```bash
PIHKX=~/QtProjects/pihkx
c++ -std=c++17 -O2 -I$PIHKX/src/core tools/referenz/referenz.cpp $PIHKX/src/core/*.cpp -o /tmp/referenz
/tmp/referenz > tests/referenz.txt
npm test
```

Für einen großen Vergleich `/tmp/referenz 300000 3000 > tests/referenz.txt`, danach wieder die kleine Datei erzeugen.
