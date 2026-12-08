import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Forge serves the build from a sub-path inside an iframe, so asset URLs must be relative.
// Inlining is off so fonts stay real files (no data: URLs for the iframe CSP to block).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
