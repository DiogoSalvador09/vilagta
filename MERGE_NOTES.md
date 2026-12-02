# Merge notes: VILA (this repo) + VRSA (the friend's game)

Written before any code is ported. Everything below was measured headless on the same PC
(RTX 4060 laptop, Edge headless, ANGLE/D3D11, 1280×720, vsync off) on 2026-12-02.
VRSA screenshots are taken with its Google 3D scan off (`?nog3d`), because that layer cannot ship here (see "Google 3D scan").
Both games use the same coordinates (metres, x = east, z = south, origin praça); the two origins differ by ~0.4 m.

## 1. What VRSA is (the friend's project, in short)

- **Engine:** Vite + plain JavaScript, three.js r187, Rapier 0.21 (`rapier3d-compat`), pmndrs `postprocessing` + N8AO, three's CSM
  (cascaded shadows), meshoptimizer (runtime mesh merge + LOD). Same three/Rapier versions as VILA, so code ports straight across.
- **Map:** OSM 1:1 (buildings, roads, water) baked to `world.json`. Building heights are **guessed** from OSM levels, the ground is **flat** (y = 0),
  there is no LiDAR or aerial-photo data.
- **Buildings:** procedural Pombaline/Algarve facades (window grids, shutters, plaster colours) and **clay-tile hip roofs** with a real tile texture.
- **Ground:** PBR **calçada portuguesa** sidewalks (white limestone + basalt patterns, the radial star in the praça), asphalt, kerbs.
- **Water:** three's `Water` (planar reflection of the town and sky, animated normals).
- **Sky & sun:** Poly Haven HDRI skies (golden, midday, sunset, overcast, night; CC0) used as background + image-based light;
  the **sun is found in the HDRI** (brightest pixel) and drives a 4-cascade CSM shadow sun; fog colour taken from the horizon.
  Only five fixed presets: **no day/night cycle, no moon**.
- **Post:** N8AO ambient occlusion, bloom, **AgX** tone mapping, colour grade, vignette, SMAA, speed blur when fast, dynamic resolution.
- **Car:** Rapier raycast vehicle with an engine torque curve, 6-speed gearbox, tuned tyre grip / anti-roll; very fast and very grippy (arcade-sim).
- **Motorbike:** rideable superbike with lean/counter-steer physics, wheelies, 6 real gear ratios.
- **Character:** Microsoft Rocketbox avatar (MIT) on a Rapier **kinematic character controller** (steps, slopes, snapping),
  a locomotion state machine with root-motion start/stop/turn clips (walk, jog, run, sprint), coyote-time jump, **ragdoll** on hard hits and a get-up blend.
- **Extras VILA does not have:** motorbike, ragdoll, root-motion locomotion, planar water reflection, CSM, AgX/N8AO grade, speed blur,
  dynamic resolution, runtime mesh merge + LOD, and an optional Google Photorealistic 3D Tiles layer (local only).
- **What VRSA lacks vs VILA:** LiDAR terrain and heights, aerial-photo roofs, real trees/lamps/boats/landmarks, the church, traffic, pedestrians,
  police, missions, HUD/minimap/map, radio, rain, skids, deformation.

## 2. Side-by-side (same camera, midday)

| Place | VILA | VRSA |
|---|---|---|
| Praça (-20,3,28) → obelisk | ![](merge-notes/vila_praca.png) | ![](merge-notes/vrsa_praca.png) |
| Riverfront (200,3,45) → south | ![](merge-notes/vila_riverfront.png) | ![](merge-notes/vrsa_riverfront.png) |
| Marina (165,9,-150) | ![](merge-notes/vila_marina.png) | ![](merge-notes/vrsa_marina.png) |
| Lighthouse (-15,4,915) → (-57,16,865) | ![](merge-notes/vila_lighthouse.png) | ![](merge-notes/vrsa_lighthouse.png) |
| Aerial over the town | ![](merge-notes/vila_aerial.png) | ![](merge-notes/vrsa_aerial.png) |

What the pictures show:
- **Praça:** VILA has the real church front, the obelisk with its lantern, the arcades and the radial calçada in the right place. VRSA has
  rows of trees and benches and a crisper cobblestone texture, but generic buildings and a stand-in obelisk.
- **Riverfront/marina:** VILA has all 243 boats, pontoons and palms where they really are. VRSA has empty reflective water and plain pontoons.
- **Lighthouse:** VILA has the striped lighthouse, the real pines and olives and the LiDAR ground. VRSA has no lighthouse in view, blobby trees and a flat brown ground.
- **Aerial:** VILA has the real height variety and the photo roof colours, and Spain across the river. VRSA's roofs are uniform orange at uniform heights,
  but it has the nicer cloud sky and water reflection.

## 3. Performance (same viewpoints, uncapped)

| Place | VILA fps · draw calls · triangles | VRSA fps · draw calls · triangles |
|---|---|---|
| Praça | 61 · 1962 · 20.6 M | 117 · 1683 · 4.4 M |
| Riverfront | 65 · 1952 · 21.3 M | 175 · 902 · 2.6 M |
| Marina | 67 · 1886 · 19.9 M | 206 · 468 · 1.9 M |
| Lighthouse | 61 · 2174 · 27.7 M | 131 · 1010 · 4.7 M |
| Aerial | 59 · 2190 · 24.1 M | 122 · 1347 · 3.8 M |
| Load (dev server) | 16 s | 10 s |

VILA pushes **20-28 million triangles per frame** (all passes: shadow + AO + main) and sits at ~60 fps on an RTX 4060.
VRSA renders 5-10× fewer triangles. Before heavier materials go onto VILA, its triangle budget has to come down
(trees and the shadow pass are the first suspects). VRSA's `optimize.js` (merge by material + meshoptimizer LOD) is meant for this.

## 4. Driving test (scripted, real time, same script for both)

Riverfront avenue straight, flat out, then brake; full right lock at 60 km/h for 1.5 s; handbrake + left at 60; crash into a building.

| | VILA hatchback (1250 kg, 72 kW, RWD) | VRSA car (sports car, torque curve, 6 gears) |
|---|---|---|
| 0-50 km/h | 6.2 s | 1.1 s |
| 0-100 km/h | 12.9 s | 2.8 s |
| Top speed within 430 m | 125 km/h | 183 km/h |
| 100-0 braking | 48.7 m (0.81 g) | 23.3 m (1.71 g) |
| Full lock at 60 km/h | **spins out**: 88° slip, ends going backwards at 19 km/h | holds the line: 8° slip, 2.7 g lateral, keeps 51 km/h |
| Handbrake + steer at 60 | 167° spin | only 55°, car stops dead |
| Crash | 66 km/h into a wall: 10 km/h after 1 s, 0.8 m rebound, stays upright | 20 km/h into a praça bench: stays upright (no clean wall hit in this run) |

Verdict: VILA's car is realistic in straight-line numbers but loses the rear the moment you steer hard (the "driving feels bad" problem).
VRSA's car never loses grip and brakes at 1.7 g: too much grip to be realistic. The port should take VRSA's
tyre, steering and gearbox model and tune it for a believable hatchback (≈1 g braking, ≈1 g cornering, controllable handbrake slides).

## 5. Walking test

| | VILA (dynamic capsule, setLinvel) | VRSA (kinematic controller + root motion) |
|---|---|---|
| Walk | 4.5 m/s (a jog, there is no walk) | 1.4 m/s walk · 3.4 m/s jog |
| Sprint | 8.4 m/s | 6.4 m/s |
| Time to 90 % speed | 0.07-0.12 s (instant) | 1.2-1.9 s (weight and start animations) |
| Stopping | 0.1 m in 0.17 s (stops dead) | ~1 m in 0.9 s (stop animation) |
| Standing jump | did not fire in the test (0 m) | 0.57 m, 0.66 s |
| Running jump | 0.69 m high, 6.8 m long | 0.59 m high, 3.4 m long |
| Sprinting into a wall | stops cleanly | slides along the wall (expected for a KCC) |
| Bobbing / stalls | none | none |

## 6. System by system

| System | Better visually | Better in data/accuracy | Better to play | Why |
|---|---|---|---|---|
| Map & data | VILA | **VILA** | VILA | OSM + LiDAR heights + aerial roofs + real trees/lamps/boats/landmarks vs OSM only |
| Terrain | VILA | **VILA** | VILA | 2024 LiDAR DTM (quays, slopes) vs flat plane |
| Buildings / facades | VRSA (facade look) | **VILA** (heights, pitches) | — | VRSA facades are crisper; VILA's geometry is the real one |
| Roofs | **VRSA** (tile material) | **VILA** (colour/kind from photo) | — | VRSA tile shading fed with VILA's roofs.json |
| Ground / calçada | **VRSA** | VILA (masks, kerbs, terrain) | — | VRSA calçada texture on VILA's ground masks |
| Roads | tie | VILA | — | both PBR asphalt; VILA follows the terrain |
| Trees | **VILA** | **VILA** | VILA | real crowns/heights, archetypes, wind; VRSA's are generic blobs |
| Water | **VRSA** (reflection) | VILA (real shoreline, salt pans) | — | VRSA reflection on VILA's polygons; reflection must stay cheap |
| Sky & lighting | **VRSA** (CSM, AgX grade) | — | — | VILA has the continuous day/night cycle, VRSA has the look; merged: VRSA look + cycle + moon |
| Night lights | **VILA** | **VILA** | VILA | 3.5k real lamps with halos |
| Post-processing | **VRSA** | — | — | N8AO + AgX + grade + bloom + SMAA |
| Physics | **VRSA** | — | **VRSA** | KCC + ragdoll + tuned vehicle; VILA's heightfield + building colliders stay |
| Driving feel | **VRSA** | — | **VRSA** | see section 4 |
| Vehicle models | VILA (open licence) | — | — | VRSA's car model has an unknown licence and cannot go in |
| Character | **VRSA** | — | **VRSA** | root-motion locomotion, ragdoll; see section 5 |
| Traffic | **VILA** | VILA | VILA | VRSA has none |
| Pedestrians | **VILA** | VILA | VILA | VRSA has none |
| UI / HUD / map | **VILA** | VILA | VILA | pt-PT HUD, minimap, map, street names |
| Audio / radio | **VILA** | — | VILA | VRSA's engine sound is switched off |
| Gameplay | **VILA** | — | VILA | missions, police, wanted level |
| Motorbike | **VRSA** (only one that works) | — | VRSA | VILA's `motorcycle.ts` is unused |

## 7. Recommendation

**One stack: VILA's** (Vite + TypeScript + three r187 + Rapier, this repo). It already has the data and the gameplay; VRSA uses the same
three/Rapier versions, so its systems port in as TypeScript modules. `public/world/` stays exactly as it is and decides every position and size.

**Port from VRSA into VILA**, one commit each, in this order:
1. **Physics & driving:** VRSA's vehicle model (torque curve, gears, tyre/steer model, anti-roll, handbrake) inside VILA's `Car` class.
   Keep VILA's terrain heightfield, building colliders, deformation, traffic and police, tuned for a hatchback.
2. **Character & movement:** VRSA's kinematic controller + root-motion locomotion + jump + ragdoll in VILA's `Player`; Rocketbox (MIT) and UAL (CC0) clips only.
3. **Lighting / post / sky:** VRSA's CSM sun, AgX + N8AO + grade, fed by VILA's **continuous day/night cycle**, with a **moon**
   (moonlight, moon disc, stars) and VRSA's HDRI looks blended through the day.
4. **Building materials:** VRSA's facade and **clay-tile roof** shading on VILA's LiDAR geometry and roofs.json colours/kinds.
5. **Ground:** VRSA's **calçada** sidewalks and praça pattern on VILA's ground masks and kerbs.
6. **Trees:** keep VILA's (they are better); only share the shading/grade.
7. **Vehicle models:** keep VILA's openly licensed cars; only add open-licence models.
8. **Effects:** water reflection (on a budget), speed blur, dynamic resolution, the motorbike as an extra vehicle.

**Keep from VILA unchanged:** all data, terrain, trees, lamps, boats, landmarks, church, traffic, pedestrians, police, missions, HUD/map, radio, rain, skids.

**Cannot come across:**
- **Google 3D scan:** it needs a secret API key in the browser and Google's terms forbid baking it, so it cannot run on GitHub Pages.
- **`ferrari.glb`:** unknown licence.
- **Mixamo clips:** Adobe licence, not CC; they get replaced by UAL/Rocketbox equivalents.
- **The Panigale bike model:** it is CC-BY 4.0 and may come in with credit in the README.

**Performance rule for every port:** fps measured at the 4 places before/after; no port may lower fps. VILA's triangle count gets cut first so the heavier look fits.

## 8. Push access

This PC is not logged in to GitHub. Diogo must add the friend as a collaborator on `DiogoSalvador09/vilagta`; then run `gh auth login` on this PC.
Until then, ports stay as local commits on a branch and are not pushed.
