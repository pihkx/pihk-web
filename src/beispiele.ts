// Beispiele, nur bei "npm run dev" sichtbar
import type { MepBereich } from './rechner';

// Reihenfolge: Teil 1, Dokumentation, Präsentation, T22, T23, WiSo ('' = offen)
export const FAELLE: { name: string; punkte: (number | '')[]; mep?: [MepBereich, number] }[] = [
  { name: 'Fall A', punkte: [65, 70, 68, 60, 58, 25] },
  { name: 'Fall B', punkte: [55, 60, 58, 42, 47, 62] },
  { name: 'Fall C', punkte: [48, 50, 48, 45, 52, 51] },
  { name: 'Rundung mit MEP', punkte: [48, 50, 47, 45, 52, 51], mep: ['t22', 62] },
  { name: 'Präsentation offen', punkte: [48, 50, '', 45, 52, 51] },
  { name: 'Erst MEP, dann Präsentation', punkte: [48, 50, '', 45, 52, 51], mep: ['t22', 77] },
];

const muster = (name: string, nummer: string, regelwerk: string, p: number[]) => ({
  name: `${name.replace(' ', '_')}.json`,
  inhalt: JSON.stringify({
    format: 'pihkx-pruefling', version: 1, regelwerk, pruefling: { name, nummer }, datum: '2027-01-15',
    punkte: { teil1: p[0], doku: p[1], praesentation: p[2], schrift1: p[3], schrift2: p[4], wiso: p[5] }, mep: null,
  }),
});

export const MUSTERDATEIEN = [
  muster('Anna Muster', '900001', 'FISI-2020', [65, 70, 0, 60, 58, 25]),
  muster('Ben Beispiel', '900002', 'FISI-2020', [48, 50, 0, 45, 52, 51]),
  muster('Carla Probe', '900003', 'FIAE-2020', [78, 82, 0, 71, 64, 80]),
];
