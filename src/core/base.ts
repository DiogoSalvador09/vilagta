// Makes absolute asset paths ("/world/...", "/assets/...") work when the game is served from a
// sub-path such as GitHub Pages (https://user.github.io/vilagta/). Import this first.
import * as THREE from 'three';

const BASE = import.meta.env.BASE_URL; // '/' in dev, '/vilagta/' on Pages
const fix = (url: string) => (BASE !== '/' && /^\/(world|assets)\//.test(url) ? BASE + url.slice(1) : url);

if (BASE !== '/') {
  const plain = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => plain(typeof input === 'string' ? fix(input) : input, init);
  THREE.DefaultLoadingManager.setURLModifier(fix);
}
