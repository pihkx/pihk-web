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

// base './': die Seite läuft in jedem Unterordner, auch auf GitHub Pages
export default defineConfig({
  base: './',
  plugins: [sperre],
  build: { assetsInlineLimit: 0 },
  test: { css: true }, // ein Test liest style.css
});
