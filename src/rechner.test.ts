import { describe, expect, it } from 'vitest';
import { MEP_BEREICHE, mepAb, note, praesAb, rechne, runde, type Eingabe } from './rechner';
import { vergleiche } from './selbsttest';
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
  it('Einzelergebnisse und Ergebnisflächen', () => {
    const p = vergleiche(referenz);
    expect(p.einzel).toBeGreaterThanOrEqual(3000);
    expect(p.flaechen).toBeGreaterThanOrEqual(100);
    expect(p.abweichungen).toEqual([]);
  }, 120_000);
});
