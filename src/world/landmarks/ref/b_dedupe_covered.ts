// Buildings drawn twice (Diogo, 10 Dec: "buildings clipping and overlapping inside each other... you just built on top of
// the others instead of actually fixing them"). data/audit/agent/a12 (rebuilt outlines from ?audit against the generic
// buildings): these generic footprints lie under a rebuilt building's outline, so the generic pass drew a second
// building inside / through it. Claimed here (the generic pass skips them) and drawn by nothing, since the rebuilt
// building already stands there: OSM ways >= 85% covered, machine-detected extras >= 60% covered.
// Regenerate: node data/audit/ref-audit.mjs; node data/audit/agent/a12-bld-overlap.mjs; then this list.
import type { RefModule } from './index';

const mod: RefModule = {
  name: 'dedupe-covered',
  ids: [286292926, 293307837, 293307840, 293307841, 374256600, 374256602, 374256604, 374259862, 374262492, 375950024, 375950027, 376964491, 376964497, 376967478, 376967479, 376974500, 376995240, 376995243, 377007230, 700826788, 700826789],
  dropExtras: [-548, -530, -519, -504, -484, -459, -412, -370, -355, -319, -303, -302, -286, -285, -279, -266, -213, -211, -209, -201, -199, -190, -156, -137, -135, -124, -108, -105, -103, -101, -85, -80, -63, -52, -12],
  build: () => {},
};
export default mod;
