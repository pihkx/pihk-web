import { describe, expect, it } from 'vitest';
import { rechne, type Eingabe } from './rechner';
import { rechenwegTabelle } from './rechenweg';

const e: Eingabe = { t1: 48, doku: 50, praes: 48, t22: 45, t23: 52, wiso: 51 };
const zeile = (tabelle: string, name: string): string => tabelle.split('<tr').find((z) => z.includes(`<td>${name}</td>`))!;
const hand = (x: string | number): string => `<span class="hand">${x}</span>`;

describe('Rechenweg als Vorlage für die Niederschrift', () => {
  it('ohne MEP: nichts gestrichen, Dokumentation und Präsentation rot', () => {
    const t = rechenwegTabelle(e, rechne(e), null);
    expect(t).not.toContain('<s>');
    expect(zeile(t, 'Projekt')).toContain(`(${hand(50)} × 50 + ${hand(48)} × 50)`);
    expect(zeile(t, 'T22')).not.toContain('hand');
  });
  it('mit MEP: alte Werte gestrichen, neue rot', () => {
    const t = rechenwegTabelle(e, rechne(e, 't22', 62), { bereich: 't22', punkte: 62 });
    expect(zeile(t, 'T22')).toContain(`<s>45</s> ${hand(51)}`);
    expect(zeile(t, 'T22')).toContain(`<s>450</s> ${hand(510)}`);
    expect(zeile(t, 'Teil 2')).toContain(`<s>3930 : 80 = 49,13</s><br>${hand('3990 : 80 = 49,88')}`);
    expect(zeile(t, 'Teil 2')).toContain(`<s>mangelhaft</s> ${hand('ausreichend')}`);
    expect(zeile(t, 'Gesamt')).toContain(`<s>49</s> ${hand(50)}`);
    for (const k of ['Teil 1', 'T23', 'WiSo']) expect(zeile(t, k)).not.toMatch(/hand|<s>/);
  });
  it('Wiederholer mit übernommenem Projekt: ohne MEP ist nichts einzutragen', () => {
    const t = rechenwegTabelle(e, rechne(e), null, true);
    expect(t).not.toMatch(/hand|<s>/);
    expect(zeile(t, 'Projekt')).toContain('<td></td><td class="z">49</td>');
  });
  it('Wiederholer mit übernommenem Projekt: mit MEP nur deren Zeile und die Summen', () => {
    const t = rechenwegTabelle(e, rechne(e, 't22', 62), { bereich: 't22', punkte: 62 }, true);
    expect(zeile(t, 'Projekt')).not.toMatch(/hand|<s>/);
    expect(zeile(t, 'T22')).toContain(`<s>45</s> ${hand(51)}`);
    expect(zeile(t, 'Gesamt')).toContain(`<s>49</s> ${hand(50)}`);
    const gleich = rechenwegTabelle(e, rechne(e, 't22', 47), { bereich: 't22', punkte: 47 }, true);
    expect(zeile(gleich, 'Teil 2')).toContain('<td class="z">49</td>');
  });
  it('streicht nur, was sich ändert', () => {
    const t = rechenwegTabelle(e, rechne(e, 't22', 47), { bereich: 't22', punkte: 47 });
    expect(zeile(t, 'Teil 2')).toContain(`<td class="z">${hand(49)}</td>`);
  });
});
