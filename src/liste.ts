// Geladene Prüflinge: nur im Arbeitsspeicher, nichts wird gespeichert
import { beantworte, FELDER, leereTexte, type Status, type Texte } from './antwort';
import type { Fachrichtung } from './regeln';
import { liesPruefling, type Prueflingsdatei } from './pruefling';
import { $ } from './seite';

export interface Eintrag {
  datei: string;
  angaben: Prueflingsdatei;
  fach: Fachrichtung;
  texte: Texte; // aktueller Stand der Eingaben
}

export const liste: Eintrag[] = [];

const FARBE: Record<Status, string> = { bestanden: 'var(--ja)', mep: 'var(--mep)', nicht: 'var(--nein)', offen: 'transparent' };
const TEXT: Record<Status, string> = { bestanden: 'bestanden', mep: 'MEP möglich', nicht: 'nicht bestanden', offen: 'offen' };

function alsTexte(p: Prueflingsdatei): Texte {
  const t = leereTexte();
  for (const k of FELDER) t.punkte[k] = String(p.punkte[k] ?? '');
  if (p.mep) t.mep[p.mep.bereich] = String(p.mep.punkte ?? '');
  return t;
}

// Nimmt Dateien auf; liefert Meldungen und den ersten neuen Eintrag (-1: keiner)
export function nimmAuf(dateien: { name: string; inhalt: string }[]): { meldungen: string[]; erster: number } {
  const meldungen: string[] = [];
  let erster = -1;
  for (const { name, inhalt } of dateien) {
    if (liste.some((x) => x.datei === name)) {
      meldungen.push(`${name}: schon geladen, vorhandene Eingaben bleiben.`);
      continue;
    }
    try {
      const angaben = liesPruefling(inhalt);
      liste.push({ datei: name, angaben, fach: angaben.fach, texte: alsTexte(angaben) });
      if (erster < 0) erster = liste.length - 1;
    } catch (fehler) {
      meldungen.push(`${name}: ${fehler instanceof Error ? fehler.message : String(fehler)}.`);
    }
  }
  return { meldungen, erster };
}

export function zeigeListe(aktuell: number): void {
  $('leiste').hidden = !liste.length;
  // Namen kommen aus Dateien und werden nur als Text eingesetzt, nie als HTML
  $('chips').replaceChildren(
    ...liste.map((p, i) => {
      const status = beantworte(p.texte).status;
      const knopf = document.createElement('button');
      const punkt = document.createElement('i');
      knopf.type = 'button';
      knopf.dataset.i = String(i);
      knopf.title = TEXT[status];
      knopf.setAttribute('aria-pressed', String(i === aktuell));
      punkt.className = 'punkt';
      punkt.style.background = FARBE[status];
      knopf.append(punkt, p.angaben.name || p.angaben.nummer || p.datei);
      return knopf;
    }),
  );
  const p = liste[aktuell]?.angaben;
  $('person').textContent = p
    ? [
        p.nummer && `Prüflingsnummer ${p.nummer}`,
        p.datum && p.datum.split('-').reverse().join('.'),
        p.wiederholung && `Wiederholungsprüfung${p.wiederholung.length ? `, übernommen: ${p.wiederholung.join(', ')}` : ''}`,
        p.nullen.length > 0 && `In der Datei 0 Punkte, hier als offen gelesen: ${p.nullen.join(', ')}`,
      ].filter(Boolean).join(' · ')
    : 'Kein Prüfling gewählt.';
}
