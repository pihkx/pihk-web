// Zwei Ampeln zur Simulation: Reicht es ohne MEP, reicht es mit MEP?
// Eine allein wäre an der Grenze auf beiden Seiten grün, weil die MEP darunter zählt und darüber nicht mehr.
import { REGELN } from './regeln';
import { rechne, TEIL2, zone, type Eingabe, type Ergebnis, type Flaeche, type MepBereich } from './rechner';

export interface Licht {
  art: 'ja' | 'mit' | 'knapp' | 'nein' | 'aus'; // zugleich CSS-Klasse
  text: string;
  detail: string;
}

// Gesamtpunkte, und woran es scheitert, falls es nicht an ihnen liegt
function punkte(r: Ergebnis): string {
  const [gesamt, teil2, bereiche, keinUngenuegend] = r.regeln;
  const grund =
    r.bestanden || !gesamt ? ''
    : !teil2 ? `, Teil 2 nur ${r.teil2}`
    : !keinUngenuegend ? ', ein Bereich ungenügend'
    : !bereiche ? `, nur ${TEIL2.filter((k) => r.w[k] >= REGELN.ausreichend).length} Bereiche ausreichend`
    : '';
  return `Gesamt ${r.gesamt}${grund}`;
}

export function ampel(e: Eingabe, bereich: MepBereich, f: Flaeche, praes: number, mep: number): { ohne: Licht; mit: Licht } {
  const x = { ...e, praes };
  const r = rechne(x);
  const ohne: Licht = { art: r.bestanden ? 'ja' : 'nein', text: r.bestanden ? 'bestanden' : 'nicht bestanden', detail: punkte(r) };
  const mit: Record<ReturnType<typeof zone>, () => Licht> = {
    ohneMep: () => ({ art: 'aus', text: 'nicht nötig', detail: 'zählt hier nicht' }),
    mitMep: () => ({ art: 'mit', text: 'bestanden', detail: punkte(rechne(x, bereich, mep)) }),
    mepReichtNicht: () => ({ art: 'knapp', text: 'reicht nicht', detail: `erst ab ${f.mepAb[praes]}` }),
    nie: () => ({ art: 'nein', text: 'hilft nicht', detail: 'auch nicht mit 100' }),
  };
  return { ohne, mit: mit[zone(f, praes, mep)]() };
}
