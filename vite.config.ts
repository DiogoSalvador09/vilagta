import { defineConfig } from 'vite';
export default defineConfig({
  server: { port: 5199 },
  base: process.env.PAGES_BASE ?? '/',
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
