import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: läuft lokal und unter /mad-zombies-revolution/ auf GitHub Pages.
  base: './',
  define: {
    __BUILD__: JSON.stringify((process.env.GITHUB_SHA ?? 'lokal').slice(0, 7)),
  },
  build: { chunkSizeWarningLimit: 900 }, // three.js ist groß, aber der Kern des Spiels
  test: { include: ['src/**/*.test.ts'] },
});
