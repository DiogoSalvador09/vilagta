// Loads the game while the first request for several assets fails like GitHub Pages does on a bad day
// (503 / a request that never answers). The game must still finish loading.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const seen = new Map(), log = [];
p.on('console', (m) => { if (m.text().startsWith('[load]')) log.push(m.text()); });
await p.route('**/*', (route) => {
  const u = route.request().url(); const n = (seen.get(u) || 0) + 1; seen.set(u, n);
  if (n === 1 && /world\.json$/.test(u)) return route.fulfill({ status: 503, body: 'busy' });
  if (n === 1 && /roof_nor\.jpg$|plaster_diff\.jpg$/.test(u)) return route.abort('timedout');
  if (n === 1 && /midday\.hdr$/.test(u)) return;          // never answers: the deadline has to catch it
  return route.continue();
});
const t0 = Date.now();
await p.goto(process.env.URL ?? 'http://localhost:5199/');
await p.waitForFunction(() => !document.getElementById('loading') || document.getElementById('loading').classList.contains('done'), null, { timeout: 240000 });
console.log(JSON.stringify({ loadedIn: ((Date.now() - t0) / 1000).toFixed(1) + ' s', retries: log }, null, 1));
await b.close();
