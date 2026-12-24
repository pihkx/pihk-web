// Tabelle "Rechenweg", als Vorlage zum Übertragen in die gedruckte Niederschrift:
//   schwarz      steht schon gedruckt da
//   rot          wird von Hand eingetragen (Dokumentation, Präsentation und alles, was davon abhängt)
//   gestrichen   gilt mit MEP nicht mehr, der neue Wert steht rot daneben
import { REGELN } from './regeln';
import { note, rechne, TEIL2, type Eingabe, type Ergebnis, type MepBereich } from './rechner';
import { $, komma } from './seite';

const NAME = { t1: 'Teil 1', projekt: 'Projekt', t22: 'T22', t23: 'T23', wiso: 'WiSo' } as const;

const rot = (x: string | number): string => `<span class="hand">${x}</span>`;
// alter Wert gestrichen, neuer rot; unverändert bleibt er einfach stehen
const ersetzt = (alt: string | number, neu: string | number, trenner = ' '): string => (alt === neu ? rot(neu) : `<s>${alt}</s>${trenner}${rot(neu)}`);

export function rechenwegTabelle(e: Eingabe, r: Ergebnis, mep: { bereich: MepBereich; punkte: number } | null): string {
  const { gewicht: G, projekt: P, mep: M } = REGELN;
  const alt = rechne(e); // ohne MEP
  const zeile = ([name, wie, ...zahlen]: (string | number)[], fett = false): string =>
    `<tr${fett ? ' class="fett"' : ''}><td>${name}</td><td>${wie}</td>${zahlen.map((z) => `<td class="z">${z}</td>`).join('')}</tr>`;

  const bereiche = (['t1', ...TEIL2] as const).map((k) => {
    const punkte = r.w[k];
    if (k === 'projekt') {
      const teiler = P.doku + P.praes;
      const exakt = komma((e.doku * P.doku + e.praes * P.praes) / teiler);
      return zeile([NAME[k], `(${rot(e.doku)} × ${P.doku} + ${rot(e.praes)} × ${P.praes}) : ${teiler} = ${rot(exakt)}`, rot(punkte), `× ${G[k]}`, rot(punkte * G[k])]);
    }
    if (mep && k === mep.bereich) {
      const teiler = M.schriftlich + M.muendlich;
      const exakt = komma((e[k] * M.schriftlich + mep.punkte * M.muendlich) / teiler);
      const wie = `MEP: (${e[k]} × ${M.schriftlich} + ${rot(mep.punkte)} × ${M.muendlich}) : ${teiler} = ${rot(exakt)}`;
      return zeile([NAME[k], wie, ersetzt(e[k], punkte), `× ${G[k]}`, ersetzt(e[k] * G[k], punkte * G[k])]);
    }
    return zeile([NAME[k], '', punkte, `× ${G[k]}`, punkte * G[k]]);
  });

  const rechnung2 = (x: Ergebnis): string => `${x.summe2} : ${x.teiler2} = ${komma(x.summe2 / x.teiler2)}`;
  const rechnungGesamt = (x: Ergebnis): string => `(${x.w.t1 * G.t1} + ${x.summe2}) : ${x.teiler} = ${komma(x.summe / x.teiler)}`;
  return (
    '<thead><tr><th>Bereich</th><th>Berechnung</th><th class="z">Punkte</th><th class="z">Gewicht</th><th class="z">Ergebnis</th></tr></thead><tbody>' +
    bereiche.join('') +
    zeile(['Teil 2', ersetzt(rechnung2(alt), rechnung2(r), '<br>'), ersetzt(alt.teil2, r.teil2), '', ersetzt(note(alt.teil2), note(r.teil2))], true) +
    zeile(['Gesamt', ersetzt(rechnungGesamt(alt), rechnungGesamt(r), '<br>'), ersetzt(alt.gesamt, r.gesamt), '', ersetzt(note(alt.gesamt), note(r.gesamt))], true) +
    '</tbody>'
  );
}

export function zeigeRechenweg(e: Eingabe, r: Ergebnis, mep: { bereich: MepBereich; punkte: number } | null): void {
  $('rechnung').innerHTML = rechenwegTabelle(e, r, mep);
  $('weglegende').innerHTML = `${rot('Rot')}: von Hand in die Niederschrift eintragen.${mep ? ' <s>Gestrichen</s>: gilt mit der MEP nicht mehr.' : ''} Schwarz: steht schon gedruckt da.`;
}
