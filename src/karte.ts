// Heatmap Präsentation × MEP mit Fadenkreuz, Reglern und Tabelle
import type { Note } from './regeln';
import { REGELN } from './regeln';
import { flaeche, mepSpanne, note, praesAbMitMep, rechne, zone, type Eingabe, type Flaeche, type MepBereich, type Zone } from './rechner';
import { ampel, type Licht } from './ampel';
import { KURZ, type Antwort } from './antwort';
import { $, ablesen, achse, spanne, statt } from './seite';

const ZONEN: Record<Zone, [farbe: string, text: string]> = {
  ohneMep: ['#5cc3a0', 'bestanden ohne MEP'],
  mitMep: ['#b9db80', 'bestanden mit MEP'],
  mepReichtNicht: ['#f9bd63', 'MEP-Punkte reichen nicht'],
  nie: ['#f0908f', 'auch mit MEP 100 nicht bestanden'],
};
const NOTENFARBE: Record<Note, string> = {
  'sehr gut': '#5cc3a0', gut: '#8edabf', befriedigend: '#c3df9f', ausreichend: '#f7d08c', mangelhaft: '#e88f70', ungenügend: '#e06d6c',
};

// echt: eingetragene Punkte, null = noch offen. start: Reglerstellung, solange nichts simuliert ist
interface Stand {
  e: Eingabe;
  bereich: MepBereich;
  f: Flaeche;
  echt: { praes: number | null; mep: number | null };
  start: { praes: number; mep: number };
}
let stand: Stand | null = null;
let sim: { praes: number; mep: number } | null = null; // null: nichts simuliert

export const vergissKreuz = (): void => {
  sim = null;
};

const mepGilt = (z: Zone): boolean => z === 'mitMep' || z === 'mepReichtNicht';

export function zeigeKarte(a: Antwort, bereich: MepBereich): void {
  const { e, praesOffen, karten } = a.basis!;
  const f = flaeche(e, bereich);
  const echt = { praes: praesOffen ? null : e.praes, mep: a.mep?.bereich === bereich ? a.mep.punkte : null };
  let praes = echt.praes ?? (echt.mep === null ? -1 : praesAbMitMep(e, bereich, echt.mep));
  if (praes < 0) praes = mepSpanne(e, bereich)![0];
  const mep = echt.mep ?? (f.mepAb[praes]! >= 0 ? f.mepAb[praes]! : 50);
  stand = { e, bereich, f, echt, start: { praes, mep } };

  maleBild(e, bereich, f);
  $('ytitel').textContent = `Punkte MEP in ${KURZ[bereich]}`;
  $('lm').textContent = `MEP ${KURZ[bereich]}`;
  zeigeTabelle(e, karten, f.ohneAb);
  zeigeEchte(echt, bereich);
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
    const letzte = reihen[reihen.length - 1];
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

const ortX = (p: number): string => `${(p + 0.5) / 1.01}%`;
const ortY = (m: number): string => `${(100.5 - m) / 1.01}%`;

// Eingetragene Punkte: durchgezogene blaue Linien, wo beide bekannt sind ein Punkt. Sie bleiben beim Simulieren stehen
function zeigeEchte({ praes, mep }: Stand['echt'], bereich: MepBereich): void {
  const linie = (praes === null ? '' : `M${praes + 0.5} 0V101`) + (mep === null ? '' : `M0 ${100.5 - mep}H101`);
  for (const id of ['festrand', 'festlinie']) $<SVGPathElement>(id).setAttribute('d', linie);
  $('festpunkt').hidden = praes === null || mep === null;
  if (praes !== null && mep !== null) {
    $('festpunkt').style.left = ortX(praes);
    $('festpunkt').style.top = ortY(mep);
  }
  const teile = [praes === null ? '' : `Präsentation ${praes}`, mep === null ? '' : `MEP ${KURZ[bereich]} ${mep}`].filter(Boolean);
  $('echttext').textContent = `eingetragen: ${teile.join(', ') || 'Präsentation und MEP noch offen'}`;
}

// Häkchen und Kreuz, damit die Farbe nicht allein steht
const ZEICHEN: Record<Licht['art'], string> = { ja: 'M3 11l5 5L17 5', mit: 'M3 11l5 5L17 5', knapp: 'M4 4l12 12M16 4L4 16', nein: 'M4 4l12 12M16 4L4 16', aus: 'M4 10h12' };
const licht = (name: string, { art, text, detail }: Licht): string =>
  `<div class="${art}"><span>${name}</span><strong><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="${ZEICHEN[art]}"/></svg>${text}</strong><span>${detail}</span></div>`;

function zeigeKreuz(): void {
  if (!stand) return;
  const { e, bereich, f, echt, start } = stand;
  const name = KURZ[bereich];
  // Auf den eingetragenen Punkten gibt es nichts zu simulieren
  const s = sim && (sim.praes !== echt.praes || sim.mep !== echt.mep) ? sim : null;
  $('v-karte').classList.toggle('ruhe', !s);
  $('kartensim').hidden = !s;
  $('kreis').hidden = !s;
  const { praes, mep } = s ?? start;
  $<SVGPathElement>('kreuz').setAttribute('d', s ? `M${praes + 0.5} 0V101M0 ${100.5 - mep}H101` : '');
  $('kreis').style.left = ortX(praes);
  $('kreis').style.top = ortY(mep);
  $('rp').value = String(praes);
  $('rm').value = String(mep);
  $('wp').textContent = s ? String(praes) : '–';
  $('wm').textContent = s ? String(mep) : '–';

  // Was zu den bekannten Werten passt: simulierte, sonst eingetragene
  const p = s ? praes : echt.praes;
  const m = s ? mep : echt.mep;
  const texte = s ? [] : ['Zum Ausprobieren in die Fläche klicken oder einen Regler verschieben.'];
  if (p !== null) {
    if (f.ohneAb >= 0 && p >= f.ohneAb) texte.push(`Bei Präsentation ${p} ist schon ohne MEP bestanden, die MEP zählt dann nicht.`);
    else texte.push(f.mepAb[p]! < 0 ? `Bei Präsentation ${p} hilft keine MEP in ${name}.` : `Bei Präsentation ${p}: <b>MEP ab ${f.mepAb[p]}</b>.`);
  }
  if (m !== null) {
    const ab = praesAbMitMep(e, bereich, m);
    texte.push(ab < 0 ? `Bei MEP ${m} reicht keine Präsentation.` : `Bei MEP ${m}: <b>Präsentation ab ${ab}</b>.`);
  }
  texte.push(f.ohneAb < 0 ? 'Ohne MEP ist kein Bestehen möglich.' : `Ohne MEP: Präsentation ab ${f.ohneAb}.`);
  $('kartentext').innerHTML = texte.join('<br>');
  for (const t of $<HTMLTableElement>('paare').querySelectorAll<HTMLElement>('tr[data-ab]'))
    t.classList.toggle('hier', p !== null && p >= Number(t.dataset.ab) && p <= Number(t.dataset.bis));
  if (!s) return;

  const zaehlt = mepGilt(zone(f, praes, mep));
  const r = rechne({ ...e, praes }, zaehlt ? bereich : null, mep);
  const { ohne, mit } = ampel(e, bereich, f, praes, mep);
  $('ampel').innerHTML = licht('Ohne MEP', ohne) + licht(`Mit MEP ${mep}`, mit);
  $('kartenhinweis').innerHTML = `${statt('Präsentation', praes, echt.praes)}<br>${statt(`MEP ${name}`, mep, echt.mep)}${zaehlt ? '' : ', zählt hier nicht'}`;
  const { projekt: P, mep: M } = REGELN;
  const zeilen: [string, number, number, string][] = [
    ['Projekt', (e.doku * P.doku + praes * P.praes) / (P.doku + P.praes), r.w.projekt, note(r.w.projekt)],
  ];
  if (zaehlt) {
    const exakt = (e[bereich] * M.schriftlich + mep * M.muendlich) / (M.schriftlich + M.muendlich);
    zeilen.push([name, exakt, r.w[bereich], note(r.w[bereich])]);
  }
  zeilen.push(['Teil 2', r.summe2 / r.teiler2, r.teil2, note(r.teil2)], ['Gesamt', r.summe / r.teiler, r.gesamt, note(r.gesamt)]);
  $('kartenlesen').innerHTML = ablesen(zeilen);
  $('kartenimm').hidden = !zaehlt && praes === echt.praes;
  $('kartenimm').textContent = zaehlt ? 'Beide als echte Punkte eintragen' : `Präsentation ${praes} als echte Punkte eintragen`;
}

function simuliere(neu: { praes?: number; mep?: number }): void {
  if (!stand) return;
  sim = { ...(sim ?? stand.start), ...neu };
  zeigeKreuz();
}

// Klicken und Ziehen; rastet wie PIHKX an Stufenkanten (2 Punkte) und an der Bestehensgrenze (3 Punkte) ein
function ziehe(ev: PointerEvent): void {
  if (!stand) return;
  const { mepAb, ohneAb } = stand.f;
  const b = $('flaeche').getBoundingClientRect();
  const begrenze = (x: number): number => Math.min(100, Math.max(0, Math.floor(x)));
  const p = begrenze(((ev.clientX - b.left) / b.width) * 101);
  let mep = begrenze(((b.bottom - ev.clientY) / b.height) * 101);
  let kante = -1;
  for (let x = 1; x <= 100; x++)
    if ((x === ohneAb || mepAb[x] !== mepAb[x - 1]) && Math.abs(x - p) <= 2 && (kante < 0 || Math.abs(x - p) < Math.abs(kante - p))) kante = x;
  const praes = kante >= 0 ? kante : p;
  const grenze = mepAb[praes]!;
  if (grenze >= 0 && Math.abs(grenze - mep) <= 3) mep = grenze;
  simuliere({ praes, mep });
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
  $('rp').addEventListener('input', () => simuliere({ praes: Number($('rp').value) }));
  $('rm').addEventListener('input', () => simuliere({ mep: Number($('rm').value) }));
  $('notenfarbe').addEventListener('change', neuZeichnen);
  $('paare').addEventListener('click', (ev) => {
    const zeile = (ev.target as Element).closest<HTMLElement>('tr[data-ab]');
    if (!zeile || !stand) return;
    const praes = Number(zeile.dataset.ab);
    const n = stand.f.mepAb[praes]!;
    simuliere(n >= 0 ? { praes, mep: n } : { praes });
  });
  $('kartenzurueck').addEventListener('click', () => {
    vergissKreuz();
    zeigeKreuz();
  });
  $('kartenimm').addEventListener('click', () => {
    if (stand && sim) eintragen(sim.praes, mepGilt(zone(stand.f, sim.praes, sim.mep)) ? [stand.bereich, sim.mep] : null);
  });
}
