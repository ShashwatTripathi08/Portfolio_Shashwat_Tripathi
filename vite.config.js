import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Tailwind v4 runs as a Vite plugin: no PostCSS config, no tailwind.config.js.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // lets GitHub Codespaces forward the port
    port: 5173,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});