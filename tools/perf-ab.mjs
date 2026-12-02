import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, args: ['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto('http://localhost:5199/'); await p.waitForFunction(()=>window.__vila,null,{timeout:120000}); await p.waitForTimeout(12000);
console.log(JSON.stringify(await p.evaluate(async ()=>{
  const v=window.__vila; const R=v.renderer;
  const sample=(ms)=>new Promise(res=>{const ts=[];let l=performance.now();const t0=l;const f=()=>{const n=performance.now();ts.push(n-l);l=n;if(n-t0<ms)requestAnimationFrame(f);else{ts.sort((a,c)=>a-c);res(+(ts.reduce((a,c)=>a+c,0)/ts.length).toFixed(1)+'/'+ts[Math.floor(ts.length*0.95)].toFixed(0))}};requestAnimationFrame(f)});
  const wait=(t)=>new Promise(r=>setTimeout(r,t)); const out={};
  out.base=await sample(2500);
  const pr=R.getPixelRatio(); R.setPixelRatio(pr*0.5); v.post.setSize?.(innerWidth,innerHeight); await wait(500); out.halfRes=await sample(2500); R.setPixelRatio(pr); v.post.setSize?.(innerWidth,innerHeight); await wait(500);
  v.sky.sun.castShadow=false; await wait(500); out.noSunShadow=await sample(2500); v.sky.sun.castShadow=true; await wait(500);
  v.post.directRender=true; await wait(500); out.noPost=await sample(2500); v.post.directRender=false; await wait(500);
  const vis=v.peds.group.visible; v.peds.group.visible=false; await wait(300); out.noPeds=await sample(2000); v.peds.group.visible=vis;
  v.traffic.group.visible=false; await wait(300); out.noTraffic=await sample(2000); v.traffic.group.visible=true;
  v.trees.group.visible=false; await wait(300); out.noTrees=await sample(2000); v.trees.group.visible=true;
  // CPU side: time just the JS of one frame with render skipped is hard; measure render() alone
  let t=performance.now(); for(let i=0;i<20;i++) v.post.render(0.016); out.render20=(performance.now()-t).toFixed(0)+'ms';
  out.programs=R.info.programs.length; out.geoms=R.info.memory.geometries; out.tex=R.info.memory.textures;
  out.lights=0; v.scene.traverse(o=>{if(o.isLight&&o.visible)out.lights++});
  out.shadowCasters=0; v.scene.traverse(o=>{if(o.isMesh&&o.castShadow&&o.visible)out.shadowCasters++});
  return out;})));
await b.close();
