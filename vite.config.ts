import { defineConfig, type Plugin } from 'vite';

/** Strip @dimforge/rapier3d-compat's 4 MB inline base64 WASM and stream the binary .wasm instead. */
function streamRapierWasm(): Plugin {
  const base = process.env.PAGES_BASE ?? '/';
  const wasmUrl = JSON.stringify((base.endsWith('/') ? base : base + '/') + 'assets/wasm/rapier_wasm3d_bg.wasm');
  return {
    name: 'stream-rapier-wasm',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replace(/\\/g, '/').includes('@dimforge/rapier3d-compat/dist/rapier')) return null;
      const next = code
        .replace(/[A-Za-z0-9_$]+\.toByteArray\("AGFzbQ[A-Za-z0-9+/=]+"\)(?:\.buffer)?/g, wasmUrl)
        .replace(/new URL\("rapier_wasm3d_bg\.wasm","<deleted>"\)/g, wasmUrl);
      return next !== code ? { code: next, map: null } : null;
    },
  };
}

export default defineConfig({
  server: { port: 5199 },
  base: process.env.PAGES_BASE ?? '/',
  optimizeDeps: { exclude: ['@dimforge/rapier3d-compat'] },
  plugins: [streamRapierWasm()],
  // test.html: the bike test ground (src/testbed.ts), shipped next to the game
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      input: { main: 'index.html', test: 'test.html' },
      output: {
        manualChunks(id) {
          const p = id.replace(/\\/g, '/');
          if (p.includes('node_modules/three/')) return 'vendor-three';
          if (p.includes('node_modules/@dimforge/rapier3d-compat/')) return 'vendor-rapier';
          if (p.includes('node_modules/postprocessing/') || p.includes('node_modules/n8ao/')) return 'vendor-post';
        },
      },
    },
  },
});
