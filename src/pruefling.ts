// Prüflingsdatei lesen und schreiben, Format 1 von PIHKX (dort: docs/dateiformate.md).
// Offene Punkte: PIHKX schreibt dafür 0, PIHK-Web schreibt null. PIHKX liest null als 0.
import { FACHRICHTUNGEN, type Fachrichtung } from './regeln';
import type { MepBereich, Teil2Bereich } from './rechner';

// Bereiche, die ein Wiederholer aus einer früheren Prüfung übernimmt
export type Uebernommen = 't1' | Teil2Bereich;

export interface Prueflingsdatei {
  fach: Fachrichtung;
  // Reihenfolge wie auf der Seite; null = offen
  punkte: { t1: number | null; doku: number | null; praes: number | null; t22: number | null; t23: number | null; wiso: number | null };
  mep: { bereich: MepBereich; punkte: number | null } | null;
  nullen: string[]; // Felder, die in der Datei 0 waren und deshalb als offen gelten
  name: string;
  nummer: string;
  datum: string;
  wiederholung: Uebernommen[] | null; // übernommene Bereiche; null: keine Wiederholungsprüfung
  // Inhalt der Datei. Was PIHK-Web nicht kennt (Ausschuss, Prüfer, Prüfungszeit),
  // bleibt so beim Speichern erhalten.
  roh: Record<string, unknown>;
}

// Kennzeichen im Dateiformat (null = offen), kein Anzeigename: auch in geänderten Fassungen so lassen
export const PROGRAMM = 'PIHK-Web';

type Objekt = Record<string, unknown>;
const alsObjekt = (x: unknown): Objekt | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Objekt) : null);
const text = (x: unknown): string => (typeof x === 'string' ? x : '');

const BEREICHE: Record<string, Uebernommen> = { teil1: 't1', projekt: 'projekt', schrift1: 't22', schrift2: 't23', wiso: 'wiso' };
const MEP: Record<string, MepBereich> = { schrift1: 't22', schrift2: 't23', wiso: 'wiso' };

function lesePunkte(v: unknown, name: string): number | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 100) throw new Error(`ungültiger Punktwert für ${name}`);
  return v;
}

function leseUebernommen(k: unknown): Uebernommen {
  if (!Object.prototype.hasOwnProperty.call(BEREICHE, text(k))) throw new Error(`unbekannter übernommener Bereich „${String(k)}“`);
  return BEREICHE[text(k)]!;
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
  if (!/-2020$/.test(text(o.regelwerk)) || !Object.prototype.hasOwnProperty.call(FACHRICHTUNGEN, fach)) throw new Error(`unbekannte Fachrichtung „${text(o.regelwerk)}“`);

  // In Dateien von PIHKX gilt eine 0 als offen, in eigenen Dateien ist sie eine echte 0.
  const nullIstOffen = !text(o.programm).startsWith(PROGRAMM);
  const p = alsObjekt(o.punkte) ?? {};
  const nullen: string[] = [];
  const feld = (schluessel: string, name: string): number | null => {
    const v = lesePunkte(p[schluessel], name);
    if (v !== 0 || !nullIstOffen) return v;
    nullen.push(name);
    return null;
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
    const bereich = Object.prototype.hasOwnProperty.call(MEP, text(m.bereich)) ? MEP[text(m.bereich)] : undefined;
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
    wiederholung: w ? (Array.isArray(w.uebernommen) ? w.uebernommen : []).map(leseUebernommen) : null,
    roh: o,
  };
}

// Angaben zum Speichern; roh ist der Inhalt der geladenen Datei oder {}
export type Speicherbar = Pick<Prueflingsdatei, 'fach' | 'punkte' | 'mep' | 'wiederholung' | 'name' | 'nummer' | 'datum' | 'roh'>;

export function schreibePruefling(p: Speicherbar, version: string): string {
  const { t1, doku, praes, t22, t23, wiso } = p.punkte;
  const bereich = p.mep && Object.keys(MEP).find((k) => MEP[k] === p.mep!.bereich);
  const inhalt = {
    ausschuss: { id: '', name: '' },
    pruefer: [],
    pruefungszeitSekunden: 0,
    ...p.roh,
    format: 'pihkx-pruefling',
    version: 1,
    programm: `${PROGRAMM} ${version}`,
    regelwerk: `${p.fach}-2020`,
    pruefling: { name: p.name, nummer: p.nummer },
    datum: p.datum,
    punkte: { teil1: t1, doku, praesentation: praes, schrift1: t22, schrift2: t23, wiso },
    mep: p.mep && { bereich, punkte: p.mep.punkte },
    // undefined: Das Feld fehlt in der Datei, wenn es keine Wiederholungsprüfung ist
    wiederholung: p.wiederholung ? { uebernommen: Object.keys(BEREICHE).filter((k) => p.wiederholung!.includes(BEREICHE[k]!)) } : undefined,
  };
  return `${JSON.stringify(inhalt, null, 2)}\n`;
}

// Dateiname nach dem Standardmuster von PIHKX: Name_JJJJMMTT_Nummer.json
export function dateiname(p: Pick<Prueflingsdatei, 'name' | 'nummer' | 'datum'>): string {
  const ohneVerbotene = (s: string): string => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim();
  const teile = [
    ohneVerbotene(p.name).replace(/\s+/g, '_'),
    /^\d{4}-\d{2}-\d{2}$/.test(p.datum) ? p.datum.replaceAll('-', '') : '',
    ohneVerbotene(p.nummer).replace(/\s+/g, ''),
  ].filter(Boolean);
  return `${teile.join('_') || 'Pruefling'}.json`;
}
