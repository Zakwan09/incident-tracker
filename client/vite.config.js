import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Forward /api calls to Express in development, so the client needs no hard-coded API URL.
    // Set API_PROXY_TARGET to point at an API on another port.
    proxy: { '/api': process.env.API_PROXY_TARGET || 'http://localhost:5000' },
  },
});
