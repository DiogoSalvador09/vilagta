// 2D canvases live in ordinary memory unless they ask otherwise (perf, 8 Dec 2026). Import after core/texCache.
//
// The town paints ~1,300 2D canvases at load (shop signs, lettering, plaques, azulejos, pattern tiles) only to hand
// them to WebGL as textures. Chrome backs every 2D canvas of 256x256 or more with graphics memory of its own: measured
// at 'Pronto', 456 of them, ~357 MB of the graphics card, a second copy of textures already uploaded, held until the
// RAM trim frees the canvases (core/memoryTrim.ts). With Diogo's 8 GB card shared with WoW, that was the load's
// worst moment. A canvas that asks for nothing now gets { willReadFrequently: true }: the browser keeps it in
// ordinary memory (it's painted once; WebGL uploads it like an image). The on-screen ones (the HUD's minimap and
// map) pass their own options and keep GPU drawing.
const get = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, opts?: unknown) {
  return get.call(this, type, type === '2d' && opts === undefined ? { willReadFrequently: true } : opts) as RenderingContext | null;
} as typeof HTMLCanvasElement.prototype.getContext;
