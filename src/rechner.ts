// Rechenkern, übertragen aus PIHKX (src/core/rechner.cpp). Ohne Oberfläche.
//
// Gerechnet wird ganzzahlig. Jede Stufe (Projekt, Bereich mit MEP, Teil 2,
// Gesamt) wird kaufmännisch gerundet, erst dann wird weiter gewichtet.
import { REGELN, type Note } from './regeln';

export type MepBereich = 't22' | 't23' | 'wiso';
export type Teil2Bereich = 'projekt' | MepBereich;

export const MEP_BEREICHE: readonly MepBereich[] = ['t22', 't23', 'wiso'];
export const TEIL2: readonly Teil2Bereich[] = ['projekt', 't22', 't23', 'wiso'];

// Punkte aus dem Bewertungsbogen, alle 0 bis 100
export interface Eingabe {
  t1: number;
  doku: number;
  praes: number; // Präsentation + Fachgespräch
  t22: number;
  t23: number;
  wiso: number;
}

// Gewertete Punkte je Bereich
export type Werte = Record<'t1' | Teil2Bereich, number>;

export interface Ergebnis {
  w: Werte;
  summe2: number; // Teil 2 vor dem Teilen
  teiler2: number;
  summe: number; // Gesamt vor dem Teilen
  teiler: number;
  teil2: number;
  gesamt: number;
  // Gesamt ausreichend, Teil 2 ausreichend, drei Bereiche ausreichend, keiner ungenügend
  regeln: [boolean, boolean, boolean, boolean];
  bestanden: boolean;
}

// kaufmännisch gerundeter Quotient für nichtnegative ganze Zahlen
export const runde = (zaehler: number, nenner: number): number => Math.floor((2 * zaehler + nenner) / (2 * nenner));

export const note = (punkte: number): Note => REGELN.noten.find(([ab]) => punkte >= ab)![1];

export function werte(e: Eingabe, mep: MepBereich | null = null, mepPunkte = 0): Werte {
  const { projekt: P, mep: M } = REGELN;
  const w: Werte = {
    t1: e.t1,
    projekt: runde(e.doku * P.doku + e.praes * P.praes, P.doku + P.praes),
    t22: e.t22,
    t23: e.t23,
    wiso: e.wiso,
  };
  if (mep) w[mep] = runde(e[mep] * M.schriftlich + mepPunkte * M.muendlich, M.schriftlich + M.muendlich);
  return w;
}

export function rechne(e: Eingabe, mep: MepBereich | null = null, mepPunkte = 0): Ergebnis {
  const G = REGELN.gewicht;
  const w = werte(e, mep, mepPunkte);
  const summe2 = TEIL2.reduce((s, k) => s + w[k] * G[k], 0);
  const teiler2 = TEIL2.reduce((s, k) => s + G[k], 0);
  const summe = w.t1 * G.t1 + summe2;
  const teiler = G.t1 + teiler2;
  const teil2 = runde(summe2, teiler2);
  const gesamt = runde(summe, teiler);
  const regeln: Ergebnis['regeln'] = [
    gesamt >= REGELN.ausreichend,
    teil2 >= REGELN.ausreichend,
    TEIL2.filter((k) => w[k] >= REGELN.ausreichend).length >= REGELN.mindestensAusreichend,
    TEIL2.every((k) => w[k] >= REGELN.ungenuegendUnter),
  ];
  return { w, summe2, teiler2, summe, teiler, teil2, gesamt, regeln, bestanden: regeln.every(Boolean) };
}

// MEP nur bei weniger als ausreichend, nur wenn ohne sie nicht bestanden ist und
// nur, wenn sie (mit 100 Punkten) den Ausschlag geben könnte.
export const mepZulaessig = (e: Eingabe, m: MepBereich): boolean =>
  e[m] < REGELN.ausreichend && !rechne(e).bestanden && rechne(e, m, 100).bestanden;

// kleinste Punktzahl 0 bis 100, für die die Bedingung gilt; -1, wenn es keine gibt
export function abPunkten(bedingung: (punkte: number) => boolean): number {
  for (let i = 0; i <= 100; i++) if (bedingung(i)) return i;
  return -1;
}

// nötige MEP-Punkte im Bereich m; -1: nicht zulässig
export const mepAb = (e: Eingabe, m: MepBereich): number =>
  mepZulaessig(e, m) ? abPunkten((i) => rechne(e, m, i).bestanden) : -1;

// nötige Präsentation ohne MEP; -1: nie. e.praes wird nicht beachtet.
export const praesAb = (e: Eingabe): number => abPunkten((i) => rechne({ ...e, praes: i }).bestanden);

// nötige Präsentation, wenn die MEP schon abgelegt ist; -1: nie
export const praesAbMitMep = (e: Eingabe, m: MepBereich, mepPunkte: number): number =>
  abPunkten((i) => {
    const x = { ...e, praes: i };
    return rechne(x).bestanden || (mepZulaessig(x, m) && rechne(x, m, mepPunkte).bestanden);
  });

// Präsentationen, bei denen eine MEP in m zulässig wäre: [von, bis] oder null
export function mepSpanne(e: Eingabe, m: MepBereich): [number, number] | null {
  const von = abPunkten((i) => mepZulaessig({ ...e, praes: i }, m));
  if (von < 0) return null;
  let bis = von;
  while (bis < 100 && mepZulaessig({ ...e, praes: bis + 1 }, m)) bis++;
  return [von, bis];
}

export type Zone = 'ohneMep' | 'mitMep' | 'mepReichtNicht' | 'nie';

// Ergebnisfläche Präsentation × MEP
export interface Flaeche {
  mepAb: number[]; // je Präsentation 0..100 die nötige MEP, -1: hilft nicht
  ohneAb: number; // ab dieser Präsentation ohne MEP bestanden, -1: nie
}

export function flaeche(e: Eingabe, m: MepBereich): Flaeche {
  return { mepAb: Array.from({ length: 101 }, (_, i) => mepAb({ ...e, praes: i }, m)), ohneAb: praesAb(e) };
}

export function zone(f: Flaeche, praes: number, mepPunkte: number): Zone {
  if (f.ohneAb >= 0 && praes >= f.ohneAb) return 'ohneMep';
  const noetig = f.mepAb[praes]!;
  return noetig < 0 ? 'nie' : mepPunkte >= noetig ? 'mitMep' : 'mepReichtNicht';
}
