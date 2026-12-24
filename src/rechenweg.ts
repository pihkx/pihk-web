// Tabelle "Rechenweg der Niederschrift"
import { REGELN } from './regeln';
import { note, TEIL2, type Eingabe, type Ergebnis, type MepBereich } from './rechner';
import { $, komma } from './seite';

const NAME = { t1: 'Teil 1', projekt: 'Projekt', t22: 'T22', t23: 'T23', wiso: 'WiSo' } as const;

export function zeigeRechenweg(e: Eingabe, r: Ergebnis, mep: { bereich: MepBereich; punkte: number } | null): void {
  const { gewicht: G, projekt: P, mep: M } = REGELN;
  const zeile = (spalten: (string | number)[], fett = false): string => {
    const [name, wie, ...zahlen] = spalten;
    return `<tr${fett ? ' class="fett"' : ''}><td>${name}</td><td>${wie}</td>${zahlen.map((z) => `<td class="z">${z}</td>`).join('')}</tr>`;
  };
  const berechnung = (k: keyof typeof NAME): string => {
    if (k === 'projekt') {
      const teiler = P.doku + P.praes;
      return `(${e.doku} × ${P.doku} + ${e.praes} × ${P.praes}) : ${teiler} = ${komma((e.doku * P.doku + e.praes * P.praes) / teiler)}`;
    }
    if (mep && k === mep.bereich) {
      const teiler = M.schriftlich + M.muendlich;
      return `(${e[mep.bereich]} × ${M.schriftlich} + ${mep.punkte} × ${M.muendlich}) : ${teiler} = ${komma((e[mep.bereich] * M.schriftlich + mep.punkte * M.muendlich) / teiler)}`;
    }
    return '';
  };
  const bereiche = (['t1', ...TEIL2] as const).map((k) => zeile([NAME[k], berechnung(k), r.w[k], `× ${G[k]}`, r.w[k] * G[k]]));
  $('rechnung').innerHTML =
    '<thead><tr><th>Bereich</th><th>Berechnung</th><th class="z">Punkte</th><th class="z">Gewicht</th><th class="z">Ergebnis</th></tr></thead><tbody>' +
    bereiche.join('') +
    zeile(['Teil 2', `${r.summe2} : ${r.teiler2} = ${komma(r.summe2 / r.teiler2)}`, r.teil2, '', note(r.teil2)], true) +
    zeile(['Gesamt', `(${r.w.t1 * G.t1} + ${r.summe2}) : ${r.teiler} = ${komma(r.summe / r.teiler)}`, r.gesamt, '', note(r.gesamt)], true) +
    '</tbody>';
}
