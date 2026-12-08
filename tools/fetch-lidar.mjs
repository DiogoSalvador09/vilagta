// Downloads DGT LiDAR 2024 (50 cm) surface (MDS) and terrain (MDT) tiles over VRSA from the DGT data
// centre (cdd.dgterritorio.gov.pt, CC BY 4.0). Needs a free account in ~/.dgt:
//   login you@mail
//   password ...
// Login flow follows GMT.jl's dgt_lidar (Keycloak OIDC with a cookie jar). Output: data/raw/lidar/*.tiff
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

// near box, lon/lat; another region: LIDAR_BBOX='[minLon,minLat,maxLon,maxLat]' LIDAR_OUT=data/raw/lidar-oeste
const BBOX = process.env.LIDAR_BBOX ? JSON.parse(process.env.LIDAR_BBOX) : [-7.4365, 37.1792, -7.4047, 37.2088];
const COLLECTIONS = ['MDS-50cm', 'MDT-50cm'];
const OUT = process.env.LIDAR_OUT || 'data/raw/lidar';
const JAR = join(tmpdir(), 'vila-dgt-cookies.txt');
const AUTH = 'https://auth.cdd.dgterritorio.gov.pt/realms/dgterritorio/protocol/openid-connect';
const SITE = 'https://cdd.dgterritorio.gov.pt';

const cfg = Object.fromEntries(readFileSync(join(homedir(), '.dgt'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1).trim()]; }));
if (!cfg.login || !cfg.password) throw new Error('~/.dgt needs "login" and "password" lines');

const curl = (args, opts = {}) => execFileSync('curl', ['-s', '-L', '-b', JAR, '-c', JAR, '-A', 'Mozilla/5.0 (vila-game)', ...args], { maxBuffer: 1 << 28, ...opts });

function login() {
  rmSync(JAR, { force: true });
  // Start at the site's own login: it creates the PKCE challenge in its session (connect.sid).
  const loc = execFileSync('curl', ['-s', '-b', JAR, '-c', JAR, '-A', 'Mozilla/5.0 (vila-game)', '-o', process.platform === 'win32' ? 'NUL' : '/dev/null', '-w', '%{redirect_url}', `${SITE}/auth/login`]).toString().trim();
  if (!loc.startsWith(AUTH)) throw new Error(`unexpected login redirect: ${loc.slice(0, 80)}`);
  const html = curl([loc]).toString();
  const m = html.match(/<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/) || html.match(/<form[^>]*action="([^"]+)"/);
  if (!m) throw new Error('login form not found');
  const action = m[1].replace(/&amp;/g, '&');
  const hidden = [...html.matchAll(/<input[^>]*type=['"]hidden['"][^>]*name=['"]([^'"]+)['"][^>]*value=['"]([^'"]*)['"]/g)].flatMap((x) => ['--data-urlencode', `${x[1]}=${x[2]}`]);
  // Credentials go through files so they never appear on a command line.
  const uf = join(tmpdir(), 'vila-dgt-u.txt'), pf = join(tmpdir(), 'vila-dgt-p.txt');
  writeFileSync(uf, cfg.login); writeFileSync(pf, cfg.password);
  try {
    // No -X POST: curl must switch to GET when Keycloak redirects to the site's callback.
    const res = curl(['-H', 'Origin: https://auth.cdd.dgterritorio.gov.pt', ...hidden, '--data-urlencode', `username@${uf}`, '--data-urlencode', `password@${pf}`, '-w', '\n%{url_effective}', action]).toString();
    const finalUrl = res.trim().split('\n').pop();
    if (/login-actions|kc-form-login/.test(res) && !finalUrl.startsWith(SITE)) throw new Error('login rejected (check ~/.dgt)');
    console.log('logged in, landed on', finalUrl.replace(/\?.*/, ''));
  } finally { rmSync(uf, { force: true }); rmSync(pf, { force: true }); }
}

function search(collection) {
  const body = JSON.stringify({ bbox: BBOX, collections: [collection], limit: 1000 });
  const out = execFileSync('curl', ['-s', '-X', 'POST', '-H', 'Content-Type: application/json', '-d', body, `${SITE}/dgt-be/v1/search`], { maxBuffer: 1 << 26 }).toString();
  return JSON.parse(out).features ?? [];
}

mkdirSync(OUT, { recursive: true });
login();
const index = [];
for (const col of COLLECTIONS) {
  const feats = search(col);
  console.log(`${col}: ${feats.length} tiles`);
  let i = 0;
  for (const f of feats) {
    const href = Object.values(f.assets ?? {})[0]?.href;
    if (!href) continue;
    const file = `${OUT}/${f.id}.tiff`;
    index.push({ id: f.id, collection: col, file });
    i++;
    if (existsSync(file) && statSync(file).size > 100000) continue;
    for (let attempt = 0; attempt < 3; attempt++) {
      // The endpoint answers 302 to a presigned object-store URL; fetch that without cookies.
      const loc = execFileSync('curl', ['-s', '-o', process.platform === 'win32' ? 'NUL' : '/dev/null', '-b', JAR, '-c', JAR, '-A', 'Mozilla/5.0 (vila-game)', '-w', '%{http_code} %{redirect_url}', href]).toString().trim();
      const code = loc.split(' ')[0], target = loc.slice(loc.indexOf(' ') + 1);
      if (!/^30/.test(code) || !target || target.includes('/login')) { console.warn(`  ${f.id}: ${code} -> ${target.slice(0, 70)}; logging in again`); login(); continue; }
      execFileSync('curl', ['-s', '--fail', '-L', '-o', file, target]);
      const head = readFileSync(file).subarray(0, 4);
      const ok = (head[0] === 0x49 && head[1] === 0x49) || (head[0] === 0x4d && head[1] === 0x4d);
      if (ok) { console.log(`  [${i}/${feats.length}] ${f.id} ${(statSync(file).size / 1e6).toFixed(1)} MB`); break; }
      console.warn(`  ${f.id}: not a TIFF (session expired?), logging in again`);
      login();
    }
  }
}
writeFileSync(`${OUT}/index.json`, JSON.stringify(index, null, 1));
rmSync(JAR, { force: true });
console.log('done');
