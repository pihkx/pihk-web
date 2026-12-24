import { describe, expect, it } from 'vitest';
import { ampel } from './ampel';
import { flaeche, type Eingabe } from './rechner';

// Von Hand gerechnet: Gesamt ohne MEP bei Präsentation 45: 8,8 + 25 + 5,5 + 4,4 + 5,5 = 49,2; bei 46 Projekt 51, also 49,7
const e: Eingabe = { t1: 44, doku: 55, praes: 0, t22: 55, t23: 44, wiso: 55 };
const bei = (praes: number, mep: number, x = e) => ampel(x, 't23', flaeche(x, 't23'), praes, mep);

describe('Ampel', () => {
  it('springt an der Grenze ohne MEP von Rot auf Grün', () => {
    expect(bei(45, 97)).toEqual({
      ohne: { art: 'nein', text: 'nicht bestanden', detail: 'Gesamt 49' },
      mit: { art: 'mit', text: 'bestanden', detail: 'Gesamt 51' },
    });
    expect(bei(46, 97)).toEqual({
      ohne: { art: 'ja', text: 'bestanden', detail: 'Gesamt 50' },
      mit: { art: 'aus', text: 'nicht nötig', detail: 'zählt hier nicht' },
    });
  });
  it('MEP zu schwach oder aussichtslos', () => {
    expect(bei(45, 51).mit).toEqual({ art: 'knapp', text: 'reicht nicht', detail: 'erst ab 52' });
    expect(bei(45, 52).mit.art).toBe('mit');
    expect(bei(37, 97)).toMatchObject({ ohne: { art: 'nein' }, mit: { art: 'nein', text: 'hilft nicht' } });
  });
  it('nennt den Grund, wenn die Gesamtpunkte reichen würden', () => {
    const zwei = { ...e, t1: 90, t22: 45 };
    expect(bei(60, 0, zwei).ohne).toMatchObject({ art: 'nein', detail: 'Gesamt 61, nur 2 Bereiche ausreichend' });
    expect(bei(60, 0, { ...e, t1: 90, t23: 20 }).ohne.detail).toContain('ein Bereich ungenügend');
  });
});
