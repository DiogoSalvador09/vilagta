// H: a screenshot for the "Logical Inconsistencies" list (Diogo, 8 Dec 2026: "when I press H it takes a screenshot,
// saves it in a folder ... and shows the location where it was taken; once I'm done I tell you to fix them all").
// The frame is grabbed right after it is drawn (no preserveDrawingBuffer), a strip with where it was taken is printed
// on its bottom (x, z, heading, height, street, date-time: the image carries its place even if renamed), then saved:
//  1. through the dev / preview server (vite.config.ts `logicalInconsistencies`): vila/Logical Inconsistencies/<time>_x_z.png
//     plus an entry in Logical Inconsistencies/index.json;
//  2. where there is no such server (the live site): downloaded as "Logical Inconsistencies - (x, z) - time.png".
import type * as THREE from 'three';

export interface ShotPose { x: number; y: number; z: number; heading: number; street: string | null }

export class InconsistencyShot {
  private pending = false;
  constructor(private renderer: THREE.WebGLRenderer, private pose: () => ShotPose, private say: (t: string) => void) {}

  /** Called on H: the next drawn frame is taken. */
  request(): void { this.pending = true; }

  /** Called right after the frame is drawn. */
  afterRender(): void {
    if (!this.pending) return;
    this.pending = false;
    const src = this.renderer.domElement, w = src.width, h = src.height;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); if (!g) return;
    g.drawImage(src, 0, 0);
    const p = this.pose(), now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const deg = Math.round((((p.heading * 180) / Math.PI) % 360 + 360) % 360);
    const line = `x ${p.x.toFixed(1)}   z ${p.z.toFixed(1)}   alt ${p.y.toFixed(1)} m   rumo ${deg}°   ${p.street ?? 'sem rua'}   ${stamp}`;
    const fs = Math.max(14, Math.round(h / 40));
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(0, h - fs * 1.8, w, fs * 1.8);
    g.font = `600 ${fs}px Bahnschrift, Arial, sans-serif`; g.fillStyle = '#ffe14a'; g.textBaseline = 'middle';
    g.fillText(line, fs * 0.6, h - fs * 0.9);
    const meta = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), heading: deg, street: p.street, time: now.toISOString() };
    cv.toBlob((blob) => { if (blob) void this.save(blob, meta); }, 'image/png');
  }

  private async save(blob: Blob, meta: { x: number; y: number; z: number; heading: number; street: string | null; time: string }): Promise<void> {
    const q = new URLSearchParams({ x: String(meta.x), y: String(meta.y), z: String(meta.z), h: String(meta.heading), street: meta.street ?? '', t: meta.time });
    try {
      const r = await fetch(`/__inconsistency?${q}`, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/png' } });
      if (r.ok) { this.say(`Captura guardada · (${meta.x.toFixed(0)}, ${meta.z.toFixed(0)}) · Logical Inconsistencies`); return; }
    } catch { /* no dev server: download instead */ }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Logical Inconsistencies - (${meta.x.toFixed(1)}, ${meta.z.toFixed(1)}) - ${meta.time.replace(/[:.]/g, '-')}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    this.say(`Captura descarregada · (${meta.x.toFixed(0)}, ${meta.z.toFixed(0)})`);
  }
}
