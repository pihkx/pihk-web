// Regeln der Abschlussprüfung. Wer Gewichte, Grenzen oder Bezeichnungen anpassen
// will, ändert nur diese Datei und danach die Tests (siehe docs/anpassen.md).
//
// Quelle: FIAusbV 2020. Rundung und Rechenweg wie in der IHK-Niederschrift
// Hannover und in PIHKX (src/core/regelwerk.*, noten.*).

export const REGELN = {
  // Gewicht am Gesamtergebnis in Prozent
  gewicht: { t1: 20, projekt: 50, t22: 10, t23: 10, wiso: 10 },
  // Anteile innerhalb der Projektarbeit
  projekt: { doku: 50, praes: 50 },
  // Ergänzungsprüfung: bisheriges Ergebnis zählt doppelt
  mep: { schriftlich: 2, muendlich: 1 },
  // Notenschlüssel: ab Punktzahl, beste Note zuerst
  noten: [
    [92, 'sehr gut'],
    [81, 'gut'],
    [67, 'befriedigend'],
    [50, 'ausreichend'],
    [30, 'mangelhaft'],
    [0, 'ungenügend'],
  ],
  // Bestehen
  ausreichend: 50, // ab dieser Punktzahl "mindestens ausreichend"
  ungenuegendUnter: 30, // darunter "ungenügend"
  mindestensAusreichend: 3, // so viele Bereiche von Teil 2 müssen ausreichend sein
} as const;

// Fachrichtungen: Name, Bezeichnung von T22, Bezeichnung von T23
export const FACHRICHTUNGEN = {
  FISI: ['Systemintegration', 'Konzeption und Administration von IT-Systemen', 'Analyse und Entwicklung von Netzwerken'],
  FIAE: ['Anwendungsentwicklung', 'Planen eines Softwareproduktes', 'Entwicklung und Umsetzung von Algorithmen'],
  FIDP: ['Daten- und Prozessanalyse', 'Durchführen einer Prozessanalyse', 'Sicherstellen der Datenqualität'],
  FIDV: ['Digitale Vernetzung', 'Diagnose und Störungsbeseitigung in vernetzten Systemen', 'Betrieb und Erweiterung von vernetzten Systemen'],
} as const;

export type Fachrichtung = keyof typeof FACHRICHTUNGEN;
export type Note = (typeof REGELN.noten)[number][1];
