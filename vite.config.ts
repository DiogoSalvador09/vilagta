import { defineConfig } from 'vite';
export default defineConfig({
  server: { port: 5199 },
  base: process.env.PAGES_BASE ?? '/',
  // test.html: the bike test ground (src/testbed.ts), shipped next to the game
  build: { target: 'es2022', chunkSizeWarningLimit: 4000, rollupOptions: { input: { main: 'index.html', test: 'test.html' } } },
});
