// Buildings drawn twice (Diogo, 10 Dec: "buildings clipping and overlapping inside each other... you just built on top of
// the others instead of actually fixing them"). data/audit/agent/a12 (rebuilt outlines from ?audit against the generic
// buildings): these generic footprints lie under a rebuilt building's outline, so the generic pass drew a second
// building inside / through it. Claimed here (the generic pass skips them) and drawn by nothing, since the rebuilt
// building already stands there: OSM ways >= 70% covered, machine-detected extras >= 60% covered.
// Also machine-detected extras >= 50% inside another building, or swallowing >= 60% of a real one (the town / west strip
// seam, x -1640..-1830).
// And extras whose overlaps with several rebuilt houses add up to >= 50% of them (a flat slab across four roofs).
// Regenerate: node data/audit/ref-audit.mjs; node data/audit/agent/a12-bld-overlap.mjs; then this list.
import type { RefModule } from './index';

const mod: RefModule = {
  name: 'dedupe-covered',
  ids: [281794247, 286292924, 286292926, 287691774, 293175247, 293307837, 293307838, 293307840, 293307841, 374252323, 374256600, 374256602, 374256603, 374256604, 374259862, 374262492, 374293780, 374561887, 374561888, 375921884, 375950024, 375950026, 375950027, 375950028, 375950029, 376049123, 376964485, 376964489, 376964491, 376964497, 376967478, 376967479, 376974500, 376995240, 376995243, 377007230, 700826788, 700826789],
  dropExtras: [-621, -611, -610, -591, -581, -578, -566, -565, -558, -553, -552, -551, -549, -548, -546, -541, -537, -535, -530, -519, -510, -504, -495, -490, -484, -465, -464, -459, -449, -429, -412, -395, -394, -389, -373, -370, -363, -361, -355, -337, -333, -319, -307, -303, -302, -299, -286, -285, -284, -279, -276, -266, -256, -244, -243, -233, -214, -213, -211, -209, -202, -201, -199, -190, -180, -176, -168, -156, -152, -143, -137, -135, -133, -124, -111, -110, -108, -105, -104, -103, -101, -90, -85, -82, -80, -74, -67, -63, -59, -52, -44, -31, -18, -14, -12, -11, -5, -4],
  build: () => {},
};
export default mod;
