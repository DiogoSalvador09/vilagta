# Building changes

Every change to a building in the game gets an entry here, **newest first**, with a screenshot.
This is mandatory: see "Buildings: one-to-one with real life" in [CLAUDE.md](../CLAUDE.md).

How to add one:

1. Screenshot each changed building in the game, from the same spot as its reference photo
   (`tools/refphotos-shoot.mjs`, crop to the game half: never commit the reference photos themselves).
2. Save it as `docs/building-changes/YYYY-MM-DD-<street-or-building>.jpg` (JPG, max 1280 px wide, under ~300 KB).
3. Copy the template below to the top of the list, fill it in, and commit it with the change in the same commit.

```markdown
### YYYY-MM-DD · <street / building name>
- **Changed:** <what changed, in one or two lines>
- **Files:** `src/world/landmarks/ref/b_<name>.ts`
- **Built from:** <photos used: Diogo's ref shots / Mapillary / Commons / ...>
- **Commit:** <commit subject>

![<street / building name>](building-changes/YYYY-MM-DD-<street-or-building>.jpg)
```

---

<!-- New entries go here, newest first. -->

### 2026-12-12 · Shop interiors behind the shop windows (whole town)
- **Changed:** shop windows show a real shop inside that matches the shop's kind from the place list (café, clothes, bank, pharmacy, supermarket...), interior-mapped so the room shifts as you walk past; lit by day, brighter at night. Generic buildings: `shopRoom()` in the facade shader. Photo-rebuilt and civic buildings: their shared glass material (`shopGlass.ts`), only on ground-floor glass at a listed shop's front. Top two rows: before | after on Rua Dr. Teófilo Braga; bottom: Crédito Agrícola up close (after).
- **Files:** `src/world/buildings.ts`, `src/world/facadeTextures.ts`, `src/world/shopGlass.ts`, `src/world/landmarks/civicKit.ts`, `public/assets/textures/facade/interior0.jpg`, `interior1.jpg`, `interiors.json`, `tools/fetch-shop-interiors.mjs`, `tools/bake-shop-interiors.mjs`
- **Built from:** 26 open-licence shop-interior photos from Wikimedia Commons (credits in README); shop kinds and positions from `public/world/shop-signs.json`. No building's shape, colour or openings changed.
- **Commit:** Shop interiors behind the shop windows

![Shop interiors](building-changes/2026-12-12-shop-interiors.jpg)

### 2026-12-10 · EN125 stone cottage: real rubble stone

- **Changed:** 374538421 was 'faced in rubble stone', but the stone material rendered as a flat brown wall. Now a rubble texture of irregular beige / ochre / grey stones in pale mortar, as Street View shows. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_en125_t3.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** EN125 stone cottage: real rubble stone: rebuilt front by front from Google Street View pano (-1104.5, 275.6) heading 164, 2026-05 (reference only, not committed)

![EN125 stone cottage: real rubble stone](building-changes/2026-12-10-rubble.jpg)

### 2026-12-10 · Tennis club on Duarte Pacheco: shrub clumps and the mesh fence, not a green slab

- **Changed:** My round 19 drew the hedge as a flat clipped box across the view, which read as a green slab on the pavement. Street View (round 66): loose shrub clumps with gaps in front of a ~2.4 m green weld-mesh fence on posts round the courts. Now clumps, with the fence behind them. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r19.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Tennis club on Duarte Pacheco: shrub clumps and the mesh fence, not a green slab: rebuilt front by front from Google Street View pano (-90.9, 811) heading 254, 2026-05 (reference only, not committed)

![Tennis club on Duarte Pacheco: shrub clumps and the mesh fence, not a green slab](building-changes/2026-12-10-tennis-hedge.jpg)

### 2026-12-10 · West strip: big traced blocks lying across several rebuilt houses removed

- **Changed:** Five machine-traced blocks each overlapped several rebuilt houses by 10-50%, so no single check caught them, but summed they lay 58-92% over the houses: big beige roofs and a flat slab laid across the real red roofs on the EN125 west (x -1700..-1820). Dropped, along with OSM 281794247 (99% covered in sum) and 375950029 (87%). Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_dedupe_covered.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** West strip: big traced blocks lying across several rebuilt houses removed: rebuilt front by front from data/audit/agent/a12: overlaps summed over every rebuilt house

![West strip: big traced blocks lying across several rebuilt houses removed](building-changes/2026-12-10-dedupe-sum.jpg)

### 2026-12-10 · Playa villa 705776575: round arches, not stair-stepped

- **Changed:** The arcade and loggia arches were built from 12 / 14 flat slices, which read as jagged stair steps (Diogo: 'bugged builds'). Now 48 / 56 slices: smooth round arches, nothing else changed. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_playa_villa_575.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Playa villa 705776575: round arches, not stair-stepped: rebuilt front by front from round-65 audit render vs Google Street View pano (-1023.9, -206.6) heading 336 (reference only, not committed)

![Playa villa 705776575: round arches, not stair-stepped](building-changes/2026-12-10-villa575.jpg)

### 2026-12-10 · The ciclovia is no longer raised

- **Changed:** Diogo: 'some parts of the ciclovia are raised'. The red lane sat at the sidewalk slab's height everywhere in town, but kerbs.ts drew only a 2.4 m slab with a ramp down right behind the lane, and none at side streets: 243 of 964 lane points stood 0.1-0.17 m proud. Now the EN125 and Av. Municipio de Playa get a 4.3 m slab (lane + ~2 m of calçada beyond, as Street View shows), and the lane takes its height from the slab as drawn (main.ts hands en125Lane the sidewalks mesh), at least road height where it crosses a side street. 21 points left, <= 0.09 m except one. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/ground/kerbs.ts, src/world/en125Lane.ts, src/main.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** The ciclovia is no longer raised: rebuilt front by front from data/audit/lane-raise.mjs (lane height vs the ground beside it, live game)

![The ciclovia is no longer raised](building-changes/2026-12-10-lane-flush.jpg)

### 2026-12-10 · Rua da Garça Real: the field's wire fence along the street, not across the field

- **Changed:** My round 13 drew the timber-post wire fence diagonally across the field, its first posts standing on the pavement. Street View (round 64): it runs parallel to the street ~5 m out on the field side; moved there. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_walls.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Garça Real: the field's wire fence along the street, not across the field: rebuilt front by front from Google Street View pano (-1185.3, -116.3) heading 207, 2026-05 (reference only, not committed)

![Rua da Garça Real: the field's wire fence along the street, not across the field](building-changes/2026-12-10-garca-fence.jpg)

### 2026-12-10 · Primary school: the stray green box and the second fence removed

- **Changed:** The solid green box on the pavement side of the school's fence was my round 38 culturaLot hedge, drawn on the wrong side; and round 12 drew a second wall + mesh fence 5 m inside round 38's, so the school had two fences. Street View: one low white wall with the mesh fence at the back of the pavement, hedge clumps inside. Kept round 38's fence, removed round 12's and the box; the hedge clumps stay inside. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r12.ts, src/world/landmarks/ref/b_audit_r38.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Primary school: the stray green box and the second fence removed: rebuilt front by front from Google Street View pano (-1322.3, 336.6) heading 344 (reference only, not committed); found with data/audit/tricol.mjs (vertex colours at the spot)

![Primary school: the stray green box and the second fence removed](building-changes/2026-12-10-school.jpg)

### 2026-12-10 · 15 more buildings drawn inside rebuilt ones removed

- **Changed:** On a fresh dump after the first dedupe, 31 map buildings were still 60-85% under a rebuilt building's outline, poking boxes up through its roof or walls (Marmeleiro, Egas Moniz, Rua Wells...). b_dedupe_covered.ts now claims those >= 70% covered (15, each checked against the landmark data). Remaining: 16 at 60-70% and 69 small partial overlaps, mostly 1-3 m of a neighbour's wall inside a rebuilt outline. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_dedupe_covered.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** 15 more buildings drawn inside rebuilt ones removed: rebuilt front by front from data/audit/agent/a12 on a fresh dump

![15 more buildings drawn inside rebuilt ones removed](building-changes/2026-12-10-overlaps.jpg)

### 2026-12-10 · Crispim corner block: its long street face as in real life

- **Changed:** 376222494's long street face was the town's generic grey stone wall with tall barred windows (Diogo's capture: 'I want it exactly the same as irl'). Now from Street View: white render; ground floor roller windows over dark speckled stone panels, a small louvred window, the glazed wooden entrance in a dark granite surround under a slim canopy; a continuous balcony on each upper floor with a front of light mottled stone panels alternating with terracotta ones, a thin rail; white pilasters by the stair bay; roller windows in six columns. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_crispim_exercito_porch.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Crispim corner block: its long street face as in real life: rebuilt front by front from Diogo's H capture (-269.3, -284.7) and Google Street View 2026-05 square-on at (-288.9, -284.9) (reference only, not committed)

![Crispim corner block: its long street face as in real life](building-changes/2026-12-10-crispim.jpg)

### 2026-12-10 · Missing stairs: the tribunal's flight and the pool's side stair

- **Changed:** Tribunal (civic.ts): the 5 thin steps become the real flight, seven 0.18 m risers on 0.45 m treads across the recessed centre and wider each way onto the plaza, the portico floor up to the top step. Pool (b_audit_r57.ts): the stair at the west end of the brick street wall, 10 risers up to a white concrete walkway ~1.9 m above the car park along the wall's first 14 m, red-brown tube railings. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/civic.ts, src/world/landmarks/ref/b_audit_r57.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Missing stairs: the tribunal's flight and the pool's side stair: rebuilt front by front from Google Street View 2026-05 at (-626.9, 140.9) looking 195 and (-435.3, 531.2) looking 226 (reference only, not committed)

![Missing stairs: the tribunal's flight and the pool's side stair](building-changes/2026-12-10-stairs.jpg)

### 2026-12-10 · The town / west seam: duplicate machine-detected blocks removed

- **Changed:** a12 found 58 more machine-detected extras either half inside a real building or swallowing most of one (mostly the seam between the town and west worlds, x -1640..-1830, where both drew the same houses). b_dedupe_covered.ts now drops 93 extras. (A first try also claimed 9526006, the secondary school's block, which hid the whole school; civic3 skips a site when any block id is claimed. Taken out; every claimed id checked against the landmark data.) Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_dedupe_covered.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** The town / west seam: duplicate machine-detected blocks removed: rebuilt front by front from data/audit/agent/a12 (generic footprints against each other)

![The town / west seam: duplicate machine-detected blocks removed](building-changes/2026-12-10-seam.jpg)

### 2026-12-10 · Buildings drawn twice: the duplicates under rebuilt houses removed

- **Changed:** a12 found generic footprints lying under rebuilt buildings' outlines, so a second building stood inside / through them (white boxes through the red roofs on the EN125 west, Diogo's clipping). New b_dedupe_covered.ts claims the 21 OSM ways >= 85% covered and drops the 35 machine-detected extras >= 60% covered; it draws nothing, the rebuilt building already stands there. The partly-overlapping ones are left for a look one by one. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_dedupe_covered.ts, src/world/landmarks/ref/index.ts (ids in the ?audit dump)
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Buildings drawn twice: the duplicates under rebuilt houses removed: rebuilt front by front from data/audit/agent/a12 (rebuilt outlines from ?audit vs generic footprints)

![Buildings drawn twice: the duplicates under rebuilt houses removed](building-changes/2026-12-10-dedupe.jpg)

### 2026-12-10 · No trees on ciclovias or inside rebuilt buildings; lane flush where there's no slab

- **Changed:** trees.ts keeps trunks off OSM cycleways (113 stood on them) and off the EN125's red lane (lanePolys: 22 real ones), and out of every rebuilt building's outline as its module drew it (ref/index.ts REF_RINGS: 3 stood inside). Fresh audit: 0 trunks on roads, cycleways, the lane, or in any building. en125Lane.ts: where a plaza / car park meets the road there is no raised slab (kerbs.ts), so the lane lies on the ground there too (0 such points today; Diogo's raised-lane spot still to locate). Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/trees.ts, src/world/en125Lane.ts, src/world/ground/extras.ts, src/world/landmarks/ref/index.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** No trees on ciclovias or inside rebuilt buildings; lane flush where there's no slab: rebuilt front by front from data/audit/agent/a1 + a11 on a fresh dump (trunks on roads / cycleways / the EN125 lane / inside rebuilt buildings)

![No trees on ciclovias or inside rebuilt buildings; lane flush where there's no slab](building-changes/2026-12-10-trees.jpg)

### 2026-12-10 · No more doors and windows overlapping

- **Changed:** house() now fits every front's openings: one running off the wall's end slides back on, and a tall door or window stops 0.12 m under the opening above it (the audit found 61 clashes, 55 of them doors running into the window above). The 6 side-by-side ones fixed in their modules: specs with too many slots for a 4 m wall (centre-g2, joaodeus-jd2), a ground window on a door (mao-amiga Exército 27), a window over the shopfront's edge (egasmoniz-e1), warehouse vents over a low roller door (estacaovelha-ev1), a Limoeiro garage over its window and a window inside a porch arch (limoeiro-lm1). 1 left: the Lidl's door inside its glass front, as built. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/facade.ts, b_centre_g2, b_joaodeus_jd2, b_mao_amiga_exercito_27, b_egasmoniz_e1, b_estacaovelha_ev1, b_limoeiro_lm1
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** No more doors and windows overlapping: rebuilt front by front from the ref audit (?audit, data/audit/doubles.json): 61 overlapping / off-wall openings

![No more doors and windows overlapping](building-changes/2026-12-10-openings.jpg)

### 2026-12-10 · One roof per building: no more roofs on top of roofs

- **Changed:** New rule in ref/index.ts (oneRoof): when a module draws its own roof over a building, the aerial-photo roof is no longer drawn too. tileEave no longer draws its red lip over the aerial roof's edge (Diogo's Limoeiro capture). The pool's roof plane is gone: the hall is one LiDAR-height volume under its one aerial roof. The Playa ruin's tiled roof now covers both wings, so its wrong flat-brown aerial roof isn't drawn. Plus an ?audit flag (records only) listing roof-on-roof, walls off the edge and overlapping openings per module. Roof-on-roof hits 88 -> 70, the rest small edge hits (cornices / parapets). Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/index.ts, src/world/landmarks/ref/facade.ts, src/world/landmarks/ref/en125Kit.ts, src/world/landmarks/ref/b_audit_r30.ts, src/world/landmarks/ref/b_audit_r57.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** One roof per building: no more roofs on top of roofs: rebuilt front by front from Diogo's H capture (-1387.8, 367.4) and the ref audit (?audit, data/audit/doubles.json); Street View for the ruin's hipped roof

![One roof per building: no more roofs on top of roofs](building-changes/2026-12-10-roofs.jpg)

### 2026-12-10 · Rua da Garça Real field: dry grass, not sand

- **Changed:** The big field west of Rua da Garça Real round the umbrella pine was sand; Street View and the 2023 aerial show dry grass, now scrub. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/roadFixes.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Garça Real field: dry grass, not sand: rebuilt front by front from Google Street View pano (-1185.3, -116.3) heading 207, 2026-05, and the 2023 aerial photo (reference only, not committed)

![Rua da Garça Real field: dry grass, not sand](building-changes/2026-12-10-r64b.jpg)

### 2026-12-10 · Audit round 64: Rua da Armada block, marble ground floor at the east end

- **Changed:** 263079340's ground floor was peach over a 1.4 m marble base all along. Street View shows the white marble running up the whole ground floor at the east end; drawn over the east 22 m. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_armada_ar1.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 64: Rua da Armada block, marble ground floor at the east end: rebuilt front by front from Google Street View pano (194.7, 394.7) heading 164, 2026-05 (reference only, not committed)

![Audit round 64: Rua da Armada block, marble ground floor at the east end](building-changes/2026-12-10-r64.jpg)

### 2026-12-10 · Audit round 63: primary school, east door and hedge

- **Changed:** 374544555 gets its second arched door at the east end, and the hedge behind the fence is two rounded clumps in the middle and to the east instead of one long box, as Street View shows. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r12.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 63: primary school, east door and hedge: rebuilt front by front from Google Street View pano (-1322.3, 336.6) heading 344, 2026-05 (reference only, not committed)

![Audit round 63: primary school, east door and hedge](building-changes/2026-12-10-r63.jpg)

### 2026-12-10 · Audit round 61: Rua da Andorinha do Mar 705784404 colours

- **Changed:** The block was saturated yellow with a thin blue band. Street View: pale cream render, a ~1 m tan stone-tile base and a deeper blue balcony fascia. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_andorinha_am1.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 61: Rua da Andorinha do Mar 705784404 colours: rebuilt front by front from Google Street View pano (-1163.4, -7.9) heading 177, 2026-05 (reference only, not committed)

![Audit round 61: Rua da Andorinha do Mar 705784404 colours](building-changes/2026-12-10-r61.jpg)

### 2026-12-10 · Rua da Palmeira field: dry grass, not sand

- **Changed:** The field round the roofless ruin on Rua da Palmeira was sand; Street View and the 2023 aerial show a dry grass field, now scrub. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/roadFixes.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Palmeira field: dry grass, not sand: rebuilt front by front from Google Street View pano (-1519.4, -148.6) heading 351, 2026-05, and the 2023 aerial photo (reference only, not committed)

![Rua da Palmeira field: dry grass, not sand](building-changes/2026-12-10-r60c.jpg)

### 2026-12-10 · Audit round 60: water pumping station huts

- **Changed:** Adds the two missing huts below the water tower on Av. das Comunidades Portuguesas (no OSM or LiDAR footprint; placed and sized from the 2023 aerial photo, ~6.2 x 3.8 m): beige render, thin coping, a large louvred vent on each front, a green weld-mesh fence with a gate in front, and their concrete yard. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r60.ts, src/world/roadFixes.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 60: water pumping station huts: rebuilt front by front from Google Street View pano (-742.6, 405.8) heading 69, 2026-05, and the 2023 aerial photo (reference only, not committed)

![Audit round 60: water pumping station huts](building-changes/2026-12-10-r60b.jpg)

### 2026-12-10 · Audit round 60: Rua do Comércio warehouses' block colour

- **Changed:** 700826788 / 700826789 were off-white. Street View shows tan concrete block, now drawn with its own tan block material (the other units keep theirs). Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_comercio_warehouses.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 60: Rua do Comércio warehouses' block colour: rebuilt front by front from Google Street View pano (-189.1, -475.1) heading 165, 2026-05 (reference only, not committed)

![Audit round 60: Rua do Comércio warehouses' block colour](building-changes/2026-12-10-r60.jpg)

### 2026-12-10 · Audit round 59: Limoeiro villas' garden sides

- **Changed:** 374561850 and 374561851's north sides, seen from the avenue, were generic shells. Now 850 is white with a two-arch loggia and louvred windows above; 851 is yellow with an arched porch, a cream band between the floors and three windows above. The slate base of the avenue wall is now a flat brown-grey (the stone texture read black). Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_limoeiro_lm1.ts, src/world/landmarks/ref/b_en125_t5.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 59: Limoeiro villas' garden sides: rebuilt front by front from Google Street View pano (-1430.7, 364.4) heading 164, 2026-05 (reference only, not committed)

![Audit round 59: Limoeiro villas' garden sides](building-changes/2026-12-10-r59d.jpg)

### 2026-12-10 · Audit round 59: garden walls on Av. Fernando Salgueiro Maia

- **Changed:** The walls behind the Rua do Limoeiro villas had a 5 m opening at x -1423.5..-1428.5 and a balustrade to the west. Street View: a ~1.9 m white wall closes the opening and stands behind the balustrade to the east; to the west, slate stone to ~0.9 m, white panels above and a white railing to ~1.9 m. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_en125_t5.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 59: garden walls on Av. Fernando Salgueiro Maia: rebuilt front by front from Google Street View pano (-1430.7, 364.4) heading 164, 2026-05 (reference only, not committed)

![Audit round 59: garden walls on Av. Fernando Salgueiro Maia](building-changes/2026-12-10-r59c.jpg)

### 2026-12-10 · Audit round 59: Beco da Praça de Touros row

- **Changed:** 375953555's east face was the generic shell with a dark stone base and a recessed balcony. Street View shows the row carrying on in plain white render with roller and two-pane windows; 555 is drawn from the photo and 556 / 557 (past it) follow the same row design. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_centre_g3.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 59: Beco da Praça de Touros row: rebuilt front by front from Google Street View pano (-592.9, -142.1) heading 255, 2026-05 (reference only, not committed)

![Audit round 59: Beco da Praça de Touros row](building-changes/2026-12-10-r59b.jpg)

### 2026-12-10 · Audit round 59: Rua Dom Pedro V no. 42

- **Changed:** 283131050 had a grey dado, grey surrounds, a window, a door and a garage. Street View: white to the ground, a dark brown panelled garage door between two round barred portholes, a yellow band under a white parapet. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_dompedro_dp1.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 59: Rua Dom Pedro V no. 42: rebuilt front by front from Google Street View pano (-81.5, 161.1) heading 75, 2024 (reference only, not committed)

![Audit round 59: Rua Dom Pedro V no. 42](building-changes/2026-12-10-r59.jpg)

### 2026-12-10 · Audit round 58: Rua do Pato Real 375921877's iron door

- **Changed:** The wide double door read as a pale blue glass shopfront (shared reflective glass). Now black iron: a grid of small dark panes over solid lower panels, and the fanlight a row of dark panes in a black frame, as Street View shows. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_patoreal_p1.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 58: Rua do Pato Real 375921877's iron door: rebuilt front by front from Google Street View pano (-972.3, -81.4) heading 335, 2026-05 (reference only, not committed)

![Audit round 58: Rua do Pato Real 375921877's iron door](building-changes/2026-12-10-r58b.jpg)

### 2026-12-10 · Audit round 58: Rua do Pato Real, 375921892's north face

- **Changed:** The north face was the generic maroon-tile shell. Now white on a ~1.1 m grey base with roller windows over low vent grilles and, near the east end, a sectional garage door under a louvred panel; the stretch west of the photo follows the same rhythm. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_patoreal_p2.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 58: Rua do Pato Real, 375921892's north face: rebuilt front by front from Google Street View pano (-1048.3, -47.6) heading 156, 2026-05 (reference only, not committed)

![Audit round 58: Rua do Pato Real, 375921892's north face](building-changes/2026-12-10-r58.jpg)

### 2026-12-10 · Audit round 57: Estação Velha corner, north side

- **Changed:** 701599302's north side was the generic grey shell. Now white on the blue base like its front, with the framed azulejo tile panel (generic bird roundel) and plaque by the corner, and on the recessed part a barred window under a small awning with a louvred window above. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_facing_fb10.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 57: Estação Velha corner, north side: rebuilt front by front from Google Street View pano (-399.6, -376) heading 165, 2026-05 (reference only, not committed)

![Audit round 57: Estação Velha corner, north side](building-changes/2026-12-10-r57d.jpg)

### 2026-12-10 · Audit round 57: Rua do Celeiro vacant lot

- **Changed:** 701529613 and 701533113 were two-storey houses with windows round a paved yard. Street View shows single-storey blind walls (OSM: one level, 3.8 m) round a vacant dry-grass lot: 701529613 white over a rough stone base, 701533113 plain white; the lot is scrub. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r57.ts, src/world/roadFixes.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 57: Rua do Celeiro vacant lot: rebuilt front by front from Google Street View pano (-531, -384) heading 66, 2026-05 (reference only, not committed)

![Audit round 57: Rua do Celeiro vacant lot](building-changes/2026-12-10-r57c.jpg)

### 2026-12-10 · Pool: restore the brick-clad south street wall

- **Changed:** deecb0f's new volume repainted the pool's south street wall white at 4.8 m. It's now drawn as its own front from facade-specs' Panoramax note: red-brown brick tile, white pilasters every ~6 m, two large high windows per bay, small low windows, eave 7.5 m. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r57.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Pool: restore the brick-clad south street wall: rebuilt front by front from facade-specs Panoramax note for 173661423 (photo at the EV bays (-400, 508)); Street View pano (-368.8, 456.8) heading 235 (reference only, not committed)

![Pool: restore the brick-clad south street wall](building-changes/2026-12-10-r57b.jpg)

### 2026-12-10 · Audit round 57: municipal swimming pool, east side

- **Changed:** 173661423's east side on Rua Francisco Sá Carneiro was peach render on a grey stone base. Now all white as Street View shows: roof line rising from ~4.8 m to ~9.6 m along the front, terracotta corner panel, four groups of wide low windows, the lettering, the ramp with dark railings to the door, a brown recess, and the taller north block with its lower wing. The forecourt is an asphalt car park. Also fixes round 55's scrub polygon, which used the old fence line. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r57.ts, src/world/roadFixes.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 57: municipal swimming pool, east side: rebuilt front by front from Google Street View pano (-368.8, 456.8) heading 235, 2026-05 (reference only, not committed)

![Audit round 57: municipal swimming pool, east side](building-changes/2026-12-10-r57.jpg)

### 2026-12-10 · Audit round 56: Domiciliano Cavêm corner block, Praceta Zeca Afonso

- **Changed:** 374435952's south side over its forecourt was the generic grey-stone shell: now pink to the ground with a small louvred window, two garage doors and balconies above. 375948997's east face continues its neighbour's white ground floor, glazed door and pink-fronted balconies, as Street View shows one continuous front. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_facing_fb5.ts, src/world/landmarks/ref/b_centre_g3.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 56: Domiciliano Cavêm corner block, Praceta Zeca Afonso: rebuilt front by front from Google Street View panos (-1061.8, 208.9) heading 352 and (-562.9, -40.3) heading 254, 2026-05 (reference only, not committed)

![Audit round 56: Domiciliano Cavêm corner block, Praceta Zeca Afonso](building-changes/2026-12-10-r56.jpg)

### 2026-12-10 · Audit round 55: billboard on Rua Dr. José de Campos Coroa

- **Changed:** Adds the ~6 x 3 m roadside billboard on the plaza corner, turned toward the junction on two legs; drawn as a generic 'advertise here' board (no phone or agency). Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r38.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 55: billboard on Rua Dr. José de Campos Coroa: rebuilt front by front from Google Street View pano (-408.9, -399.2) heading 257, 2026-05 (reference only, not committed)

![Audit round 55: billboard on Rua Dr. José de Campos Coroa](building-changes/2026-12-10-r55b.jpg)

### 2026-12-10 · Audit round 55: Rotunda Norte goods shed

- **Changed:** 173661463 was drawn as a tidy white house. Now the derelict grey shed Street View shows: roofless, empty barred window holes, a boarded door, graffiti on the road face, a taller gable running back, and a green weld-mesh fence ~4 m out along the road; the lot in front is dry scrub. Image: game before | after from the photo spots (game renders only).
- **Files:** src/world/landmarks/ref/b_audit_r55.ts, src/world/roadFixes.ts
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Audit round 55: Rotunda Norte goods shed: rebuilt front by front from Google Street View pano (-1015.7, -281.5) heading 110, 2026-05 (reference only, not committed)

![Audit round 55: Rotunda Norte goods shed](building-changes/2026-12-10-r55.jpg)

### 2026-12-10 · Audit round 54, Playa yard wall

- **Changed:** The walled yard at the Av. Municipio de Playa roundabout: the white wall with its tile coping and red steel gate, then the wire fence on timber posts along the pavement (was open ground). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r54_17)
- **Commit:** Audit round 54, Playa yard wall: rebuilt front by front from Google Street View (random audit round 54)

![Audit round 54, Playa yard wall](building-changes/2026-12-10-audit-r54.jpg)

### 2026-12-10 · Rotunda da Mata island, lower shrubs

- **Changed:** The Rotunda da Mata's shrubs made fewer, lower and irregular, on the far half of the island only (round 54: the first version read as a lawn of big green domes). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r49_12, r54_1)
- **Commit:** Rotunda da Mata island, lower shrubs: rebuilt front by front from Google Street View (random audit rounds 49, 52, 54)

![Rotunda da Mata island, lower shrubs](building-changes/2026-12-10-audit-r49c.jpg)

### 2026-12-10 · Audit round 53, MFA hoarding

- **Changed:** The white corrugated hoarding with graffiti across the vacant lot on Rua do Movimento das Forcas Armadas (the game showed an open plaza up to a long two-storey building). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r53_11)
- **Commit:** Audit round 53, MFA hoarding: rebuilt front by front from Google Street View (random audit round 53)

![Audit round 53, MFA hoarding](building-changes/2026-12-10-audit-r53b.jpg)

### 2026-12-10 · Rotunda da Mata island

- **Changed:** The Rotunda da Mata's island: a ring of oleanders and lentisk shrubs along its rim and a scrub area over it (the ground still reads paved at the near edge: the verge band paints after the areas). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r49_12, r52_15)
- **Commit:** Rotunda da Mata island: rebuilt front by front from Google Street View (random audit rounds 49, 52)

![Rotunda da Mata island](building-changes/2026-12-10-audit-r49c.jpg)

### 2026-12-10 · Continente glazing

- **Changed:** Continente's curtain wall (read as a blank grey panel wall in three rounds): reflective see-through glass in a 2.3 m deep reveal, with the shop behind it (dark interior, lit shelf rows, ceiling lights). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_en125_continente.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r52_13)
- **Commit:** Continente glazing: rebuilt front by front from Google Street View (random audit rounds 21, 47, 52)

![Continente glazing](building-changes/2026-12-10-audit-r52b.jpg)

### 2026-12-10 · Audit round 52

- **Changed:** 374435964 on Rua Manuel Caldeira: light apricot (was dusty rose), white-framed roller windows, the central entrance with its red door, red-railed balconies on grey slabs; the perpendicular parking bays in front of it; the dry grass verge in front of the old shed on Rua dos Pombais. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_pombalina_pb1.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r52_8, r52_17)
- **Commit:** Audit round 52: rebuilt front by front from Google Street View (random audit round 52)

![Audit round 52](building-changes/2026-12-10-audit-r52.jpg)

### 2026-12-10 · Audit round 51

- **Changed:** The municipal billboard on Estrada da Mata's verge before the pines (generic poster); the ~1.3 m green weld-mesh fence in front of the scrub lot on Av. Fernando Salgueiro Maia. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r51_5, r51_15)
- **Commit:** Audit round 51: rebuilt front by front from Google Street View (random audit round 51)

![Audit round 51](building-changes/2026-12-10-audit-r51.jpg)

### 2026-12-10 · Audit round 50, Sa Carneiro bus shelter

- **Changed:** The glass bus shelter on the west pavement of Rua Francisco Sa Carneiro (no OSM stop): steel posts, glass back and ends, dark flat roof, perch bench. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r50_16)
- **Commit:** Audit round 50, Sa Carneiro bus shelter: rebuilt front by front from Google Street View (random audit round 50)

![Audit round 50, Sa Carneiro bus shelter](building-changes/2026-12-10-audit-r50b.jpg)

### 2026-12-10 · Audit round 50

- **Changed:** 705781852 on Rua da Garca Real: faced in a two-tone beige check of tiles, and its west end the same, blank and full height (was a grey wall with two windows); the DIANA LDA unit's paved concrete yard (was sand). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_garcareal_gr1.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r50_12, r50_13)
- **Commit:** Audit round 50: rebuilt front by front from Google Street View (random audit round 50)

![Audit round 50](building-changes/2026-12-10-audit-r50.jpg)

### 2026-12-10 · Audit round 49, Duarte Pacheco corner block

- **Changed:** 377012090 at the corner of Av. Ministro Duarte Pacheco and Av. Eng. Sebastiao Ramirez (was a modern block with full-length slab balconies over a grey ground floor): a 1960s three-storey white block, the near-blank south gable with its column of small windows, ochre recessed balcony bays on the long west side, a hipped tile roof. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r49.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r38_3, r49_0)
- **Commit:** Audit round 49, Duarte Pacheco corner block: rebuilt front by front from Google Street View (random audit rounds 38 and 49)

![Audit round 49, Duarte Pacheco corner block](building-changes/2026-12-10-audit-r49b.jpg)

### 2026-12-10 · Audit round 49, Lusitano arcade house

- **Changed:** 705781844 on Rua do Lusitano: the porch behind the three arches now has its back wall (grille door, shuttered windows under green awnings), raised floor and ceiling (the arch heads showed black), vertical bars on the black railing, the grey cornice line, the louvred upper windows lifted above it. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_lusitano_l2.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r49_15)
- **Commit:** Audit round 49, Lusitano arcade house: rebuilt front by front from Google Street View (random audit round 49)

![Audit round 49, Lusitano arcade house](building-changes/2026-12-10-audit-r49.jpg)

### 2026-12-10 · Audit round 48, Combatentes parking strip

- **Changed:** The calcada parking strip on Rua Combatentes da Grande Guerra before the pines (was sand and shrubs) and the dark-green weld-mesh fence on a low stone kerb behind it. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r48_15)
- **Commit:** Audit round 48, Combatentes parking strip: rebuilt front by front from Google Street View (random audit round 48)

![Audit round 48, Combatentes parking strip](building-changes/2026-12-10-audit-r48c.jpg)

### 2026-12-10 · Audit round 48, Rua da Leitaria east side

- **Changed:** The east side of Rua da Leitaria (machine-detected footprint -405, drawn as a grey single-storey house): two storeys; brown mosaic-tile panels, the four-leaf grey sectional garage door and a barred door over a grey marble base with two railed balconies above; the yellow-panelled south part with its white roller garage door, window and roller windows. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r30.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r48_14)
- **Commit:** Audit round 48, Rua da Leitaria east side: rebuilt front by front from Google Street View (random audit round 48)

![Audit round 48, Rua da Leitaria east side](building-changes/2026-12-10-audit-r48b.jpg)

### 2026-12-10 · Audit round 48, Ramirez lot billboard

- **Changed:** The large billboard on two legs on the sand lot at the end of Av. Eng. Sebastiao Ramirez (generic poster). It replaces round 13's bare steel frame: seen from the avenue (r48_3) that 'frame' was the back of this billboard. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`, `b_audit_walls.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look rand13 r13_*, r48_3)
- **Commit:** Audit round 48, Ramirez lot billboard: rebuilt front by front from Google Street View (random audit rounds 13 and 48)

![Audit round 48, Ramirez lot billboard](building-changes/2026-12-10-audit-r48.jpg)

### 2026-12-10 · Audit round 47, Comunidades island oleanders

- **Changed:** The row of oleander shrubs on the planted traffic island of Av. das Comunidades Portuguesas (was bare earth). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r47_0)
- **Commit:** Audit round 47, Comunidades island oleanders: rebuilt front by front from Google Street View (random audit round 47)

![Audit round 47, Comunidades island oleanders](building-changes/2026-12-10-audit-r47d.jpg)

### 2026-12-10 · Audit round 47, Alvaro Cunhal gable

- **Changed:** 1030999083's south gable on Av. Dr. Alvaro Cunhal: blank cream render (the shells drew two storeys of windows). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r29.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r47_8)
- **Commit:** Audit round 47, Alvaro Cunhal gable: rebuilt front by front from Google Street View (random audit round 47)

![Audit round 47, Alvaro Cunhal gable](building-changes/2026-12-10-audit-r47c.jpg)

### 2026-12-10 · Audit round 47, Marmeleiro garden

- **Changed:** The overgrown garden on Rua do Marmeleiro beside 1293419427: the low stone-slip wall with its dark green iron railing and gate, the garden as scrub instead of calcada. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_marmeleiro_mm1.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r47_12)
- **Commit:** Audit round 47, Marmeleiro garden: rebuilt front by front from Google Street View (random audit round 47)

![Audit round 47, Marmeleiro garden](building-changes/2026-12-10-audit-r47b.jpg)

### 2026-12-10 · Audit round 47

- **Changed:** The Escola Primaria on Av. Fernando Salgueiro Maia: two storeys with windows in groups of three in ochre-brown frames and the arched west door (was one storey with a raised centre); 705781833 on Rua da Comporta: the first door grey; 375921877 on Rua do Pato Real: the barred fanlight over the black glazed double door. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r12.ts`, `b_facing_fb11.ts`, `b_patoreal_p1.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r47_5, r47_10, r47_17)
- **Commit:** Audit round 47: rebuilt front by front from Google Street View (random audit round 47)

![Audit round 47](building-changes/2026-12-10-audit-r47.jpg)

### 2026-12-10 · Audit round 46

- **Changed:** 374435955 on Rua do Lusitano: roller windows over a ~1 m grey tiled base and the continuous first-floor concrete balcony with red rails (was red-framed doors and a shopfront); 374561869 on Rua do Limoeiro: the beige stone-clad front wall with white grille panels (was a white baluster wall); 705784417: the upper floor's deep cantilevered slab; the Associacao Cultural lot on Salgueiro Maia: cream kerb wall, chain-link fence, the sponsor banner (generic) and hedges. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_lusitano_l3.ts`, `b_limoeiro_lm1.ts`, `b_bairro_w3.ts`, `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r46_1, r46_4, r46_10, r46_14)
- **Commit:** Audit round 46: rebuilt front by front from Google Street View (random audit round 46)

![Audit round 46](building-changes/2026-12-10-audit-r46.jpg)

### 2026-12-10 · Audit round 45

- **Changed:** The terraced pair on Praceta do Limoeiro: tiled lean-to roofs over the ground floor, chimneys, the white timber pergola between them, a red tile roof over each (not yet reading from the street: checked from the pano only); the long paved car park under the tree row on Rua Domiciliano Cavem (was sand and shrubs). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r5_limoeiro.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r45_6, r45_8)
- **Commit:** Audit round 45: rebuilt front by front from Google Street View (random audit round 45)

![Audit round 45](building-changes/2026-12-10-audit-r45.jpg)

### 2026-12-10 · Audit round 44, Escola Primaria fence

- **Changed:** The primary school's front on Av. Fernando Salgueiro Maia: a low white plinth under see-through chain-link on posts with a hedge inside, instead of the solid dark-green screen. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r12.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r44_8)
- **Commit:** Audit round 44, Escola Primaria fence: rebuilt front by front from Google Street View (random audit round 44)

![Audit round 44, Escola Primaria fence](building-changes/2026-12-10-audit-r44b.jpg)

### 2026-12-10 · Audit round 44, Beco do Forcado sheds

- **Changed:** The row of timber sheds on Beco do Forcado (LiDAR footprint -2042, drawn as a grey block with three windows): vertical boards painted in salmon, pink, sage green and pink bays with louvred doors and shuttered windows, under one deep terracotta tile roof. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r30.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r23_9, r44_0)
- **Commit:** Audit round 44, Beco do Forcado sheds: rebuilt front by front from Google Street View (random audit rounds 23 and 44)

![Audit round 44, Beco do Forcado sheds](building-changes/2026-12-10-audit-r44.jpg)

### 2026-12-09 · Audit round 43

- **Changed:** 705784417 on Rua da Cegonha Branca: the ground floor in pinkish flagstone instead of the brown checkerboard tiles, two white doors with transoms, white louvred shutters; the asphalt bays in front of the yellow/pink block on Rua Dr. Jose Sequeira Colaco Fernandes (was calcada). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_bairro_w3.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r43_0, r43_10)
- **Commit:** Audit round 43: rebuilt front by front from Google Street View (random audit round 43)

![Audit round 43](building-changes/2026-12-09-audit-r43.jpg)

### 2026-12-09 · Audit round 42, Salgueiro Maia bus shelter

- **Changed:** The glass bus shelter at the east end of the green-screened fence on Av. Fernando Salgueiro Maia, and the fence's base faced in rubble stone (was plain render). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_en125_t5.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r42_2)
- **Commit:** Audit round 42, Salgueiro Maia bus shelter: rebuilt front by front from Google Street View (random audit round 42)

![Audit round 42, Salgueiro Maia bus shelter](building-changes/2026-12-09-audit-r42b.jpg)

### 2026-12-09 · Audit round 42, Playa ruin

- **Changed:** 375903467's east end and south side (what Av. Municipio de Playa sees): rubble stone and red brick with a bricked-up doorway each, instead of the plain shell walls with a window. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r30.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r42_6)
- **Commit:** Audit round 42, Playa ruin: rebuilt front by front from Google Street View (random audit round 42)

![Audit round 42, Playa ruin](building-changes/2026-12-09-audit-r42.jpg)

### 2026-12-09 · Audit round 41, Comunidades Portuguesas fence

- **Changed:** The ~1.8 m green weld-mesh fence with its gate along the far pavement of Av. das Comunidades Portuguesas by the pines. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r41_10)
- **Commit:** Audit round 41, Comunidades Portuguesas fence: rebuilt front by front from Google Street View (random audit round 41)

![Audit round 41, Comunidades Portuguesas fence](building-changes/2026-12-09-audit-r41b.jpg)

### 2026-12-09 · Audit round 41

- **Changed:** 289693858 on Rua Dom Pedro V: arched windows and the green panelled door in grey surrounds (was one dark arched window); 285193155 on Rua Almirante Candido dos Reis: white with a grey-framed window and the glazed entrance with marble jambs (was salmon with a roller door). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_dompedro_dp1.ts`, `b_candido_cr1.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r41_3, r41_14)
- **Commit:** Audit round 41: rebuilt front by front from Google Street View (random audit round 41)

![Audit round 41](building-changes/2026-12-09-audit-r41.jpg)

### 2026-12-09 · Audit round 40, Vicente Campinas arcade block

- **Changed:** 1030997380 on Rua Antonio Vicente Campinas (was white with dark shop glass): pink, the white round-arched arcade along the ground floor, white solid-fronted balcony slabs on alternate bays. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_pombalina_pb1.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r40_16)
- **Commit:** Audit round 40, Vicente Campinas arcade block: rebuilt front by front from Google Street View (random audit round 40)

![Audit round 40, Vicente Campinas arcade block](building-changes/2026-12-09-audit-r40b.jpg)

### 2026-12-09 · Audit rounds 39-40 car parks

- **Changed:** Car parks the game drew as calcada or sand: Rua do Campo das Jorra, the nose-in bays on Rua Padre Jorge Leiria, the cobbled car park on the open lot of Rua da Angola, the painted bays on Av. Dr. Alvaro Cunhal. Image: game before | after from the photo spots (game renders only).
- **Files:** `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r39_5, r40_9, r40_11, r40_15)
- **Commit:** Audit rounds 39-40 car parks: rebuilt front by front from Google Street View (random audit rounds 39-40)

![Audit rounds 39-40 car parks](building-changes/2026-12-09-audit-r40.jpg)

### 2026-12-09 · Audit round 39, Antonio Aleixo school yard

- **Changed:** The Antonio Aleixo school yard on Rua Padre Jorge Leiria: the ~2 m green weld-mesh fence along the pavement, the low orange wall painted with flowers, the yard as sand under the eucalyptus (was calcada behind a pipe rail). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r39_1, r17_17)
- **Commit:** Audit round 39, Antonio Aleixo school yard: rebuilt front by front from Google Street View (random audit round 39)

![Audit round 39, Antonio Aleixo school yard](building-changes/2026-12-09-audit-r39b.jpg)

### 2026-12-09 · Audit round 39, Jornal do Algarve courtyard podium

- **Changed:** The condominium courtyard off Rua Jornal do Algarve (was an open sand mound): the podium deck's street wall in grey render with the letterboxes, transformer doors, white bays, the garage ramp's sectional door, meter panels and the white railing on top; the deck paved. The 2024 LiDAR ground already rises to the deck, so the ramp is closed near the street. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r39_6)
- **Commit:** Audit round 39, Jornal do Algarve courtyard podium: rebuilt front by front from Google Street View (random audit round 39)

![Audit round 39, Jornal do Algarve courtyard podium](building-changes/2026-12-09-audit-r39.jpg)

### 2026-12-09 · Audit round 38 boards

- **Changed:** The white stone street-name block and the yellow obra board at the Duarte Pacheco / Sebastiao Ramirez corner; the large roadside billboard on its steel frame at Rua do Comercio's dirt car park (generic posters, not copies). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r38.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r38_3, r38_7)
- **Commit:** Audit round 38 boards: rebuilt front by front from Google Street View (random audit round 38)

![Audit round 38 boards](building-changes/2026-12-09-audit-r38.jpg)

### 2026-12-09 · Audit round 37, Rua do Comercio dealer and snack bar

- **Changed:** 700826789 / 700826788 on Rua do Comercio (were plain grey units with louvred doors and blue railings): the motorbike dealer's glass first-floor showroom under its banner, dark shop entrance and white roller door; the snack bar's glazed ground floor and two dark windows above; blue cladding along the top; the white wall with grey bar panels and the grey gate. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_comercio_warehouses.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r37_3)
- **Commit:** Audit round 37, Rua do Comercio dealer and snack bar: rebuilt front by front from Google Street View (random audit round 37)

![Audit round 37, Rua do Comercio dealer and snack bar](building-changes/2026-12-09-audit-r37b.jpg)

### 2026-12-09 · Audit round 37

- **Changed:** 375903467 on Av. Municipio de Playa (was a flat grey box): the derelict cottage, rubble stone and red brick with render patches, three bricked-up doorways, a terracotta hipped roof; 1031040440 on Rua Dr. Jose Sequeira Colaco Fernandes: green railed balconies in every bay of every floor. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r30.ts`, `b_misc_g8.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r37_5, r37_8)
- **Commit:** Audit round 37: rebuilt front by front from Google Street View (random audit round 37)

![Audit round 37](building-changes/2026-12-09-audit-r37.jpg)

### 2026-12-09 · Audit round 36, Varandas do Guadiana

- **Changed:** The Varandas do Guadiana block on Av. da Republica: 285896734 peach over a white stone ground floor with the shopfronts and solid-fronted balconies; 263079341's east front south of it the same, with the recessed glazed lobby (was grey with an ochre ground floor). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_facing_fb3.ts`, `b_facing_fb1.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r36_0)
- **Commit:** Audit round 36, Varandas do Guadiana: rebuilt front by front from Google Street View (random audit round 36)

![Audit round 36, Varandas do Guadiana](building-changes/2026-12-09-audit-r36b.jpg)

### 2026-12-09 · Audit round 36

- **Changed:** 700152250 on Rua Damaso Nascimento (was grey with arched church windows): split-face block, blue cladding with the solar firm's name, blue pilasters, the Nene towing roller door and sign, the white wall and blue barred gate in front; 1210075867 on Rua do Hortelense: roller windows in every bay and dark-green iron balconies, plain beige tiles (was blank at the east end); 285207428's north face on Rua Combatentes: three six-pane windows and the brown door in wide grey surrounds, grey base, tile eave (was a green door and one window). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r27.ts`, `b_facing_fb13.ts`, `b_candido_cr1.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r36_7, r36_15, r36_16)
- **Commit:** Audit round 36: rebuilt front by front from Google Street View (random audit round 36)

![Audit round 36](building-changes/2026-12-09-audit-r36.jpg)

### 2026-12-09 · Audit round 35

- **Changed:** 375948996's east face on Praceta Zeca Afonso: strip windows and two glazed doors below, pink-fronted balconies with white railings above; the Rua dos Eucaliptos blocks' balcony railings white over the green glass. Also two paved areas in roadFixes (Zeca Afonso bays, Vicente Campinas block-paved bays) that do not yet show in the renders: something drawn later still covers them. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_centre_g3.ts`, `b_facing_fb13.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r35_5, r35_7)
- **Commit:** Audit round 35: rebuilt front by front from Google Street View (random audit round 35)

![Audit round 35](building-changes/2026-12-09-audit-r35.jpg)

### 2026-12-09 · Audit round 34, Rua da Palmeira field

- **Changed:** The field on Rua da Palmeira: the roofless white ruin, two timber utility poles and the sagging post-and-wire fence with its torn green screen along the pavement. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r30.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r34_17)
- **Commit:** Audit round 34, Rua da Palmeira field: rebuilt front by front from Google Street View (random audit round 34)

![Audit round 34, Rua da Palmeira field](building-changes/2026-12-09-audit-r34b.jpg)

### 2026-12-09 · Audit round 34

- **Changed:** 374561855 on Av. Fernando Salgueiro Maia: cream villa with the arched two-bay porch, a hipped tile roof, the low red-brick wall with black railings and the white baluster stretch in front; the paved car park with angled bays in front of the pink block on Rua Domiciliano Cavem (was bare sand). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_en125_t14.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r34_2, r34_7)
- **Commit:** Audit round 34: rebuilt front by front from Google Street View (random audit round 34)

![Audit round 34](building-changes/2026-12-09-audit-r34.jpg)

### 2026-12-09 · Audit round 33 car parks

- **Changed:** Car parks the game drew as calcada or sand: the bays in front of the Rua dos Eucaliptos blocks, the nose-in strip on Rua do Celeiro, the car park in front of the shops on Av. Fernando Salgueiro Maia and the paved one further east on the same avenue. Image: game before | after from the photo spots (game renders only).
- **Files:** `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r33_*)
- **Commit:** Audit round 33 car parks: rebuilt front by front from Google Street View (random audit round 33)

![Audit round 33 car parks](building-changes/2026-12-09-audit-r33.jpg)

### 2026-12-09 · Audit round 32, Montemor-o-Novo lot and Frederico Ramirez

- **Changed:** The vacant lot on Rua Montemor-o-Novo: earth and scrub instead of the paved halo, the black tarp fence across its back and the ruined two-storey wall on its south side; 376977588 on Rua Cons. Frederico Ramirez continues the banded block: roller windows in every bay, brown floor bands and the brown panels under the windows. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r30.ts`, `b_facing_fb7.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r32_7, r32_16)
- **Commit:** Audit round 32, Montemor-o-Novo lot and Frederico Ramirez: rebuilt front by front from Google Street View (random audit round 32)

![Audit round 32, Montemor-o-Novo lot and Frederico Ramirez](building-changes/2026-12-09-audit-r32b.jpg)

### 2026-12-09 · Audit round 32, Rua 1o de Maio

- **Changed:** 283105225 on Rua 1o de Maio: a window in a wide grey surround, the green panelled double door, the green-framed sash window, a low grey plinth and the tile eave over a white cornice (was an arched brown door). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_primeiromaio_m1.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r32_13)
- **Commit:** Audit round 32, Rua 1o de Maio: rebuilt front by front from Google Street View (random audit round 32)

![Audit round 32, Rua 1o de Maio](building-changes/2026-12-09-audit-r32.jpg)

### 2026-12-09 · Audit round 31, Andorinha do Mar

- **Changed:** 705781900 on Rua da Andorinha do Mar: the recessed porch gets its ochre walls, grey panel door, roller window and the white rail on a low wall with the small gate; the parapet's thin ochre slots in groups and the ochre coping band. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_andorinha_am1.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r31_5)
- **Commit:** Audit round 31, Andorinha do Mar: rebuilt front by front from Google Street View (random audit round 31)

![Audit round 31, Andorinha do Mar](building-changes/2026-12-09-audit-r31c.jpg)

### 2026-12-09 · Audit round 31, Salgueiro Maia villa

- **Changed:** 374538440 and its annex 374538442 on Av. Fernando Salgueiro Maia: hipped terracotta roofs (the aerial roof read flat), the pent tile roof over the arched porch, an open white balcony railing instead of a solid slab. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_en125_t14.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r31_6)
- **Commit:** Audit round 31, Salgueiro Maia villa: rebuilt front by front from Google Street View (random audit round 31)

![Audit round 31, Salgueiro Maia villa](building-changes/2026-12-09-audit-r31b.jpg)

### 2026-12-09 · Audit round 31

- **Changed:** 1030999075 on Rua dos Juncos: full-width balconies with grey railings, the glazed entrance and the wide window near its north end; the building site on Rua Sao Goncalo de Lagos: corrugated galvanised hoarding along the pavement with its notice (the open sand lot behind it is a site). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_facing_fb13.ts`, `b_audit_r30.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r31_4, r31_14)
- **Commit:** Audit round 31: rebuilt front by front from Google Street View (random audit round 31)

![Audit round 31](building-changes/2026-12-09-audit-r31.jpg)

### 2026-12-09 · OSM walls and fences

- **Changed:** The walls and fences OSM maps in town were never drawn: new ref/b_osm_walls.ts builds 10 walls (yard and gap walls in the old centre, white or weathered ochre, gates, a low wall with a hedge and railing) and 3 fences (a building site's green screen, a corrugated hoarding, the weather station's chain-link), each checked on Street View; two that are house fronts, one building and the military perimeter left out. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_osm_walls.ts`
- **Built from:** OpenStreetMap barrier=wall/fence ways (data/raw/osm.json, data/en125/bake-walls.mjs), each checked on Google Street View aimed at it (2026-05, reference only; data/sv-look wall_*)
- **Commit:** OSM walls and fences: rebuilt front by front from OSM barrier ways checked on Google Street View

![OSM walls and fences](building-changes/2026-12-09-osm-walls.jpg)

### 2026-12-09 · Bus stops and Rua da Leitaria

- **Changed:** Every OSM bus stop in town checked on Street View: six have only the stop pole, so streetlife.ts now draws the pole there (POLE_ONLY list) instead of a generic glass shelter; the two real shelters stay. Rua da Leitaria no. 12 (the machine-detected block -482, a grey wall with three windows): rebuilt as a volume with its cream front, yellow-framed roller windows and glazed door, the parapet with the yellow bands and diamonds. Image: game before | after from the photo spots (game renders only).
- **Files:** `streetlife.ts`, `b_audit_r30.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look bus_*, r30_3)
- **Commit:** Bus stops and Rua da Leitaria: rebuilt front by front from Google Street View (bus-stop pass and audit round 30)

![Bus stops and Rua da Leitaria](building-changes/2026-12-09-audit-r30c.jpg)

### 2026-12-09 · The railway

- **Changed:** The Linha do Algarve, the station yard and its sidings were missing from the game: new ref/b_railway.ts draws every OSM railway=rail way (16) as ballast, concrete sleepers and Iberian-gauge rails on the ground, the overhead line on the main line (masts every ~45 m, cantilever arms, contact and messenger wires) and barriers with X signs at the OSM level crossings. Visual only, no colliders. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_railway.ts`
- **Built from:** OpenStreetMap railway=rail ways (data/raw/osm.json) placed by data/en125/bake-rail.mjs; checked against Google Street View at the real pano (2026-05, reference only; data/sv-look r30_16)
- **Commit:** The railway: rebuilt front by front from Google Street View (random audit round 30) and OSM railway ways

![The railway](building-changes/2026-12-09-audit-r30.jpg)

### 2026-12-09 · Audit round 29, Rua dos Pombais

- **Changed:** 1030999083 on Rua dos Pombais (was blue-grey on a rough stone ground floor with solid balconies): cream, roller windows, glass-fronted balconies, the white box bay, the entrance at the south end; the parking bays in front (the pano stands in one). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r29.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r29_10)
- **Commit:** Audit round 29, Rua dos Pombais: rebuilt front by front from Google Street View (random audit round 29)

![Audit round 29, Rua dos Pombais](building-changes/2026-12-09-audit-r29c.jpg)

### 2026-12-09 · Audit round 29, Rotacoes and Manuel Caldeira

- **Changed:** Rotacoes: navy tiles to the ground (no white band), the centre bay is the showroom glass with its shutter half up, red letters straight on the tiles, pink pilaster strips; 374435950's north face on Rua Manuel Caldeira (was a dark brown ground floor): salmon to a blue-grey base, red-framed windows, the red entrance door, red-railed balconies. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_en125_t5.ts`, `b_pombalina_pb1.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r29_6, r29_9)
- **Commit:** Audit round 29, Rotacoes and Manuel Caldeira: rebuilt front by front from Google Street View (random audit round 29)

![Audit round 29, Rotacoes and Manuel Caldeira](building-changes/2026-12-09-audit-r29b.jpg)

### 2026-12-09 · Audit round 29

- **Changed:** 375921890's east face on Rua da Columbofila (was dark stone cladding): white ground floor in an orange pilaster frame, black-framed window, wide white window, navy base, orange upper floors with the curved iron balcony; 285207431 on Rua Dr. Sousa Martins: small beige tiles over a grey stone base, window-door-window-window, stained parapet; the Intermarche car park's bays continued up to the store (the pano stands in a bay). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_patoreal_p1.ts`, `b_centre_g2.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r28_5, r29_0, r29_2)
- **Commit:** Audit round 29: rebuilt front by front from Google Street View (random audit rounds 28-29)

![Audit round 29](building-changes/2026-12-09-audit-r29.jpg)

### 2026-12-09 · Audit round 28

- **Changed:** 700152238's west face on Rua Barao do Rio Zezere (was grey with arched windows): split-face block, blue cladding, brown roller door with a slot window, and the white wall with blue railings and the blue emblem gate in front; 705776591 at the corner of Rua da Barquinha (was a plain grey wall): cream over a dark marble base, salmon panels behind the barred windows and door, pink slab edge, the striped corner. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_comercio_warehouses.ts`, `b_audit_r28.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r28_10, r28_16)
- **Commit:** Audit round 28: rebuilt front by front from Google Street View (random audit round 28)

![Audit round 28](building-changes/2026-12-09-audit-r28.jpg)

### 2026-12-09 · Audit round 27, Salgueiro Maia warehouse

- **Changed:** 375090641 on Av. Fernando Salgueiro Maia (was a salmon two-storey house): a white warehouse with a glass curtain front; the portrait billboard on its pole, the fenced lot with tall timber poles and a low white wall, the drive-thru pylon at the car park. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r27.ts`
- **Built from:** Google Street View at the real pano position (2026-05, reference only; data/sv-look r27_5)
- **Commit:** Audit round 27, Salgueiro Maia warehouse: rebuilt front by front from Google Street View (random audit round 27)

![Audit round 27, Salgueiro Maia warehouse](building-changes/2026-12-09-audit-r27b.jpg)

### 2026-12-09 · Audit round 27

- **Changed:** The DIANA LDA industrial unit (700297471) on Rua Damaso Nascimento (was a grey wall with two arched church windows): split-face block, blue corrugated top with the name, blue pilasters, two rows of small windows, the open loading bay, the yard's blue bar railings and the white annex; 377956952 on Rua Zeca Afonso: projecting balconies at the sides, the recessed one in the middle. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r27.ts`, `b_misc_g8.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r27_8, r27_1)
- **Commit:** Audit round 27: rebuilt front by front from Google Street View (random audit round 27)

![Audit round 27](building-changes/2026-12-09-audit-r27.jpg)

### 2026-12-09 · Audit round 25, Armada and Joao de Deus

- **Changed:** 263079340 on Rua da Armada: glazed casements in thick stone surrounds on the ground floor and louvred vents in the marble base; 377439951 on Rua Joao de Deus: glazed door, pale marble base, the projecting first-floor slab with a solid white balcony front. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_armada_ar1.ts`, `b_joaodeus_jd2.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r25_0, r25_8)
- **Commit:** Audit round 25, Armada and Joao de Deus: rebuilt front by front from Google Street View (random audit round 25)

![Audit round 25, Armada and Joao de Deus](building-changes/2026-12-09-audit-r25c.jpg)

### 2026-12-09 · Audit round 26

- **Changed:** Travessa da Cegonha: 705784415 split into its east part and the two-storey green-tiled house west of the yard, so the yard is open with a low white wall at its back (round 23's notch left tall grey walls round it); 374530442's west end gets its white door and small window. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_misc_g9.ts`, `b_en125_t2.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r26_5, r26_16)
- **Commit:** Audit round 26: rebuilt front by front from Google Street View (random audit round 26)

![Audit round 26](building-changes/2026-12-09-audit-r26.jpg)

### 2026-12-09 · Audit round 25, Catarina Eufemia

- **Changed:** 376064935 on Rua Catarina Eufemia: grey marble base instead of the dark band, no ochre stripe, upper floors on projecting cream balcony slabs with solid fronts. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_facing_fb7.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r25_5)
- **Commit:** Audit round 25, Catarina Eufemia: rebuilt front by front from Google Street View (random audit round 25)

![Audit round 25, Catarina Eufemia](building-changes/2026-12-09-audit-r25b.jpg)

### 2026-12-09 · Audit round 25

- **Changed:** 375953560's south-west end on Rua da Angola: a blank white gable over a grey base, not the ochre front with big windows the shells drew. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_facing_fb6.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r25_2)
- **Commit:** Audit round 25: rebuilt front by front from Google Street View (random audit round 25)

![Audit round 25](building-changes/2026-12-09-audit-r25.jpg)

### 2026-12-09 · Audit round 24

- **Changed:** The REALBIG workshop end of 263269675 on Rua do Comercio (strip window, three dark windows, blue cladding with the sign) and the white electrical kiosk at its corner; the bus shelter by the tennis club on Duarte Pacheco; Praceta Zeca Afonso: 1030997383's shopfronts, tiled entrance and glass balcony, 1030997386's west face with the tan band and arched loggias. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_facing_fb1.ts`, `b_facing_fb12.ts`, `b_misc_g8.ts`, `b_audit_r24.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r24_*)
- **Commit:** Audit round 24: rebuilt front by front from Google Street View (random audit round 24)

![Audit round 24](building-changes/2026-12-09-audit-r24.jpg)

### 2026-12-09 · Audit round 23

- **Changed:** Travessa da Cegonha: the yard behind the low white wall notched out of 705784415 (its outline filled it; the 2023 photo's shadowed strip), the wall with its tiled cap and hatch added; 375953559's west front on Beco da Praca de Touros (timber balcony bays, white towers, yellow strip over the entrance); the asphalt car park off Rua Barao do Rio Zezere. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_misc_g9.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r22_0, r23_*)
- **Commit:** Audit round 23: rebuilt front by front from Google Street View (random audit round 23)

![Audit round 23](building-changes/2026-12-09-audit-r23.jpg)

### 2026-12-09 · Audit round 22

- **Changed:** The warehouse 263269675 on Rua Barao do Rio Zezere (was a blank wall with one door): grey precast panels, blue corrugated cladding along the top, two tall brown doors, the green door between grilled windows, high strip windows; the row of prefab cabins, site fence and bins on Av. das Comunidades Portuguesas. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_facing_fb1.ts`, `b_audit_r22.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r22_7, r22_15)
- **Commit:** Audit round 22: rebuilt front by front from Google Street View (random audit round 22)

![Audit round 22](building-changes/2026-12-09-audit-r22.jpg)

### 2026-12-09 · Audit round 21

- **Changed:** Continente on the EN125: the blue 'modelo' plaques (older photos) removed, the glass lighter; the forecourt's red totem with the roundel and P sign, the bike rack, the raised planted island and the grey concrete wall along the car park ramp added. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_en125_continente.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r21_9)
- **Commit:** Audit round 21: rebuilt front by front from Google Street View (random audit round 21)

![Audit round 21](building-changes/2026-12-09-audit-r21.jpg)

### 2026-12-09 · Audit round 20

- **Changed:** Rua dos Fronteiricos: the two machine-detected hipped-roof cottages (-89, -619) were the terraced houses' projecting garage blocks: now flat-topped white blocks with a sectional garage door on a stone base, green-shuttered windows on the houses behind (1030997374/375); 686637914's Rua da Utopia face gets the small square windows between the roller windows (new spec token q). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r20.ts`, `b_misc_g8.ts`, `en125Kit.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r20_*)
- **Commit:** Audit round 20: rebuilt front by front from Google Street View (random audit round 20)

![Audit round 20](building-changes/2026-12-09-audit-r20.jpg)

### 2026-12-09 · Audit round 19

- **Changed:** The Guadiana Sol courtyard wall (brick tiles, name, letterboxes, white gates) on Rua Jornal do Algarve; the hedge along the tennis club on Duarte Pacheco; the green obra board on Comunidades Portuguesas; car parks off Rua do Esteiro and Rua das Marinhas; 376049091's windows moved to its Egas Moniz face, its Rua da Utopia face blank with the cream panel and pilaster; Egas Moniz bands pale yellow; rubble-stone wall and piers at the Algarve villa (375090658). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r19.ts`, `b_egasmoniz_e1.ts`, `b_en125_t6.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r19_*)
- **Commit:** Audit round 19: rebuilt front by front from Google Street View (random audit round 19)

![Audit round 19](building-changes/2026-12-09-audit-r19.jpg)

### 2026-12-09 · Audit round 18

- **Changed:** 263269681's tiled end wall with its paired windows, the snack bar's glass front, brown awning and timber picket terrace; 375953554's plain cream east front on Beco da Praca de Touros (was balconies and a brown base); the adventure park's green weld-mesh fence and gate on Estrada da Mata; the vacant lot's wire fence on Rua Reinaldo Manuel dos Santos. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r18.ts`, `b_comercio_g6.ts`, `b_centre_g3.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r18_*)
- **Commit:** Audit round 18: rebuilt front by front from Google Street View (random audit round 18)

![Audit round 18](building-changes/2026-12-09-audit-r18.jpg)

### 2026-12-09 · Audit round 17

- **Changed:** Electrical cabin, blue sign pylon, recycling bank and portrait billboard on Av. das Comunidades Portuguesas; the empty steel frame and concrete lamp pole on the riverside walk at Rua de Arenilha; the curved bow window on the Praceta do Limoeiro villa (374561864); a solid white front wall at 374561873; Rua da Princesa no. 33 (derelict, green grilled door, grey garage) and no. 35 (white, roller window, grilled brown door). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r17.ts`, `b_audit_r5_limoeiro.ts`, `b_limoeiro_lm1.ts`, `b_centre_g1.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r17_*)
- **Commit:** Audit round 17: rebuilt front by front from Google Street View (random audit round 17)

![Audit round 17](building-changes/2026-12-09-audit-r17.jpg)

### 2026-12-09 · Audit round 16

- **Changed:** Transformer kiosk, utility block and fenced generator by the retail park on Av. Fernando Salgueiro Maia; rubble-stone pier and chain-link with teal mesh before the blue-trimmed cottage; townhouse 701529615 garage on the left like its neighbour; 374323371 balcony bays and louvred centre windows; 705781874 pale yellow with its small window, barred brown door and roller window. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r16.ts`, `b_en125_t6.ts`, `b_alfredobarreto_ab1.ts`, `b_misc_g9.ts`, `b_bairro_w3.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r16_*)
- **Commit:** Audit round 16: rebuilt front by front from Google Street View (random audit round 16)

![Audit round 16](building-changes/2026-12-09-audit-r16.jpg)

### 2026-12-09 · Audit round 15

- **Changed:** Prefab hut row on Rua Armando Luis Caleiro Lopes; billboards, empty frame and reed fence at the Municipio de Playa roundabout; garden walls and paved car park on Av. Fernando Salgueiro Maia; cream villa with arched porch and lattice balcony plus its white neighbour and fences (374538440/442); 3829 white not green, 374543828 green with its avenue front, 3830 flat pierced parapet; 1031040225's west front with the slatted loggia; derelict 285879837 on Rua da Princesa. Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_r15.ts`, `b_en125_t14.ts`, `b_en125_t4.ts`, `b_facing_fb6.ts`, `b_facing_fb13.ts`, `b_centre_g1.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r15_*)
- **Commit:** Audit round 15: rebuilt front by front from Google Street View (random audit round 15)

![Audit round 15](building-changes/2026-12-09-audit-r15.jpg)

### 2026-12-09 · Audit round 14

- **Changed:** White wall with red railing along the pines on Av. Eng. Sebastiao Ramirez; hedge, posts, gate pillar and pavers on Av. Fernando Salgueiro Maia; shop railing and nose-in car park on Rua Dr. Jose Sequeira Colaco Fernandes; the white single-storey building and car park on Rua das Marinhas; zigzag relief tiles and white parapet on Berreu 705781905; green balcony fronts on Rua dos Eucaliptos (1030999076/77). Image: game before | after from the photo spots (game renders only).
- **Files:** `b_audit_walls.ts`, `b_berreu_br1.ts`, `b_facing_fb13.ts`, `en125Kit.ts`, `roadFixes.ts`
- **Built from:** Google Street View at the real pano positions (2026-05, reference only; data/sv-look r14_*)
- **Commit:** Audit round 14: rebuilt front by front from Google Street View (random audit round 14)

![Audit round 14](building-changes/2026-12-09-audit-r14.jpg)

### 2026-12-09 · Round 13: a field fence, a hedge and railing, a bus shelter, a steel frame

- **Changed:** Random Street View audit round 13: a timber-post wire fence across the dry field on Rua da Garça Real; a ~0.9 m hedge with a black iron railing and the recycling bins on the EN125 at (-960, 239); the glass bus shelter by the Pingo Doce car park; the tall steel frame on the sandy lot on Rua de Arenilha. Added to the audit walls module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_walls.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r13_17, r13_6, r13_10, r13_4)
- **Commit:** Round 13: a field fence, a hedge and railing, a bus shelter, a steel frame: rebuilt front by front from Street View

![Round 13: a field fence, a hedge and railing, a bus shelter, a steel frame](building-changes/2026-12-09-audit-r13-objects.jpg)

### 2026-12-09 · The EN125 primary school and a pilastered block

- **Changed:** Random Street View audit round 12: the primary school on the EN125 (374544555) is white and single storey with a raised centre carrying ESCOLA PRIMÁRIA, brown arched doors at each end and a band of brown-framed windows, behind a low white wall under a mesh fence (the game had a pink two-storey block); 1537677052 on Rua Dr José Sequeira Colaço Fernandes is a four-storey yellow block between red pilasters with balconies and arched doors (the game had two storeys). New module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_r12.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r12_0, r12_8)
- **Commit:** The EN125 primary school and a pilastered block: rebuilt front by front from Street View

![The EN125 primary school and a pilastered block](building-changes/2026-12-09-audit-r12.jpg)

### 2026-12-09 · Billboards at the north roundabout, the sports hall totem

- **Changed:** Random Street View audit round 10: the roadside billboards at the north roundabout (a big one on two legs by the graffiti warehouse, two more along the road; drawn as generic posters, not the adverts) and the teal-and-white car-park totem at the sports hall on Estrada da Mata. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_r10.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r10_7, r10_16)
- **Commit:** Billboards at the north roundabout, the sports hall totem: rebuilt front by front from Street View

![Billboards at the north roundabout, the sports hall totem](building-changes/2026-12-09-billboards-totem.jpg)

### 2026-12-09 · Round 10: a gable end, a lot fence, a tiled front

- **Changed:** Random Street View audit round 10: 377012092's gable end on Av. Eng. Sebastião Ramirez is white, almost blank, three small windows stacked in the middle under a pitched roof (new module; the game had four windows on two storeys); the overgrown lot on Rua 25 de Abril has a beige ~1 m wall under a dark-green steel bar fence (the game had a bare fence on a yellow kerb); 705781905 on Rua Domiciliano Palma is faced in yellow-and-green tiles under a white cornice. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_r10.ts`, `src/world/landmarks/ref/b_audit_walls.ts`, `src/world/landmarks/ref/b_berreu_br1.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r10_4, r10_12, r10_13)
- **Commit:** Round 10: a gable end, a lot fence, a tiled front: rebuilt front by front from Street View

![Round 10: a gable end, a lot fence, a tiled front](building-changes/2026-12-09-audit-r10.jpg)

### 2026-12-09 · Two fronts from round 9: a parapet and four openings

- **Changed:** Random Street View audit round 9: 705784396 on Rua da Cegonha Branca has a cornice parapet across its front that hides the roof (the game showed the tile hip roof over a bare eave); 705781858 on Rua da Garça Real is cream on a yellow base band with a grille door, a panel door, a shuttered window and a grille door, plain frames (the game had one window in yellow surrounds). Kit: bairro-w3 specs can take parapet / cornice. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_bairro_w3.ts`, `src/world/landmarks/ref/b_garcareal_gr1.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r9_4, r9_16)
- **Commit:** Two fronts from round 9: a parapet and four openings: rebuilt front by front from Street View

![Two fronts from round 9: a parapet and four openings](building-changes/2026-12-09-audit-r9-own.jpg)

### 2026-12-09 · The lot wall by the EN125

- **Changed:** Random Street View audit round 8: on the EN125 at (-1077, 272) a flaking whitewashed wall (~1.8 m) closes a vacant lot along the pavement; the game had an open paved square there. No road crosses it. Added to the audit walls module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_walls.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look r8_2)
- **Commit:** The lot wall by the EN125: rebuilt front by front from Street View

![The lot wall by the EN125](building-changes/2026-12-09-en125-lot-wall.jpg)

### 2026-12-09 · Three fronts corrected from round 8

- **Changed:** Random Street View audit round 8: the west-edge terrace (374323363) is cream, not yellow; 285193144 on Rua Dr Sousa Martins has azulejos on its ground floor and a solid balcony slab over; 377956952 on Rua Zeca Afonso has solid white balconies flanking a railed one over a grey tile plinth. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb4.ts`, `src/world/landmarks/ref/b_centre_g2.ts`, `src/world/landmarks/ref/b_misc_g8.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r8_0, r8_4, r8_10)
- **Commit:** Three fronts corrected from round 8: rebuilt front by front from Street View

![Three fronts corrected from round 8](building-changes/2026-12-09-audit-r8-own.jpg)

### 2026-12-09 · The Junta's office front and the Exército arcade's pink

- **Changed:** Random Street View audit round 7: the west face of 705776599 on Rua do Lusitano is the Junta de Freguesia's office (white over a yellow base, a glazed door under the yellow Gabinete de atendimento sign, a window behind a green grille); the game had the generic ochre side wall. The Rua do Exército arcade's piers are white with a pink pilaster strip over every pier, not grey stone. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_garcareal_gr1.ts`, `src/world/landmarks/ref/b_exercito_ex1.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r7_7, r7_13)
- **Commit:** The Junta's office front and the Exército arcade's pink: rebuilt front by front from Street View

![The Junta's office front and the Exército arcade's pink](building-changes/2026-12-09-audit-r7-own.jpg)

### 2026-12-09 · Mesh fences through the pines

- **Changed:** Random Street View audit round 6: green weld-mesh fences (~1.8 m on green posts) run along Av. das Comunidades Portuguesas through the pines and along Estrada da Mata; the game had open woodland. Added to the audit walls module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_walls.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r6_11, r6_17)
- **Commit:** Mesh fences through the pines: rebuilt front by front from Street View

![Mesh fences through the pines](building-changes/2026-12-09-mata-fences.jpg)

### 2026-12-09 · Burger King's real front, and the Zêzere block in white

- **Changed:** Random Street View audit round 6: the EN125 Burger King is glass in red frames either side of the timber sign tower (centre-left, not at the end), PLAY KING lettering on the left, a grey parapet band over a red line; the game had a white wall with a blue shutter. The Barão do Rio Zêzere block (round 3) is white with grey bands at the floor slabs and continuous glass balconies, not beige. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_t6.ts`, `src/world/landmarks/ref/b_audit_r3.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r6_16, r6_2)
- **Commit:** Burger King's real front, and the Zêzere block in white: rebuilt front by front from Street View

![Burger King's real front, and the Zêzere block in white](building-changes/2026-12-09-audit-r6-own.jpg)

### 2026-12-09 · Praceta do Limoeiro: the villa and the terraced houses

- **Changed:** Random Street View audit round 5: on Praceta do Limoeiro the game had a flat grey wall and three flat-roofed coloured cubes. Street View: a white two-storey villa with its bow window behind a baluster wall and hedge, and white terraced houses with white garage doors and roller windows behind low white walls with black iron gates. New module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_r5_limoeiro.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look r5_0, r5_15)
- **Commit:** Praceta do Limoeiro: the villa and the terraced houses: rebuilt front by front from Street View

![Praceta do Limoeiro: the villa and the terraced houses](building-changes/2026-12-09-praceta-limoeiro.jpg)

### 2026-12-09 · Two fronts corrected: Sousa Martins and Garça Real

- **Changed:** Random Street View audit round 5: 285207437 on Rua Dr Sousa Martins is one storey (white, yellow pilasters and parapet band, grey stone base, a brown panelled door and a shuttered window); its 5.1 m LiDAR eave had given it a second floor. 705781852 on Rua da Garça Real is faced in beige diamond tiles to the top, not white render over a 3 m tiled base. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_centre_g2.ts`, `src/world/landmarks/ref/b_garcareal_gr1.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r5_2, r5_12)
- **Commit:** Two fronts corrected: Sousa Martins and Garça Real: rebuilt front by front from Street View

![Two fronts corrected: Sousa Martins and Garça Real](building-changes/2026-12-09-audit-r5-own.jpg)

### 2026-12-09 · Two missing boundary walls

- **Changed:** Random Street View audit round 4: a ~3 m weathered white masonry wall on Rua Barão do Rio Zêzere (the game had an open lot) and a ~1.3 m rubble-stone garden wall with its gate opening on Rua do Limoeiro (the game had an open plaza). New module. The Limoeiro gate leaf is still only a low dark bar. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_walls.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r4_3, r4_9)
- **Commit:** Two missing boundary walls: rebuilt front by front from Street View

![Two missing boundary walls](building-changes/2026-12-09-audit-walls.jpg)

### 2026-12-09 · A blank gable on Rua da Angola

- **Changed:** Random Street View audit round 4: w376049080's north gable on Rua da Angola is a blank white wall with a grey render panel; the shells had drawn windows and a door there. Drawn as a blank second front (no extra volume or roof). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_caleirolopes_ac1.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look r4_6)
- **Commit:** A blank gable on Rua da Angola: rebuilt front by front from Street View

![A blank gable on Rua da Angola](building-changes/2026-12-09-angola-gable.jpg)

### 2026-12-09 · The block's other face on Rua da Utopia

- **Changed:** Random Street View audit round 3: w686637914's long north face on Rua da Utopia was the shells' generic wall (a maroon ground floor with doors); Street View shows plain white with roller-shuttered windows alternating with small ones. Drawn as a second front (no extra volume or roof). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_misc_g8.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look r3_9)
- **Commit:** The block's other face on Rua da Utopia: rebuilt front by front from Street View

![The block's other face on Rua da Utopia](building-changes/2026-12-09-utopia-north-face.jpg)

### 2026-12-09 · The modern block on Barão do Rio Zêzere / Sousa Martins

- **Changed:** Random Street View audit round 3: the big block between Rua Barão do Rio Zêzere and Rua Doutor Sousa Martins (w376092912) was drawn as old rough render with a green door; Street View shows a modern block on both street fronts: grey-tiled base, cream render, grey roller shutters and wide aluminium windows on the ground floor, glass-railed balconies above. New module (the second front draws no extra volume or roof). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_audit_r3.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look r3_2, r3_14)
- **Commit:** The modern block on Barão do Rio Zêzere / Sousa Martins: rebuilt front by front from Street View

![The modern block on Barão do Rio Zêzere / Sousa Martins](building-changes/2026-12-09-audit-r3.jpg)

### 2026-12-09 · The old shed on Rua dos Pombais

- **Changed:** Random Street View audit round 2: the 100 m building on Rua dos Pombais (w173661451) is an old industrial shed, not an apartment block: pale weathered render between pilasters, a band of steel-framed multi-pane windows at mid height, a green weld-mesh fence on a low white wall in front. New module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_pombais_shed.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rt17)
- **Commit:** The old shed on Rua dos Pombais: rebuilt front by front from Street View

![The old shed on Rua dos Pombais](building-changes/2026-12-09-pombais-shed.jpg)

### 2026-12-09 · No phantom gate at Escola António Aleixo

- **Changed:** Random Street View audit round 2: the school gate the civic3 bake put on the grounds edge nearest a street (a white portal with three flags, at (100, 765) on Av. Eng. Sebastião Ramirez) is not there in reality: Street View shows only the green mesh fence. The fence now runs on unbroken there and the portal is gone (the real gate's position is still unknown). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/civic3.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rt4)
- **Commit:** No phantom gate at Escola António Aleixo: rebuilt front by front from Street View

![No phantom gate at Escola António Aleixo](building-changes/2026-12-09-aleixo-no-portal.jpg)

### 2026-12-09 · The condominium gate off Rua Jornal do Algarve

- **Changed:** Random Street View audit round 2: the passage between the two apartment blocks off Rua Jornal do Algarve is closed ~8 m in by a condominium gate: low pale-marble walls with the letterboxes, a white pedestrian gate either side, and the garage entrance (a white sectional door in a peach portal); the game left it open. New module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_jornalalgarve_gate.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rt5)
- **Commit:** The condominium gate off Rua Jornal do Algarve: rebuilt front by front from Street View

![The condominium gate off Rua Jornal do Algarve](building-changes/2026-12-09-jornalalgarve-gate.jpg)

### 2026-12-09 · More bays on Av. Doutor Álvaro Cunhal

- **Changed:** Random Street View audit round 2: bays on asphalt along Av. Doutor Álvaro Cunhal's north side at x -653 .. -622 (the game had a calçada plaza there); added as a parking area on the asphalt the 2023 photo shows. The car park system now fills it. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/roadFixes.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rt13) + the 2023 aerial photo
- **Commit:** More bays on Av. Doutor Álvaro Cunhal: rebuilt front by front from Street View

![More bays on Av. Doutor Álvaro Cunhal](building-changes/2026-12-09-cunhal-bays-east.jpg)

### 2026-12-09 · The sports ground's hedge and fence on Av. Duarte Pacheco

- **Changed:** Random Street View audit: along the back of the pavement on Av. Ministro Duarte Pacheco the sports ground has a clipped hedge (~1.2 m) with a green weld-mesh fence behind it to ~2.5 m; the game had open ground. Added parallel to the pitches' east edge, z 765 .. 812. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_duartepacheco_field_hedge.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rs6)
- **Commit:** The sports ground's hedge and fence on Av. Duarte Pacheco: rebuilt front by front from Street View

![The sports ground's hedge and fence on Av. Duarte Pacheco](building-changes/2026-12-09-duartepacheco-hedge.jpg)

### 2026-12-09 · The billboard square on Av. Sebastião Ramirez

- **Changed:** Random Street View audit: by the pines on Av. Engenheiro Sebastião Ramirez there is a calçada square with two big roadside billboards on steel posts and a red sign totem; the game had sand and scrub. Square added as a plaza (roadFixes.ts), billboards (generic posters, not copies of the adverts) and the totem in a new module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_ramirez_billboards.ts`, `src/world/roadFixes.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rs12)
- **Commit:** The billboard square on Av. Sebastião Ramirez: rebuilt front by front from Street View

![The billboard square on Av. Sebastião Ramirez](building-changes/2026-12-09-ramirez-billboards.jpg)

### 2026-12-09 · Two car parks the game paved as plazas

- **Changed:** Random Street View audit: the asphalt car park in front of the school on Rua de Santo António de Arenilha (it was a sand plaza) and the bays along Av. Doutor Álvaro Cunhal's north side (it was calçada) added as parking areas on the asphalt the 2023 photo shows (roadFixes.ts). Car parks that meet a road no longer get a raised pavement slab over their bays (ground/extras.ts), and the roads' verge bands no longer paint calçada over them (ground/masks.ts). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/roadFixes.ts`, `src/world/ground/extras.ts`, `src/world/ground/masks.ts`
- **Built from:** Google Street View at the exact pano positions (2026-05, reference only, data/sv-look rs1, rs8) + the 2023 aerial photo
- **Commit:** Two car parks the game paved as plazas: rebuilt front by front from Street View

![Two car parks the game paved as plazas](building-changes/2026-12-09-carparks-arenilha-cunhal.jpg)

### 2026-12-09 · The transformer tower by Rua da Garça Real

- **Changed:** Random Street View audit: a tall narrow white transformer tower (about 2.8 m square, 7.5 m high, grey double door, line brackets) stands on the waste ground about 6 m from the pano at (-1234, -149). Not in OSM, so the game had nothing there. New module. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_garcareal_tower.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rs16)
- **Commit:** The transformer tower by Rua da Garça Real: rebuilt front by front from Street View

![The transformer tower by Rua da Garça Real](building-changes/2026-12-09-garcareal-tower.jpg)

### 2026-12-09 · A street OSM forgot, off Rua João de Deus

- **Changed:** Random Street View audit (camera placed at the real pano position): the street running east from Rua João de Deus across Jacinto José de Andrade to Padre Jorge Leiria is not in OSM, so the game paved it all as calçada with a lamp where the carriageway is. Added as a 6.5 m residential way (roadFixes.ts missingStreets), placed on the asphalt the 2023 photo shows. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/roadFixes.ts`
- **Built from:** Google Street View at the exact pano position (2026-05, reference only, data/sv-look rs13) + the 2023 aerial photo
- **Commit:** A street OSM forgot, off Rua João de Deus: rebuilt front by front from Street View

![A street OSM forgot, off Rua João de Deus](building-changes/2026-12-09-missing-street-jdeus.jpg)

### 2026-12-09 · The industrial estate's north row, and every warehouse claimed

- **Changed:** The warehouse module claimed only 4 of its units, so the rest were also drawn by the generic pass in the same place (the flicker on the estate). It now claims every unit it draws, and the north row (700297472-478) is back: block walls, the folding doors where Street View puts them (one open workshop, one unit with windows only), high windows, yard walls with blue rails. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_comercio_warehouses.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/sv-look f-151 .. f-157)
- **Commit:** The industrial estate's north row, and every warehouse claimed: rebuilt front by front from Street View

![The industrial estate's north row, and every warehouse claimed](building-changes/2026-12-09-estate-north-row.jpg)

### 2026-12-09 · Mike's Gym, Top Car and the old factory

- **Changed:** The block south of the old station was one machine-traced 82 m outline drawn as a generic hall with arched windows. Street View every 20 m along it: Mike's Gym (white on grey, barred windows either side of a glazed door and fanlight, its sign), Top Car / Cartageno & Cartageno (the open workshop bay on a lilac base, grey sign band and panels), then the old factory, pinkish white with green steel windows and a green double door. Same outline (extra -25 dropped and redrawn). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_estacaovelha_topcar.ts`
- **Built from:** Google Street View looked up from the street every 20 m (2026-05, reference only, kept in data/sv-look tc*, x25)
- **Commit:** Mike's Gym, Top Car and the old factory: rebuilt front by front from Street View

![Mike's Gym, Top Car and the old factory](building-changes/2026-12-09-topcar-row.jpg)

### 2026-12-09 · Ana Cabeleireiros on the EN125

- **Changed:** Diogo's screenshot at (-1063, 267) showed a blank wall at the corner. Street View: the EN125 end of the white box is the Ana Cabeleireiros shopfront: white over a black glossy band, the wide shop window with the salon's logo, a beige stone panel at its west end. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_t3.ts`
- **Built from:** Google Street View looked up from the EN125 (2026-05, reference only, kept in data/sv-look li-1062)
- **Commit:** Ana Cabeleireiros on the EN125: rebuilt front by front from Street View

![Ana Cabeleireiros on the EN125](building-changes/2026-12-09-ana-cabeleireiros.jpg)

### 2026-12-09 · Intermarché, its real shopfront

- **Changed:** The Intermarché north of the station was a plain grey box (a one-line spec on its back wall). Street View: the shopfront is on the west side over the car park: red lower wall with shop glazing and glazed entrance doors, a white canopy band all along, orange cladding to the north and brown-orange panels with the Intermarché lettering to the south. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_intermarche.ts`, `src/world/landmarks/ref/b_facing_fb1.ts`
- **Built from:** Google Street View looked up from the car park (2026-05, reference only, kept in data/sv-look im-*)
- **Commit:** Intermarché, its real shopfront: rebuilt front by front from Street View

![Intermarché, its real shopfront](building-changes/2026-12-09-intermarche.jpg)

### 2026-12-09 · Família Viva, beside the GYM

- **Changed:** Diogo's screenshot at (-146, -323) showed a long blank wall. Street View: a grey hall under a black timber-clad fascia carrying the Família Viva sign, high white-framed windows over white poster panels, a grey sliding door, then a white shed trimmed in blue with a blue roller door. Own module now (it was a one-line spec in road-facing batch 1). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_familia_viva.ts`, `src/world/landmarks/ref/b_facing_fb1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/sv-look est-gym2)
- **Commit:** Família Viva, beside the GYM: rebuilt front by front from Street View

![Família Viva, beside the GYM](building-changes/2026-12-09-familia-viva.jpg)

### 2026-12-09 · The GYM, its real pale grey

- **Changed:** Diogo's screenshot at (-154, -321): the GYM read dark grey with black window frames and the letters off to one side. Street View: a pale grey gabled hall (#cdd0d2), white-framed windows, GYM in white (dark edged) centred over the door and its awning. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_gym_algarvio_luzia.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/sv-look est-gym*)
- **Commit:** The GYM, its real pale grey: rebuilt front by front from Street View

![The GYM, its real pale grey](building-changes/2026-12-09-gym-colour.jpg)

### 2026-12-09 · Escola Secundária's street wall

- **Changed:** Diogo's screenshot at (-430, -241) showed a white block behind a mesh fence with a canopy sign. Street View: a tall bare concrete boundary wall at the back of the pavement, ESCOLA SECUNDÁRIA DE VILA REAL DE SANTO ANTÓNIO in metal letters along its top, three grey louvred service doors, the school block behind. New module adds the wall (civic3's buildings unchanged). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_secundaria_wall.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/sv-look est-school)
- **Commit:** Escola Secundária's street wall: rebuilt front by front from Street View

![Escola Secundária's street wall](building-changes/2026-12-09-secundaria-wall.jpg)

### 2026-12-09 · Casa do Benfica and the Tommy Dourador car wash

- **Changed:** Diogo's screenshot at (-244, -292) showed a long red RESTAURANTE front. Street View: the restaurant is only the west 5.6 m (red dado and fascia); the rest is the Tommy Dourador car wash on a grey base: a brown-framed window, the wide dark wash bay under its oval sign, two windows, the rust-brown gate with an open grille above. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_casa_benfica_nortenha.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/sv-look est-rest*)
- **Commit:** Casa do Benfica and the Tommy Dourador car wash: rebuilt front by front from Street View

![Casa do Benfica and the Tommy Dourador car wash](building-changes/2026-12-09-tommy-dourador.jpg)

### 2026-12-09 · Continente Modelo and Pingo Doce on the EN125

- **Changed:** Continente Modelo built (it was a generic box): glass curtain wall under a white flat canopy and grey fascia, CONTINENTE in free-standing red letters, modelo on the glass, the red C roundel panel, BAGGA and wells. Pingo Doce gets its car-park front (grey cladding under a white band, the glazed entrance in a dark portal, the logo) and its white shade-sail carports on posts, on the two carport blocks the 2023 photo shows (they were generic flat slabs). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_continente.ts`, `src/world/landmarks/ref/b_marmeleiro_mm1.ts`
- **Built from:** Google Street View looked up from the road and the car parks (2026-05, reference only, kept in data/sv-look cm-*, pd-*)
- **Commit:** Continente Modelo and Pingo Doce on the EN125: rebuilt front by front from Street View

![Continente Modelo and Pingo Doce on the EN125](building-changes/2026-12-09-en125-continente-pingodoce.jpg)

### 2026-12-09 · One aerial roof per building

- **Changed:** Corner houses drawn with a second front (house() with mass: false and no roof: false) asked refShells for the aerial roof again over the whole outline, on top of the roof the volume already gets. ref/index.ts now keeps one aerial roof per building across all modules: 48 second roofs dropped, no building left without one (265 volumes still get the roof they lacked). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/index.ts`
- **Built from:** Diogo's H-key inconsistency screenshots (Downloads/VRSA, 9 Dec 2026), checked in the game
- **Commit:** One aerial roof per building: rebuilt front by front from Diogo's in-game screenshots

![One aerial roof per building](building-changes/2026-12-09-roofs-one-per-building.jpg)

### 2026-12-09 · Roofs on top of roofs

- **Changed:** The tile eave strip on the rebuilt fronts (en125Kit tileEave) was a 2.4 m slab rising back over the wall, so it sat on top of the roof refShells draws from the aerial photo, or stood up over flat-roofed houses. It is now a 0.45 m eave lip tucked under the shell's roof. Applies to every EN125 / street / road-facing front built with it. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Diogo's H-key inconsistency screenshots (Downloads/VRSA, 9 Dec 2026), checked in the game
- **Commit:** Roofs on top of roofs: rebuilt front by front from Diogo's in-game screenshots

![Roofs on top of roofs](building-changes/2026-12-09-roofs-eave-lip.jpg)

### 2026-12-09 · Road-facing fronts, batch 21

- **Changed:** 15 fronts at the west end and in Monte Gordo rebuilt from Street View and corrected after a critique pass: the blue arched door, the red-trimmed yellow cottage, the four long Monte Gordo blocks with continuous grey-rail balconies and dark shutters, the slab-balcony block, a stone-based cottage. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb21.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 21: rebuilt front by front from Street View

![Road-facing fronts, batch 21](building-changes/2026-12-09-facing-fb21.jpg)

### 2026-12-09 · Road-facing fronts, batch 20

- **Changed:** 15 houses near Monte Gordo's edge rebuilt from Street View and corrected after a critique pass: the red pillared-porch bungalow, the orange two-storey with brown-shuttered balconies, the arched-loggia cottages, the lilac azulejo front, ochre and salmon surrounds. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb20.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 20: rebuilt front by front from Street View

![Road-facing fronts, batch 20](building-changes/2026-12-09-facing-fb20.jpg)

### 2026-12-09 · Road-facing fronts, batch 19

- **Changed:** 16 houses in the tiled bairro west of the Pingo Doce rebuilt from Street View and corrected after a critique pass: brown stone-tile, orange chevron, orange fish-scale and cream brick-tile claddings, the light-blue house, single storeys whose LiDAR eave read as two. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb19.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 19: rebuilt front by front from Street View

![Road-facing fronts, batch 19](building-changes/2026-12-09-facing-fb19.jpg)

### 2026-12-09 · Road-facing fronts, batch 18

- **Changed:** 15 fronts in the bairros west of the Pingo Doce rebuilt from Street View, corrected and extended after a critique pass (blue-shuttered gable house, the pink house with grey bays, green garages and a carport, the terracotta-check cottage, the restaurant pavilion, the yellow-post veranda). Kit: arched porches get a moulded arch so they no longer read as flat dark holes. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb18.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 18: rebuilt front by front from Street View

![Road-facing fronts, batch 18](building-changes/2026-12-09-facing-fb18.jpg)

### 2026-12-09 · Road-facing fronts, batch 17

- **Changed:** 11 fronts along the old road west and the Monte Gordo-side bairros rebuilt from Street View and corrected after a critique pass (stone-framed cottage, the pink-fascia shop, the house with red-brown slab balconies, the grey arcade under a yellow band, the car showroom, gable-end barns). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb17.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 17: rebuilt front by front from Street View

![Road-facing fronts, batch 17](building-changes/2026-12-09-facing-fb17.jpg)

### 2026-12-09 · Road-facing fronts, batch 16

- **Changed:** 16 fronts in the far west and on the Monte Gordo side rebuilt from Street View and corrected after a critique pass (peach and pink blocks with arched entries, the mint-framed row, the verandah house, the blue-trimmed cottage with its louvred door, gable-end barns). Kit: new token A for an arched glazed door. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb16.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 16: rebuilt front by front from Street View

![Road-facing fronts, batch 16](building-changes/2026-12-09-facing-fb16.jpg)

### 2026-12-09 · Road-facing fronts, batch 15

- **Changed:** 11 cottages, garage annexes and end walls in the far-west bairros rebuilt from Street View, corrected and extended after a critique pass. Kit: a coloured garage door is now a panelled door (smooth, not louvred); new token L for a full-height louvred door. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb15.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 15: rebuilt front by front from Street View

![Road-facing fronts, batch 15](building-changes/2026-12-09-facing-fb15.jpg)

### 2026-12-09 · Road-facing fronts, batch 14

- **Changed:** 13 cottages and small houses in the far-west bairros rebuilt from Street View and corrected after a critique pass (yellow cottages with marble dados, the terracotta garage, ochre-trimmed houses with brown louvres, the white garage box with its side window, the yellow porch house). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb14.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 14: rebuilt front by front from Street View

![Road-facing fronts, batch 14](building-changes/2026-12-09-facing-fb14.jpg)

### 2026-12-09 · Road-facing fronts, batch 13

- **Changed:** 18 fronts on the north-west housing blocks and the west bairros rebuilt from Street View, corrected after a critique pass (balconies either side of glazed stair columns, green-glass balconies, beige stone ground floors, barred entrance gates, blue and terracotta stripes under the eaves). Single-storey fronts are now shot at eye level. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb13.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 13: rebuilt front by front from Street View

![Road-facing fronts, batch 13](building-changes/2026-12-09-facing-fb13.jpg)

### 2026-12-09 · Road-facing fronts, batch 12

- **Changed:** 13 ground floors of the modern blocks (north-west and Monte Gordo-side) rebuilt from Street View and corrected after a critique pass: white marble cladding and garage rows, peach blocks with shopfronts and X-railing balconies, grey-clad block with louvres. Kit: checker/cladding colours lifted, they read like concrete before. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb12.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 12: rebuilt front by front from Street View

![Road-facing fronts, batch 12](building-changes/2026-12-09-facing-fb12.jpg)

### 2026-12-09 · Road-facing fronts, batch 11

- **Changed:** 14 fronts in the west bairro streets rebuilt from Street View and corrected after a critique pass: the green azulejo and orange check-tiled houses, the blue house, the yellow-and-pink cottage, the two-storey houses behind column porches, marble dados and stone surrounds. Game camera now aims at each front's middle. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb11.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 11: rebuilt front by front from Street View

![Road-facing fronts, batch 11](building-changes/2026-12-09-facing-fb11.jpg)

### 2026-12-09 · Road-facing fronts, batch 10

- **Changed:** 11 fronts in the west industrial streets and the Monte Gordo-side villas rebuilt from Street View, corrected after a critique pass (two-storey villas whose LiDAR eave was the porch roof, wide workshop openings, the maroon-and-white garage front, grey slatted garages). Five more warehouse units on the Comércio estate row with doors matched across frames (the café and the showroom have no sectional door). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb10.ts`, `src/world/landmarks/ref/b_comercio_warehouses.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 10: rebuilt front by front from Street View

![Road-facing fronts, batch 10](building-changes/2026-12-09-facing-fb10.jpg)

### 2026-12-09 · Industrial estate units

- **Changed:** 8 warehouse units on the estate north-east of Rua do Comércio added to the warehouse module: big folding doors placed where Street View puts them (matched across frames), three high windows, barred windows by the small door, a 1 m yard wall with blue bars to 1.9 m, gates with solid blue lower panels, lighter matte block. The row opposite (700297472-478) stays generic for now: drawing it clashed with the existing building there. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_comercio_warehouses.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Industrial estate units: rebuilt front by front from Street View

![Industrial estate units](building-changes/2026-12-09-facing-fb9.jpg)

### 2026-12-09 · Road-facing fronts, batch 8

- **Changed:** 8 fronts in the north estates and the south industrial edge rebuilt from Street View, corrected after a critique pass (salmon block with its white balcony slabs, the green panel door in its stone surround, the two-storey corner house, Cafetaria Coração's glazed front, doors placed where the photo puts them). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb8.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 8: rebuilt front by front from Street View

![Road-facing fronts, batch 8](building-changes/2026-12-09-facing-fb8.jpg)

### 2026-12-09 · Road-facing fronts, batch 7

- **Changed:** 13 fronts on the west blocks and the social-housing rows rebuilt from Street View, corrected after a critique pass (roller windows not casements, the stone-clad block with barred shutters, the red Factory front, enclosed orange balconies). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb7.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 7: rebuilt front by front from Street View

![Road-facing fronts, batch 7](building-changes/2026-12-09-facing-fb7.jpg)

### 2026-12-09 · Road-facing fronts, batch 6

- **Changed:** 5 fronts on the west road rebuilt from Street View and corrected after a critique pass (porch houses, louvred cottage, the ochre corner block with its white ground floor). Kit: arched porches shallower so they read lit. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb6.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 6: rebuilt front by front from Street View

![Road-facing fronts, batch 6](building-changes/2026-12-09-facing-fb6.jpg)

### 2026-12-09 · Road-facing fronts, batch 5

- **Changed:** 11 fronts on the west estates rebuilt from Street View and corrected after a critique pass (grille colours, slab bands, stone skirts, the two-storey shop block). Kit: wall colours lifted slightly, they read darker in the game than in the photos. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb5.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 5: rebuilt front by front from Street View

![Road-facing fronts, batch 5](building-changes/2026-12-09-facing-fb5.jpg)

### 2026-12-09 · Road-facing fronts, batch 4

- **Changed:** 15 fronts on the west-edge estates rebuilt from Street View: the ochre terrace with its green garages and louvred shutters, the white rows behind their fences, the long blocks. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb4.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 4: rebuilt front by front from Street View

![Road-facing fronts, batch 4](building-changes/2026-12-09-facing-fb4.jpg)

### 2026-12-09 · Road-facing fronts, batch 3

- **Changed:** 13 old-centre and west-edge fronts rebuilt from Street View, corrected after a critique pass (bay counts between pilasters, bricked opening, door kinds). Kit: a garage door given a colour now renders as a painted sectional door in that colour. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb3.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 3: rebuilt front by front from Street View

![Road-facing fronts, batch 3](building-changes/2026-12-09-facing-fb3.jpg)

### 2026-12-09 · Road-facing fronts, batch 2

- **Changed:** 21 old-centre fronts rebuilt from Street View, then corrected after a critique pass (single storeys no longer get an invented upper floor, set-back storeys, louvres, door kinds). Kit: blind windows take their colour, surround and dado greys lifted to match the photos. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb2.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 2: rebuilt front by front from Street View

![Road-facing fronts, batch 2](building-changes/2026-12-09-facing-fb2.jpg)

### 2026-12-09 · Road-facing fronts, batch 1

- **Changed:** 18 road-facing fronts in the centre and port edge rebuilt from Street View: wall colours, dados, bands, doors, windows, balconies. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_facing_fb1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Road-facing fronts, batch 1: rebuilt front by front from Street View

![Road-facing fronts, batch 1](building-changes/2026-12-09-facing-fb1.jpg)

### 2026-12-09 · Rua do Comércio, the warehouse row

- **Changed:** 14 warehouse units on Rua do Comércio's south side: block walls, white, brown and green sectional doors and the small doors as Street View shows them, the high window band, and the yards' fronts: low white walls with blue bar railings, sliding gates and white piers with the meter boxes. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_comercio_warehouses.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua do Comércio, the warehouse row: rebuilt front by front from Street View

![Rua do Comércio, the warehouse row](building-changes/2026-12-09-rua-do-comercio-warehouses.jpg)

### 2026-12-09 · Photo-built streets round 2, critique fixes

- **Changed:** Three more critique subagents compared Egas Moniz, João de Deus, Andorinha do Mar, Estação Velha, Alfredo Barreto, Armada, Limoeiro, Vicente Campinas, Exército, Marmeleiro, Padre Jorge Leiria, Caleiro Lopes, São Gonçalo, the west bairro and the Pombalina blocks with Diogo's photos. Applied: Limoeiro's villas get full tile hip roofs and real glazed bay windows, plastered and stone garden walls; Pombalina blocks get separate two-bay balconies instead of one rail across every floor (specFront no longer draws a full-width balcony unless balFull), thinner red frames; the Exército arcade glazed behind its arches with solid balcony parapets; Vicente Campinas' white shopfronts and corrected bay colours; Armada's peach block on its white marble base; Andorinha's grey panels as bands round the windows, its yellow block two storeys; Alfredo Barreto townhouses mirrored as the photos show, horizontal-bar rails; warehouse doors within their walls; tile grout softened. Image: game before | after from the photo spots (game renders only).
- **Files:** ref modules of the streets above, `en125Kit.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05), and three critique subagents comparing them to the game
- **Commit:** Photo-built streets round 2, critique fixes: rebuilt front by front from Diogo's photos

![Photo-built streets round 2, critique fixes](building-changes/2026-12-09-photo-streets-critique-fixes-2.jpg)

### 2026-12-09 · Photo-built streets, critique fixes

- **Changed:** Three critique subagents compared Lusitano, Jacinto José de Andrade, Pato Real, Comporta, Garça Real, Galeirão and Domiciliano Palma with Diogo's photos. Shared fixes: tiles now come out at their real size (en125Kit tilesAt, used in all these modules), grilled doors are plain single leaves with straight bars over frosted glass (facade.ts fill 'bars'; the ornate 'iron' stays for the old centre). Per building: colour panels no longer cover windows, the arcaded house is an open porch, the olive tiles cover the whole front, the blue tile panels show on their parapet, flat roofs get parapets instead of tile eaves, solid balcony fronts, corrected colours. Image: game before | after from the photo spots (game renders only).
- **Files:** ref modules of the streets above, `en125Kit.ts`, `facade.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05), and three critique subagents comparing them to the game
- **Commit:** Photo-built streets, critique fixes: rebuilt front by front from Diogo's photos

![Photo-built streets, critique fixes](building-changes/2026-12-09-photo-streets-critique-fixes.jpg)

### 2026-12-09 · EN125, critique fixes

- **Changed:** Two critique subagents compared the first EN125 batch with Street View; applied: Burger King's white walls with the red band and taller sign tower, lighter shop glazing (and lighter glass for every photo-rebuilt building, facade.ts), Rotações' darker finer tiles, the flat curved gable and pink piers of the lattice-gate wall, the olive house, the taller orange plinth, the blue VENDE-SE board, the thin creeper on the yellow house, the chain-link fence, the tiled porch hood, the check-tile plinth, two cottages' openings; tile eaves deepened to a real roof slope (en125Kit tileEave); gardenWall gaps can be solid gates. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_t1/t3/t4/t5/t6/t7/t8/t9/t13/t14.ts`, `en125Kit.ts`, `facade.ts`
- **Built from:** Google Street View looked up from the road (2026-05, reference only, kept in data/), and two critique subagents comparing it to the game
- **Commit:** EN125, critique fixes: rebuilt front by front from Street View

![EN125, critique fixes](building-changes/2026-12-09-en125-critique-fixes.jpg)

### 2026-12-09 · Rua António Fernando Santos Tossan, Beco do Forcado and nearby

- **Changed:** 16 buildings, reviewed by a critique subagent against Street View and corrected before pushing: the peach three-storey blocks on Tossan with their stone-faced ground floors and separate iron balconettes, the yellow-trimmed cottage, the pillared porch, the cottages with terracotta and grey tile bases under tile eaves, the white blocks with boxed balconies. specFront: P token (square-pillar porch), solid fronts for bay balconies, eaveH (eave from the photo when the LiDAR includes a taller part behind). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_misc_g9.ts`, `en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/), reviewed by a critique subagent before pushing
- **Commit:** Rua António Fernando Santos Tossan, Beco do Forcado and nearby: rebuilt front by front from Street View

![Rua António Fernando Santos Tossan, Beco do Forcado and nearby](building-changes/2026-12-09-misc-streets-9.jpg)

### 2026-12-09 · Rua dos Flamingos, Rua Dr José Sequeira Colaço Fernandes, Rua Zeca Afonso, Travessa da Cegonha

- **Changed:** 20 buildings, reviewed by a critique subagent against Street View and corrected before pushing: the mint and white cottages with pale blue surrounds, the blocks with green railed balconies, the orange-tiled house on its stone base, the salmon-framed house, the cream houses with garage doors. specFront: B token (projecting balcony across its bay), tilesH (tile dado height, keeps the stone plinth under it), (tokens)*n repeat syntax. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_misc_g8.ts`, `en125Kit.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/), reviewed by a critique subagent before pushing
- **Commit:** Rua dos Flamingos, Rua Dr José Sequeira Colaço Fernandes, Rua Zeca Afonso, Travessa da Cegonha: rebuilt front by front from Street View

![Rua dos Flamingos, Rua Dr José Sequeira Colaço Fernandes, Rua Zeca Afonso, Travessa da Cegonha](building-changes/2026-12-09-misc-streets-8.jpg)

### 2026-12-09 · Old centre, critique fixes

- **Changed:** Two critique subagents compared Street View with the game on Humberto Delgado, 1º de Maio, Cândido dos Reis, Dom Pedro V and Combatentes. Applied: 29 corrected fronts (opening order and types, colours, plinths, single-storey houses no longer get a blank upper floor); specFront: wider stone surrounds (trimW), leaf colours lifted toward the photos, rollers drawn closed, new tokens D (French window on its own balconette) and b (painted blind window), tall fronts without an up line repeat the ground floor's window rhythm. Also Rua do Norte, Rua dos Pinheiros and Rua Vila Verde (west strip, 34 fronts). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/en125Kit.ts`, `b_humberto_hd1.ts`, `b_primeiromaio_m1.ts`, `b_candido_cr1.ts`, `b_dompedro_dp1.ts`, `b_combatentes_cg1.ts`, `b_west_g7.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/), and two critique subagents comparing Street View to the game
- **Commit:** Old centre, critique fixes: rebuilt front by front from Street View

![Old centre, critique fixes](building-changes/2026-12-09-old-centre-critique-fixes.jpg)

### 2026-12-09 · Rua da Estação Velha east end, Rua do Celeiro, Rua de Ayamonte

- **Changed:** 10 buildings: the old railway cottages with brick-framed openings, the blue-based workshops and garages, the yellow workshop with its high window band, the cream blocks. (The Rua do Comércio warehouses are left for a second pass: their renders did not match.) Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_comercio_g6.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua da Estação Velha east end, Rua do Celeiro, Rua de Ayamonte: rebuilt front by front from Street View

![Rua da Estação Velha east end, Rua do Celeiro, Rua de Ayamonte](building-changes/2026-12-09-rua-do-comercio.jpg)

### 2026-12-09 · Praceta Alves Redol, Rua Barão do Rio Zêzere, Rua da Columbófila and nearby

- **Changed:** 14 buildings: the cream housing blocks with yellow bands, the modern townhouses with grey garage doors, the old wall by the port, the pink-trimmed corner, the blue-banded house, the tile-faced and green-banded houses, the cream cottage with brown shutters. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_misc_g5.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Praceta Alves Redol, Rua Barão do Rio Zêzere, Rua da Columbófila and nearby: rebuilt front by front from Street View

![Praceta Alves Redol, Rua Barão do Rio Zêzere, Rua da Columbófila and nearby](building-changes/2026-12-09-misc-streets-5.jpg)

### 2026-12-09 · EN125, the leftovers

- **Changed:** 11 more EN125 fronts: the white cottages under tile roofs with blue, green or yellow trims, the blue-trimmed house, the pale blue cottage with white shutters, the cream cottage with green shutters, the villas behind their walls. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_t14.ts`
- **Built from:** Google Street View looked up from the road (2026-05, reference only, kept in data/)
- **Commit:** EN125, the leftovers: rebuilt front by front from Street View

![EN125, the leftovers](building-changes/2026-12-09-en125-leftovers.jpg)

### 2026-12-09 · Rua João de Deus, the rest

- **Changed:** 13 more buildings on Rua João de Deus: the green-shuttered block with its white balcony fronts, the dark-framed block with its glazed bay strips, the red-tiled house, the yellow- and orange-trimmed cottages, the houses with curved balconies, nº 20, the cream block over its shops. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_joaodeus_jd2.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua João de Deus, the rest: rebuilt front by front from Diogo's photos

![Rua João de Deus, the rest](building-changes/2026-12-09-rua-joao-de-deus-rest.jpg)

### 2026-12-09 · Rua Mestre Manuel Cabanas, Rua Doutor Manuel de Arriaga, Rua António Capa

- **Changed:** 10 buildings: the housing blocks on Mestre Manuel Cabanas and their shop row, the old grid houses with stone surrounds, the rose-red house by the GNR, the ochre house with its green door. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_centre_g3.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua Mestre Manuel Cabanas, Rua Doutor Manuel de Arriaga, Rua António Capa: rebuilt front by front from Street View

![Rua Mestre Manuel Cabanas, Rua Doutor Manuel de Arriaga, Rua António Capa](building-changes/2026-12-09-centre-cabanas-arriaga-capa.jpg)

### 2026-12-09 · Rua Doutor Sousa Martins, Rua Conselheiro Frederico Ramirez

- **Changed:** 11 buildings in the old centre: white grid houses with stone surrounds and grey plinths, the cottages under tile eaves with brown and red doors, the long low house with its parapet, the old house with the green double door. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_centre_g2.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua Doutor Sousa Martins, Rua Conselheiro Frederico Ramirez: rebuilt front by front from Street View

![Rua Doutor Sousa Martins, Rua Conselheiro Frederico Ramirez](building-changes/2026-12-09-centre-sousa-martins-ramirez.jpg)

### 2026-12-09 · Rua Jornal do Algarve, Rua da Princesa, Rua Estreita

- **Changed:** 20 buildings in the old centre: white grid houses with stone surrounds and grey plinths, the pink house with arched windows and a red door, the derelict flaking pair, the green-banded shop fronts, the old cottages. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_centre_g1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua Jornal do Algarve, Rua da Princesa, Rua Estreita: rebuilt front by front from Street View

![Rua Jornal do Algarve, Rua da Princesa, Rua Estreita](building-changes/2026-12-09-centre-jornal-princesa-estreita.jpg)

### 2026-12-09 · Rua Combatentes da Grande Guerra

- **Changed:** 15 buildings on Rua Combatentes da Grande Guerra (old centre): the white grid houses with stone surrounds, the faded red house with its iron balconies, the flaking old cottages, the green-banded shop corner, the long wall with grey-framed blind windows, the orange-banded block. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_combatentes_cg1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua Combatentes da Grande Guerra: rebuilt front by front from Street View

![Rua Combatentes da Grande Guerra](building-changes/2026-12-09-rua-combatentes.jpg)

### 2026-12-09 · Rua Dom Pedro V

- **Changed:** 16 buildings on Rua Dom Pedro V: the grid houses with grey surrounds and marble plinths, the yellow-banded house with its garage door, the green Estofador front on its red-and-white tile dado, the arched casements, the old flaking ochre house, the cream cottages under tile eaves. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_dompedro_dp1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua Dom Pedro V: rebuilt front by front from Street View

![Rua Dom Pedro V](building-changes/2026-12-09-rua-dom-pedro-v.jpg)

### 2026-12-09 · Rua Almirante Cândido dos Reis

- **Changed:** 21 buildings on Rua Almirante Cândido dos Reis: the single-storey grid houses with grey or stone surrounds, the brown-trimmed row under tile eaves, the green-framed arched casements, the pink and blue-grey houses on marble plinths, the azulejo and tile-faced fronts. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_candido_cr1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua Almirante Cândido dos Reis: rebuilt front by front from Street View

![Rua Almirante Cândido dos Reis](building-changes/2026-12-09-rua-candido-dos-reis.jpg)

### 2026-12-09 · Rua 1º de Maio

- **Changed:** 24 buildings on Rua 1º de Maio: the white single-storey Pombaline-grid houses with stone or grey surrounds and plinths, their brown panelled doors, casements and louvres; the azulejo-faced houses; the yellow-framed house; the red-trimmed corner. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_primeiromaio_m1.ts`
- **Built from:** Google Street View looked up from the street (2026-05, reference only, kept in data/)
- **Commit:** Rua 1º de Maio: rebuilt front by front from Street View

![Rua 1º de Maio](building-changes/2026-12-09-rua-1-de-maio.jpg)

### 2026-12-09 · Rua General Humberto Delgado

- **Changed:** 18 buildings on Rua General Humberto Delgado, from Google Street View looked up from the street: the Pombaline houses in white with grey stone surrounds and cornices, green French windows on iron balconettes, the brick-faced house and the grey-trimmed house with arched casements, the cottages with brown casements under tile eaves. specFront gets casement window tokens (c, C arched). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_humberto_hd1.ts`, `en125Kit.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua General Humberto Delgado: rebuilt front by front from Diogo's photos

![Rua General Humberto Delgado](building-changes/2026-12-09-rua-humberto-delgado.jpg)

### 2026-12-09 · Rua Domiciliano Cavêm, Rua Manuel Caldeira, Rua Joaquim Robocho

- **Changed:** 21 apartment blocks: the salmon 1980s blocks with red window frames, red-barred balconies and red doors (Clínica Pombalina's among them), and the white Robocho blocks over their shop row; specFront window frames made thinner. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_pombalina_pb1.ts`, `en125Kit.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Domiciliano Cavêm, Rua Manuel Caldeira, Rua Joaquim Robocho: rebuilt front by front from Diogo's photos

![Rua Domiciliano Cavêm, Rua Manuel Caldeira, Rua Joaquim Robocho](building-changes/2026-12-09-pombalina-blocks.jpg)

### 2026-12-09 · Rua do Lusitano, the rest

- **Changed:** 11 more buildings on Rua do Lusitano: the peach and yellow blocks with their red-framed doors and red-barred balconies, the stone-faced block, the blue house on its orange plinth, the checkerboard-tiled houses, the villa with its outside stair, the cream block with brown balcony rails. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_lusitano_l3.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Lusitano, the rest: rebuilt front by front from Diogo's photos

![Rua do Lusitano, the rest](building-changes/2026-12-09-rua-do-lusitano-rest.jpg)

### 2026-12-09 · Rua Professor Egas Moniz, north end

- **Changed:** 15 buildings at the north end of Rua Professor Egas Moniz (x -455 .. -525): the grey marble shopfronts under a white balcony, the cream block over Susana & Peres, the pink-based blocks with mint glass balconies, the pale yellow houses, the old cottage with tile-panel parapet, the yellow corner block. en125Kit gets specFront(), a front from a one-line description in photo order. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_egasmoniz_e2.ts`, `en125Kit.ts` (specFront)
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Professor Egas Moniz, north end: rebuilt front by front from Diogo's photos

![Rua Professor Egas Moniz, north end](building-changes/2026-12-09-rua-egas-moniz-north.jpg)

### 2026-12-09 · Rua da Cegonha Branca, Rua dos Flamingos, Rua da Barquinha

- **Changed:** 23 houses in the west bairro (x -1028 .. -1198): ochre- and green-trimmed cottages, orange-banded and blue-banded houses, the orange-tile and stone-tile fronts, the double arcades of round-arched porches and loggias, the yellow villa with its arched porch, each front laid out in the order its photo shows. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_bairro_w3.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Cegonha Branca, Rua dos Flamingos, Rua da Barquinha: rebuilt front by front from Diogo's photos

![Rua da Cegonha Branca, Rua dos Flamingos, Rua da Barquinha](building-changes/2026-12-09-west-bairro-streets.jpg)

### 2026-12-09 · Rua São Gonçalo de Lagos

- **Changed:** 8 buildings on Rua São Gonçalo de Lagos: the pink blocks over ground floors of pale stone blocks (nº 20 with its azulejo panel over the door), the white block with the open passage and the estate agent's shopfront, the white houses with dark timber balconies and brown-framed windows, the old factory's long flaking wall with its bricked-up openings. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_saogoncalo_sg1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua São Gonçalo de Lagos: rebuilt front by front from Diogo's photos

![Rua São Gonçalo de Lagos](building-changes/2026-12-09-rua-sao-goncalo-de-lagos.jpg)

### 2026-12-09 · Rua Armando Luís Caleiro Lopes

- **Changed:** 10 buildings on Rua Armando Luís Caleiro Lopes (x -633 .. -672): nine 1980s housing blocks of the Egas Moniz type (white, the yellow stair band with its round-headed entrance, roller windows; under renovation in the May 2026 photos), and the beige stone-faced block with its grey band and glass balcony. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_caleirolopes_ac1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Armando Luís Caleiro Lopes: rebuilt front by front from Diogo's photos

![Rua Armando Luís Caleiro Lopes](building-changes/2026-12-09-rua-armando-caleiro-lopes.jpg)

### 2026-12-09 · Rua Padre Jorge Leiria

- **Changed:** 10 buildings on Rua Padre Jorge Leiria (x -6 .. 68): the 1960s housing blocks under low tile roofs with their stepped stair bays and small balconies (the ochre bay and ochre balcony fronts on 377014032), the block with a grey stair bay and canopy, the cream block on a marble base, the mint-green corner block. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_padrejorge_pj1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Padre Jorge Leiria: rebuilt front by front from Diogo's photos

![Rua Padre Jorge Leiria](building-changes/2026-12-09-rua-padre-jorge-leiria.jpg)

### 2026-12-09 · Rua do Marmeleiro

- **Changed:** 8 buildings on Rua do Marmeleiro (x -1276 .. -1372): the white villa with its big arched porch, the beige house with taupe panels under a breeze-block parapet, the yellow-trimmed house with its balustrade balcony over an arched porch, the cream house with the round opening in its porch, the carport pergola, the supermarket's clad side wall. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_marmeleiro_mm1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Marmeleiro: rebuilt front by front from Diogo's photos

![Rua do Marmeleiro](building-changes/2026-12-09-rua-do-marmeleiro.jpg)

### 2026-12-09 · Rua do Exército

- **Changed:** 13 buildings on Rua do Exército (x -400 .. -455): the pieces of the arcaded block on the south side (round arches on stone piers with the shops behind grilles, arched loggias and white-railed balconies above, pink pilasters), matching the friend's rebuilt corner; the granite-faced shops under a white balustrade balcony; the old ochre wall with its breeze-block parapet; Toledo café under its striped awning. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_exercito_ex1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Exército: rebuilt front by front from Diogo's photos

![Rua do Exército](building-changes/2026-12-09-rua-do-exercito.jpg)

### 2026-12-09 · Rua António Vicente Campinas

- **Changed:** 12 apartment blocks on Rua António Vicente Campinas (x -580 .. -810): the cream blocks with ochre and orange stair bays, the gable ends with their tall slot windows, the peach block over Picanço & Filhos with green balconies, Fidelidade's block with its red fascia, the white blocks with maroon balconies and the arched maroon-framed doors, Zeca's shop under its awning. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_vicentecampinas_vc1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua António Vicente Campinas: rebuilt front by front from Diogo's photos

![Rua António Vicente Campinas](building-changes/2026-12-09-rua-antonio-vicente-campinas.jpg)

### 2026-12-09 · Rua do Limoeiro

- **Changed:** 16 Algarve-style villas on Rua do Limoeiro (x -1389 .. -1445): white or pale yellow, two storeys, a projecting pent roof of tiles over the ground floor and at the eaves, beige stone window frames with white louvres, garage doors, curved bay windows on the corner villas; their garden walls with white balusters, black iron railings and gates, rubble-stone piers or green screens as each photo shows. en125Kit gets pentRoof(). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_limoeiro_lm1.ts`, `en125Kit.ts` (pentRoof)
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Limoeiro: rebuilt front by front from Diogo's photos

![Rua do Limoeiro](building-changes/2026-12-09-rua-do-limoeiro.jpg)

### 2026-12-09 · Rua da Armada

- **Changed:** 8 buildings on Rua da Armada (x -124 .. 207): the long peach block over its white marble base with the bar balcony along the first floor, the white block with dark brown aluminium windows, the house trimmed in pale blue, the blue nº 33 with its arched window surrounds and blue double door, the white house with brown windows in beige stone, the cream blocks at the east end. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_armada_ar1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Armada: rebuilt front by front from Diogo's photos

![Rua da Armada](building-changes/2026-12-09-rua-da-armada.jpg)

### 2026-12-09 · Rua Alfredo Barreto

- **Changed:** 16 buildings on Rua Alfredo Barreto (x -446 .. -574): the row of modern white townhouses, each with its grey roller garage, the open porch recessed under a beige soffit with steps and a low front wall and grey bar gate, the beige box and grey-railed balcony upstairs, mirrored in pairs as the photos show; the row ends' blank walls over crazy-paved stone; the beige stone-faced block. facade.ts gets an open-porch opening fill ('plain'). Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_alfredobarreto_ab1.ts`, `facade.ts` (fill 'plain')
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Alfredo Barreto: rebuilt front by front from Diogo's photos

![Rua Alfredo Barreto](building-changes/2026-12-09-rua-alfredo-barreto.jpg)

### 2026-12-09 · Rua da Estação Velha

- **Changed:** 17 buildings on Rua da Estação Velha (x -228 .. -380): the row of block-walled warehouses with their blue roof edges, high window bands, brown roller doors and the low white walls with blue bar railings in front; the old railway cottages with every opening framed in red brick quoins, their old doors and the two bricked-up openings. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_estacaovelha_ev1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Estação Velha: rebuilt front by front from Diogo's photos

![Rua da Estação Velha](building-changes/2026-12-09-rua-da-estacao-velha.jpg)

### 2026-12-09 · Rua da Andorinha do Mar

- **Changed:** 10 buildings on Rua da Andorinha do Mar (x -1103 .. -1176): the white houses with grey panels and grey slip dados, the porch recessed in an ochre frame under a parapet of ochre blocks, the cream-tiled front with brown tile panels, the yellow nº 7, the pink cottage, the yellow blocks with blue bands and railed balconies. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_andorinha_am1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Andorinha do Mar: rebuilt front by front from Diogo's photos

![Rua da Andorinha do Mar](building-changes/2026-12-09-rua-da-andorinha-do-mar.jpg)

### 2026-12-09 · Rua Domiciliano Palma (Berréu)

- **Changed:** 16 buildings on Rua Domiciliano Palma (x -1124 .. -1171): the peach nº 16 with green shutters, the brick-slip and marble dados, the orange checkerboard front beside its azulejo panel, the beige-tiled cottage, the navy-trimmed house with tile panels in its parapet, the zigzag-tiled front, the slate-faced house, Edifício Girassol. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_berreu_br1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Domiciliano Palma (Berréu): rebuilt front by front from Diogo's photos

![Rua Domiciliano Palma (Berréu)](building-changes/2026-12-09-rua-domiciliano-palma.jpg)

### 2026-12-09 · Rua do Galeirão

- **Changed:** 12 buildings on Rua do Galeirão (x -1018 .. -1089): the white house with its wide yellow window surrounds, the olive checkerboard front, the blue azulejo cottage on its black-and-white check plinth, the house with brown tile panels round green shutters, the old cottages on blue-and-white and green tile dados, nº 23 with its glass-block strip, the modern block with glass balconies. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_galeirao_gl1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Galeirão: rebuilt front by front from Diogo's photos

![Rua do Galeirão](building-changes/2026-12-09-rua-do-galeirao.jpg)

### 2026-12-09 · Rua da Garça Real

- **Changed:** 15 buildings on Rua da Garça Real (x -1076 .. -1237): the old mint-washed cottages, the ochre house with brown-orange surrounds, the diamond-tiled and brown-mosaic fronts, the cream houses with white panels round their openings, the grey modern house with its tile string course and glass balcony, the yellow block with green curved balconies. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_garcareal_gr1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Garça Real: rebuilt front by front from Diogo's photos

![Rua da Garça Real](building-changes/2026-12-09-rua-da-garca-real.jpg)

### 2026-12-09 · Rua da Comporta

- **Changed:** 17 buildings on Rua da Comporta (x -1000 .. -1075, z -83 .. -190) rebuilt from Diogo's photos: the mint-green house with its blue panel and iron balcony, the cream two-storey row on stone-slip plinths, the white house on a terracotta dado, the tile-faced and checkerboard fronts, the blue-trimmed cottage, the peach house with its arcade, nº 23 with its ochre trim and garage doors. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_comporta_cp1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua da Comporta: 17 fronts one by one from Diogo's photos

![Rua da Comporta](building-changes/2026-12-09-rua-da-comporta.jpg)

### 2026-12-09 · Rua João de Deus

- **Changed:** 13 buildings on Rua João de Deus (x -50 .. -125, z 478 .. 620) rebuilt from Diogo's photos: the blocks with their tiled balconies and peach window panels, the cream house with its glass-block window and black-railed balcony, the old ochre pair with round-headed windows, the white house on a terracotta dado with green louvres, the red nº 28, the cream house trimmed in dark green. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_joaodeus_jd1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua João de Deus: 13 fronts one by one from Diogo's photos

![Rua João de Deus](building-changes/2026-12-09-rua-joao-de-deus.jpg)

### 2026-12-09 · Rua Professor Egas Moniz, the housing blocks

- **Changed:** Nine 1980s housing blocks on Rua Professor Egas Moniz (x -530 .. -605) rebuilt from Diogo's photos: white render with their vertical yellow stair bands, white-framed roller windows, stacks of brown slatted timber balconies at the ends, shop fronts at the foot of the stair bands, the café with its green awnings; and the cream cottage near the north end. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_egasmoniz_e1.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Professor Egas Moniz: the nine housing blocks and a cottage from Diogo's photos

![Rua Professor Egas Moniz, the housing blocks](building-changes/2026-12-09-rua-egas-moniz-blocks.jpg)

### 2026-12-09 · Rua do Pato Real

- **Changed:** 24 buildings on Rua do Pato Real (x -950 .. -1070) rebuilt front by front from Diogo's photos: the yellow cottage under its pierced grey parapet, the pink-dado and red-trimmed cottages, the brown-mosaic and checkerboard-tiled fronts, the wall of stone slips with its row of clay pots, the yellow arcade house, the brown-tiled block with its deep entrance; OSM slivers between fronts claimed flat. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_patoreal_p1.ts`, `b_patoreal_p2.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Pato Real: 24 fronts one by one from Diogo's photos

![Rua do Pato Real](building-changes/2026-12-09-rua-do-pato-real.jpg)

### 2026-12-09 · Rua Jacinto José de Andrade

- **Changed:** 28 houses on Rua Jacinto José de Andrade (x -12 .. -103, z 438 .. 590) rebuilt front by front from Diogo's photos: the grey and yellow cottages with their grilled doors and breeze-block panels, the green-tiled house, the navy-trimmed pair (nº 25), the mint-green houses with the curved balcony and slit window, the pink cottages with the striped crenellated parapet, the pink-trimmed and stone-framed houses. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_jacinto_j1.ts`, `b_jacinto_j2.ts`
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua Jacinto José de Andrade: 28 fronts one by one from Diogo's photos

![Rua Jacinto José de Andrade](building-changes/2026-12-09-rua-jacinto-jose-de-andrade.jpg)

### 2026-12-09 · Rua do Lusitano

- **Changed:** 22 houses on Rua do Lusitano (x -1063 .. -1112, z -147 .. 33) rebuilt front by front from Diogo's photos: checkerboard and azulejo tile-clad ground floors, arched doors with green half gates, balustrade and iron balconies, the arcaded house, the bakery block with its red round balconies, the Sociedade Columbófila Hortense on its corner with its awnings. Image: game before | after from the photo spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_lusitano_l1.ts`, `b_lusitano_l2.ts`, `en125Kit.ts` (checker tiles)
- **Built from:** Diogo's Street View shots (data/refs/sv, 2026-05)
- **Commit:** Rua do Lusitano: 22 fronts one by one from Diogo's photos (tile-clad ground floors, arched doors, balconies, the Sociedade Columbófila on its corner)

![Rua do Lusitano](building-changes/2026-12-09-rua-do-lusitano.jpg)

### 2026-12-08 · EN125, building by building (Encalhe roundabout to past Chave d'Ouro)

- **Changed:** ~115 buildings fronting the EN125 rebuilt one by one from their photos, with the walls, railings and gates in front of them: openings in the order and spacing the photos show, floors, wall and trim colours, balconies, cornices, parapets, tile eaves, and the real signs (Algarve Férias, Eurobanho, Covet Veterinário, BikeBox, Rotações, Burger King, the Rosa Linda hotel's sign wall). Two footprints the photos show as empty lots (374538422, 1300740899) are now wire fences; one (1300740839) is a bare concrete frame on props, as it is being built; OSM slivers drawn as towers in front of fronts claimed flat. Images: game before | after from the Street View spots (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_t1.ts` .. `b_en125_t13.ts`, `src/world/landmarks/ref/en125Kit.ts`
- **Built from:** Diogo's Street View folder (Avenida Fernando Salgueiro Maia, town part) and Google Street View looked up from the road, facing each building (2026-05, reference only, kept in data/)
- **Commit:** EN125 buildings one by one from Street View

![EN125 town part](building-changes/2026-12-08-en125-town.jpg)

![EN125 west part](building-changes/2026-12-08-en125-west.jpg)

### 2026-12-08 · LiDAR outlines out of the street; the service lane off a house row (-1748, 381)

- **Changed:** three machine-detected (LiDAR) house outlines reached 1-2 m into the street in front of them on the DGT 2023 photo: -37 (-1302, 268), -412 (-1820, 287), -202 (-1717, 251); each cut straight along the street's edge (+0.15 m). And the service lane at (-1748, 381) ran over the house row -537 / 375090667, its line 3.2 m east of its paving's middle: moved 3.2 m west, 6 m wide (-537's overlap 83 -> 11 m2). From the inconsistency audit (data/audit/agent). Image: game before | after from above: -37, -412, the service lane (game renders only).
- **Files:** `src/world/footprintTrims.ts`, `src/main.ts`, `tools/oeste-road-fix.mjs`, `public/world/oeste-world.json` (+ re-baked oeste-mask / oeste-verge)
- **Built from:** DGT OrtoSat 2023, DGT LiDAR 2024, OSM
- **Commit:** LiDAR outlines out of the street; a service lane off its house row

![Outlines out of streets](building-changes/2026-12-08-outlines-out-of-streets.jpg)

### 2026-12-08 · A garage outline inside a house (-194, -148)

- **Changed:** OSM 281278056, a 'garage' drawn inside house 281278055's outline at the house's own LiDAR height (9.6 m, no lower roof there on the DGT 2023 photo): a duplicate, dropped. Stacked building pairs in town: 2 -> 1 (the one left, 686637417 round its raised block 9526006, is a real nested pair). Image: game before | after from above (game renders only; the house's roof covers it either way).
- **Files:** `src/world/footprintTrims.ts`
- **Built from:** DGT LiDAR 2024, DGT OrtoSat 2023, OSM footprints
- **Commit:** Drop a garage outline duplicated inside its house

![Garage duplicate](building-changes/2026-12-08-garage-duplicate.jpg)

### 2026-12-08 · Travessa da Cegonha and (-1622, 195): house outlines out of the lane

- **Changed:** three house outlines (OSM 705784415, 705784414 on Travessa da Cegonha, 1300296287 at (-1622, 195)) reached 1-1.5 m into the lane in front of them; on the DGT 2023 photo their roofs start behind the lane's edge. Each is cut straight along that lane's edge (+0.15 m). Buildings over a carriageway in town: 7 -> 4 (the 4 left are canopies over fuel-station service lanes, which really are over them). Image: game before | after, two from above and one on Travessa da Cegonha (game renders only).
- **Files:** `src/world/footprintTrims.ts`, `src/world/align.ts`
- **Built from:** DGT OrtoSat 2023, OSM footprints
- **Commit:** House outlines out of the lane on Travessa da Cegonha

![Cegonha outlines](building-changes/2026-12-08-cegonha-outlines.jpg)

### 2026-12-08 · Centrauto's front (EN125)

- **Changed:** the workshop (OSM 375102318) gets the facade Street View read for it this morning, which had been attached to its corner block 375102319: a white single-storey workshop front, shopfront ground floor, red trim (its tiled canopies). It was drawn generic, salmon-trimmed. Image: game before | after from the Street View spot (game renders only).
- **Files:** `tools/oeste-specs.mjs`, `public/world/facade-specs.json`
- **Built from:** Google Street View (reference only), DGT OrtoSat 2023, OSM footprint
- **Commit:** Centrauto's Street View facade on its real building

![Centrauto front](building-changes/2026-12-08-centrauto-white.jpg)

### 2026-12-08 · Centrauto (EN125)

- **Changed:** the workshop's grey "centrauto" lettering high on its white front and a red-tiled pent canopy over its entrance, on the building at the back of its car park (OSM 375102318, matched on the 2023 photo from the Street View camera's spot; the earlier guess, 375102319, is only its south-east corner block). Image: game before | after, from the Street View spot (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_shops.ts`
- **Built from:** Google Street View (reference only), DGT OrtoSat 2023, OSM footprint
- **Commit:** Centrauto's sign on the right building

![Centrauto](building-changes/2026-12-08-centrauto.jpg)

### 2026-12-08 · EN125 establishments (west strip)

- **Changed:** the EN125's businesses where they really are, from their Street View pictures (May 2026, reference only): Café Chave d'Ouro's terrace is now an open flat canopy on white posts with its cream "CHAVE D'OURO" fascia, the Delta triangle and green chairs at small tables (the LiDAR had made it a solid box); Café Pastelaria Andrade's esplanade is glazed (timber posts and dado, glass, a dark pitched canopy, white valance) under the café's cream "Café Pastelaria Andrade - Fabrico próprio" fascia (it was a box); Morais Matt's long pink corrugated canopy on white posts with "MORAISMATT / materiais de construção"; McDonald's green fascia and timber slat pergola; the Mariscos & Caracóis board; FRUTARIA in red on the shed; the HORTAMAR sign on its post. Image: rows 1-4 game before | after (Chave d'Ouro, Andrade, Mariscos & Caracóis, Frutaria); row 5 Morais Matt and McDonald's after (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_shops.ts`
- **Built from:** Google Street View (reference only), OSM shop / amenity nodes and footprints, DGT LiDAR 2024
- **Not done:** Centrauto's sign (its game building isn't matched to the photo yet); the restaurant's white awning at 375090678.
- **Commit:** EN125 establishments where they are

![EN125 establishments](building-changes/2026-12-08-en125-establishments.jpg)

### 2026-12-08 · Hotel Quinta da Rosa Linda (EN125)

- **Changed:** rebuilt from its Street View picture (May 2026, reference only): the white two-storey block between two round towers with terracotta conical caps, the glazed ground floor set back under a projecting terrace slab, two windows above, tower windows on both floors, a tiled hip roof at the LiDAR eave (6.7 m) and ridge (9.2 m). It was a plain flat box. Image: game before | after | from above (game renders only).
- **Files:** `src/world/landmarks/ref/b_en125_rosa_linda.ts`, `src/world/oeste.ts` (rebuilt ids aren't drawn generic in the west strip)
- **Built from:** Google Street View (reference only), DGT LiDAR 2024, OSM footprint
- **Commit:** Hotel Quinta da Rosa Linda rebuilt from Street View

![Hotel Quinta da Rosa Linda](building-changes/2026-12-08-quinta-rosa-linda.jpg)

### 2026-12-08 · Hotel Dunamar (Monte Gordo roundabout) and the roundabout islands

- **Changed:** the Hotel Dunamar (OSM 154575689) by Estrada da Mata's roundabout read off Street View into its facade spec: six storeys, white with a yellow band on every balcony floor (it was a generic grey block). The roundabout itself and four others got their raised islands (red and white kerb, grass top). Image: game before | after.
- **Files:** `public/world/facade-specs.json`, `src/world/roundaboutIslands.ts`, `src/main.ts`
- **Built from:** Google Street View (May 2026, reference only)
- **Commit:** Roundabout islands the roads didn't make; the Dunamar hotel's front

![Hotel Dunamar](building-changes/2026-12-08-hotel-dunamar.jpg)

### 2026-12-08 · EN125 to Monte Gordo's western roundabout, its fronts read off Street View

- **Changed:** the west strip now runs the EN125 on to its western roundabout at Monte Gordo (the cut line moved there; Monte Gordo's streets still out): 410 OSM buildings (was 199) with LiDAR heights and photo roofs, 156 more from the LiDAR, one empty-lot footprint dropped (Street View; seven others the LiDAR doubted are real: new townhouses, a ruin). The 172 buildings facing the EN125 on both stretches were read off their Street View pictures into facade specs (storeys, bays, shop / house front, roof, wall and trim colours, style): 139 applied, on the walls facing the road; 14 walls raised to their real storeys (upstairs over terraces the LiDAR's eave rule read as the roof, floors added after the 2024 survey). Image: game before | after (game renders only).
- **Files:** `tools/oeste-box.mjs`, `tools/oeste-cut.mjs`, `tools/bake-oeste-missing.mjs`, `tools/oeste-specs.mjs`, `public/world/oeste-*`, `public/world/facade-specs.json`, `src/world/oeste.ts`
- **Built from:** OpenStreetMap, DGT LiDAR 2024 + OrtoSat 2023, Google Street View (May 2026, reference only)
- **Commit:** EN125 to Monte Gordo's western roundabout; its fronts read off Street View

![EN125 fronts](building-changes/2026-12-08-en125-specs.jpg)

### 2026-12-08 · West strip checked on Street View: tiled roofs, one phantom gone

- **Changed:** the 55 buildings facing the EN125 and Estrada da Mata were compared with Google Street View (May 2026, reference only) from the same spots. The pattern: tiled single-storey houses came out flat-roofed, because the roof classifier dropped "green" pixels using the infrared and terracotta reads green in the infrared (fixed in tools/bake-oeste.mjs: 146 of 199 roofs now tile, was mostly flat). One OSM 'house' by the EN125's roundabout (375094306), a 3-storey box, stands on an empty lot with a bus stop (Street View) where the LiDAR sees nothing: removed (world/oeste.ts). Image: game before | after at eye level, then the tiled roofs from 7 m up (their real rise is low, ~1.1 m, so at eye level they hide behind the eaves). Game renders only.
- **Files:** `tools/bake-oeste.mjs`, `public/world/oeste-roofs.json`, `public/world/oeste-heights.json`, `src/world/oeste.ts`
- **Built from:** Google Street View (reference only), DGT LiDAR 2024 + OrtoSat 2023
- **Commit:** West strip checked on Street View: tiled roofs, one phantom gone

![West strip roofs](building-changes/2026-12-08-oeste-roofs.jpg)

### 2026-12-08 · The west strip to Monte Gordo's roundabouts (new region)

- **Changed:** a new region west of the town (world/oeste.ts): the EN125 / Av. Fernando Salgueiro Maia out to its eastern roundabout at Monte Gordo, Estrada da Mata through the pines to Monte Gordo's roundabout, and the whole blocks between them, Monte Gordo itself left out (cut line through the two roundabouts). 199 OSM buildings with LiDAR heights and photo roofs, plus 74 the LiDAR and the photo show but OSM doesn't (farm sheds, houses, the campsite's mobile homes; checked on the photo); real ground from the DGT LiDAR, the 2023 photo on it, ~22,500 tree crowns from the LiDAR + infrared. Image: game shots along both roads.
- **Files:** `src/world/oeste.ts`, `src/main.ts`, `src/world/trees.ts`, `public/world/oeste*`, `tools/oeste-box.mjs`, `tools/fetch-oeste.mjs`, `tools/oeste-cut.mjs`, `tools/bake-oeste.mjs`, `tools/bake-oeste-missing.mjs`
- **Built from:** OpenStreetMap (ODbL), DGT LiDAR 2024 + OrtoSat 2023 (CC BY 4.0). No street photos yet: facades generic.
- **Commit:** The west strip to Monte Gordo's roundabouts: both roads, the blocks between, real ground, trees and buildings

![The west strip](building-changes/2026-12-08-oeste-strip.jpg)

### 2026-12-08 · Three roofless ruins drawn as ruins, not houses

- **Changed:** 329664350 (OSM building=collapsed, by the saltpans), 285244768 (a walled plot of rubble in the block east of the praça) and 374561877 (a small shell on the Monte Gordo road) were whole roofed houses in the game. On the 2023 DGT photo they are bare walls round rubble and scrub, and the 2024 LiDAR sees only wall heads (2.7-3 m) and the ground inside. Now drawn as their outer walls only, with an uneven broken top at the LiDAR height, solid, no roof. (The other roofless footprints the audit found are already rebuilt from photos: walled lots, the graffiti wall on República 53.) Image: before left, after right.
- **Files:** `src/world/landmarks/ref/b_ruins_lidar.ts`
- **Built from:** DGT 2023 orthophoto + DGT 2024 LiDAR (tools/map-audit-lidar.mjs); no street photos of these three
- **Commit:** Three roofless ruins drawn as ruins, not houses

![Roofless ruins](building-changes/2026-12-08-ruins-roofless.jpg)

### 2026-12-08 · LiDAR buildings checked on Street View: 4 open canopies removed

- **Changed:** the 27 new LiDAR buildings that face a street were each looked at on Google Street View (May 2026, reference only). 23 are real closed buildings (warehouses, workshops, the old lithography works, houses) and stay. 4 are open canopies, not buildings: a steel canopy over a yard, an open-fronted steel shed, and the two car-park shade sails by Rua Dr. José Campos Correia, so their boxes are gone (92 LiDAR buildings now). Image: game top down, before left, after right.
- **Files:** `tools/bake-lidar-buildings.mjs` (SV_OPEN), `public/world/lidar-buildings.json`
- **Built from:** Google Street View (reference only), DGT 2024 LiDAR
- **Commit:** LiDAR buildings checked on Street View: 4 open canopies removed

![Open canopies removed](building-changes/2026-12-08-open-canopies.jpg)

### 2026-12-08 · Buildings the game was missing (96 added from the LiDAR)

- **Changed:** 96 boxes added where the 2024 DGT LiDAR and the 2023 photo show a real roof (3 m+, flat-ish, not green) but no layer of the game had a building: industrial sheds and warehouses, flat-roofed blocks, back buildings inside courtyards. Each one was compared top down with the game and the photo (100 checked; cemetery tombs, boats, stadium stands, ruins, trees and things already there left out). Footprints = rectangles along the neighbouring buildings' grid, kept off roads, pavements and other buildings; heights measured, roof colour and kind from the photo. Some are smaller than the real roof (only the part no other building covered). Image: groups of [photo | game before | game after], north up.
- **Files:** `public/world/lidar-buildings.json`, `src/world/data.ts`, `tools/bake-lidar-buildings.mjs`
- **Built from:** DGT 2024 LiDAR (MDS - MDT) + 2023 orthophoto, CC BY 4.0
- **Commit:** Buildings the game was missing: 96 added from the 2024 LiDAR

![Buildings the game was missing](building-changes/2026-12-08-lidar-missing-buildings.jpg)

### 2026-12-08 · Footprints with no building in real life (41 removed)

- **Changed:** 39 machine-detected footprints (extra-buildings.json) and 2 OSM houses removed. The 2024 DGT LiDAR sees nothing 2 m+ over 92% of each one, and on the 2023 photo they stand on open ground: quays, boats on the hardstand, a beach, the old railway platform, a water tank's lid, car parks, pavements, scrub, and two demolished houses whose lots are empty on Street View (May 2026). Anything with a roof on the photo stayed. Shots: before left, after right (quay at (-77, -937), tank site (-1014, 37), lot (-750, -53), promenade (-831, 362)).
- **Files:** `src/world/checkedGone.ts`, `src/world/data.ts`
- **Built from:** DGT 2024 LiDAR + 2023 orthophoto (tools/map-audit-lidar.mjs, tools/footprint-sheet.mjs), Google Street View for the OSM houses (reference only)
- **Commit:** Buildings that aren't there in real life: 41 phantom footprints removed

![Footprints with no building](building-changes/2026-12-08-phantom-footprints.jpg)

### 2026-12-06 · nº 15's varanda end closed

- **Changed:** the yellow partition at the end of nº 15's enclosed varanda (between the two flats) now runs from the wall to the glass and from the floor to the ceiling. It stopped half way across because it was drawn in the flat's enlarged frame while the glazing uses the true one. It is solid, so you cannot walk round it.
- **Files:** `src/world/landmarks/reinaldo.ts`
- **Commit:** this commit

![nº 15's varanda end](building-changes/2026-12-06-n15-varanda-end.jpg)

### 2026-12-06 · nº 15's varanda without the cable and clothes lines; keypad lock on the flat door; Bloco D plant

- **Changed:**
  - **nº 15's varanda:** the black cable drop that crossed the enclosed varanda is gone, and so are the yellow clothes lines that read as a crack in its ceiling (with the washing on them).
  - **nº 15's flat door:** it has a keypad lock now. Only a salted hash is stored (the doors.ts lock from e98316b).
  - **Bloco D:** the sala plant no longer stands in front of the arrumação door.
- **Files:**
  - `src/world/landmarks/reinaldo.ts`
  - `src/world/landmarks/blocoD.ts`
- **Commit:** this commit

![nº 15's varanda](building-changes/2026-12-06-n15-varanda-lock.jpg)

### 2026-12-06 · Bloco D: sala, cozinha chairs, street door, balconies

- **Changed (Bloco D, `src/world/landmarks/blocoD.ts`):**
  - **Sala:**
    - the sofa by the aquarium is gone, and the sofa facing the TV moved forward with the table and rug;
    - the third sofa now stands against quarto 1's wall;
    - the arrumação door moved into the corner, and the aquarium is centred on the wall that is left.
  - **Cozinha:** the chairs face the table.
  - **Street door:** the grey plinth no longer runs across its threshold, and the passage floor is set on the highest ground under it, so the cobbles stay outside.
  - **Balconies:** an unseen wall in front of the stair balconies stops climbing onto them from the street, or from one balcony to the next.
- **Commit:** this commit

![Bloco D sala](building-changes/2026-12-06-bloco-d-sala.jpg)

### 2026-12-06 · Bloco D fixes (the owner's flat at the east end)

- **Changed (Bloco D, `src/world/landmarks/blocoD.ts`):**
  - **Position:** the stair core and the 2º direito moved to the east end, as circled on the owner's Street View. The flat used to take most of the block.
  - **Second entrance:** a second stair core was added to the west half, outside only.
  - **Landings:** both doors are now in the landing's back wall, one in each corner.
  - **Quarto 1:** now has a window.
  - **Interior doors:** removed, leaving open doorways with architraves.
  - **Bathroom:** the tiles no longer cover its door and high window.
  - **Sala:** the rug no longer flickers; it sits above the floor.
  - **Quarto 3:** the armchair moved out of the doorway.
- **Built from:** the owner's new plan and the circled Street View.
- **Commit:** this commit

![Bloco D fixes](building-changes/2026-12-06-bloco-d-fixes.jpg)

### 2026-12-06 · Bloco D, Bairro da Caixa de Previdência (walkable 2º direito)

- **Changed:** the long white block on Rua Padre Jorge Leiria, OSM 377012110 and 377012112, was one storey. It is now three floors (rés-do-chão, 1º, 2º) under a tiled gable roof.
- **Stairs:** the street door opens and leads to the stair core. The half landings are open balconies on the front: grey below, blue above, with the BLOCO D plate.
- **The 2º direito:** its door opens onto the flat, built from the owner's plan:
  - hall and arrumação;
  - sala with the big aquarium, black TV and black sofas;
  - cozinha with wooden units, a table with a TV, a grey fridge, a white termoacumulador, and a washer and dryer;
  - casa de banho;
  - three quartos. The gamer's has a white desk and wardrobe and nº 15's racing chair, which now lives in racingChair.ts.
- **Files:**
  - `src/world/landmarks/blocoD.ts`
  - `src/world/landmarks/racingChair.ts`
  - `src/world/landmarks/reinaldo.ts`
  - `src/world/data.ts`
  - `src/world/landmarks.ts`
- **Built from:**
  - the owner's Street View captures and plan sketches;
  - the Esri aerial, for the footprint.
- **Commit:** this commit

![Bloco D](building-changes/2026-12-06-bloco-d.jpg)

### 2026-12-06 · nº 17 out to the blue-tiled block; nº 15's varanda floor

- **Changed:**
  - **nº 17** (the low white house north of nº 15) now runs out to the blue-tiled block's wall. There was a 2 m gap, because ref/b_oeiras.ts sets that block back from OSM.
  - **nº 15:** the enclosed varanda's tiled floor now runs the whole length. It stopped at the sala, leaving a hole at the south end.
- **Files:** `src/world/landmarks/reinaldo.ts`
- **Built from:** Ricardo's screenshots of the gap and the hole.
- **Commit:** this commit

![nº 17 and the varanda](building-changes/2026-12-06-n17-varanda.jpg)

### 2026-12-06 · Inside nº 15: the flat redone from the listing video

- **Changed:** inside the flat:
  - **Floors and textures:** light oak laminate floors. Oak upper cabinets with doors and steel handles, and the gold faceted splashback in the kitchen. White marble-look slabs in the bathrooms.
  - **Sala:** a black leather sofa, and beige linen dining chairs on an oak frame.
  - **Bathrooms:** a turned ceramic toilet, walk-in showers with a black frame and rain head, oak vanities with black taps.
  - **Beds:** a padded headboard, deep mattress, the cover falling over the sides, and pillows. The covers are as in the video: grey striped, blue, and black and white leaves.
  - **Gaming corner:** desk, two monitors, RGB keyboard, mouse, a PC with lit fans, and an original racing chair.
  - **Light:** a dim warm fill by day.
  - **Fixes:** the yellow sliver across the sala ceiling is gone. The varanda door reveals are lined white inside.
  - **Perf:** the house's batches are merged, and the furniture is drawn only in or by the flat.

  The outside of the building is unchanged.
- **Files:** `src/world/landmarks/reinaldo.ts`, `public/assets/tex/ph_{laminate_floor_03,oak_veneer_01,leather_white,rough_linen}/`, `README.md` (credits)
- **Built from:** the listing video (Ana Calvinho, YouTube lOcveAZGbyE), compared room by room.
- **Commit:** this commit

![flat interior](building-changes/2026-12-06-n15-interior.jpg)

### 2026-12-05 · The river block across from nº 15 (OSM 264634672)

- **Changed:** past reinaldo.ts's coloured row, the block was drawn as two generic beige balconied blocks. Now it is one perimeter block in slices of blue, yellow, red, white and orange render. It has white floor bands, black-railed balconies, shops on the river side and a marble plinth. Over the whole block, coloured row included, there is a red-tiled mansard with rows of white dormers. The café on it (Pastelaria Guadiana Foz) keeps its awning and name board. The left half of the image is the listing's drone photo.
- **Files:** `src/world/landmarks/ref/b_rio_bloco.ts` (new), `src/world/landmarks/reinaldo.ts` (one line: the rest of the outline is a landmark, so the generic walls go)
- **Built from:** the drone photos of the Imovirtual listing (RE/MAX) and of a listing Ricardo sent (Ana Calvinho), Street View 2026-05 and Look Around 2019-04 of Av. da República.
- **Commit:** this commit

![river block](building-changes/2026-12-05-rio-bloco.jpg)

### 2026-12-05 · The pink house south of nº 15 Rua Reinaldo

- **Changed:** OSM 377019538 was a plain one-storey box (trimmed by reinaldo.ts for the wider nº 15). Now it has two storeys as in the Street View photo: pink render over a grey veined marble plinth, marble-framed windows and a white louvred door, and upstairs a white box out over the street with a recessed balcony and a burgundy railing. It keeps the trimmed outline, so it doesn't run into nº 15. The left half of the image is the photo.
- **Files:** `src/world/landmarks/ref/b_oeiras.ts`
- **Built from:** Street View 2026-05.
- **Commit:** this commit

![pink house](building-changes/2026-12-05-reinaldo-pink-house.jpg)

### 2026-12-05 · Rua de Oeiras and round nº 15 Rua Reinaldo: 19 buildings, one by one

- **Changed:** within ~100 m of Ricardo's building, 19 lots were generic coloured houses from a style table. Each one is now built to its own Street View photo:
  - the 2002 block at Rua de Oeiras nº 1-5 (BL3/BL4): white, with long navy glazed tiles on the ground floor and the stair towers, and navy frames;
  - nº 10 and 10-A: dark slate below, cream cladding above, burgundy window boxes and louvres;
  - nº 12: white, with iron balconies, a garage and a green door;
  - nº 14-18: the peeling old warehouses with rusty doors, barred windows and the trades board;
  - nº 20: new, white, with glass-railed balconies and grey louvres;
  - nº 22: cream, with solid balconies;
  - nº 24: one storey with a clay-tile roof, salmon pilasters and brown shutters;
  - the two white houses on the west arm;
  - Praceta dos Ideais nº 1 and 2;
  - the yellow slice of the river block at Av. da República nº 3;
  - LOTE 8 on Rua Reinaldo.

  The walls use Poly Haven plastered_wall and marble_01. Each building uses its own OSM outline, so none overlap. The left half of the image is the Street View photo (the reference), not a game shot.
- **Files:** `src/world/landmarks/ref/b_oeiras.ts` (new), `src/world/landmarks/ref/b_rota_casa.ts` (hands those ids over)
- **Built from:** Street View 2026-05 and Apple Look Around 2019-04 (Diogo's photo folders), the Esri photo, the Imovirtual listing of a T4 in the Rua de Oeiras block (built 2002).
- **Commit:** this commit

![Rua de Oeiras](building-changes/2026-12-05-rua-de-oeiras.jpg)

### 2026-12-05 · Rua Reinaldo Manuel dos Santos nº 15: real wall textures

- **Changed:** the walls of nº 15 were flat paint. Now they use Poly Haven's sprayed render (plastered_wall, its colour neutralised so the yellow, the grey band and the white keep their old colours). The plinth is the grey veined marble from the Street View photo (marble_01). Nothing else in the building moved.
- **Files:** `src/world/landmarks/reinaldo.ts`, `public/assets/tex/ph_plastered_wall/`, `public/assets/tex/ph_marble_01/`
- **Built from:** Street View 2026-05 of the ground floor, Poly Haven CC0 textures.
- **Commit:** this commit

![nº 15 textures](building-changes/2026-12-05-reinaldo-15-textures.jpg)

### 2026-12-05 · Forte de São Sebastião, Castro Marim (first version)

- **Changed:** the fort was a generic OSM box on a smooth dome. Now its ramparts follow OSM way 113598514: battered walls, a cordon, a parapet with embrasures over every face that drops to the hillside, and the terreplein on top. The hill is reshaped (a level yard; the ground brought down 8.5 m at the walls' foot, never raised). The barrack range and the gate block with its bell gable are traced off the Esri photo. No trees or scrub inside. The left half of the image is the satellite photo (Esri), the reference, not a game shot.
- **Files:** `src/world/forte.ts` (new), `src/world/norte.ts` (hooks next to the castle's)
- **Built from:** OSM, the Esri World Imagery photo, Wikimedia Commons photos of the fort.
- **Commit:** this commit

![Forte de São Sebastião](building-changes/2026-12-05-forte-sao-sebastiao.jpg)

### 2026-12-05 · Castelo de Castro Marim: the castle, its walls and its hill

- **Changed:** the castle hill was a bare round dome (Copernicus' 30 m surface model, smoothed). Now: the level courtyard on the hilltop, the enclosure walls round it (battered rubble scarp, cordon, rendered wall, parapet, merlons on the north side) standing ~10 m over a hillside shaped down to the old ground, the west gatehouse over OSM's gate with a barbican whose floor ramps up to the courtyard and the way up to it graded into the hill, and the castle: four ashlar walls with wall-walks and merlons between four round rubble towers (the survey pillar on the SE one), its south gate a pointed arch with the doors standing open, the arms over it and the 1940 plaque and name sign beside it. The houses inside (the castle's ochre range, the Igreja de Santiago, the porch house, the hall) stand on the courtyard in the photos' colours; the ruins' low walls. Walkable and solid.
- **Files:** `src/world/castelo.ts` (new), `src/world/norte.ts`; textures `public/assets/tex/ph_castle_wall_varriation`, `ph_plaster_stone_wall_01`, `ph_old_sandstone_02` (Poly Haven, CC0)
- **Built from:** OSM outlines (castle 3843715, walls 79428694 / 541697059, ruins 541700606, the gate node and footways), checked on the Esri/Maxar photo; the DGT survey pillar's height (41.81 m); the raw Copernicus cells for the hill's shape; 75 Wikimedia Commons photos (data/refs/castelo, local only: the gate, the walls from the town, the courtyard, the wall-walks).
- **Commit:** this commit

![Castelo de Castro Marim](building-changes/2026-12-05-castelo-castro-marim.jpg)

### 2026-12-05 · Photo-rebuilt buildings: 264 volumes that stood open to the sky get their roofs

- **Changed:** a module's own volume (cb.mass, or house() with roof:false) only got a roof from refShells when the aerial photo said flat; where the photo says tiles and the module drew no roof, the building was four walls round an empty box. At load, ref/index.ts now checks each such volume for a roof the module drew (its triangles over points inside the outline); if there is none, it gets the aerial-photo roof (tiles, flat or metal, in the photo's colour). 264 volumes fixed. A top-down depth sweep of the whole town afterwards finds no roofless building left except the open lots, ruins and courts the modules draw on purpose.
- **Files:** `src/world/landmarks/ref/index.ts`, `src/world/landmarks/ref/facade.ts`
- **Built from:** the 2023 aerial photo's roof data (what refShells already uses); Ricardo's screenshot, 5 Dec.
- **Commit:** this commit

![Missing roofs](building-changes/2026-12-05-missing-roofs.jpg)

### 2026-12-05 · Bombeiros annex (nº 62): tiled roof like the HQ

- **Changed:** the annex between the HQ and the garage gets the HQ's roof: a white eave slab and a hipped roof in the same tiles.
- **Files:** `src/world/landmarks/ref/b_bombeiros_annex.ts` (also, not a building: a bank blip on the map for the Banco Montepio in `src/ui/gtamap.ts`)
- **Built from:** Ricardo's request, 5 Dec ("copia o telhado ... do quartel").
- **Commit:** this commit

![Bombeiros annex roof](building-changes/2026-12-05-bombeiros-annex-roof.jpg)

### 2026-12-05 · Banco Montepio: the lobby's left part closed, ATM moved left

- **Changed:** the outside cash machine moved left, between the first two arcade columns. The space behind it (the old cash-machine niche) is gone: closed, with a yellow wall on the lobby side and a white wall instead of glass on the hall side. The two inside cash machines and the bin now stand against that yellow wall; the rest of the lobby screen stays glass.
- **Files:** `src/world/landmarks/montepio.ts`
- **Built from:** Ricardo's marked screenshots, 5 Dec.
- **Commit:** this commit

![Montepio lobby](building-changes/2026-12-05-montepio-lobby.jpg)

### 2026-12-05 · Banco Montepio, Av. Ministro Duarte Pacheco: open again, ATM in the front, real logo

- **Changed:** the Veia & Calados module also drew OSM 377271874 (the bank) as a solid dark block, so the bank looked black and could not be entered; removed. Arcade front from the left: stone wall, a cash machine set in the stone, the door, the window. Lobby shortened with a glass screen across just past the door (the cash machines stay). The real logo (Wikimedia Commons, public domain) on the bands, screens and signs. The arcade and bank floors now have colliders, so the player stands on them instead of sinking.
- **Files:** `src/world/landmarks/montepio.ts`, `src/world/landmarks/ref/b_pacheco_veia_calados.ts`, `public/assets/tex/montepio/logo_full.png`
- **Built from:** Street View 2026-05 (Av. Duarte Pacheco 50), Ricardo's notes 5 Dec.
- **Commit:** this commit

![Montepio](building-changes/2026-12-05-montepio-fix.jpg)

### 2026-12-05 · Bombeiros: the wing between HQ and garage, the eagle monument, the roundabout centre, the garage roof
- **Changed:**
  - **The wing (nº 62):** the open gap between the HQ and the garage is now the two-storey wing the Street View and
    the Esri imagery show there. It has sixteen bays between grey pilasters, red-framed windows upstairs and short
    ones on the ground floor, grey bands, a white parapet and red downpipes.
  - **The eagle monument:** rebuilt as in the 2026-05 photo. A white pillar on a base step with concave buttresses
    carries a verdigris bronze panel with the eagle in relief (displaced and normal-mapped) and a dark plaque below.
    It now stands further out from the east front.
  - **The roundabout centre:** a darker, slightly raised disc of grey setts (Poly Haven cobblestone_05). On it are
    four small posts with the D4 disc and chevron, one facing each street.
  - **The garage:** a shallow corrugated-iron gable roof (Poly Haven corrugated_iron_02). The red-cross
    "EMERGÊNCIA" sign is on the east corner pilaster. The first door is closed and the second bay is open.
- **Files:** `src/world/landmarks/ref/b_bombeiros_annex.ts`, `src/world/landmarks/bombeirosEagle.ts`,
  `src/world/landmarks/civic.ts`, `src/world/landmarks/ref/b_bombeiros_rotunda.ts`, `src/world/landmarks/ref/phTex.ts`,
  `src/world/landmarks/ref/b_bombeiros_garage.ts`, `src/world/roadFixes.ts`, `src/world/signs.ts`,
  `public/assets/tex/ph_cobblestone_05/`, `public/assets/tex/ph_corrugated_iron_02/`
- **Built from:** Ricardo's Street View shots (2020-08 nº 62, 2026-05 nº 55), the Postal roundabout photos (2021-03),
  Esri World Imagery (references not committed)
- **Commit:** Bombeiros wing, eagle monument, roundabout centre, garage roof …

![Bombeiros wing, monument, roundabout, roof](building-changes/2026-12-05-bombeiros-ala-aguia-rotunda.jpg)

### 2026-12-05 · Bombeiros: monument and flags at the roundabout corner, the roundabout, the engine garage (OSM 686639720, 686639718)
- **Changed:** The eagle monument moved from the north-west corner to in front of the east front's corner tower by the
  roundabout, and the three flags to the north front just past that corner (Ricardo's marks). The roundabout's ring
  is redrawn round its real centre, giving a ~5.3 m calçada island in place of the 1.9 m one. Its centre now has two
  posts with the D4 disc over the chevron board, facing all four arms. The long block west of the yard (686639718)
  is now the engine garage: 12 red sectional doors with two rows of panes, set between grey pilasters with red lines,
  under a white band, a recessed red-framed clerestory and a white fascia. Its east bay stands open with the door
  tilted out as a canopy and the ambulance inside. Fire engines and ambulances stand behind the other doors. No cars
  are parked along the kerb in front of the garage and the HQ.
- **Files:** `src/world/landmarks/civic.ts`, `src/world/landmarks/ref/b_bombeiros_garage.ts`, `src/world/roadFixes.ts`,
  `src/world/signs.ts`, `src/world/streetFurniture.ts`
- **Built from:** Ricardo's Street View shots (2020-08, 2024-09, 2026-05), the Postal photos of the new roundabout
  (2021-03-16), the 2023 ortho (references not committed)
- **Commit:** Bombeiros corner, roundabout and garage …

![Bombeiros corner and roundabout](building-changes/2026-12-05-bombeiros-corner-rotunda.jpg)
![Bombeiros garage](building-changes/2026-12-05-bombeiros-garagem.jpg)

### 2026-12-05 · Rua Francisco Sá Carneiro, QWERTY corner block (OSM 263129375)
- **Changed:** The generic corner block is now part of the Sá Carneiro row (white render, marble dado, green X-railed
  balconies, the round bay) with the QWERTY shop at its south corner: dark fascia with the white logo over a wide
  shop window, the green corner strip.
- **Files:** `src/world/landmarks/ref/b_sa_carneiro_row.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** QWERTY corner block …

![QWERTY corner block](building-changes/2026-12-05-sa-carneiro-qwerty.jpg)

### 2026-12-05 · Rua do Pato Real 36 (OSM 705776558)
- **Changed:** The grey generic is now the whitewashed single-storey house: grey marble dado, a curtained window either
  side, the green panelled door with diamond glass and the "36" plate, letterbox, green meter box, cornice and
  set-back parapet. (The survey filed the photo under the back lot 1210009193; the house on the street is 705776558.)
  The survey camera sits almost against the wall, so the shot is close-up.
- **Files:** `src/world/landmarks/ref/b_patoreal_36.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua do Pato Real 36 …

![Rua do Pato Real 36](building-changes/2026-12-05-pato-real-36.jpg)

### 2026-12-05 · Rua do Lusitano: the four houses 1210075869/870/871 and 1300296310
- **Changed:** The white generics are now the real row: grey 869 with its blue lines and tiled planter, olive-green
  870 and 310 (green plank garage door, grilled white door), and 871 clad in green-and-white patterned azulejos with a
  green tiled band; deep balcony slabs over every ground floor. Two storeys, as the photos show (the data's 3.8 m is
  the untagged default).
- **Files:** `src/world/landmarks/ref/b_lusitano_row.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua do Lusitano: the row of four houses …

![Rua do Lusitano](building-changes/2026-12-05-lusitano-row.jpg)

### 2026-12-05 · Rua do Exército: the arched ruin 376092908 and the blank wall 1348058428
- **Changed:** 376092908 was a three-storey generic house; it is really a roofless ruin: a peeling whitewashed wall
  with four blind brick arches, a broken top and a round turret stump at the west end. 1348058428: the windowed
  generic is now the long blank white wall with its yellow dado.
- **Files:** `src/world/landmarks/ref/b_exercito_ruin_wall.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua do Exército: the arched ruin 376092908 and the blank wall 1348058428 …

![Rua do Exército](building-changes/2026-12-05-exercito-ruin-wall.jpg)

### 2026-12-05 · Rua António Fernando Santos, the derelict store 1300728547: its sign completed
- **Changed:** A second, closer photo (taken from Rua das Marinhas) shows the whole lettering: now "COMERCIALIZAÇÃO DE
  LOTES  TM.969 825 892" on a pale band, larger, still high at the east end.
- **Files:** `src/world/landmarks/ref/b_camarata_tossan.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Derelict store 1300728547: complete the COMERCIALIZAÇÃO DE LOTES sign …

![Tossan lotes sign](building-changes/2026-12-05-tossan-lotes-sign.jpg)

### 2026-12-05 · Rua da Estação Velha, the Intermarché filling station canopy 304656421
- **Changed:** Was a generic grey canopy; now the white-soffited deck with its red fascia on dark grey pillars, two pump
  islands with red-and-grey dispensers, and the red Intermarché "Bem-Vindo" pylon in the flower bed.
- **Files:** `src/world/landmarks/ref/b_estacaovelha_intermarche_canopy.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua da Estação Velha: the Intermarché filling station canopy 304656421 …

![Intermarché canopy](building-changes/2026-12-05-estacao-velha-intermarche-canopy.jpg)

### 2026-12-05 · Rua da Estação Velha: the forecourt kiosk and the old warehouse's east wall
- **Changed:** 304656416: the glazed kiosk on a grey base under a flat yellow canopy, the GELO ice chest. 1348058427:
  weathered ochre render peeling to grey, a dirty lower band, two pilasters, the big steel-gridded window, the edge of
  a small one and a patch of bare brick, only where the photo shows them.
- **Files:** `src/world/landmarks/ref/b_estacaovelha_kiosk_427.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua da Estação Velha: the forecourt kiosk 304656416 and the warehouse wall 1348058427 …

![Rua da Estação Velha](building-changes/2026-12-05-estacao-velha-kiosk-warehouse.jpg)

### 2026-12-05 · Rua Professor Egas Moniz, the derelict shed 377956929
- **Changed:** Was a clean generic house; now the real grimy single-storey shed: damp-streaked grey-white render, dark
  plinth, blue-grey steel door with a plate, a long slot high up and a small vent, thin coping.
- **Files:** `src/world/landmarks/ref/b_egasmoniz_derelict_929.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua Professor Egas Moniz: the derelict shed 377956929 …

![Rua Professor Egas Moniz 377956929](building-changes/2026-12-05-egas-moniz-derelict-929.jpg)

### 2026-12-05 · Rua Professor Egas Moniz: the Robbialac shop and the garage block
- **Changed:** 1030997382: the Robbialac / Positive World fascia and shop front, the real estate sign's edge, the stair
  door and mailboxes, on beige cladding. 376049124: three garage doors (two worn blue-grey steel, one white sectional)
  under a concrete coping. Heights kept from the data (single storey).
- **Files:** `src/world/landmarks/ref/b_egasmoniz_robbialac_garages.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua Professor Egas Moniz: the Robbialac shop 1030997382 and the garage block 376049124 …

![Rua Professor Egas Moniz](building-changes/2026-12-05-egas-moniz-robbialac-garages.jpg)

### 2026-12-05 · Rua Mestre Manuel Cabanas: RE/MAX Today, Sereia, Balcão Único do Solicitador
- **Changed:** The shop row 375949005/006 (RE/MAX Today, aqua lab and Sereia fascias over glazed fronts) and the pink
  corner 375949007 (grooved render, the "Second Hand" sign, the Balcão Único do Solicitador's two blue-framed windows,
  the balcony with its green screen). Heights kept from the data.
- **Files:** `src/world/landmarks/ref/b_cabanas_shops_005.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua Mestre Manuel Cabanas: RE/MAX Today, Sereia and the Balcão Único do Solicitador …

![Rua Mestre Manuel Cabanas shops](building-changes/2026-12-05-mestre-manuel-cabanas-shops.jpg)

### 2026-12-05 · Rua Manuel Caldeira, the blue-framed house 1300728552
- **Changed:** Rebuilt from its photo: white render, blue corner pilasters, dado and cornice band, a parapet of three
  blue-framed panels, two arched windows and an arched dark door with a grille, all in wide blue surrounds.
- **Files:** `src/world/landmarks/ref/b_caldeira_blue_552.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua Manuel Caldeira: the blue-framed house 1300728552 …

![Rua Manuel Caldeira 1300728552](building-changes/2026-12-05-manuel-caldeira-552.jpg)

### 2026-12-05 · Rua Manuel Caldeira, the yellow house 1300728545
- **Changed:** Rebuilt from its photo: yellow render between white corner pilasters over a blue dado, white cornice and
  panelled parapet, a grilled white door between two shuttered windows.
- **Files:** `src/world/landmarks/ref/b_caldeira_yellow_545.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua Manuel Caldeira: the yellow house 1300728545 …

![Rua Manuel Caldeira 1300728545](building-changes/2026-12-05-manuel-caldeira-545.jpg)

### 2026-12-05 · Rua Jacinto José de Andrade: houses 377168807-810 and the cottage row (images added afterwards)
- **Changed:** White houses with blue window panels and blue diamond-tiled balconies, the brown azulejo house, the cream house; the whitewashed cottages 377168812-817 and 377271849/850 with blue or red painted surrounds.
- **Files:** `src/world/landmarks/ref/b_jacinto_andrade_row.ts`, `src/world/landmarks/ref/b_jacinto_cottages.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** cf9b574, ba4f367, 6edbae7

![Rua Jacinto José de Andrade: houses 377168807-810 and the cottage row](building-changes/2026-12-05-jacinto-andrade-houses-cottages.jpg)

### 2026-12-05 · Rua Francisco Sá Carneiro: white blocks and the arched hall (images added afterwards)
- **Changed:** 263129372/374/376/377 with green X-railed balconies (round bay on 374, the 'hat' shop on 377); the hall 686639725 with red-framed arched windows.
- **Files:** `src/world/landmarks/ref/b_sa_carneiro_row.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** b600468

![Rua Francisco Sá Carneiro: white blocks and the arched hall](building-changes/2026-12-05-sa-carneiro-row.jpg)

### 2026-12-05 · Rua Dr. Sousa Martins: the Quartos guest house and its neighbour (images added afterwards)
- **Changed:** 285193129 (louvred shutters, glass balcony, 'Quartos - Rooms - Chambres' sign) and the white cottage 285193137.
- **Files:** `src/world/landmarks/ref/b_sousa_martins_quartos.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** 3c953ba

![Rua Dr. Sousa Martins: the Quartos guest house and its neighbour](building-changes/2026-12-05-sousa-martins-quartos.jpg)

### 2026-12-05 · Rua Doutor Teófilo Braga: white blocks and pastel blocks (images added afterwards)
- **Changed:** 1031040436/437 (green X railings, round bays, the pastelaria awning) and the pastel blocks with red pilaster strips 1537677064/065/067, 263129378/379/380 (Centro Médico Cidade Real sign).
- **Files:** `src/world/landmarks/ref/b_teofilo_white_blocks.ts`, `src/world/landmarks/ref/b_teofilo_pastel_blocks.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** a66345f, d98c957, 3c953ba

![Rua Doutor Teófilo Braga: white blocks and pastel blocks](building-changes/2026-12-05-teofilo-braga-blocks.jpg)

### 2026-12-05 · Rua Doutor Manuel d'Arriaga and Rua Domiciliano Cavém (images added afterwards)
- **Changed:** The Joaquim Chaves Saúde lab 377956942; the orange house 1300296377 and the pink block 374435956.
- **Files:** `src/world/landmarks/ref/b_arriaga_cavaco_lab.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** fe13a51

![Rua Doutor Manuel d'Arriaga and Rua Domiciliano Cavém](building-changes/2026-12-05-arriaga-lab-cavem.jpg)

### 2026-12-05 · Rua Armando Luís Caleiro Lopes blocks and Rua Dom Pedro V (images added afterwards)
- **Changed:** Apartment blocks 1300728549/1030999078/079 with the glazed stair tower; the white house 283131034.
- **Files:** `src/world/landmarks/ref/b_caleiro_blocks_034.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** b42ad74

![Rua Armando Luís Caleiro Lopes blocks and Rua Dom Pedro V](building-changes/2026-12-05-caleiro-blocks-dom-pedro.jpg)

### 2026-12-05 · Camarata Room and Rua António Fernando Santos (images added afterwards)
- **Changed:** The Camarata Room guest house 291949774; the derelict store 1300728547; the pink shed 1300728542.
- **Files:** `src/world/landmarks/ref/b_camarata_tossan.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** ffbe34c

![Camarata Room and Rua António Fernando Santos](building-changes/2026-12-05-camarata-tossan.jpg)

### 2026-12-05 · Station canopies and Rua Almirante Cândido dos Reis 289693867 (images added afterwards)
- **Changed:** The goods-shed platform canopies 173661424/446; the azulejo-and-peach house 289693867.
- **Files:** `src/world/landmarks/ref/b_station_canopies_867.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** 08a4351

![Station canopies and Rua Almirante Cândido dos Reis 289693867](building-changes/2026-12-05-station-canopies-candido-reis.jpg)

### 2026-12-05 · Rua Alfredo Barreto: tyre workshop, blank gable and the townhouse row (images added afterwards)
- **Changed:** 1030999086, 678442814 (tyre workshop) and the townhouses 1030999087/088/089, 1300728544/556, 1030999092.
- **Files:** `src/world/landmarks/ref/b_maio_faxina_pneus.ts`, `src/world/landmarks/ref/b_faxina_townhouses.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** d2e0798, 1fc60c3

![Rua Alfredo Barreto: tyre workshop, blank gable and the townhouse row](building-changes/2026-12-05-alfredo-barreto-row.jpg)

### 2026-12-05 · Ponte Internacional do Guadiana, the A22 to it, the north's buildings
- **Changed:** New: the Ponte Internacional do Guadiana (its deck, pylons, 128 stays, viaduct and lamps), and the
  north up to it: the A22 (median barrier, guardrails, the "algarve" welcome arch, exit 18's sign) and Castro Marim's
  road. The north's OSM buildings are left generic: we have no photos of them.
- **Files:** `src/world/landmarks/ponteGuadiana.ts`, `src/world/norte.ts`, `src/world/a22.ts`, `src/world/motorway.ts`,
  `src/world/buildings.ts` (a `secondary` option for the north's world; no town building changes)
- **Built from:**
  - the bridge: OSM, the KartaView 2021 sequence 3854741 and Wikimedia Commons photos, measured on Google 3D tiles
    before the no-Google rule (nothing shipped);
  - the arch and the sign: KartaView 2021;
  - the north's buildings: OSM footprints only.
- **Commit:** North to the Ponte: the A22, Castro Marim's road, the Ponte Internacional do Guadiana

![Ponte Internacional do Guadiana and the A22](building-changes/2026-12-05-ponte-guadiana-a22.jpg)
