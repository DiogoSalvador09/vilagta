// node data/audit/ref-audit.mjs : one headless load with ?audit, dumps window.__refAudit (roof on roof, walls off the
// edge, overlapping openings per ref module) to data/audit/doubles.json. Idle priority, never takes the screen.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
const url = (process.env.URL ?? 'http://localhost:5488/') + '?audit&keepcpu';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
execFile('powershell', ['-NoProfile', '-Command', "Start-Sleep 3; Get-Process chrome-headless-shell -ErrorAction SilentlyContinue | ForEach-Object { try { $_.PriorityClass = 'Idle' } catch {} }"]);
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 200)); });
await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => globalThis.__refAudit, null, { timeout: 400000 });
const r = await p.evaluate(() => globalThis.__refAudit);
writeFileSync('data/audit/doubles.json', JSON.stringify(r, null, 1));
const by = (a) => Object.entries(a.reduce((m, x) => ((m[x.mod] = (m[x.mod] ?? 0) + 1), m), {})).sort((x, y) => y[1] - x[1]);
console.log('roofs', r.roofs.length, JSON.stringify(by(r.roofs).slice(0, 15)));
console.log('walls', r.walls.length, JSON.stringify(by(r.walls).slice(0, 15)));
console.log('rings', r.rings.length);
console.log('openings', r.openings.length, JSON.stringify(by(r.openings).slice(0, 15)));
await b.close();
