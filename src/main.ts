// Oberfläche: Eingaben lesen, Antwort zeigen, Bedienung
import { FACHRICHTUNGEN, type Fachrichtung } from './regeln';
import { MEP_BEREICHE, mepAb, mepSpanne, note, type MepBereich } from './rechner';
import { beantworte, eingetragen, FELDER, FELDNAME, KURZ, leereTexte, liesZahl, projektText, type Antwort, type Texte } from './antwort';
import { richteKarteEin, vergissKreuz, zeigeKarte } from './karte';
import { richteStufenEin, vergissRegler, zeigeStufen } from './stufen';
import { zeigeRechenweg } from './rechenweg';
import { entferne, istGeaendert, legeAn, liste, type Eintrag, nimmAuf, projektFest, speichere, ungesichert, zeigeListe } from './liste';
import type { Uebernommen } from './pruefling';
import { ausDateien, ausZiehen, waehleDateien, type Datei } from './dateien';
import { erinnere, merke } from './merker';
import { zeigeKennung } from './kennung';
import { FAELLE, MUSTERDATEIEN } from './beispiele';
import { $, zelle } from './seite';

type Ansicht = MepBereich | 'praes';

const UNTERTITEL = {
  t1: 'IT-gestützter Arbeitsplatz', doku: 'Projekt, T21a', praes: 'mit Fachgespräch, T21b', t22: '', t23: '', wiso: 'Wirtschafts- und Sozialkunde, T24',
};
const eingabefeld = (id: string): string => `<input id="${id}" inputmode="numeric" autocomplete="off" maxlength="3">`;

$('fach').innerHTML = Object.entries(FACHRICHTUNGEN).map(([k, f]) => `<option value="${k}">${f[0]}</option>`).join('');
// MEP-Feld unter der Klausur, zu der es gehört
const mepfeld = (k: MepBereich): string =>
  `<label class="mep" id="m-${k}" for="mep-${k}" hidden><strong id="a-${k}"></strong><span class="leise" id="b-${k}"></span>${eingabefeld(`mep-${k}`)}</label>`;
const punktefeld = (k: string, name: string, untertitel: string): string => {
  const bereich = MEP_BEREICHE.find((m) => m === k);
  return `<div class="spalte"><label for="${k}"><b>${name}</b><span class="leise" id="u-${k}">${untertitel}</span>${eingabefeld(k)}<span class="note" id="n-${k}"></span></label>${bereich ? mepfeld(bereich) : ''}</div>`;
};
// „projekt“ ersetzt Dokumentation und Präsentation, wenn das Projekt übernommen ist
$('punkte').innerHTML = FELDER.map(
  (k) => punktefeld(k, FELDNAME[k], UNTERTITEL[k]) + (k === 'praes' ? punktefeld('projekt', 'Projekt', 'übernommen, Punkte laut Niederschrift') : ''),
).join('');
for (const k of MEP_BEREICHE) $(`mep-${k}`).setAttribute('aria-label', `Erreichte MEP-Punkte in ${KURZ[k]}`);

const UEBERNEHMBAR: Record<Uebernommen, string> = { t1: 'Teil 1', projekt: 'Projekt', t22: 'T22', t23: 'T23', wiso: 'WiSo' };
const UEBERNOMMEN = Object.keys(UEBERNEHMBAR) as Uebernommen[];
$('wdh-bereiche').innerHTML =
  '<span class="leise">Übernommen:</span>' +
  UEBERNOMMEN.map((k) => `<label for="wdh-${k}"><input type="checkbox" id="wdh-${k}">${UEBERNEHMBAR[k]}</label>`).join('');

const eingaben = [...FELDER.flatMap((k) => (k === 'praes' ? [$(k), $('projekt')] : [$(k)])), ...MEP_BEREICHE.map((k) => $(`mep-${k}`))];
let aktuell = -1; // Index in der Liste, -1: kein Prüfling
let ansicht: Ansicht | null = null; // null: passende Ansicht selbst wählen
let letzteEingabe = '';
let papierkorb: { texte: Texte; fach: Fachrichtung; wiederholung: Uebernommen[] | null; aktuell: number } | null = null;

interface Gemerkt {
  liste: Eintrag[];
  aktuell: number;
  texte: Texte;
  fach: Fachrichtung;
  wiederholung?: Uebernommen[] | null; // fehlt bei Ständen vor 0.6.0
}

const liesWiederholung = (): Uebernommen[] | null => ($('wdh').checked ? UEBERNOMMEN.filter((k) => $(`wdh-${k}`).checked) : null);
const fach = (): Fachrichtung => $<HTMLSelectElement>('fach').value as Fachrichtung;

function lies(): Texte {
  const t = leereTexte();
  for (const k of FELDER) t.punkte[k] = $(k).value;
  for (const k of MEP_BEREICHE) t.mep[k] = $(`mep-${k}`).value;
  return t;
}

function setze(t: Texte, f: Fachrichtung, index: number, wiederholung: Uebernommen[] | null): void {
  $('wdh').checked = wiederholung !== null;
  for (const k of UEBERNOMMEN) $(`wdh-${k}`).checked = wiederholung?.includes(k) ?? false;
  $<HTMLSelectElement>('fach').value = f;
  for (const k of FELDER) $(k).value = t.punkte[k];
  for (const k of MEP_BEREICHE) $(`mep-${k}`).value = t.mep[k];
  aktuell = index;
  ansicht = null;
  papierkorb = null;
  $('meldung').textContent = '';
  zeige();
}

const hatPunkte = (t: Texte): boolean => [...Object.values(t.punkte), ...Object.values(t.mep)].some(Boolean);
const waehle = (i: number): void => setze(liste[i]!.texte, liste[i]!.fach, i, liste[i]!.wiederholung);

// ---- Anzeige ----

function zeige(): void {
  const texte = lies();
  const geladen = liste[aktuell];
  if (geladen) {
    geladen.texte = texte;
    geladen.fach = fach();
    geladen.wiederholung = liesWiederholung();
  }
  const fest = projektFest(liesWiederholung());
  $('wdh-bereiche').hidden = !$('wdh').checked;
  const a = beantworte(texte, fest);
  zeigeProjektfeld(texte, fest);
  zeigeFelder(texte, a);
  $('antwort').dataset.s = a.status;
  if ($('satz').textContent !== a.satz) $('satz').textContent = a.satz; // Vorleseprogramme melden nur Änderungen
  $('zusatz').textContent = a.zusatz;
  $('hinweis').textContent = a.hinweis;
  zeigeStand(a);
  $('simulation').hidden = fest; // ohne offene Präsentation gibt es nichts gegeneinander aufzutragen
  if (!fest) zeigeSimulation(a);
  $('weg').hidden = !a.ergebnis;
  if (a.ergebnis && a.basis) zeigeRechenweg(a.basis.e, a.ergebnis, a.mepZaehlt ? a.mep : null, fest);
  $('weggrundlage').textContent = `${eingetragen(a, fest)}${a.mep && !a.mepZaehlt ? ' (nicht eingerechnet)' : ''}.${fest ? '' : ' Simulierte Werte zählen hier erst, wenn sie eingetragen sind.'}`;
  $('zurueck').hidden = !papierkorb;
  $('neu').textContent = geladen ? 'Ohne Prüfling rechnen' : 'Alles leeren';
  $('anlegen').textContent = !geladen && hatPunkte(texte) ? 'Eingaben als Prüfling übernehmen' : 'Neuer Prüfling';
  zeigeListe(aktuell);
  merkeAlles();
}

// Zugriffe auf Dateien lassen sich nicht merken, nach dem Neuladen fragt Speichern einmal neu
function merkeAlles(): void {
  merke({ liste: liste.map((p) => ({ ...p, zugriff: undefined })), aktuell, texte: lies(), fach: fach(), wiederholung: liesWiederholung() } satisfies Gemerkt);
}

function zeigeProjektfeld(texte: Texte, fest: boolean): void {
  for (const k of ['doku', 'praes']) $(k).closest<HTMLElement>('.spalte')!.hidden = fest;
  $('projekt').closest<HTMLElement>('.spalte')!.hidden = !fest;
  const text = projektText(texte);
  const v = liesZahl(text);
  if ($('projekt').value !== text) $('projekt').value = text;
  $('projekt').classList.toggle('falsch', v === 'falsch');
  $('n-projekt').textContent = v === 'falsch' ? '0 bis 100' : v !== null ? note(v) : '';
}

function zeigeFelder(texte: Texte, a: Antwort): void {
  for (const k of FELDER) {
    const v = liesZahl(texte.punkte[k]);
    $(k).classList.toggle('falsch', v === 'falsch');
    const feld = $(`n-${k}`);
    if (typeof v === 'number' && a.mepZaehlt && a.mep?.bereich === k) {
      // Schriftliche Note gestrichen, darunter die Note, die mit MEP zählt
      const punkte = a.ergebnis!.w[a.mep.bereich];
      feld.innerHTML = `<s>${note(v)}</s><br><b>mit MEP: ${punkte}, ${note(punkte)}</b>`;
    } else feld.textContent = v === 'falsch' ? '0 bis 100' : v !== null ? note(v) : k === 'praes' ? 'offen' : '';
  }
  const [, t22, t23] = FACHRICHTUNGEN[fach()];
  $('u-t22').textContent = t22;
  $('u-t23').textContent = t23;

  for (const k of MEP_BEREICHE) {
    const v = liesZahl(texte.mep[k]);
    const b = a.basis;
    const moeglich = b !== null && (b.praesOffen ? b.karten : b.zulaessig).includes(k);
    $(`m-${k}`).hidden = !b || (!moeglich && v === null);
    $(`mep-${k}`).classList.toggle('falsch', v === 'falsch');
    if (!b) continue;
    $(`a-${k}`).textContent = moeglich && !b.praesOffen ? `MEP ab ${mepAb(b.e, k)}` : 'MEP';
    $(`b-${k}`).textContent =
      v === 'falsch' ? 'nur 0 bis 100'
      : !moeglich ? 'nicht eingerechnet'
      : b.praesOffen ? `möglich bei Präsentation ${mepSpanne(b.e, k)!.join(' bis ')}`
      : 'erreichte Punkte';
  }
}

function zeigeStand({ ergebnis: r }: Antwort): void {
  $('stand').hidden = !r;
  if (!r) return;
  $('werte').innerHTML = ([['Projekt', r.w.projekt], ['Teil 2', r.teil2], ['Gesamt', r.gesamt]] as const)
    .map(([name, p]) => zelle(name) + zelle(p, 'gross') + zelle(note(p)))
    .join('');
  const zeichen = (ok: boolean): string =>
    `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" role="img" aria-label="${ok ? 'erfüllt' : 'nicht erfüllt'}"><path d="${ok ? 'M3 11l5 5L17 5' : 'M4 4l12 12M16 4L4 16'}"/></svg>`;
  $('regeln').innerHTML = [
    'Gesamt mindestens ausreichend', 'Teil 2 mindestens ausreichend',
    'Drei Bereiche von Teil 2 mindestens ausreichend', 'Kein Bereich von Teil 2 ungenügend',
  ].map((t, i) => `<li>${zeichen(r.regeln[i]!)}${t}</li>`).join('');
}

function zeigeSimulation(a: Antwort): void {
  const b = a.basis;
  $('sim').hidden = !b;
  $('simleer').hidden = !!b;
  if (!b) return;
  // Fadenkreuz und Regler springen nur bei geänderten Eingaben zurück
  const eingabe = JSON.stringify([b.e, b.praesOffen, a.mep]);
  if (eingabe !== letzteEingabe) {
    letzteEingabe = eingabe;
    vergissKreuz();
    vergissRegler();
  }
  if (ansicht && ansicht !== 'praes' && !b.karten.includes(ansicht)) ansicht = null;
  const vonMep = a.mep && b.karten.includes(a.mep.bereich) ? a.mep.bereich : null;
  const jetzt: Ansicht = ansicht ?? vonMep ?? b.zulaessig[0] ?? b.karten[0] ?? 'praes';
  $('reiter').innerHTML = [...b.karten, 'praes' as const]
    .map((k) => `<button type="button" data-art="${k}" aria-pressed="${k === jetzt}">${k === 'praes' ? 'Nur Präsentation' : `MEP ${KURZ[k]}`}</button>`)
    .join('');
  $('v-karte').hidden = jetzt === 'praes';
  $('v-praes').hidden = jetzt !== 'praes';
  if (jetzt === 'praes') zeigeStufen(a);
  else zeigeKarte(a, jetzt);
}

// ---- Bedienung ----

for (const el of eingaben) {
  const mep = MEP_BEREICHE.find((k) => el.id === `mep-${k}`);
  el.addEventListener('focus', () => el.select());
  el.addEventListener('input', () => {
    if (el.id === 'projekt') $('doku').value = $('praes').value = el.value;
    if (mep) {
      // MEP nur in einem Bereich
      if (el.value) for (const k of MEP_BEREICHE) if (k !== mep) $(`mep-${k}`).value = '';
      ansicht = mep;
      vergissKreuz();
    }
    papierkorb = null;
    zeige();
  });
  el.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      const sichtbar = eingaben.filter((x) => x.offsetParent);
      const weiter = sichtbar.indexOf(el) + (ev.shiftKey ? sichtbar.length - 1 : 1);
      sichtbar[weiter % sichtbar.length]!.focus();
    } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      ev.preventDefault();
      const v = liesZahl(el.value);
      el.value = String(Math.min(100, Math.max(0, (typeof v === 'number' ? v : 0) + (ev.key === 'ArrowUp' ? 1 : -1))));
      el.dispatchEvent(new Event('input'));
    }
  });
}

$('fach').addEventListener('change', zeige);
for (const id of ['wdh', ...UEBERNOMMEN.map((k) => `wdh-${k}`)])
  $(id).addEventListener('change', () => {
    papierkorb = null;
    zeige();
  });

$('neu').addEventListener('click', () => {
  const alt = { texte: lies(), fach: fach(), wiederholung: liesWiederholung(), aktuell };
  setze(leereTexte(), fach(), -1, null);
  papierkorb = alt;
  $('zurueck').hidden = false;
  $('t1').focus();
});
$('zurueck').addEventListener('click', () => {
  if (papierkorb) setze(papierkorb.texte, papierkorb.fach, papierkorb.aktuell, papierkorb.wiederholung);
});

$('reiter').addEventListener('click', (ev) => {
  const art = (ev.target as HTMLElement).dataset.art as Ansicht | undefined;
  if (!art) return;
  ansicht = art;
  vergissKreuz();
  vergissRegler();
  zeige();
  $('reiter').querySelector<HTMLElement>(`[data-art=${art}]`)?.focus();
});

richteKarteEin(zeige, (praes, mep) => {
  $('praes').value = String(praes);
  if (mep) {
    for (const k of MEP_BEREICHE) $(`mep-${k}`).value = k === mep[0] ? String(mep[1]) : '';
    ansicht = mep[0];
  }
  zeige();
});
richteStufenEin((praes) => {
  $('praes').value = String(praes);
  zeige();
});

// ---- Prüflingsdateien ----

const melde = (text: string): void => {
  $('meldung').textContent = text;
};

function uebernimm(dateien: Datei[]): void {
  const { meldungen, erster } = nimmAuf(dateien);
  if (erster >= 0) waehle(erster);
  melde(meldungen.join('\n'));
}
const lade = async (dateien: Promise<Datei[] | null>): Promise<void> => {
  try {
    const d = await dateien;
    if (!d) $('datei').click(); // Safari, Firefox: gewöhnliche Dateiauswahl
    else if (d.length) uebernimm(d);
  } catch (fehler) {
    melde(`Nicht geladen: ${fehler instanceof Error ? fehler.message : String(fehler)}`);
  }
};

$('laden').addEventListener('click', () => void lade(waehleDateien()));
$('datei').addEventListener('change', () => {
  const dateien = [...($('datei').files ?? [])];
  $('datei').value = '';
  void lade(ausDateien(dateien));
});
addEventListener('dragover', (ev) => {
  ev.preventDefault();
  document.body.classList.add('zieh');
});
addEventListener('dragleave', (ev) => {
  if (!ev.relatedTarget) document.body.classList.remove('zieh');
});
addEventListener('drop', (ev) => {
  ev.preventDefault();
  document.body.classList.remove('zieh');
  if (ev.dataTransfer?.files.length) void lade(ausZiehen(ev.dataTransfer));
});
$('chips').addEventListener('click', (ev) => {
  const knopf = (ev.target as Element).closest<HTMLElement>('button');
  if (!knopf) return;
  const i = Number(knopf.dataset.i);
  waehle(i);
  $('chips').querySelectorAll('button')[i]?.focus();
});

$('anlegen').addEventListener('click', () => {
  // Frei eingetippte Punkte gehen in den neuen Prüfling über, sonst beginnt er leer
  const i = legeAn(fach(), liste[aktuell] ? leereTexte() : lies(), liste[aktuell] ? null : liesWiederholung());
  waehle(i);
  melde('');
  $('p-name').focus();
});
for (const [id, feld] of [['p-name', 'name'], ['p-nummer', 'nummer'], ['p-datum', 'datum']] as const)
  $(id).addEventListener('input', () => {
    const p = liste[aktuell];
    if (!p) return;
    p[feld] = $(id).value;
    zeigeListe(aktuell);
    merkeAlles();
  });
async function speichereAktuellen(): Promise<void> {
  const p = liste[aktuell];
  if (!p) return;
  melde(await speichere(p));
  zeigeListe(aktuell);
  merkeAlles();
}
$('speichern').addEventListener('click', () => void speichereAktuellen());
addEventListener('keydown', (ev) => {
  if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 's') {
    ev.preventDefault();
    void speichereAktuellen();
  }
});
$('entfernen').addEventListener('click', () => {
  const p = liste[aktuell];
  if (!p || (istGeaendert(p) && !confirm('Dieser Prüfling hat ungespeicherte Änderungen. Trotzdem aus der Liste nehmen?'))) return;
  entferne(aktuell);
  melde('');
  setze(leereTexte(), fach(), -1, null);
});
addEventListener('beforeunload', (ev) => {
  if (!ungesichert()) return;
  ev.preventDefault(); // Der Browser fragt nach, bevor Eingaben verloren gehen
  ev.returnValue = true; // dasselbe für ältere Browser
});

// ---- Beispiele, nur beim Entwickeln ----

if (import.meta.env.DEV) {
  $('probe').hidden = false;
  $('faelle').innerHTML = FAELLE.map((f, i) => `<button type="button" data-i="${i}">${f.name}</button>`).join('');
  $('faelle').addEventListener('click', (ev) => {
    const f = FAELLE[Number((ev.target as HTMLElement).dataset.i)];
    if (!f) return;
    const t = leereTexte();
    FELDER.forEach((k, i) => (t.punkte[k] = String(f.punkte[i])));
    if (f.mep) t.mep[f.mep[0]] = String(f.mep[1]);
    setze(t, fach(), -1, null);
  });
  $('muster').addEventListener('click', () => uebernimm(MUSTERDATEIEN));
}

zeigeKennung();
const gemerkt = erinnere<Gemerkt>();
for (const p of gemerkt?.liste ?? []) {
  // Vor 0.6.0 standen übernommene Bereiche als Bezeichnung in angaben.wiederholung
  const alt = (p.angaben as { wiederholung?: string[] | null }).wiederholung;
  p.wiederholung ??= alt ? UEBERNOMMEN.filter((k) => alt.includes(UEBERNEHMBAR[k])) : null;
  liste.push(p);
}
const start = liste[gemerkt?.aktuell ?? -1];
setze(gemerkt?.texte ?? leereTexte(), gemerkt?.fach ?? 'FISI', gemerkt?.aktuell ?? -1, start ? start.wiederholung : (gemerkt?.wiederholung ?? null));
