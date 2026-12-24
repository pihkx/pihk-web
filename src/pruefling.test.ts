import { describe, expect, it } from 'vitest';
import { dateiname, liesPruefling, schreibePruefling, type Prueflingsdatei } from './pruefling';

const datei = {
  format: 'pihkx-pruefling', version: 1, programm: 'PIHKX 1.5.0', regelwerk: 'FIAE-2020',
  pruefling: { name: 'Max Mustermann', nummer: '123456789' }, datum: '2026-11-24',
  punkte: { teil1: 50, doku: 55, praesentation: 0, schrift1: 45, schrift2: 40, wiso: 55 },
  mep: { bereich: 'schrift1', punkte: 59 },
};
const lies = (aenderung: object = {}) => liesPruefling(JSON.stringify({ ...datei, ...aenderung }));

describe('Prüflingsdatei von PIHKX', () => {
  it('liest Punkte, Person und MEP', () =>
    expect(lies()).toMatchObject({
      fach: 'FIAE', name: 'Max Mustermann', nummer: '123456789',
      punkte: { t1: 50, doku: 55, t22: 45, t23: 40, wiso: 55 }, mep: { bereich: 't22', punkte: 59 }, wiederholung: null,
    }));
  it('liest 0 als offen und merkt es sich', () => {
    expect(lies().punkte.praes).toBeNull();
    expect(lies().nullen).toEqual(['Präsentation']);
  });
  it('geplante MEP ohne Punkte', () => expect(lies({ mep: { bereich: 'wiso', punkte: null } }).mep).toEqual({ bereich: 'wiso', punkte: null }));
  it('Wiederholungsprüfung', () => expect(lies({ wiederholung: { uebernommen: ['teil1', 'projekt'] } }).wiederholung).toEqual(['t1', 'projekt']));
  it('schreibt Wiederholer wie PIHKX und lässt das Feld sonst weg', () => {
    const schreibe = (wiederholung: Prueflingsdatei['wiederholung']) => JSON.parse(schreibePruefling({ ...lies({ wiederholung: { uebernommen: ['wiso'] } }), wiederholung }, '1'));
    expect(schreibe(['projekt', 't1']).wiederholung).toEqual({ uebernommen: ['teil1', 'projekt'] });
    expect(schreibe([]).wiederholung).toEqual({ uebernommen: [] });
    expect(schreibe(null)).not.toHaveProperty('wiederholung');
  });
  it.each([
    [{ format: 'anderes' }, 'keine Prüflingsdatei'],
    [{ version: 2 }, 'unbekanntes Dateiformat'],
    [{ regelwerk: 'XY-2020' }, 'unbekannte Fachrichtung'],
    [{ punkte: { teil1: 101 } }, 'ungültiger Punktwert für Teil 1'],
    [{ punkte: { doku: 5.5 } }, 'ungültiger Punktwert für Dokumentation'],
    [{ wiederholung: { uebernommen: ['xy'] } }, 'unbekannter übernommener Bereich'],
    [{ mep: { bereich: 'teil1', punkte: 5 } }, 'unbekannter Bereich'],
  ])('lehnt ab: %j', (aenderung, meldung) => expect(() => lies(aenderung)).toThrow(meldung));
  it('behält beim Speichern alles, was PIHK-Web nicht kennt', () => {
    const extra = {
      ausschuss: { id: 'a1', name: 'FISI 5' }, pruefungszeitSekunden: 812, wiederholung: { uebernommen: ['teil1'] },
      pruefer: [{ id: 'p1', name: 'Anna Arndt', erstkorrektur: true, zweitkorrektur: false, anwesend: true }],
    };
    const p = lies(extra);
    const neu = JSON.parse(schreibePruefling({ ...p, punkte: { ...p.punkte, praes: 61 }, mep: null }, '9.9.9'));
    expect(neu).toMatchObject({ ...extra, format: 'pihkx-pruefling', version: 1, regelwerk: 'FIAE-2020', programm: 'PIHK-Web 9.9.9', mep: null });
    expect(neu.punkte).toEqual({ ...datei.punkte, praesentation: 61 });
    expect(neu.pruefling).toEqual(datei.pruefling);
  });
  it('unterscheidet in eigenen Dateien offen und echte 0 Punkte', () => {
    const p = { ...lies(), punkte: { t1: 50, doku: 55, praes: null, t22: 0, t23: 40, wiso: 55 }, mep: { bereich: 't23' as const, punkte: null } };
    const zurueck = liesPruefling(schreibePruefling(p, '1'));
    expect(zurueck).toMatchObject({ punkte: p.punkte, mep: p.mep, nullen: [] });
  });
  it('bildet Dateinamen wie PIHKX', () => {
    expect(dateiname({ name: 'Max  Mustermann', nummer: '123 456', datum: '2026-11-24' })).toBe('Max_Mustermann_20261124_123456.json');
    expect(dateiname({ name: 'A/B', nummer: '', datum: '' })).toBe('AB.json');
    expect(dateiname({ name: '', nummer: '', datum: '' })).toBe('Pruefling.json');
  });
  it('lehnt kaputtes JSON ab', () => expect(() => liesPruefling('{')).toThrow('kein gültiges JSON'));
});
