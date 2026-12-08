// Summarise a .cpuprofile: self time per function and inclusive time for src/ functions; optional window [from,to] s
import { readFileSync } from 'node:fs';
const [file, from = '0', to = '1e9', N = '45'] = process.argv.slice(2);
const P = JSON.parse(readFileSync(file, 'utf8'));
const byId = new Map(P.nodes.map((n) => [n.id, n])); const parent = new Map();
for (const n of P.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const self = new Map(), incl = new Map();
let t = P.startTime; const t0 = P.startTime;
for (let i = 0; i < P.samples.length; i++) {
  t += P.timeDeltas[i]; const s = (t - t0) / 1e6; if (s < +from || s > +to) continue;
  const dt = (P.timeDeltas[i + 1] ?? 1000) / 1000;
  const n = byId.get(P.samples[i]); const cf = n.callFrame;
  const key = (id) => { const c = byId.get(id).callFrame; return `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`; };
  self.set(key(n.id), (self.get(key(n.id)) ?? 0) + dt);
  const seen = new Set(); for (let id = n.id; id != null; id = parent.get(id)) { const k = key(id); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) ?? 0) + dt); }
}
const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, +N).map(([k, v]) => (v / 1000).toFixed(2).padStart(7) + ' s  ' + k).join('\n');
console.log('== self\n' + top(self)); console.log('== inclusive\n' + top(incl));
