import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the built game works from any sub-path (including GitHub Pages).
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: '0.0.0.0', port: 3000 },
  preview: { host: '0.0.0.0', port: 3000 },
  build: { chunkSizeWarningLimit: 1600 },
});
