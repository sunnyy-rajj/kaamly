import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dev server proxies API and upload requests to the Express backend,
// so the browser only ever talks to one origin.
// Port 5000 is taken by macOS AirPlay on some Macs, so the API port can be
// changed with API_PROXY_TARGET (the backend reads PORT).
const apiTarget = process.env.API_PROXY_TARGET || 'http://127.0.0.1:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
