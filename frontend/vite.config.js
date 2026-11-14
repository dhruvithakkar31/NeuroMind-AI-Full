import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    sourcemap: false,
    minify: 'esbuild',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // ── Plotly: heaviest single dep (~3.5 MB) ──────────────────────
          if (id.includes('plotly.js') || id.includes('react-plotly')) {
            return 'vendor-plotly';
          }
          // ── Core React ecosystem ────────────────────────────────────────
          if (id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router-dom/') ||
              id.includes('node_modules/scheduler/')) {
            return 'vendor-react';
          }
          // ── State + UI utility libs ─────────────────────────────────────
          if (id.includes('node_modules/zustand/') ||
              id.includes('node_modules/lucide-react/') ||
              id.includes('node_modules/axios/') ||
              id.includes('node_modules/@react-oauth/')) {
            return 'vendor-ui';
          }
        },
      },
    },
  },
});
