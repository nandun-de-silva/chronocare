import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The website calls /api/...; Vite passes those calls on to the Express API.
    // So the React code never needs to know the API's address.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  // Component tests (npm test -w client) run in a fake browser (jsdom), CC-79.
  test: {
    environment: 'jsdom',
  },
});
