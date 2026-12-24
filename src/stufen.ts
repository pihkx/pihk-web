// Ansicht "Nur Präsentation": Regler und Stufentabelle, immer ohne MEP gerechnet
import { REGELN } from './regeln';
import { MEP_BEREICHE, mepZulaessig, note, rechne, type Ergebnis } from './rechner';
import { eingetragen, type Antwort } from './antwort';
import { $, ablesen, achse, kennzeichne, spanne } from './seite';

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
let praes: number | null = null;
let antwort: Antwort | null = null;

export const vergissRegler = (): void => {
  praes = null;
};

export function zeigeStufen(a: Antwort): void {
  antwort = a;
  const { e, praesOffen, ohneAb } = a.basis!;
  praes ??= praesOffen ? (ohneAb >= 0 ? ohneAb : 50) : e.praes;
  const P = REGELN.projekt;
  stufen = Array.from({ length: 101 }, (_, i) => {
    const x = { ...e, praes: i };
    const r = rechne(x);
    const art: Art = r.bestanden ? 'ja' : MEP_BEREICHE.some((k) => mepZulaessig(x, k)) ? 'mepz' : 'nein';
    return { praes: i, exakt: (e.doku * P.doku + i * P.praes) / (P.doku + P.praes), r, art };
  });

  const zonen: { art: Art; von: number; bis: number }[] = [];
  for (const s of stufen) {
    const letzte = zonen.at(-1);
    if (letzte?.art === s.art) letzte.bis = s.praes;
    else zonen.push({ art: s.art, von: s.praes, bis: s.praes });
  }
  // Der Griff ist 20 px breit, seine Mitte läuft deshalb von 10 px bis 100 % - 10 px
  const ort = (v: number): string => (v <= 0 ? '0px' : v >= 100 ? '100%' : `calc(10px + (100% - 20px)*${v / 100})`);
  $('zonen').innerHTML = zonen
    .map((z) => `<i class="${z.art}" style="left:${ort(z.von - 0.5)};right:calc(100% - ${ort(z.bis === 100 ? 100 : z.bis + 0.5)})"></i>`)
    .join('');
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
  const s = stufen[praes ?? 0]!;
  const { r } = s;
  $('regler').value = String(s.praes);
  $('regler').setAttribute('aria-valuetext', `${s.praes} Punkte, ${TEXT[s.art]}`);
  $('simkopf').textContent = `Bei ${s.praes} Punkten: ${TEXT[s.art]}`;
  const b = antwort!.basis!;
  kennzeichne('simhinweis', 'nimm', b.praesOffen || s.praes !== b.e.praes || antwort!.mepZaehlt, eingetragen(antwort!));
  $('lesen').innerHTML = ablesen([
    ['Projekt', s.exakt, r.w.projekt, note(r.w.projekt)],
    ['Teil 2', r.summe2 / r.teiler2, r.teil2, note(r.teil2)],
    ['Gesamt', r.summe / r.teiler, r.gesamt, note(r.gesamt)],
  ]);
  $('nimm').textContent = `Präsentation ${s.praes} eintragen`;
  let hier: HTMLElement | null = null;
  for (const t of $<HTMLTableElement>('stufen').querySelectorAll<HTMLElement>('tr[data-ab]')) {
    t.classList.remove('hier');
    if (Number(t.dataset.ab) <= s.praes) hier = t;
  }
  hier?.classList.add('hier');
}

export function richteStufenEin(eintragen: (praes: number) => void): void {
  $('achse').innerHTML = achse((v) => `left:${v}%`);
  $('regler').addEventListener('input', () => {
    praes = Number($('regler').value);
    zeigePunkt();
  });
  $('stufen').addEventListener('click', (ev) => {
    const zeile = (ev.target as Element).closest<HTMLElement>('tr[data-ab]');
    if (!zeile) return;
    praes = Number(zeile.dataset.ab);
    zeigePunkt();
  });
  $('nimm').addEventListener('click', () => {
    if (praes !== null) eintragen(praes);
  });
}
