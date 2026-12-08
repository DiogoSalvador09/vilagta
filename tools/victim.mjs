// "Does loading the game lag my other windows?" (Diogo, 7 Dec 2026), measured: a separate browser (its own GPU
// process, like another program) runs a small 3D animation that keeps ~400 MB of textures on the graphics card and
// draws with all of them every frame, timing each frame to completion (gl.finish). It logs every frame until the
// stop file appears, then writes the frame times. tools/victim-ab.mjs runs it next to a game load.
// Usage: node tools/victim.mjs <out.json> <stopfile>
import { chromium } from 'playwright';
import { writeFileSync, existsSync } from 'node:fs';
const [out, stop] = process.argv.slice(2);
const b = await chromium.launch({ headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.setContent('<canvas id=c width=1280 height=720></canvas>');
await p.evaluate(() => {
  const gl = document.getElementById('c').getContext('webgl2');
  const N = 100, S = 1024, data = new Uint8Array(S * S * 4);
  for (let i = 0; i < data.length; i++) data[i] = (i * 2654435761) >>> 24;
  const tex = [];
  for (let k = 0; k < N; k++) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, S); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); tex.push(t); }
  const vs = '#version 300 es\nin vec2 p; out vec2 uv; uniform float o; void main(){ uv = p * 0.5 + 0.5 + o; gl_Position = vec4(p, 0, 1); }';
  const fs = '#version 300 es\nprecision highp float; in vec2 uv; uniform sampler2D t; out vec4 c; void main(){ c = texture(t, uv) * 0.02; }';
  const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const oL = gl.getUniformLocation(pr, 'o');
  const times = []; window.__times = times; let last = performance.now(), f = 0;
  const frame = () => {
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let k = 0; k < N; k++) { gl.bindTexture(gl.TEXTURE_2D, tex[(k + f) % N]); gl.uniform1f(oL, (f * 0.001 + k * 0.01) % 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.finish();
    const now = performance.now(); times.push([Date.now(), now - last]); last = now; f++;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});
while (!existsSync(stop)) await new Promise((r) => setTimeout(r, 250));
writeFileSync(out, JSON.stringify(await p.evaluate(() => window.__times)));
await b.close();
