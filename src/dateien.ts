// Dateien öffnen und schreiben.
// Chrome und Edge: direkter Zugriff, Speichern überschreibt dieselbe Datei.
// Safari und Firefox: Auswahlfeld und Download, dort entsteht jedes Mal eine neue Datei.

export interface Datei {
  name: string;
  inhalt: string;
  zugriff?: FileSystemFileHandle; // nur Chrome und Edge
}

type Recht = { mode: 'readwrite' };
type MitRecht = FileSystemFileHandle & { requestPermission?(r: Recht): Promise<PermissionState> };
interface Auswahl {
  showOpenFilePicker?(o: object): Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?(o: object): Promise<FileSystemFileHandle>;
}
const fenster = window as unknown as Auswahl;
const TYPEN = [{ description: 'Prüflingsdatei', accept: { 'application/json': ['.json'] } }];

export const kannUeberschreiben = (): boolean => typeof fenster.showSaveFilePicker === 'function';

const abgebrochen = (fehler: unknown): boolean => fehler instanceof DOMException && fehler.name === 'AbortError';
const ausZugriff = async (zugriff: FileSystemFileHandle): Promise<Datei> => {
  const d = await zugriff.getFile();
  return { name: d.name, inhalt: await d.text(), zugriff };
};
export const ausDateien = (dateien: Iterable<File>): Promise<Datei[]> =>
  Promise.all([...dateien].map(async (d) => ({ name: d.name, inhalt: await d.text() })));

// Auswahl mit direktem Zugriff; null: Browser kann es nicht, [] : abgebrochen
export async function waehleDateien(): Promise<Datei[] | null> {
  if (!fenster.showOpenFilePicker) return null;
  try {
    return await Promise.all((await fenster.showOpenFilePicker({ multiple: true, types: TYPEN })).map(ausZugriff));
  } catch (fehler) {
    if (abgebrochen(fehler)) return [];
    throw fehler;
  }
}

// Hineingezogene Dateien, in Chrome und Edge ebenfalls mit direktem Zugriff.
// Die Einträge sind nur während des Ereignisses lesbar, deshalb alles sofort anfordern.
export function ausZiehen(daten: DataTransfer): Promise<Datei[]> {
  type MitZugriff = DataTransferItem & { getAsFileSystemHandle?(): Promise<FileSystemHandle | null> };
  const dateien = [...daten.items].filter((x) => x.kind === 'file') as MitZugriff[];
  if (!dateien.length || !dateien[0]!.getAsFileSystemHandle) return ausDateien(daten.files);
  return Promise.all(dateien.map((x) => x.getAsFileSystemHandle!())).then((alle) =>
    Promise.all(alle.filter((x): x is FileSystemFileHandle => x?.kind === 'file').map(ausZugriff)),
  );
}

export type Ergebnis = { art: 'geschrieben'; zugriff: FileSystemFileHandle } | { art: 'download' } | { art: 'abgebrochen' };

export async function schreibe(name: string, inhalt: string, bisher?: FileSystemFileHandle): Promise<Ergebnis> {
  if (kannUeberschreiben()) {
    try {
      const zugriff = bisher ?? (await fenster.showSaveFilePicker!({ suggestedName: name, types: TYPEN }));
      const recht = await (zugriff as MitRecht).requestPermission?.({ mode: 'readwrite' });
      if (recht && recht !== 'granted') return { art: 'abgebrochen' };
      const strom = await zugriff.createWritable();
      await strom.write(inhalt);
      await strom.close();
      return { art: 'geschrieben', zugriff };
    } catch (fehler) {
      if (abgebrochen(fehler)) return { art: 'abgebrochen' };
      throw fehler;
    }
  }
  const adresse = URL.createObjectURL(new Blob([inhalt], { type: 'application/json' }));
  const verweis = document.createElement('a');
  verweis.href = adresse;
  verweis.download = name;
  verweis.click();
  setTimeout(() => URL.revokeObjectURL(adresse), 10_000);
  return { art: 'download' };
}
