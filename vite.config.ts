import { defineConfig } from 'vite';

// Relative paths: the same build runs on itch.io, in a claude.ai artifact, in a desktop shell or from a subfolder.
export default defineConfig({
  base: './',
  // Sandboxed pages have no origin of their own, so a style sheet asked for "with an origin" may be refused.
  plugins: [{ name: 'plain-links', transformIndexHtml: h => h.replace(/(<link[^>]*) crossorigin/g, '$1') }],
  build: { target: 'es2023', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html'] } },
});
