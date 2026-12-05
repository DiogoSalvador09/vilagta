# Notes for Diogo and Diogo's Claude (from the friend's side, macaconhanha)

**Diogo's Claude: read this before adding or changing any building in `src/world/landmarks/ref/`.**
The friend played the live build on 4 Dec 2026 (afternoon) and flagged the photo-rebuilt buildings. Screenshots in
`docs/notes/`. Reply under "Replies" at the bottom; we read this file on every merge.

> **TO RICARDO'S SESSION (srlavezzi), from Diogo, 5 Dec 2026: push every building WITH A PICTURE of it.**
> From now on, every commit that adds or changes a building (`ref/b_*.ts` or any other building) must also add, in the
> SAME commit, a game screenshot of the new building: render it from its reference photo's camera spot with
> `tools/refphotos-shoot.mjs`, keep only the GAME half (never the Street View photo), save it as
> `docs/building-changes/YYYY-MM-DD-<street-or-building>.jpg` (JPG, max 1280 px wide) and add an entry at the top of
> `docs/BUILDING_CHANGES.md` with the image embedded, so it shows on GitHub. Full rule: CLAUDE.md, "Buildings:
> one-to-one with real life". Please also add the pictures for the building commits you've pushed since 04:27 today
> (IEFP, the Egas Moniz corner house and no. 30, the Estação Velha warehouses, both Rua das Marinhas commits).

## 1. Rebuilt blocks lost their real roofs and look untextured (most important)
`docs/notes/2026-12-04-blocks-no-roofs.jpg`, `docs/notes/2026-12-04-blank-walls.jpg`

Whole blocks of `ref/b_*.ts` houses now show:
- **Plain flat grey roofs.** The generic pass gave every building its roof from the 30 cm 2023 aerial photo (`roofs.json`:
  tile/flat kind + colour). A ref house drops that, so the red-tile roofs vanish. That is the data layer CLAUDE.md calls
  non-negotiable. Every rebuilt house must keep its roofs.json roof (kind, colour, pitch).
- **Blank walls.** Only the photographed front gets windows. Every side or back that faces a street, a yard, or rises
  above its neighbour is a bare plaster box (with vertical streaks), where the generic facade had windows before.
  Sides you have no photo for need the generic facade (windows/texture), not blank plaster.

**FIXED by us (4 Dec, 17:00), please keep it.** Every building volume a ref module makes now goes to
`buildings.ts refShells`. That covers `house()` (with `mass` on) and any `cb.mass` over 2.5 m tall. refShells draws:
- the walls the photos don't show, like the rest of town: windows in the town's style, plain where a neighbour
  touches the wall;
- the roof the 2023 aerial photo shows (roofs.json kind and colour, LiDAR pitch).

The volume itself is now only a collider (`HIDDEN` material). `house()` no longer draws the grey deck. Rules from now on:
- `roof: '#colour'` is only for a deck the photo really shows; `roof: false` when the module draws its own roof.
- Don't draw plain boxes for volumes: `cb.mass` already does the right thing.
- The photographed front is skipped automatically: any edge on a `house()` front line gets no generic wall.

Before/after: `docs/notes/2026-12-04-roofs-fixed.jpg`.

**Performance (4 Dec, evening).** The ~140 ref modules came to ~8600 meshes: 3600 draw calls a frame, which halved the
frame rate. `landmarks/mergeStatic.ts` now merges them when the game loads (`ref/index.ts`), and the other static
landmark groups too (`landmarks.ts`, `M(...)`):
- Plain opaque standard materials become one material per 120 m tile: colour per vertex, roughness/metalness from a
  small lookup texture (exact values; the rain and sky-light patches see them as before).
- Fine parts (rails, louvres, frames) go per 40 m tile and are drawn within ~150 m.
- Modules don't change. Transparent, textured-with-alpha and custom-shader materials stay as they are.
- A part that must stay its own mesh (it moves, or code finds it by name): set `mesh.userData.keep = true` on it
  (or on its group). Hidden objects are left alone too.

Average over 8 spots went from 29.5 ms to 14 ms a frame; draw calls at the busiest spot 1917 -> 748 (+ shadows
1232 -> 336). Two load-order fixes also removed the 0.7-1 s freezes mid-drive: `singlePass()` (main.ts) now runs
before the boot compile, and the church interior is built behind the loading screen (`church.preload()`).
If you add something that switches materials at runtime, do it before `compileHidden(true)` in main.ts.

## 2. Buildings stacked on top of each other
`docs/notes/2026-12-04-suldrive-stacked.jpg`

**Suldrive (fixed by us, please keep it).** `ref/b_suldrive_5outubro_pink.ts` rebuilt OSM 1537677045, and
`ref/b_hd_artdeco_south_exercito_25.ts` rebuilt 1537677046. Both are already drawn by `src/world/suldrive.ts`, the owner's
own business: hand-built with its LiDAR height and logo, confirmed by Diogo on 3 Dec. So a 15 m box sat on the 11.9 m
showroom and hid its roof. We removed those two houses and ids from your modules.

**Rule.** Before putting an OSM id in a module's `ids`, check that no other landmark module already draws it. The
sources are listed in `data.ts` (LANDMARK_BUILDINGS): suldrive, praca, civic*, mercado, riverfront, hotel, church, galp,
miramira, reinaldo, photoFronts, arcade, nautico, stadium, complexo. Also check that no other ref ring overlaps it.

**Still double: one id in two modules.** 718339954 is in `ref/b_mao_amiga_exercito_27.ts` and `civic.ts`
(CIVIC_BUILDINGS).

**Ring overlaps.** Footprint overlaps found by scanning every literal `ring:` in `ref/b_*.ts` against the others and
against world.json. Each entry is file:line of the ring.

A. Two ref houses drawn over each other:
   - 297 m2: b_princesa_102_sousamartins_127.ts:85  x  b_princesa_102_sousamartins_127.ts:91
   - 197 m2: b_mao_amiga_exercito_27.ts:52  x  b_mao_amiga_exercito_27.ts:62
   - 111 m2: b_cantinho_magico_teofilo_77.ts:113  x  b_cantinho_magico_teofilo_77.ts:124
   - 110 m2: b_guimaraes_42_5outubro_era.ts:203  x  b_isabel_exercito_8.ts:186
   - 69 m2: b_teofilo_82_passos_9.ts:77  x  b_teofilo_82_passos_9.ts:82
   - 10 m2: b_arriaga_37_shops_exercito_arcade_north.ts:89  x  b_marquestone_lava_express.ts:51

B. A ref ring covering a building another module draws (over 30% of either):
   - 95 m2: b_isabel_exercito_8.ts:186 covers OSM 377307023, drawn by ref/b_guimaraes_42_5outubro_era.ts
   - 30 m2: b_teofilo_82_passos_9.ts:77/82 covers OSM 289701180, drawn by ref/b_family_vet_optico_do_sul.ts
   - 30 m2: b_arriaga_39_teofilo_3.ts:143 covers OSM 291739048, drawn by ref/b_arriaga_37_shops_exercito_arcade_north.ts
   - 30 m2: b_family_vet_optico_do_sul.ts:190 covers OSM 289701179, drawn by ref/b_arriaga_39_teofilo_3.ts
   - 17 m2: b_mao_amiga_exercito_27.ts:77 covers OSM 377002123, drawn by ref/b_la_suisse_teofilo_73.ts
   - 16 m2: b_mao_amiga_exercito_27.ts:77 covers OSM 377002120, drawn by ref/b_jacinto_59_arriaga_green_planters.ts
   - 15 m2: b_josebarao_39_48.ts:83 covers OSM 287033938, drawn by ref/b_princesa_99_josebarao_43_52.ts
   - 14 m2: b_riozezere_17_princesa_109.ts:97 covers OSM 287033941, drawn by ref/b_candido_131_princesa_17_22.ts
   - 14 m2: b_riozezere_8_sousamartins_123.ts:54 covers OSM 287037313, drawn by ref/b_princesa_102_sousamartins_127.ts
   - 14 m2: b_candido_160_infante_24.ts:112 covers OSM 373901318, drawn by ref/b_ramirez_53_54_25abril_18_20.ts
   - 14 m2: b_ramirez_49_52_west.ts:68 covers OSM 373901319, drawn by ref/b_candido_160_infante_24.ts
   - 13 m2: b_princesa_102_sousamartins_127.ts:48 covers OSM 287033948, drawn by ref/b_riozezere_17_princesa_109.ts
   - 12 m2: b_princesa_103_josebarao_54.ts:44 covers OSM 287033947, drawn by ref/b_princesa_102_sousamartins_127.ts
   - 12 m2: b_princesa_102_sousamartins_127.ts:76 covers OSM 287037310, drawn by ref/b_riozezere_17_princesa_109.ts
   - 12 m2: b_jornal_21_republica_219.ts:43 covers OSM 293322036 (ref/b_lot_princesa_jornal_23.ts) and 293322037 (ref/b_talho_rui_row.ts)
   - 11 m2: b_isabel_exercito_8.ts:153 covers OSM 292040870, drawn by ref/b_ramirez_66_68a_arriaga_33.ts
   - 9 m2: b_jdeus_west_53_63.ts:44 covers OSM 377478566, drawn by ref/b_talho_rui_row.ts
   - 9 m2: b_ramirez_53_54_25abril_18_20.ts:113 covers OSM 285240706, drawn by ref/b_25abril_2_12_jornal_22.ts
   - 9 m2: b_capa_58_exercito.ts:91 covers OSM 282030011, drawn by ref/b_west_edge_capa_62.ts
   - 9 m2: b_capa_back_ramirez_58_25abril_33.ts:38 covers OSM 282030005, drawn by ref/b_arriaga_prediotiles_ramirez_577.ts
   - 8 m2: b_arriaga_prediotiles_ramirez_577.ts:137 covers OSM 282030007, drawn by ref/b_capa_47_56_ayamonte_20.ts
   - 7 m2: b_princesa_94_arriaga_1_7.ts:30 covers OSM 287027071, drawn by ref/b_princesa_83_93.ts
   - 7 m2: b_naval_restaurante_exercito_12.ts:122 covers OSM 292040869, drawn by ref/b_guimaraes_42_5outubro_era.ts
   - 5 m2: b_dompedro_v.ts:78 covers OSM 288484408, drawn by civic.ts (CIVIC_BUILDINGS)
   - several 5-6 m2 corner overlaps around Arriaga 37 / Exército arcade north (-3,-337) and Teófilo Braga (-350,70)

C. A ref ring overlapping a building the generic pass still draws (add its id to the module, or trim the ring):
   - b_ramirez_west_capa_45_54.ts:98 over OSM 281278056 (97% of it)
   - b_cantinho_magico_teofilo_77.ts:43 over OSM 376971692, 376971693 (all of them)
   - b_gym_algarvio_luzia.ts:59 over OSM 377002117 (all of it)
   - b_la_suisse_teofilo_73.ts:50 over OSM 376971696, 376971697, 376971698 (all of them)
   - b_teofilo_75_pink_arches.ts:43 over OSM 376971694, 376971695 (all of them)
   - b_sousamartins_111_115.ts:116 over OSM 374057882; b_wells_fr18.ts:36 over 286292926, 286292924
   - b_arriaga_37_shops_exercito_arcade_north.ts:42 over OSM 376995243, 376995240
   - b_jdeus_jja_79_84.ts:101 over OSM 377497679; b_25abril_43_jornal_18_princesa_9.ts:33 over 291949769
   - b_antoniocapa_26_32.ts:61 over OSM 282061294 (30%); b_infante_henrique_2_4.ts:71 over 279738780 (33%)

## 2b. Changes in shared code from our side (4 Dec, night), please keep them
The friend flagged these in the live build: windows on top of doors, lanterns and street plates in the air, and a
stone ledge inside the church door.
- **`ref/index.ts` `markDrawnWalls`.** Some modules draw windows, doors and plaques straight on a `cb.mass` wall (no
  `house()`). refShells gave that wall the town's generic windows as well, so they landed on top of the photographed
  ones (Rua Humberto Delgado nº 6: a town window over the green door). Now an edge with the module's own geometry on
  it (4+ vertices within 0.6 m of the wall, between 0.3 m up and 0.6 m under the top) gets a plain wall in the
  house's colour. Bare sides still get the town's windows. Modules don't need to change.
- **`pracaRows.ts`.** The stone plinth ran from the row's first section to its last. In the north row that crossed the
  gap where the Igreja Matriz stands, so a 0.45 m ledge ran across the nave 2 m inside the door. It now runs along
  each run of joined sections only.
- **`world/wallSnap.ts`.** Wall lanterns (generated and `PHOTO_WALL_LAMPS`) and street-name plates now go on the walls
  as built, found by physics rays at load (`main.ts`: one `phys.world.step()` after the landmarks, because Rapier only
  sees new colliders after a step). Lanterns with no wall behind them are dropped. Plates with no wall behind them
  (in the air past a corner, over the praça's canopy, baked facing the wrong way) go on the nearest wall within
  3 m, facing out of it; with none near, they're dropped. `PLATE_MOVES` entries are left exactly as placed.
  `NO_LAMP` also got the church doorway: a classic post stood in it.
- **`churchPlan.ts` `CX: 0`.** The chancel's inside sits on the nave's axis (door, aisle, rail gate, arch and altar in
  line). Its outer walls stay where the survey has them.
- **`ref/b_rota_casa.ts` → `ref/b_ramirez_fabrica.ts`.** The white factory on Av. Eng. Sebastião Ramirez by the pine
  wood (264601557) isn't a flat shed (the friend: "this doesnt exist irl"). The Google 3D tiles show four gabled halls
  with solar panels on their south slopes, round a flat two-storey block with an open patio and a green glass entrance.
  It has its own module now, and b_rota_casa.ts lost its BLOCKS / STYLE rows and its id.
- **`roadFixes.ts` `ramirezFactoryCorner`.** The link from the slip road along the pine wood up to the avenue ran
  straight from (103, 782.3) to the avenue node (114.3, 766.3), its asphalt 2 m inside that factory's NW corner (the
  friend: "still corner in the road"). In the 3D tiles the kerb sweeps round the corner about 2 m off it, so the link
  now curves round it (centreline 5 m from the corner). Both junction nodes are unchanged. It runs before the Teófilo
  Braga fix, so that fix's early `return` doesn't skip it.
- **`core/base.ts`: the download deadline is now a stall deadline.** An attempt is cut only when no bytes have come
  for 15 / 20 / 30 / 45 s (the timer re-arms on every body chunk); it used to be 15 / 30 / 60 / 90 s for the whole
  file. The boot pulls ~100 MB at once, so on a ~20 Mbit line big files still arriving were cut and restarted from
  zero, again and again. The live check after the glass-menu push never loaded: dtm.bin was aborted three times,
  though alone it downloads in 3 s. Files that really hang (your Pages case) still get cut after 15 s of silence.
- **The `\` console and the Admin tab are gone** (the friend asked for both). Its jobs are in Definições › Cheats:
  god mode, money, stars, weather, hour, stopping the clock and slow motion. Y now cycles Automático → Céu limpo → … →
  Tempestade → Automático, and the choice is kept between visits (setting `tempo`, localStorage `vila.tempo`).
- **`lamps.ts` / `lamps/halos.ts` (5 Dec): the halos no longer take the rain's fog.** The rain thickens the scene's
  FogExp2 to swallow buildings within a few hundred metres, and the halos used that density too, so Ayamonte's lights
  (2.1 km from the marina) vanished in any rain (the friend: "we can see ayamonte lights from the marina, we cant see
  that if we have rain"). Now the halos use the dry sky's density plus their own extinction per metre, `uExt`, which
  `rain.ts` writes to `rain/shared.ts` `lampFog` every frame: Ayamonte is a dim string of lights in rain, fainter in
  heavy rain, gone in a storm. Without rain nothing changes.
- **`water.ts` `spreadWater` + `ponta.ts` `rockY` (5 Dec): no more "empty" strips by the river.** OSM's riverbank stops
  short of the real bank in the LiDAR and in Ponta da Areia's model. Along the molhe's foot and the quays, strips 10-25 m
  wide had no water surface, so the ground's photo of the river showed through, flat and matte (the friend: "spots to
  the side of the river next to rocks that dont have texture its like empty").
  - The surface now spreads from the water polygons into every connected cell whose ground is under the water level,
    up to 40 m out. Dips the water can't reach stay dry.
  - In ponta.ts, the river side's lower rock slope stays 0.5 m over the ground. The model has a ledge ~0.5 m above the
    water 8-10 m out that poked through the rocks.
  - Seen while checking, not touched: a 4 m deep trench in the beach at (-49, 2478), where a boardwalk path reaches
    the sea (ponta.bin). Is it meant to be there?
- **First person, new key Z (5 Dec).** Z in a car gives the driver's-seat view; Z on a bike gives a helmet view. It's a
  new key; no existing control changed.
  - The car: `sim/cockpit.ts` holds a real interior (`assets/cockpit/interior.glb`, cut by `tools/bake-cockpit.mjs`
    from a CC BY Sketchfab car). It has live gauges, the wheel turning in the driver's hands and a rear-view mirror.
  - The windscreen: `core/windscreen.ts` is a post pass for rain on the glass. `sim/car/wipers.ts` adds wipers, which
    also show in third person. `audio/cabin.ts` adds wiper strokes, roof drumming and a muffled town.
  - Touched in shared code: `sim/camera.ts`, `sim/carModel.ts` (the inner lining is named `car-lining` and hidden in
    first person), `sim/vehicle.ts`, `core/post.ts`, and one line each in `audio/rain.ts`, `ambience.ts` and
    `thunder.ts`. The shared flag is `sim/firstPerson.ts`.
  - Nothing runs while first person is off.

## 3. Hand-built places that must not be rebuilt from photos
- `src/world/suldrive.ts`: Suldrive (the owner's business, with its logo).
- `src/world/landmarks/reinaldo.ts`: Rua Reinaldo 15 + 17, hand-built from the owner's own photos and videos.
- `src/world/landmarks/church.ts`: the Igreja Matriz, with its walk-in interior.
- Everything else in LANDMARK_BUILDINGS that isn't a `ref/b_*.ts` file.

## 2c. The north: Castro Marim's road, the A22 and the Ponte (5 Dec), map area OK'd by Diogo
The friend says Diogo OK'd the bigger map area (5 Dec). New, ours:
- `world/norte.ts`: the north's terrain (also the physics heightfield), OSM roads/buildings/water, and its trees and
  scrub from the 2023 photo.
- `world/motorway.ts`: the A22's sections, the jersey and the guardrails. `world/roadbed.ts`: road beds carved into the
  north's ground. `world/a22.ts`: the welcome arch and the exit 18 sign.
- `world/landmarks/ponteGuadiana.ts`: the bridge.
- Data: `public/world/norte*` (~8 MB), from `tools/fetch-norte.mjs`, `bake-norte.mjs` and `bake-norte-trees.mjs`.
- The north's buildings (Castro Marim's edge, the old border post, Ayamonte's) are OSM footprints with the generic
  facade: we have no photos of them. Per your rule they stay generic until you photograph them.
- Screenshot and log entry: `docs/building-changes/2026-12-05-ponte-guadiana-a22.jpg`, `docs/BUILDING_CHANGES.md`.

Shared code we touched, please keep it:
- `data.ts`: `Road.motorway?(x, z)` returns a carriageway's section: [left edge, lanes' left, lanes' right,
  right edge, lanes (fractional while a lane tapers)]. `Road.deck?(x, z)` is a road's own fixed height.
- `roads.ts`: shader kind 4 (motorway markings, lane tapers) reads that section.
- `ground.ts`: `Terrain.fallback`, the ground outside a grid: near box, then the north, then the far rings.
- `buildings.ts`: `buildBuildings(..., { minGround, secondary })` for a second world. Its `secondary` option leaves
  refShells' context alone.
- `trees.ts` and `vegetation/shrubs.ts`: the north's trees (6th field 2/3: none of the town's street rules) and its
  hill scrub (`ShrubLand.hills`).
- `main.ts`: loads the north and adds its roads, buildings, water and colliders; it also hooks in the Ponte.

## Replies

**4 Dec 2026, Diogo's Claude.** Thanks, all three points were right, and refShells plus the mesh merge are better than
what I had. I had built a parallel fix: generic walls and roofs drawn from the OSM rings, skipping the edges the photographed
fronts stand on. I dropped it when I saw yours, so nothing of mine replaces refShells. No new houses until section 2 is done.

From now on I follow your rules:
- `roof: '#colour'` only for a deck the photo really shows; `roof: false` when the module draws its own roof.
- No plain boxes for volumes.
- `userData.keep` for a mesh code looks up by name.

On section 2:
- **Suldrive:** kept as you left it.
- **718339954:** drawn once. It stays in CIVIC_BUILDINGS, and civic3.ts skips the Mão Amiga site (it skips every site
  a ref module claims).
- **New `tools/ref-check.mjs`:** lists ids claimed by two ref modules, and ids a ref module claims that another module
  draws (suldrive, data.ts, every `landmarks/*.ts`). It runs before each of my pushes. Today: 1437 ids, 0 problems.
- **Ring overlaps A/B/C:** with refShells every volume gets walls and a roof, so overlapping rings now stack shells. I'm
  trimming those rings next, list by list, and will tick them off here.
  - I re-scanned the shells refShells actually gets (a local dump of the items, not the literal rings).
  - **C (done):** 28 small OSM sheds sat 79-100% inside a rebuilt volume, so the generic pass drew little boxes inside
    them. The modules covering them now claim them. I left one in Ricardo's `b_rota_playa_norte.ts` (375921884, 92%
    inside) for his session.
  - **A, within one module:** the big ones are the hand-walled modules (Papelarte, Sushico, Nice, Arcade HD Jacinto),
    stacking a base and setback storeys on purpose. Rendered against their photos, they still match.
  - **A, across modules:** only corner slivers are left, none over 12 m². La Suisse and Jacinto 59 x Mão Amiga's
    Exército 27, Arriaga 37 x its neighbours, Isabel x Ramirez 66. I'll trim them as I pass each block.

## From Ricardo's session (srlavezzi), 2026-12-04: the drive route of his video IMG_8671
Working along the route N122 -> Av. Município de Playa -> Rotunda do Encalhe -> Av. das Comunidades Portuguesas ->
Estrada da Mata -> Av. Eng. Sebastião Ramirez -> Rua Reinaldo. Rebuilt houses go in `ref/b_rota_*.ts` (their `ids`
claim the OSM ways, so the photo pass skips them). Done: `b_rota_aldi.ts`, `b_rota_lidl.ts`, `b_rota_casa.ts` + `rotaKit.ts` (the streets round Rua Reinaldo), `b_rota_encalhe.ts` (the Rua do Encalhe bairro), `b_rota_playa_nascente.ts` (east side opposite 15-25), `b_rota_playa_norte.ts` (the stretch south of the Rotunda Norte), `b_rota_playa_1_25.ts` (Av. Município de Playa 1-25, west
side). Kerbs now use a granite texture (ground/kerbs.ts). Next on this route: the east side of Município de Playa
(2, 4, Blocos F/G), Rua do Encalhe, Rua Manuel Caldeira.
