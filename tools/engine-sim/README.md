# Bike engine loops (engine-sim)

The bike sounds in `public/assets/sfx/eng4_sport_*` / `eng5_dirt_*` are steady RPM loops rendered with
[engine-sim](https://github.com/ange-yaghi/engine-sim) (MIT) on its dyno, no window, no speakers.

- `main.cpp` + `CMakeLists.txt`: `esrender`, a headless renderer. Built on Windows with VS 2022 Build Tools against the
  engine-sim core of https://github.com/danieljsinclair/engine-sim-cli (its piranha needs no Boost); needs CMake and
  win_flex_bison. Run from that engine-sim folder:
  `ESR_LEVEL=14000 esrender assets/<main>.mr <outDir> 3.5 1,0 3000 4000 ... 12000` -> `on_03000.wav`, `off_03000.wav`...
- `vila_yz450.mr`: the dirt bike engine (engine-sim's Honda TRX520 single re-tuned as a YZ450F: 97 x 60.8 mm, 12.8:1,
  race cams, light flywheel, short header, `ir_lib.sharp_0` exhaust). The superbike uses engine-sim's own
  `engines/atg-video-1/04_hayabusa.mr` unchanged.
- `loopify.py <wavDir> <outDir> <prefix> <cyl>`: whole-cycle seamless loops, level-matched, ogg + manifest json.
- `preview.py <loopDir> <prefix> <out.mp3>`: a scripted ride mixed the way `src/audio/bikeEngine.ts` plays it.
