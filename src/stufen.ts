// Ansicht "Nur Präsentation": Regler und Stufentabelle, immer ohne MEP gerechnet
import { REGELN } from './regeln';
import { MEP_BEREICHE, mepZulaessig, note, rechne, type Ergebnis } from './rechner';
import type { Antwort } from './antwort';
import { $, ablesen, achse, spanne, statt } from './seite';

type Art = 'ja' | 'mepz' | 'nein'; // zugleich CSS-Klasse
const TEXT: Record<Art, string> = { ja: 'bestanden', mepz: 'MEP möglich', nein: 'nicht bestanden' };
const FARBE: Record<Art, string> = { ja: 'var(--ja)', mepz: 'var(--mep)', nein: 'var(--nein)' };

interface Stufe {
  praes: number;
  exakt: number;
  r: Ergebnis;
  art: Art;
}

let stufen: Stufe[] = [];
let sim: number | null = null; // null: nichts simuliert
let echt: number | null = null; // eingetragene Präsentation
let start = 50; // Reglerstellung, solange nichts simuliert ist

export const vergissRegler = (): void => {
  sim = null;
};

export function zeigeStufen(a: Antwort): void {
  const { e, praesOffen, ohneAb } = a.basis!;
  echt = praesOffen ? null : e.praes;
  start = echt ?? (ohneAb >= 0 ? ohneAb : 50);
  const P = REGELN.projekt;
  stufen = Array.from({ length: 101 }, (_, i) => {
    const x = { ...e, praes: i };
    const r = rechne(x);
    const art: Art = r.bestanden ? 'ja' : MEP_BEREICHE.some((k) => mepZulaessig(x, k)) ? 'mepz' : 'nein';
    return { praes: i, exakt: (e.doku * P.doku + i * P.praes) / (P.doku + P.praes), r, art };
  });

  const zonen: { art: Art; von: number; bis: number }[] = [];
  for (const s of stufen) {
    const letzte = zonen[zonen.length - 1];
    if (letzte?.art === s.art) letzte.bis = s.praes;
    else zonen.push({ art: s.art, von: s.praes, bis: s.praes });
  }
  // Der Griff ist 20 px breit, seine Mitte läuft deshalb von 10 px bis 100 % - 10 px
  const ort = (v: number): string => (v <= 0 ? '0px' : v >= 100 ? '100%' : `calc(10px + (100% - 20px)*${v / 100})`);
  $('zonen').innerHTML = zonen
    .map((z) => `<i class="${z.art}" style="left:${ort(z.von - 0.5)};right:calc(100% - ${ort(z.bis === 100 ? 100 : z.bis + 0.5)})"></i>`)
    .join('');
  $('festskala').hidden = echt === null;
  if (echt !== null) $('festskala').style.left = `calc(10px + (100% - 20px)*${echt / 100})`;
  $('echtskala').textContent = `eingetragen: Präsentation ${echt ?? 'noch offen'}`;
  $('bereiche').innerHTML = zonen.map((z) => `<span style="--f:${FARBE[z.art]}">${spanne(z.von, z.bis)}: ${TEXT[z.art]}</span>`).join('');

  const noten = (s: Stufe): string[] => [s.r.w.projekt, s.r.teil2, s.r.gesamt].map(note);
  const zeilen = stufen.filter((s, i) => i === 0 || s.art !== stufen[i - 1]!.art || noten(s).join() !== noten(stufen[i - 1]!).join());
  $('stufen').innerHTML =
    '<thead><tr><th class="z">ab</th><th>Projekt</th><th>Teil 2</th><th>Gesamt</th><th>Ergebnis</th></tr></thead><tbody>' +
    zeilen
      .map((s) => `<tr data-ab="${s.praes}"><td class="z">${s.praes}</td>${noten(s).map((n) => `<td>${n}</td>`).join('')}<td><i class="punkt ${s.art}"></i>${TEXT[s.art]}</td></tr>`)
      .join('') +
    '</tbody>';
  zeigePunkt();
}

function zeigePunkt(): void {
  const aktiv = sim !== null && sim !== echt;
  const s = stufen[aktiv ? sim! : start]!;
  const { r } = s;
  $('v-praes').classList.toggle('ruhe', !aktiv);
  $('regler').value = String(s.praes);
  $('regler').setAttribute('aria-valuetext', `${s.praes} Punkte, ${TEXT[s.art]}`);
  $('simkopf').textContent = aktiv ? `Simuliert: ${TEXT[s.art]}` : 'Noch nichts simuliert';
  $('simhinweis').innerHTML = aktiv ? statt('Präsentation', s.praes, echt) : 'Zum Ausprobieren den Regler verschieben oder eine Zeile anklicken.';
  for (const id of ['lesen', 'simzurueck', 'nimm']) $(id).hidden = !aktiv;
  $('lesen').innerHTML = ablesen([
    ['Projekt', s.exakt, r.w.projekt, note(r.w.projekt)],
    ['Teil 2', r.summe2 / r.teiler2, r.teil2, note(r.teil2)],
    ['Gesamt', r.summe / r.teiler, r.gesamt, note(r.gesamt)],
  ]);
  $('nimm').textContent = `Präsentation ${s.praes} als echte Punkte eintragen`;
  let hier: HTMLElement | null = null;
  for (const t of $<HTMLTableElement>('stufen').querySelectorAll<HTMLElement>('tr[data-ab]')) {
    t.classList.remove('hier');
    if ((aktiv || echt !== null) && Number(t.dataset.ab) <= s.praes) hier = t;
  }
  hier?.classList.add('hier');
}

export function richteStufenEin(eintragen: (praes: number) => void): void {
  $('achse').innerHTML = achse((v) => `left:${v}%`);
  $('regler').addEventListener('input', () => {
    sim = Number($('regler').value);
    zeigePunkt();
  });
  $('stufen').addEventListener('click', (ev) => {
    const zeile = (ev.target as Element).closest<HTMLElement>('tr[data-ab]');
    if (!zeile) return;
    sim = Number(zeile.dataset.ab);
    zeigePunkt();
  });
  $('nimm').addEventListener('click', () => {
    if (sim !== null) eintragen(sim);
  });
  $('simzurueck').addEventListener('click', () => {
    vergissRegler();
    zeigePunkt();
  });
}
