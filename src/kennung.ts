// Kopf und Fuß: Name, Fassung, Fingerabdruck und Ergebnis des Selbsttests
import { version } from '../package.json';
import { HERAUSGABE, REFERENZ } from './herausgabe';
import { vergleiche, type Pruefung } from './selbsttest';
import faelle from './selbsttest.txt?raw';
import { $ } from './seite';

declare const __KERN__: string; // SHA-256 von regeln.ts und rechner.ts, siehe vite.config.ts
export const FINGERABDRUCK = __KERN__;

// Meldung über der Seite; leer, wenn alles stimmt
export function warnung(p: Pruefung, geaendert: string): string {
  const n = p.abweichungen.length;
  const abweichung = `in ${n} von ${p.einzel + p.flaechen} Vergleichsfällen anders als ${REFERENZ.name} ${REFERENZ.version}`;
  if (geaendert) return `Geänderte Fassung: ${geaendert}.${n ? ` Sie rechnet ${abweichung}.` : ''}`;
  return n ? `Achtung, diese Fassung rechnet ${abweichung}. Nicht für Prüfungen verwenden.` : '';
}

// Vorbereitete E-Mail; eingetragene Punkte und Namen kommen bewusst nicht hinein
export function meldung(browser: string): string {
  const text = [
    'Was ist aufgefallen? Was wäre richtig oder besser?', '', '',
    'Punkte zum Nachstellen (Teil 1, Dokumentation, Präsentation, T22, T23, WiSo, MEP):', '', '',
    'Bitte keine Namen, Nummern oder Dateien echter Prüflinge mitschicken.', '',
    `Version: ${HERAUSGABE.name} ${version}`,
    `Browser: ${browser}`,
  ].join('\r\n');
  return `mailto:${HERAUSGABE.kontakt}?subject=${encodeURIComponent(`${HERAUSGABE.name} ${version}: Fehler oder Vorschlag`)}&body=${encodeURIComponent(text)}`;
}

const setzeVerweis = (id: string, text: string, ziel: string): void => {
  const a = $<HTMLAnchorElement>(id);
  a.textContent = text;
  a.href = ziel;
};

export function zeigeKennung(): void {
  const p = vergleiche(faelle);
  const konform = !p.abweichungen.length;
  document.title = `${HERAUSGABE.name}, ${HERAUSGABE.untertitel}`;
  $('name').textContent = HERAUSGABE.name;
  $('untertitel').textContent = HERAUSGABE.untertitel;

  const text = warnung(p, HERAUSGABE.geaendert);
  $('warnung').hidden = !text;
  $('warnung').textContent = text;
  $('warnung').classList.toggle('schwer', !konform && !HERAUSGABE.geaendert);

  $('konform').hidden = !konform;
  $('konform').textContent = `${REFERENZ.name}-konform`;
  $('selbsttest').textContent = konform
    ? `Beim Start geprüft: ${p.einzel} Einzelfälle und ${p.flaechen} Heatmaps stimmen mit ${REFERENZ.name} ${REFERENZ.version} überein.`
    : `Beim Start geprüft: ${p.abweichungen.length} von ${p.einzel + p.flaechen} Vergleichsfällen weichen von ${REFERENZ.name} ${REFERENZ.version} ab.`;
  setzeVerweis('pihkx', REFERENZ.name, REFERENZ.quelltext);
  setzeVerweis('quelltext', 'Quelltext', HERAUSGABE.quelltext);
  $('fassung').textContent = `${HERAUSGABE.name} ${version}${HERAUSGABE.geaendert ? ' (geändert)' : ''}, herausgegeben von ${HERAUSGABE.herausgeber}`;
  for (const id of ['impressum', 'verantwortlich']) {
    setzeVerweis(`${id}-mail`, HERAUSGABE.kontakt, `mailto:${HERAUSGABE.kontakt}`);
    $(`${id}-name`).textContent = HERAUSGABE.herausgeber;
  }
  setzeVerweis('melden-mail', 'Per E-Mail', meldung(navigator.userAgent));
  // Das Formular gibt es nur bei GitHub, eine andere Fassung kann woanders liegen
  $('melden-github').hidden = !HERAUSGABE.quelltext.startsWith('https://github.com/');
  setzeVerweis('melden-formular', 'Über GitHub', `${HERAUSGABE.quelltext}/issues/new/choose`);
  $('fingerabdruck').textContent = FINGERABDRUCK.slice(0, 12);
  $('fingerabdruck').title = FINGERABDRUCK;
}
