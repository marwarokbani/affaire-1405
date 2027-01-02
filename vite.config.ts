import { defineConfig } from 'vite';
// base relative : le jeu fonctionne aussi dans un sous-dossier (GitHub Pages).
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1500 } });
