// Macht aus den eingetippten Texten die Antwort oben auf der Seite.
// Reine Funktion ohne Oberfläche, deshalb gut testbar.
import {
  MEP_BEREICHE, mepAb, mepSpanne, mepZulaessig, note, praesAb, praesAbMitMep, rechne,
  type Eingabe, type Ergebnis, type MepBereich,
} from './rechner';

export const FELDER = ['t1', 'doku', 'praes', 't22', 't23', 'wiso'] as const;
export type Feld = (typeof FELDER)[number];
export const FELDNAME: Record<Feld, string> = {
  t1: 'Teil 1', doku: 'Dokumentation', praes: 'Präsentation', t22: 'T22', t23: 'T23', wiso: 'WiSo',
};
export const KURZ: Record<MepBereich, string> = { t22: 'T22', t23: 'T23', wiso: 'WiSo' };
export const PF = 'Präsentation + Fachgespräch';

// Eingetippte Texte: sechs Punktzahlen und drei mögliche MEP-Felder
export interface Texte {
  punkte: Record<Feld, string>;
  mep: Record<MepBereich, string>;
}

export const leereTexte = (): Texte => ({
  punkte: { t1: '', doku: '', praes: '', t22: '', t23: '', wiso: '' },
  mep: { t22: '', t23: '', wiso: '' },
});

export type Status = 'offen' | 'bestanden' | 'mep' | 'nicht';

export interface Antwort {
  status: Status;
  satz: string;
  zusatz: string;
  hinweis: string;
  // Alles außer der Präsentation ist eingetragen: Simulation möglich
  basis: { e: Eingabe; praesOffen: boolean; ohneAb: number; karten: MepBereich[]; zulaessig: MepBereich[] } | null;
  mep: { bereich: MepBereich; punkte: number } | null; // eingetragene MEP, auch wenn sie nicht zählt
  mepZaehlt: boolean;
  ergebnis: Ergebnis | null; // erst wenn auch die Präsentation eingetragen ist
}

// null = leer, 'falsch' = keine ganze Zahl von 0 bis 100
export function liesZahl(text: string): number | null | 'falsch' {
  const t = text.trim();
  if (!t) return null;
  return /^\d+$/.test(t) && Number(t) <= 100 ? Number(t) : 'falsch';
}

const oder = (a: string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} oder ${a[a.length - 1]}`);

// Wiederholer mit übernommenem Projekt: Gedruckt ist oft nur die Projektpunktzahl, Dokumentation und
// Präsentation sind leer. Eingetippt wird dann diese eine Zahl; sie steht in beiden Feldern, das ergibt genau sie.
export function projektText(t: Texte): string {
  const { doku, praes } = t.punkte;
  if (doku.trim() === praes.trim()) return praes;
  const [d, p] = [liesZahl(doku), liesZahl(praes)];
  return typeof d === 'number' && typeof p === 'number' ? String(rechne({ t1: 0, doku: d, praes: p, t22: 0, t23: 0, wiso: 0 }).w.projekt) : '';
}

// projektFest: Wiederholer mit übernommenem Projekt, die Präsentation ist dann keine offene Größe
export function beantworte(texte: Texte, projektFest = false): Antwort {
  const a: Antwort = {
    status: 'offen', satz: '', zusatz: '', hinweis: '', basis: null, mep: null, mepZaehlt: false, ergebnis: null,
  };
  const namen = (felder: Feld[]): string[] => [...new Set(felder.map((k) => (projektFest && (k === 'doku' || k === 'praes') ? 'Projekt' : FELDNAME[k])))];
  const wert = {} as Record<Feld, number | null>;
  const falsch: Feld[] = [];
  for (const k of FELDER) {
    const v = liesZahl(texte.punkte[k]);
    if (v === 'falsch') falsch.push(k);
    wert[k] = v === 'falsch' ? null : v;
  }
  for (const bereich of MEP_BEREICHE) {
    const v = liesZahl(texte.mep[bereich]);
    if (typeof v === 'number' && !a.mep) a.mep = { bereich, punkte: v };
  }

  if (falsch.length) {
    a.satz = 'Bitte Eingabe prüfen';
    a.zusatz = `${namen(falsch).join(', ')}: nur ganze Punkte von 0 bis 100.`;
    return a;
  }
  const { t1, doku, praes, t22, t23, wiso } = wert;
  if (t1 === null || doku === null || t22 === null || t23 === null || wiso === null || (projektFest && praes === null)) {
    const fehlt = namen(FELDER.filter((k) => (k !== 'praes' || projektFest) && wert[k] === null));
    a.satz = fehlt.length === 1 ? 'Noch eine Punktzahl fehlt' : `Noch ${fehlt.length} Punktzahlen fehlen`;
    a.zusatz = `${fehlt.join(', ')}. ${projektFest ? 'Die MEP darf' : 'Präsentation und MEP dürfen'} offen bleiben.`;
    return a;
  }

  const e: Eingabe = { t1, doku, praes: praes ?? 0, t22, t23, wiso };
  const ohneAb = praesAb(e);
  const karten = MEP_BEREICHE.filter((k) => mepSpanne(e, k));
  const zulaessig = praes === null ? [] : MEP_BEREICHE.filter((k) => mepZulaessig(e, k));
  a.basis = { e, praesOffen: praes === null, ohneAb, karten, zulaessig };
  if (praes === null) ohnePraesentation(a, e, ohneAb, karten);
  else mitPraesentation(a, e, ohneAb, zulaessig);
  if (projektFest && a.ergebnis && !a.mepZaehlt) a.zusatz = OHNE_PRAESENTATION[a.status];
  return a;
}

// "Präsentation 50, keine MEP": worauf Antwort und Rechenweg beruhen
export function eingetragen(a: Antwort, projektFest = false): string {
  const praes = projektFest && a.ergebnis ? `Projekt ${a.ergebnis.w.projekt} (übernommen)` : !a.basis || a.basis.praesOffen ? 'Präsentation offen' : `Präsentation ${a.basis.e.praes}`;
  return `${praes}, ${a.mep ? `MEP ${a.mep.punkte} in ${KURZ[a.mep.bereich]}` : 'keine MEP'}`;
}

// Zusatz, wenn die Präsentation feststeht: kein „nötig wären … Punkte in der Präsentation“
const OHNE_PRAESENTATION: Record<Status, string> = {
  offen: '',
  bestanden: '',
  mep: 'Ohne MEP nicht bestanden. Das Projekt ist übernommen und steht fest.',
  nicht: 'Auch eine MEP mit 100 Punkten hilft nicht. Das Projekt ist übernommen und steht fest.',
};

// Präsentation noch offen: Wie viele Punkte braucht er denn?
function ohnePraesentation(a: Antwort, e: Eingabe, ohneAb: number, karten: MepBereich[]): void {
  if (a.mep && karten.includes(a.mep.bereich)) {
    const { bereich, punkte } = a.mep;
    const ab = praesAbMitMep(e, bereich, punkte);
    if (ab < 0) {
      a.status = 'nicht';
      a.satz = 'Nicht mehr zu bestehen';
      a.zusatz = `Mit MEP ${punkte} in ${KURZ[bereich]} reichen auch 100 Punkte in ${PF} nicht.`;
      return;
    }
    a.satz = `Mit MEP ${punkte} in ${KURZ[bereich]}: bestanden ab ${ab} Punkten in ${PF}`;
    if (ohneAb < 0) a.zusatz = 'Ohne MEP wäre kein Bestehen möglich.';
    else if (ab < ohneAb) a.zusatz = `Ohne MEP wären ${ohneAb} Punkte nötig.`;
    else a.zusatz = `Die MEP senkt die Grenze nicht, auch ohne sie sind ${ohneAb} Punkte nötig.`;
    return;
  }
  if (a.mep) a.hinweis = `Eine MEP in ${KURZ[a.mep.bereich]} zählt hier nicht: Sie kann bei keiner Präsentation den Ausschlag geben.`;
  if (ohneAb >= 0) {
    a.satz = `Bestanden ab ${ohneAb} Punkten in ${PF}`;
    if (ohneAb > 0) a.zusatz = karten.length ? 'Darunter kann eine MEP noch helfen, siehe Heatmap.' : 'Darunter hilft auch eine MEP nicht.';
  } else if (karten.length) {
    const min = Math.min(...karten.map((k) => mepSpanne(e, k)![0]));
    a.satz = 'Nur mit MEP zu bestehen';
    a.zusatz = `Dafür sind mindestens ${min} Punkte in ${PF} nötig. Welche MEP dann reicht, zeigt die Heatmap.`;
  } else {
    a.status = 'nicht';
    a.satz = 'Nicht mehr zu bestehen';
    a.zusatz = `Auch 100 Punkte in ${PF} und eine MEP reichen nicht.`;
  }
}

// Sagt, ab welcher Präsentation es mit und ohne MEP reichen würde
function warumKeineMep(karten: MepBereich[], e: Eingabe, ohneAb: number): string {
  if (karten.length) {
    const ab = Math.min(...karten.map((k) => mepSpanne(e, k)![0]));
    const ohne = ohneAb >= 0 ? `, ohne MEP ab ${ohneAb}` : '';
    return `Bei ${e.praes} Punkten in ${PF} hilft auch eine MEP mit 100 Punkten nicht. Bestehen wäre mit MEP erst ab ${ab} Punkten möglich${ohne}.`;
  }
  return ohneAb >= 0
    ? `Eine MEP kann hier nicht helfen. Nötig wären ${ohneAb} Punkte in ${PF}, es sind ${e.praes}.`
    : `Auch 100 Punkte in ${PF} und eine MEP würden nicht reichen.`;
}

function mitPraesentation(a: Antwort, e: Eingabe, ohneAb: number, zulaessig: MepBereich[]): void {
  a.mepZaehlt = a.mep !== null && zulaessig.includes(a.mep.bereich);
  const r = a.mep && a.mepZaehlt ? rechne(e, a.mep.bereich, a.mep.punkte) : rechne(e);
  a.ergebnis = r;
  if (a.mep && !a.mepZaehlt) {
    const wo = `Die MEP in ${KURZ[a.mep.bereich]} (${a.mep.punkte} Punkte)`;
    a.hinweis = r.bestanden
      ? `${wo} ist nicht eingerechnet, weil schon ohne sie bestanden ist. Das entspricht der Regel in PIHKX.`
      : `${wo} zählt nicht: Sie kann hier nicht den Ausschlag geben.`;
  }
  const mepSatz = (): string => `${KURZ[a.mep!.bereich]}: ${a.mep!.punkte} Punkte, nötig waren ${mepAb(e, a.mep!.bereich)}.`;
  if (r.bestanden) {
    a.status = 'bestanden';
    a.satz = `Bestanden mit ${r.gesamt} Punkten, ${note(r.gesamt)}`;
    a.zusatz = a.mepZaehlt ? `Mit MEP in ${mepSatz()}` : `Bestanden wäre schon ab ${ohneAb} Punkten in ${PF}.`;
  } else if (a.mepZaehlt) {
    a.status = 'nicht';
    a.satz = 'Nicht bestanden';
    a.zusatz = `MEP in ${mepSatz()}`;
  } else if (zulaessig.length) {
    a.status = 'mep';
    a.satz =
      zulaessig.length === 1
        ? `MEP in ${KURZ[zulaessig[0]!]} möglich, nötig ${mepAb(e, zulaessig[0]!)} Punkte`
        : `MEP möglich: ${oder(zulaessig.map((k) => `${KURZ[k]} ab ${mepAb(e, k)}`))}`;
    a.zusatz = ohneAb >= 0 ? `Ohne MEP wären ${ohneAb} Punkte in ${PF} nötig, es sind ${e.praes}.` : 'Ohne MEP ist kein Bestehen möglich.';
  } else {
    a.status = 'nicht';
    a.satz = 'Nicht bestanden';
    a.zusatz = warumKeineMep(a.basis!.karten, e, ohneAb);
  }
}
