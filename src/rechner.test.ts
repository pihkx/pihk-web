import { describe, expect, it } from 'vitest';
import { flaeche, MEP_BEREICHE, mepAb, mepZulaessig, note, praesAb, praesAbMitMep, rechne, runde, zone, type Eingabe } from './rechner';
import referenz from '../tests/referenz.txt?raw';

const eingabe = ([t1, doku, praes, t22, t23, wiso]: number[]): Eingabe =>
  ({ t1, doku, praes, t22, t23, wiso }) as Eingabe;
const alleMep = (e: Eingabe): number[] => MEP_BEREICHE.map((k) => mepAb(e, k));

describe('Grenzfälle aus der Niederschrift Hannover', () => {
  it('A: nur MEP in WiSo, bestanden ab 39', () => expect(alleMep(eingabe([65, 70, 68, 60, 58, 25]))).toEqual([-1, -1, 39]));
  it('A mit WiSo 24: ab 41', () => expect(alleMep(eingabe([65, 70, 68, 60, 58, 24]))).toEqual([-1, -1, 41]));
  it('B: MEP in T22 ab 65 oder in T23 ab 55', () => expect(alleMep(eingabe([55, 60, 58, 42, 47, 62]))).toEqual([65, 55, -1]));
  it('C: nur MEP in T22 ab 62, ohne MEP Präsentation ab 51', () => {
    const c = eingabe([48, 50, 48, 45, 52, 51]);
    expect(alleMep(c)).toEqual([62, -1, -1]);
    expect(praesAb(c)).toBe(51);
  });
  it('Rundung: Projekt wird vor dem Gewichten gerundet', () => {
    const r = rechne(eingabe([48, 50, 47, 45, 52, 51]), 't22', 62);
    expect([r.w.projekt, r.gesamt, r.bestanden]).toEqual([49, 50, true]);
  });
});

describe('Runden und Noten', () => {
  it('rundet halbe Punkte auf', () => expect([runde(97, 2), runde(148, 3), runde(149, 3)]).toEqual([49, 49, 50]));
  it('kennt die Notengrenzen', () =>
    expect([100, 92, 91, 81, 80, 67, 66, 50, 49, 30, 29, 0].map(note)).toEqual([
      'sehr gut', 'sehr gut', 'gut', 'gut', 'befriedigend', 'befriedigend',
      'ausreichend', 'ausreichend', 'mangelhaft', 'mangelhaft', 'ungenügend', 'ungenügend',
    ]));
});

describe('Vergleich mit dem C++-Kern von PIHKX', () => {
  const zeilen = referenz.trim().split('\n');
  const lies = (art: string): number[][] => zeilen.filter((z) => z.startsWith(art)).map((z) => z.slice(2).split(' ').map(Number));

  it('Einzelergebnisse', () => {
    const faelle = lies('E');
    expect(faelle.length).toBeGreaterThanOrEqual(3000);
    const abweichungen = faelle.filter((a) => {
      const e = eingabe(a);
      const m = a[6] ? MEP_BEREICHE[a[6] - 1]! : null;
      const r = rechne(e, m && mepZulaessig(e, m) ? m : null, a[7]);
      const { t1, projekt, t22, t23, wiso } = r.w;
      return [t1, projekt, t22, t23, wiso, r.teil2, r.gesamt, ...r.regeln.map(Number), ...alleMep(e), praesAb(e)].join() !== a.slice(8).join();
    });
    expect(abweichungen).toEqual([]);
  }, 120_000);

  it('Ergebnisflächen Präsentation × MEP', () => {
    const faelle = lies('F');
    expect(faelle.length).toBeGreaterThanOrEqual(100);
    const abweichungen = faelle.filter((a) => {
      const e = eingabe([a[0]!, a[1]!, 0, a[2]!, a[3]!, a[4]!]);
      const m = MEP_BEREICHE[a[5]! - 1]!;
      const f = flaeche(e, m);
      let summe = 0;
      for (let p = 0; p <= 100; p++)
        for (let q = 0; q <= 100; q++) summe = (summe * 31 + ['ohneMep', 'mitMep', 'mepReichtNicht', 'nie'].indexOf(zone(f, p, q))) % 1000003;
      return [f.ohneAb, summe, praesAbMitMep(e, m, a[6]!), ...f.mepAb].join() !== a.slice(7).join();
    });
    expect(abweichungen).toEqual([]);
  }, 120_000);
});
