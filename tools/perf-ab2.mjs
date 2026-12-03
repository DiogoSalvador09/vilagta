// Uncapped frame-time A/B: base, then with each suspect switched off (1080p, vsync off).
import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: +(process.env.W||1920), height: +(process.env.H||1080) } });
await p.goto(process.env.URL ?? 'http://localhost:5199/'); await p.waitForFunction(()=>window.__vila&&window.__vila.player&&window.__vila.player.rig,null,{timeout:240000}); await p.waitForTimeout(8000);
console.log(JSON.stringify(await p.evaluate(async ()=>{
  const v=window.__vila;
  const sample=(ms)=>new Promise(res=>{const ts=[];let l=performance.now();const t0=l;const f=()=>{const n=performance.now();ts.push(n-l);l=n;if(n-t0<ms)requestAnimationFrame(f);else{ts.sort((a,c)=>a-c);res(+(ts.reduce((a,c)=>a+c,0)/ts.length).toFixed(1)+'/'+ts[Math.floor(ts.length*0.95)].toFixed(0)+'/'+ts[ts.length-1].toFixed(0))}};requestAnimationFrame(f)});
  const wait=(t)=>new Promise(r=>setTimeout(r,t)); const out={};
  out.base=await sample(3000);
  const h=v.hud; const upd=h.update.bind(h); h.update=()=>{}; await wait(300); out.noHud=await sample(2500); h.update=upd;
  const pr=v.post.render.bind(v.post); v.post.render=()=>{}; await wait(300); out.noRender=await sample(2500); v.post.render=pr;
  v.post.directRender=true; await wait(400); out.noPost=await sample(2500); v.post.directRender=false; await wait(400);
  v.sky.sun.castShadow=false; await wait(400); out.noShadow=await sample(2500); v.sky.sun.castShadow=true;
  const t=performance.now(); for(let i=0;i<20;i++) v.post.render(0.016); out.render20=(performance.now()-t).toFixed(0);
  return out;})));
await b.close();
