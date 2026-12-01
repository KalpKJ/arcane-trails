import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build works at any sub-path:
  // GitHub Pages (/arcane-trails/), itch.io, or a local file server.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000, // Phaser alone is ~1.2 MB minified.
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
