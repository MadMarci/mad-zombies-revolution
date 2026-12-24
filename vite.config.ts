import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: läuft lokal und unter /mad-zombies-revolution/ auf GitHub Pages.
  base: './',
  define: {
    __BUILD__: JSON.stringify((process.env.GITHUB_SHA ?? 'lokal').slice(0, 7)),
  },
  test: { include: ['src/**/*.test.ts'] },
});
