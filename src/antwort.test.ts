import { describe, expect, it } from 'vitest';
import { beantworte, eingetragen, FELDER, leereTexte, projektText, type Antwort } from './antwort';
import type { MepBereich } from './rechner';
import stil from './style.css?raw';

function frage(punkte: string, mep?: [MepBereich, string], projektFest = false): Antwort {
  const t = leereTexte();
  punkte.split(' ').forEach((p, i) => (t.punkte[FELDER[i]!] = p === '-' ? '' : p));
  if (mep) t.mep[mep[0]] = mep[1];
  return beantworte(t, projektFest);
}

describe('Antwort', () => {
  it('nennt die nötige MEP', () => expect(frage('48 50 48 45 52 51')).toMatchObject({ status: 'mep', satz: 'MEP in T22 möglich, nötig 62 Punkte' }));
  it('nennt beide Bereiche, wenn zwei möglich sind', () =>
    expect(frage('55 60 58 42 47 62').satz).toBe('MEP möglich: T22 ab 65 oder T23 ab 55'));
  it('Präsentation offen: nennt die nötige Präsentation', () =>
    expect(frage('48 50 - 45 52 51')).toMatchObject({ status: 'offen', satz: 'Bestanden ab 51 Punkten in Präsentation + Fachgespräch' }));
  it('erst MEP, dann Präsentation', () =>
    expect(frage('48 50 - 45 52 51', ['t22', '77'])).toMatchObject({
      satz: 'Mit MEP 77 in T22: bestanden ab 45 Punkten in Präsentation + Fachgespräch',
      zusatz: 'Ohne MEP wären 51 Punkte nötig.',
    }));
  it('MEP zu schwach', () => expect(frage('48 50 48 45 52 51', ['t22', '61']).status).toBe('nicht'));
  it('MEP reicht genau', () => expect(frage('48 50 48 45 52 51', ['t22', '62'])).toMatchObject({ status: 'bestanden', mepZaehlt: true }));
  it('MEP zählt nicht, wenn schon ohne sie bestanden ist', () => {
    const a = frage('48 50 60 45 52 51', ['t22', '77']);
    expect(a).toMatchObject({ status: 'bestanden', mepZaehlt: false });
    expect(a.hinweis).toContain('nicht eingerechnet');
  });
  it('sagt bei „Nicht bestanden“, ab wann es mit und ohne MEP reichen würde', () => {
    expect(frage('48 50 40 45 52 51')).toMatchObject({
      status: 'nicht',
      zusatz: 'Bei 40 Punkten in Präsentation + Fachgespräch hilft auch eine MEP mit 100 Punkten nicht. Bestehen wäre mit MEP erst ab 43 Punkten möglich, ohne MEP ab 51.',
    });
    expect(frage('34 54 50 34 46 51').zusatz).toContain('mit MEP erst ab 55 Punkten möglich.');
    expect(frage('10 10 10 20 20 20').zusatz).toBe('Auch 100 Punkte in Präsentation + Fachgespräch und eine MEP würden nicht reichen.');
  });
  it('Wiederholer mit übernommenem Projekt: keine Punkte für die Präsentation nennen', () => {
    expect(frage('48 50 48 45 52 51', undefined, true)).toMatchObject({ status: 'mep', satz: 'MEP in T22 möglich, nötig 62 Punkte' });
    for (const p of ['48 50 48 45 52 51', '48 50 60 45 52 51', '34 54 50 34 46 51']) expect(frage(p, undefined, true).zusatz).not.toContain('Fachgespräch');
    expect(frage('48 50 - 45 52 51', undefined, true)).toMatchObject({ satz: 'Noch eine Punktzahl fehlt', basis: null });
    expect(frage('48 - - 45 52 51', undefined, true)).toMatchObject({ satz: 'Noch eine Punktzahl fehlt', zusatz: 'Projekt. Die MEP darf offen bleiben.' });
    expect(frage('48 x x 45 52 51', undefined, true).zusatz).toBe('Projekt: nur ganze Punkte von 0 bis 100.');
    expect(eingetragen(frage('48 50 48 45 52 51', undefined, true), true)).toBe('Projekt 49 (übernommen), keine MEP');
  });
  it('übernommenes Projekt: eine Zahl genügt und ergibt genau sich selbst', () => {
    const t = (doku: string, praes: string) => projektText({ ...leereTexte(), punkte: { ...leereTexte().punkte, doku, praes } });
    expect([t('50', '48'), t('50', ''), t('4', '4'), t('', '')]).toEqual(['49', '', '4', '']);
    for (let p = 0; p <= 100; p++) expect(frage(`48 ${p} ${p} 45 52 51`, undefined, true).ergebnis!.w.projekt).toBe(p);
  });
  it('nennt, worauf der Rechenweg beruht', () => {
    expect(eingetragen(frage('34 54 50 34 46 51'))).toBe('Präsentation 50, keine MEP');
    expect(eingetragen(frage('34 54 - 34 46 51', ['t23', '76']))).toBe('Präsentation offen, MEP 76 in T23');
  });
  it('fehlende und falsche Eingaben', () => {
    expect(frage('48 50 - 45 - -').satz).toBe('Noch 2 Punktzahlen fehlen');
    expect(frage('101 50 48 45 52 51').satz).toBe('Bitte Eingabe prüfen');
    expect(frage('4x 50 48 45 52 51').ergebnis).toBeNull();
  });
});

describe('Farbe des Antwortbands', () => {
  it.each([
    ['48 50 60 45 52 51', 'bestanden'],
    ['48 50 48 45 52 51', 'mep'],
    ['34 54 50 34 46 51', 'nicht'],
  ])('%s: %s hat eine Farbregel', (punkte, status) => {
    expect(frage(punkte).status).toBe(status);
    expect(stil).toMatch(new RegExp(`#antwort\\[data-s=['"]${status}['"]\\]`));
  });
});
