import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite dev proxy forwards /api/* requests to the Express backend on port 5000,
// avoiding CORS issues during local development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
