import { describe, expect, it } from 'vitest';
import { liesPruefling } from './pruefling';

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
  it('Wiederholungsprüfung', () => expect(lies({ wiederholung: { uebernommen: ['teil1', 'projekt'] } }).wiederholung).toEqual(['Teil 1', 'Projekt']));
  it.each([
    [{ format: 'anderes' }, 'keine Prüflingsdatei'],
    [{ version: 2 }, 'unbekanntes Dateiformat'],
    [{ regelwerk: 'XY-2020' }, 'unbekannte Fachrichtung'],
    [{ punkte: { teil1: 101 } }, 'ungültiger Punktwert für Teil 1'],
    [{ punkte: { doku: 5.5 } }, 'ungültiger Punktwert für Dokumentation'],
    [{ mep: { bereich: 'teil1', punkte: 5 } }, 'unbekannter Bereich'],
  ])('lehnt ab: %j', (aenderung, meldung) => expect(() => lies(aenderung)).toThrow(meldung));
  it('lehnt kaputtes JSON ab', () => expect(() => liesPruefling('{')).toThrow('kein gültiges JSON'));
});
