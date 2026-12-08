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

/** H in the game (src/game/inconsistencyShot.ts): the dev / preview server writes each screenshot into
 *  `Logical Inconsistencies/` (repo root, gitignored) and lists it with its place in `index.json`. */
function logicalInconsistencies(): Plugin {
  const handler = (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => {
    if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', async () => {
      try {
        const { mkdirSync, writeFileSync, readFileSync, existsSync } = await import('node:fs');
        const { join } = await import('node:path');
        const q = new URL(req.url ?? '', 'http://x').searchParams;
        const dir = join(process.cwd(), 'Logical Inconsistencies'); mkdirSync(dir, { recursive: true });
        const t = (q.get('t') ?? new Date().toISOString()).replace(/[:.]/g, '-');
        const file = `${t}_${q.get('x')}_${q.get('z')}.png`;
        writeFileSync(join(dir, file), Buffer.concat(chunks));
        const idx = join(dir, 'index.json');
        const list = existsSync(idx) ? JSON.parse(readFileSync(idx, 'utf8')) : [];
        list.push({ file, x: Number(q.get('x')), y: Number(q.get('y')), z: Number(q.get('z')), heading: Number(q.get('h')), street: q.get('street') || null, time: q.get('t') });
        writeFileSync(idx, JSON.stringify(list, null, 1));
        res.statusCode = 200; res.end('ok');
      } catch (e) { res.statusCode = 500; res.end(String(e)); }
    });
  };
  return {
    name: 'logical-inconsistencies',
    configureServer(server) { server.middlewares.use('/__inconsistency', handler); },
    configurePreviewServer(server) { server.middlewares.use('/__inconsistency', handler); },
  };
}

export default defineConfig({
  server: { port: 5199 },
  base: process.env.PAGES_BASE ?? '/',
  optimizeDeps: { exclude: ['@dimforge/rapier3d-compat'] },
  plugins: [streamRapierWasm(), logicalInconsistencies()],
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
