import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Sperrt in der gebauten Seite jede Verbindung nach draußen: Selbst ein Fehler
// im Programm könnte keine Prüflingsdaten verschicken.
const sperre: Plugin = {
  name: 'keine-verbindung-nach-draussen',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'",
      },
    },
  ],
};

// Fingerabdruck der Berechnung: ändert sich mit jeder Änderung an Regeln oder Rechenkern.
// Zeilenenden werden vereinheitlicht, damit Windows und Mac dasselbe ergeben.
const kern = createHash('sha256');
for (const datei of ['src/regeln.ts', 'src/rechner.ts'])
  kern.update(readFileSync(new URL(datei, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

// base './': die Seite läuft in jedem Unterordner, auch auf GitHub Pages
export default defineConfig({
  base: './',
  plugins: [sperre],
  define: { __KERN__: JSON.stringify(kern.digest('hex')) },
  // Ältester unterstützter Browser. Übersetzt nur Schreibweisen; fehlende Funktionen meldet
  // die Typprüfung, deshalb steht in tsconfig.json bei lib ES2021 (Safari 14.1 kennt noch kein .at())
  build: { assetsInlineLimit: 0, target: ['safari14.1', 'chrome111', 'edge111', 'firefox114'] },
  test: { css: true }, // ein Test liest style.css
});
