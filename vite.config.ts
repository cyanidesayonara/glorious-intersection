import { defineConfig } from 'vite';

// Relative paths: the same build runs on itch.io, in a claude.ai artifact, in a desktop shell or from a subfolder.
export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html'] } },
});
