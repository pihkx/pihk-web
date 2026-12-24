// Heatmap Präsentation × MEP mit Fadenkreuz, Reglern und Tabelle
import type { Note } from './regeln';
import { REGELN } from './regeln';
import { flaeche, mepSpanne, note, praesAbMitMep, rechne, zone, type Eingabe, type Flaeche, type MepBereich, type Zone } from './rechner';
import { eingetragen, KURZ, type Antwort } from './antwort';
import { $, ablesen, achse, kennzeichne, spanne } from './seite';

const ZONEN: Record<Zone, [farbe: string, text: string]> = {
  ohneMep: ['#5cc3a0', 'bestanden ohne MEP'],
  mitMep: ['#b9db80', 'bestanden mit MEP'],
  mepReichtNicht: ['#f9bd63', 'MEP-Punkte reichen nicht'],
  nie: ['#f0908f', 'auch mit MEP 100 nicht bestanden'],
};
const NOTENFARBE: Record<Note, string> = {
  'sehr gut': '#5cc3a0', gut: '#8edabf', befriedigend: '#c3df9f', ausreichend: '#f7d08c', mangelhaft: '#e88f70', ungenügend: '#e06d6c',
};

let stand: { a: Antwort; e: Eingabe; bereich: MepBereich; f: Flaeche } | null = null;
let praes: number | null = null;
let mep: number | null = null;

export const vergissKreuz = (): void => {
  praes = mep = null;
};

const mepGilt = (z: Zone): boolean => z === 'mitMep' || z === 'mepReichtNicht';

export function zeigeKarte(a: Antwort, bereich: MepBereich): void {
  const { e, praesOffen, karten } = a.basis!;
  const f = flaeche(e, bereich);
  stand = { a, e, bereich, f };
  const abgelegt = a.mep?.bereich === bereich ? a.mep.punkte : null;
  if (praes === null) {
    praes = praesOffen ? (abgelegt === null ? -1 : praesAbMitMep(e, bereich, abgelegt)) : e.praes;
    if (praes < 0) praes = mepSpanne(e, bereich)![0];
  }
  mep ??= abgelegt ?? (f.mepAb[praes]! >= 0 ? f.mepAb[praes]! : 50);

  maleBild(e, bereich, f);
  $('ytitel').textContent = `Punkte MEP in ${KURZ[bereich]}`;
  $('lm').textContent = `MEP ${KURZ[bereich]}`;
  zeigeTabelle(e, karten, f.ohneAb);
  zeigeKreuz();
}

function maleBild(e: Eingabe, bereich: MepBereich, f: Flaeche): void {
  const nachNote = $('notenfarbe').checked;
  const vorhanden = new Set<Zone>();
  const c = $<HTMLCanvasElement>('bild').getContext('2d')!;
  const bild = c.createImageData(101, 101);
  for (let p = 0; p <= 100; p++) {
    const x = { ...e, praes: p };
    const ohne = rechne(x);
    for (let m = 0; m <= 100; m++) {
      const z = zone(f, p, m);
      vorhanden.add(z);
      const farbe = nachNote ? NOTENFARBE[note((mepGilt(z) ? rechne(x, bereich, m) : ohne).gesamt)] : ZONEN[z][0];
      const rgb = [1, 3, 5].map((i) => parseInt(farbe.slice(i, i + 2), 16));
      bild.data.set([...rgb, 255], ((100 - m) * 101 + p) * 4);
    }
  }
  c.putImageData(bild, 0, 0);

  // Grenzlinien: Treppe der nötigen MEP und senkrecht "ohne MEP bestanden ab"
  let linie = '';
  let offen = false;
  f.mepAb.forEach((n, p) => {
    if (n >= 0) linie += `${offen ? 'L' : 'M'}${p} ${101 - n}L${p + 1} ${101 - n}`;
    offen = n >= 0;
  });
  if (f.ohneAb >= 0) linie += `M${f.ohneAb} 0V101`;
  $<SVGPathElement>('grenze').setAttribute('d', linie);

  const legende = nachNote
    ? Object.entries(NOTENFARBE).map(([n, farbe]) => [farbe, n])
    : (Object.keys(ZONEN) as Zone[]).filter((z) => vorhanden.has(z)).map((z) => ZONEN[z]);
  $('legende').innerHTML = legende.map(([farbe, text]) => `<span style="--f:${farbe}">${text}</span>`).join('');
}

// Tabelle: je Präsentation die nötige MEP, alle infrage kommenden Bereiche nebeneinander
function zeigeTabelle(e: Eingabe, karten: MepBereich[], ohneAb: number): void {
  const flaechen = karten.map((k) => flaeche(e, k));
  const reihen: { von: number; bis: number; ohne: boolean; mep: number[] }[] = [];
  for (let p = 0; p <= 100; p++) {
    const ohne = ohneAb >= 0 && p >= ohneAb;
    const werte = flaechen.map((f) => f.mepAb[p]!);
    const letzte = reihen.at(-1);
    if (letzte && letzte.ohne === ohne && letzte.mep.join() === werte.join()) letzte.bis = p;
    else reihen.push({ von: p, bis: p, ohne, mep: werte });
  }
  const feld = (ohne: boolean, n: number): string => {
    const [z, text]: [Zone, string] = ohne ? ['ohneMep', 'nicht nötig'] : n < 0 ? ['nie', 'hilft nicht'] : ['mitMep', `ab ${n}`];
    return `<td><i class="punkt" style="background:${ZONEN[z][0]}"></i>${text}</td>`;
  };
  $('paare').innerHTML =
    `<thead><tr><th>Präsentation</th>${karten.map((k) => `<th>nötige MEP ${KURZ[k]}</th>`).join('')}</tr></thead><tbody>` +
    reihen
      .map((r) => `<tr data-ab="${r.von}" data-bis="${r.bis}"><td>${spanne(r.von, r.bis)}</td>${r.mep.map((n) => feld(r.ohne, n)).join('')}</tr>`)
      .join('') +
    '</tbody>';
}

function zeigeKreuz(): void {
  if (!stand || praes === null || mep === null) return;
  const { a, e, bereich, f } = stand;
  const name = KURZ[bereich];
  const z = zone(f, praes, mep);
  const r = rechne({ ...e, praes }, mepGilt(z) ? bereich : null, mep);
  $<SVGPathElement>('kreuz').setAttribute('d', `M${praes + 0.5} 0V101M0 ${100.5 - mep}H101`);
  $('kreis').style.left = `${(praes + 0.5) / 1.01}%`;
  $('kreis').style.top = `${(100.5 - mep) / 1.01}%`;
  $('rp').value = $('wp').textContent = String(praes);
  $('rm').value = $('wm').textContent = String(mep);
  const mepWieEingetragen = !mepGilt(z) || (a.mep?.bereich === bereich && a.mep.punkte === mep);
  const weichtAb = a.basis!.praesOffen || praes !== e.praes || !mepWieEingetragen;
  $('kartenkopf').textContent = `${weichtAb ? 'Angenommen: ' : ''}Präsentation ${praes}, MEP ${mep}, ${r.bestanden ? 'bestanden' : 'nicht bestanden'}`;
  kennzeichne('kartenhinweis', 'kartenimm', weichtAb, eingetragen(a));

  const mitDieserMep = praesAbMitMep(e, bereich, mep);
  $('kartentext').innerHTML = [
    z === 'ohneMep'
      ? `Bei Präsentation ${praes} ist schon ohne MEP bestanden, die MEP zählt dann nicht.`
      : z === 'nie'
        ? `Bei Präsentation ${praes} hilft keine MEP in ${name}.`
        : `Bei Präsentation ${praes}: <b>MEP ab ${f.mepAb[praes]}</b>.`,
    mitDieserMep < 0 ? `Bei MEP ${mep} reicht keine Präsentation.` : `Bei MEP ${mep}: <b>Präsentation ab ${mitDieserMep}</b>.`,
    f.ohneAb < 0 ? 'Ohne MEP ist kein Bestehen möglich.' : `Ohne MEP: Präsentation ab ${f.ohneAb}.`,
  ].join('<br>');

  const { projekt: P, mep: M } = REGELN;
  const zeilen: [string, number, number, string][] = [
    ['Projekt', (e.doku * P.doku + praes * P.praes) / (P.doku + P.praes), r.w.projekt, note(r.w.projekt)],
  ];
  if (mepGilt(z)) {
    const exakt = (e[bereich] * M.schriftlich + mep * M.muendlich) / (M.schriftlich + M.muendlich);
    zeilen.push([name, exakt, r.w[bereich], note(r.w[bereich])]);
  }
  zeilen.push(['Teil 2', r.summe2 / r.teiler2, r.teil2, note(r.teil2)], ['Gesamt', r.summe / r.teiler, r.gesamt, note(r.gesamt)]);
  $('kartenlesen').innerHTML = ablesen(zeilen);
  $('kartenimm').textContent = mepGilt(z) ? 'Beide Werte eintragen' : `Präsentation ${praes} eintragen`;
  for (const t of $<HTMLTableElement>('paare').querySelectorAll<HTMLElement>('tr[data-ab]'))
    t.classList.toggle('hier', praes >= Number(t.dataset.ab) && praes <= Number(t.dataset.bis));
}

// Klicken und Ziehen; rastet wie PIHKX an Stufenkanten (2 Punkte) und an der Bestehensgrenze (3 Punkte) ein
function ziehe(ev: PointerEvent): void {
  if (!stand) return;
  const { mepAb, ohneAb } = stand.f;
  const b = $('flaeche').getBoundingClientRect();
  const begrenze = (x: number): number => Math.min(100, Math.max(0, Math.floor(x)));
  const p = begrenze(((ev.clientX - b.left) / b.width) * 101);
  mep = begrenze(((b.bottom - ev.clientY) / b.height) * 101);
  let kante = -1;
  for (let x = 1; x <= 100; x++)
    if ((x === ohneAb || mepAb[x] !== mepAb[x - 1]) && Math.abs(x - p) <= 2 && (kante < 0 || Math.abs(x - p) < Math.abs(kante - p))) kante = x;
  praes = kante >= 0 ? kante : p;
  const grenze = mepAb[praes]!;
  if (grenze >= 0 && Math.abs(grenze - mep) <= 3) mep = grenze;
  zeigeKreuz();
}

export function richteKarteEin(neuZeichnen: () => void, eintragen: (praes: number, mep: [MepBereich, number] | null) => void): void {
  $('xachse').innerHTML = achse((v) => `left:${(v + 0.5) / 1.01}%`);
  $('yachse').innerHTML = achse((v) => `bottom:${(v + 0.5) / 1.01}%`);
  const feld = $('flaeche');
  feld.addEventListener('pointerdown', (ev) => {
    feld.setPointerCapture(ev.pointerId);
    ziehe(ev);
  });
  feld.addEventListener('pointermove', (ev) => {
    if (feld.hasPointerCapture(ev.pointerId)) ziehe(ev);
  });
  $('rp').addEventListener('input', () => {
    praes = Number($('rp').value);
    zeigeKreuz();
  });
  $('rm').addEventListener('input', () => {
    mep = Number($('rm').value);
    zeigeKreuz();
  });
  $('notenfarbe').addEventListener('change', neuZeichnen);
  $('paare').addEventListener('click', (ev) => {
    const zeile = (ev.target as Element).closest<HTMLElement>('tr[data-ab]');
    if (!zeile || !stand) return;
    praes = Number(zeile.dataset.ab);
    const n = stand.f.mepAb[praes]!;
    if (n >= 0) mep = n;
    zeigeKreuz();
  });
  $('kartenimm').addEventListener('click', () => {
    if (!stand || praes === null || mep === null) return;
    eintragen(praes, mepGilt(zone(stand.f, praes, mep)) ? [stand.bereich, mep] : null);
  });
}
