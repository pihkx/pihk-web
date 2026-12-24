import { describe, expect, it } from 'vitest';
import { version } from '../package.json';
import { HERAUSGABE } from './herausgabe';
import { FINGERABDRUCK, meldung, warnung } from './kennung';
import { vergleiche } from './selbsttest';
import faelle from './selbsttest.txt?raw';
import pruefsummen from '../docs/pruefsummen.md?raw';

describe('Selbsttest beim Start', () => {
  it('bestätigt den Rechenkern', () => {
    const p = vergleiche(faelle);
    expect(p).toEqual({ einzel: 300, flaechen: 20, abweichungen: [] });
    expect(warnung(p, HERAUSGABE.geaendert)).toBe(HERAUSGABE.geaendert ? expect.stringContaining('Geänderte Fassung') : '');
  });
  it('erkennt eine einzige falsche Zahl', () => {
    const [erste, ...rest] = faelle.split('\n');
    const p = vergleiche([erste!.replace(/\d+$/, '77'), ...rest].join('\n'));
    expect(p.abweichungen).toHaveLength(1);
    expect(warnung(p, '')).toContain('Nicht für Prüfungen verwenden');
    expect(warnung(p, 'Gewichte angepasst')).toBe('Geänderte Fassung: Gewichte angepasst. Sie rechnet in 1 von 320 Vergleichsfällen anders als PIHKX 1.5.0.');
  });
});

describe('Meldung per E-Mail', () => {
  it('enthält Version, Browser und den Hinweis zu Prüflingsdaten', () => {
    const adresse = new URL(meldung('Safari & Co? 100 %'));
    expect(adresse.protocol + adresse.pathname).toBe(`mailto:${HERAUSGABE.kontakt}`);
    expect(adresse.searchParams.get('subject')).toContain(version);
    const text = adresse.searchParams.get('body');
    expect(text).toContain('Browser: Safari & Co? 100 %');
    expect(text).toContain('Bitte keine Namen');
  });
});

describe('Fingerabdruck', () => {
  // Schlägt fehl, sobald Regeln, Rechenkern oder Version geändert sind und docs/pruefsummen.md nicht
  it('ist für diese Version eingetragen', () => {
    expect(pruefsummen).toContain(`| ${version} | \`${FINGERABDRUCK}\` |`);
  });
});
