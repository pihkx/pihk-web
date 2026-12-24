// Merkt sich alle Eingaben für diesen einen Browser-Tab (sessionStorage), damit
// Neuladen nichts löscht. Mit dem Schließen des Tabs verwirft der Browser sie.
const SCHLUESSEL = 'pihk-web-tab-1';

export function merke(stand: unknown): void {
  try {
    sessionStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Speicher gesperrt oder voll: dann eben ohne
  }
}

export function erinnere<T>(): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(SCHLUESSEL) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
