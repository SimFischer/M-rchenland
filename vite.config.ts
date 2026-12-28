import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { inhaltLesen } from './werkzeuge/inhalte-pruefen.mjs';

// Liest die Inhaltsdateien (YAML) schon beim Bauen und meldet Fehler auf Deutsch.
const inhalte = (): Plugin => ({
  name: 'maerchen-inhalte', enforce: 'pre',
  transform(text, id) {
    if (!id.endsWith('.yaml')) return;
    return { code: `export default ${JSON.stringify(inhaltLesen(text, id))}`, map: null };
  },
});

export default defineConfig({
  base: '/M-rchenland/',
  build: { target: 'es2020', chunkSizeWarningLimit: 1500, rollupOptions: { input: ['index.html', 'lehrkraft.html', 'kartenspiel.html', 'labyrinth.html'] } },
  plugins: [inhalte(), VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'Das verzauberte Märchenbuch', short_name: 'Märchenbuch', lang: 'de', display: 'fullscreen', orientation: 'landscape',
      background_color: '#1d120b', theme_color: '#1d120b', start_url: './', scope: './',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,glb,woff2,png,webp,svg}'], maximumFileSizeToCacheInBytes: 12_000_000,
      // Sonst bekäme „kartenspiel.html?platz=1“ aus dem Offline-Speicher die Startseite des Märchenbuchs.
      ignoreURLParametersMatching: [/^utm_/, /^platz$/, /^probe$/, /^pruefung$/], navigateFallbackDenylist: [/kartenspiel\.html/, /labyrinth\.html/, /lehrkraft\.html/] },
  })],
});
