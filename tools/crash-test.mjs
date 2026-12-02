// Drives the car into a wall and screenshots the dent.
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:5199/'); await p.waitForFunction(()=>window.__vila,null,{timeout:120000}); await p.waitForTimeout(5000);
await p.click('#game'); await p.keyboard.press('KeyF'); await p.waitForTimeout(800);
await p.keyboard.down('KeyW'); await p.keyboard.down('KeyD'); await p.waitForTimeout(5000); await p.keyboard.up('KeyW'); await p.keyboard.up('KeyD');
await p.waitForTimeout(1500);
await p.evaluate(()=>{const v=window.__vila;const c=v.car.position;v.view([c.x+3,c.y+1.8,c.z+3.5],[c.x,c.y+0.7,c.z],50);});
await p.waitForTimeout(600);
await p.screenshot({path:'data/playtest/g6_crash.png'});
console.log(JSON.stringify(await p.evaluate(()=>window.__vila.info())));
await b.close();
