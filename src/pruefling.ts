// Prüflingsdatei von PIHKX lesen (PIHKX: docs/dateiformate.md, Format 1)
import { FACHRICHTUNGEN, type Fachrichtung } from './regeln';
import type { MepBereich } from './rechner';

export interface Prueflingsdatei {
  fach: Fachrichtung;
  // Reihenfolge wie auf der Seite; null = offen
  punkte: { t1: number | null; doku: number | null; praes: number | null; t22: number | null; t23: number | null; wiso: number | null };
  mep: { bereich: MepBereich; punkte: number | null } | null;
  nullen: string[]; // Felder, die in der Datei 0 waren und deshalb als offen gelten
  name: string;
  nummer: string;
  datum: string;
  wiederholung: string[] | null; // übernommene Bereiche oder null
}

type Objekt = Record<string, unknown>;
const alsObjekt = (x: unknown): Objekt | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Objekt) : null);
const text = (x: unknown): string => (typeof x === 'string' ? x : '');

const BEREICHE: Record<string, string> = { teil1: 'Teil 1', projekt: 'Projekt', schrift1: 'T22', schrift2: 'T23', wiso: 'WiSo' };
const MEP: Record<string, MepBereich> = { schrift1: 't22', schrift2: 't23', wiso: 'wiso' };

function lesePunkte(v: unknown, name: string): number | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 100) throw new Error(`ungültiger Punktwert für ${name}`);
  return v;
}

export function liesPruefling(inhalt: string): Prueflingsdatei {
  let roh: unknown;
  try {
    roh = JSON.parse(inhalt);
  } catch {
    throw new Error('kein gültiges JSON');
  }
  const o = alsObjekt(roh);
  if (o?.format !== 'pihkx-pruefling') throw new Error('keine Prüflingsdatei von PIHKX');
  if (typeof o.version !== 'number' || o.version > 1) throw new Error(`unbekanntes Dateiformat (${String(o.version)})`);
  const fach = text(o.regelwerk).replace(/-2020$/, '');
  if (!/-2020$/.test(text(o.regelwerk)) || !Object.hasOwn(FACHRICHTUNGEN, fach)) throw new Error(`unbekannte Fachrichtung „${text(o.regelwerk)}“`);

  // PIHKX schreibt für nicht eingetragene Punkte eine 0, deshalb gilt eine 0 als offen.
  const p = alsObjekt(o.punkte) ?? {};
  const nullen: string[] = [];
  const feld = (schluessel: string, name: string): number | null => {
    const v = lesePunkte(p[schluessel], name);
    if (v === 0) nullen.push(name);
    return v || null;
  };
  const punkte = {
    t1: feld('teil1', 'Teil 1'),
    doku: feld('doku', 'Dokumentation'),
    praes: feld('praesentation', 'Präsentation'),
    t22: feld('schrift1', 'T22'),
    t23: feld('schrift2', 'T23'),
    wiso: feld('wiso', 'WiSo'),
  };

  let mep: Prueflingsdatei['mep'] = null;
  const m = alsObjekt(o.mep);
  if (m) {
    const bereich = Object.hasOwn(MEP, text(m.bereich)) ? MEP[text(m.bereich)] : undefined;
    if (!bereich) throw new Error('unbekannter Bereich der Ergänzungsprüfung');
    mep = { bereich, punkte: lesePunkte(m.punkte, 'Ergänzungsprüfung') };
  }

  const person = alsObjekt(o.pruefling) ?? {};
  const w = alsObjekt(o.wiederholung);
  return {
    fach: fach as Fachrichtung,
    punkte,
    mep,
    nullen,
    name: text(person.name),
    nummer: text(person.nummer),
    datum: text(o.datum),
    wiederholung: w ? (Array.isArray(w.uebernommen) ? w.uebernommen : []).map((k) => BEREICHE[text(k)] ?? String(k)) : null,
  };
}
