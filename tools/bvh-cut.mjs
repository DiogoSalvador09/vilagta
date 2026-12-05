// Cut one move out of a long BVH mocap take into a small file the game can load: the same skeleton header, then the
// take's first frame (its T-pose, the retarget rest) twice, then the move's frames.
// Usage: node tools/bvh-cut.mjs <in.bvh> <startSeconds> <endSeconds> <out.bvh>
import { readFileSync, writeFileSync } from 'node:fs';
const [inp, a, b, out] = process.argv.slice(2);
const txt = readFileSync(inp, 'utf8').replace(/\r\n/g, '\n');
const i = txt.indexOf('MOTION');
const head = txt.slice(0, i);
const lines = txt.slice(i).split('\n');
const ft = Number(lines.find((l) => /^Frame Time/.test(l)).split(':')[1]);
const frames = lines.slice(3).filter((l) => l.trim().length);
const s = Math.max(0, Math.round(Number(a) / ft)), e = Math.min(frames.length, Math.round(Number(b) / ft));
const keep = [frames[0], frames[0], ...frames.slice(s, e)];
writeFileSync(out, `${head}MOTION\nFrames: ${keep.length}\nFrame Time: ${ft.toFixed(6)}\n${keep.join('\n')}\n`);
console.log(out, keep.length, 'frames', (keep.length * ft).toFixed(2), 's');
