// Kleine Helfer für die Oberfläche
export const $ = <T extends Element = HTMLInputElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} fehlt in index.html`);
  return el as unknown as T;
};

export const komma = (x: number): string => x.toFixed(2).replace('.', ',');
export const spanne = (von: number, bis: number): string => (von === bis ? `${von}` : `${von} bis ${bis}`);
export const zelle = (inhalt: string | number, klasse = ''): string => `<span class="${klasse}">${inhalt}</span>`;

// Zeilen "Name, exakt, gerundet, Note"
export const ablesen = (zeilen: [string, number, number, string][]): string =>
  zeilen.map(([name, exakt, wert, n]) => zelle(name) + zelle(`${komma(exakt)} gerundet`, 'leise') + `<b>${wert}</b>` + zelle(n)).join('');

// Kennzeichnet, ob eine Simulation von den eingetragenen Punkten abweicht
export function kennzeichne(hinweisId: string, knopfId: string, weichtAb: boolean, eingetragen: string): void {
  $(hinweisId).textContent = weichtAb ? `Nur simuliert. Eingetragen: ${eingetragen}.` : 'Entspricht den eingetragenen Punkten.';
  $(hinweisId).classList.toggle('weichtab', weichtAb);
  $(knopfId).hidden = !weichtAb;
}

// Beschriftung 0, 10, … 100
export const achse = (stil: (v: number) => string): string =>
  Array.from({ length: 11 }, (_, i) => `<span style="${stil(i * 10)}">${i * 10}</span>`).join('');
