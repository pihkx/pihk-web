// Vergleicht den Rechenkern mit Ergebnissen des C++-Kerns von PIHKX.
// Läuft bei jedem Start der Seite (selbsttest.txt) und ausführlich in npm test
// (tests/referenz.txt). Aufbau der Dateien: tools/referenz/referenz.cpp
import { flaeche, MEP_BEREICHE, mepAb, mepZulaessig, praesAb, praesAbMitMep, rechne, zone, type Eingabe } from './rechner';

const gleich = (a: number[], b: number[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

function einzelfall(z: number[]): boolean {
  const [t1, doku, praes, t22, t23, wiso, bereich, punkte] = z as [number, number, number, number, number, number, number, number];
  const e: Eingabe = { t1, doku, praes, t22, t23, wiso };
  const m = bereich ? MEP_BEREICHE[bereich - 1]! : null;
  const r = rechne(e, m && mepZulaessig(e, m) ? m : null, punkte);
  const w = r.w;
  return gleich(
    [w.t1, w.projekt, w.t22, w.t23, w.wiso, r.teil2, r.gesamt, ...r.regeln.map(Number), ...MEP_BEREICHE.map((k) => mepAb(e, k)), praesAb(e)],
    z.slice(8),
  );
}

function ergebnisflaeche(z: number[]): boolean {
  const [t1, doku, t22, t23, wiso, bereich, punkte] = z as [number, number, number, number, number, number, number];
  const e: Eingabe = { t1, doku, praes: 0, t22, t23, wiso };
  const m = MEP_BEREICHE[bereich - 1]!;
  const f = flaeche(e, m);
  let summe = 0; // Prüfsumme über alle 101 × 101 Felder
  for (let p = 0; p <= 100; p++)
    for (let q = 0; q <= 100; q++) summe = (summe * 31 + ['ohneMep', 'mitMep', 'mepReichtNicht', 'nie'].indexOf(zone(f, p, q))) % 1000003;
  return gleich([f.ohneAb, summe, praesAbMitMep(e, m, punkte), ...f.mepAb], z.slice(7));
}

export interface Pruefung {
  einzel: number;
  flaechen: number;
  abweichungen: string[]; // betroffene Zeilen der Referenzdatei
}

export function vergleiche(referenz: string): Pruefung {
  const p: Pruefung = { einzel: 0, flaechen: 0, abweichungen: [] };
  for (const zeile of referenz.trim().split('\n')) {
    const zahlen = zeile.slice(2).split(' ').map(Number);
    const istFlaeche = zeile.startsWith('F ');
    if (istFlaeche) p.flaechen++;
    else p.einzel++;
    let ok = false;
    try {
      ok = istFlaeche ? ergebnisflaeche(zahlen) : einzelfall(zahlen);
    } catch {
      // Ein Absturz zählt als Abweichung
    }
    if (!ok) p.abweichungen.push(zeile);
  }
  return p;
}
