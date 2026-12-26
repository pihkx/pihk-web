// Liste der Prüflinge: nur im Arbeitsspeicher, gesichert wird als Datei
import { beantworte, FELDER, FELDNAME, leereTexte, liesZahl, type Status, type Texte } from './antwort';
import { version } from '../package.json';
import type { Fachrichtung } from './regeln';
import { dateiname, liesPruefling, schreibePruefling, type Prueflingsdatei, type Speicherbar, type Uebernommen } from './pruefling';
import { schreibe, type Datei } from './dateien';
import { MEP_BEREICHE } from './rechner';
import { $ } from './seite';

export interface Eintrag {
  datei: string; // Dateiname, leer bei neu angelegten Prüflingen
  name: string;
  nummer: string;
  datum: string; // JJJJ-MM-TT oder leer
  fach: Fachrichtung;
  texte: Texte; // aktueller Stand der Eingaben
  wiederholung: Uebernommen[] | null;
  angaben: Pick<Prueflingsdatei, 'mep' | 'nullen' | 'roh'>; // aus der Datei
  gesichert: string; // Stand beim Laden oder letzten Speichern
  zugriff?: FileSystemFileHandle; // nur Chrome und Edge: Datei zum Überschreiben
}

export const liste: Eintrag[] = [];

const FARBE: Record<Status, string> = { bestanden: 'var(--ja)', mep: 'var(--mep)', nicht: 'var(--nein)', offen: 'transparent' };
const TEXT: Record<Status, string> = { bestanden: 'bestanden', mep: 'MEP möglich', nicht: 'nicht bestanden', offen: 'offen' };

const stand = (p: Eintrag): string => JSON.stringify([p.name, p.nummer, p.datum, p.fach, p.texte, p.wiederholung]);
export const istGeaendert = (p: Eintrag): boolean => stand(p) !== p.gesichert;
// Projekt aus einer früheren Prüfung übernommen: Dokumentation und Präsentation stehen fest
export const projektFest = (w: Uebernommen[] | null): boolean => w?.includes('projekt') ?? false;
export const ungesichert = (): boolean => liste.some(istGeaendert);

function heute(): string {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
}

function alsTexte(p: Prueflingsdatei): Texte {
  const t = leereTexte();
  for (const k of FELDER) t.punkte[k] = String(p.punkte[k] ?? '');
  if (p.mep) t.mep[p.mep.bereich] = String(p.mep.punkte ?? '');
  return t;
}

// Neuer Prüfling; Rückgabe: Index in der Liste
export function legeAn(fach: Fachrichtung, texte: Texte, wiederholung: Uebernommen[] | null): number {
  const datum = liste[liste.length - 1]?.datum || heute(); // meist derselbe Prüfungstag
  liste.push({ datei: '', name: '', nummer: '', datum, fach, texte, wiederholung, angaben: { mep: null, nullen: [], roh: {} }, gesichert: '' });
  return liste.length - 1;
}

export function entferne(i: number): void {
  liste.splice(i, 1);
}

// Nimmt Dateien auf; liefert Meldungen und den ersten neuen Eintrag (-1: keiner)
export function nimmAuf(dateien: Datei[]): { meldungen: string[]; erster: number } {
  const meldungen: string[] = [];
  let erster = -1;
  for (const { name: datei, inhalt, zugriff } of dateien) {
    if (liste.some((x) => x.datei === datei)) {
      meldungen.push(`${datei}: schon in der Liste, vorhandene Eingaben bleiben.`);
      continue;
    }
    try {
      const p = liesPruefling(inhalt);
      const eintrag: Eintrag = { datei, name: p.name, nummer: p.nummer, datum: p.datum, fach: p.fach, texte: alsTexte(p), wiederholung: p.wiederholung, angaben: { mep: p.mep, nullen: p.nullen, roh: p.roh }, gesichert: '', zugriff };
      eintrag.gesichert = stand(eintrag);
      liste.push(eintrag);
      if (erster < 0) erster = liste.length - 1;
    } catch (fehler) {
      meldungen.push(`${datei}: ${fehler instanceof Error ? fehler.message : String(fehler)}.`);
    }
  }
  return { meldungen, erster };
}

// Was in die Datei kommt; wirft bei unlesbaren Eingaben
export function speicherbar(p: Eintrag): Speicherbar {
  const lies = (text: string, name: string): number | null => {
    const v = liesZahl(text);
    if (v === 'falsch') throw new Error(`Nicht gespeichert. ${name}: nur ganze Punkte von 0 bis 100.`);
    return v;
  };
  const punkte = Object.fromEntries(FELDER.map((k) => [k, lies(p.texte.punkte[k], FELDNAME[k])])) as Prueflingsdatei['punkte'];
  const bereich = MEP_BEREICHE.find((k) => p.texte.mep[k].trim());
  // Eine in PIHKX geplante MEP ohne Punkte bleibt geplant
  const geplant = p.angaben.mep?.punkte === null ? p.angaben.mep : null;
  const mep = bereich ? { bereich, punkte: lies(p.texte.mep[bereich], 'MEP') } : geplant;
  return { fach: p.fach, punkte, mep, wiederholung: p.wiederholung, name: p.name.trim(), nummer: p.nummer.trim(), datum: p.datum, roh: p.angaben.roh };
}

// Speichert den Prüfling; Rückgabe: Meldung
export async function speichere(p: Eintrag): Promise<string> {
  if (!p.name.trim() && !p.nummer.trim()) return 'Nicht gespeichert. Bitte Name oder Prüflingsnummer eintragen.';
  const name = p.datei || dateiname({ name: p.name, nummer: p.nummer, datum: p.datum });
  try {
    const inhalt = schreibePruefling(speicherbar(p), version);
    const gespeichert = stand(p); // was währenddessen getippt wird, gilt weiter als ungespeichert
    const e = await schreibe(name, inhalt, p.zugriff);
    if (e.art === 'abgebrochen') return 'Nicht gespeichert.';
    p.gesichert = gespeichert;
    p.datei = name;
    if (e.art === 'download') return `${name} an den Browser übergeben, normalerweise im Ordner „Downloads“.`;
    p.zugriff = e.zugriff;
    p.datei = e.zugriff.name;
    return `${p.datei} gespeichert. Weiteres Speichern überschreibt diese Datei.`;
  } catch (fehler) {
    const text = fehler instanceof Error ? fehler.message : String(fehler);
    return text.startsWith('Nicht gespeichert') ? text : `Nicht gespeichert: ${text}`;
  }
}

export function zeigeListe(aktuell: number): void {
  $('leer').hidden = liste.length > 0;
  // Namen kommen aus Dateien und werden nur als Text eingesetzt, nie als HTML
  $('chips').replaceChildren(
    ...liste.map((p, i) => {
      const status = beantworte(p.texte, projektFest(p.wiederholung)).status;
      const knopf = document.createElement('button');
      const punkt = document.createElement('i');
      knopf.type = 'button';
      knopf.dataset.i = String(i);
      knopf.title = TEXT[status] + (istGeaendert(p) ? ', nicht gespeichert' : '');
      knopf.setAttribute('aria-pressed', String(i === aktuell));
      punkt.className = 'punkt';
      punkt.style.background = FARBE[status];
      knopf.append(punkt, (p.name || p.nummer || p.datei || 'Ohne Namen') + (istGeaendert(p) ? ' *' : ''));
      return knopf;
    }),
  );
  const p = liste[aktuell];
  $('person').hidden = !p;
  for (const [id, wert] of [['p-name', p?.name], ['p-nummer', p?.nummer], ['p-datum', p?.datum]] as const)
    if ($(id).value !== (wert ?? '')) $(id).value = wert ?? '';
  const a = p?.angaben;
  $('angaben').textContent = [
    a && a.nullen.length > 0 && `In der Datei 0 Punkte, hier als offen gelesen: ${a.nullen.join(', ')}`,
    ungesichert() && '* noch nicht als Datei gespeichert',
  ].filter(Boolean).join(' · ');
}
