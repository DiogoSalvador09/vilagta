// Downloads free (CC0, $0) Quaternius packs from itch.io by clicking through in a hidden browser.
// Usage: node tools/fetch-quaternius.mjs universal-base-characters universal-animation-library
import { chromium } from 'playwright';

const packs = process.argv.slice(2);
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ acceptDownloads: true });
for (const g of packs) {
  const p = await ctx.newPage();
  await p.goto(`https://quaternius.itch.io/${g}/purchase`);
  await p.click('text=No thanks, just take me to the downloads');
  await p.waitForSelector('.download_btn', { timeout: 30000 });
  for (const up of await p.$$('.upload')) {
    const name = (await up.$eval('.name', (e) => e.getAttribute('title')).catch(() => '')) || '';
    if (!/Standard/i.test(name)) continue;
    const btn = await up.$('.download_btn');
    if (!btn) continue;
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 180000 }), btn.click()]);
    const out = `data/raw/quaternius/${name.replace(/[^\w.\[\]-]+/g, '_')}`;
    await dl.saveAs(out);
    console.log('saved', out);
  }
  await p.close();
}
await browser.close();
