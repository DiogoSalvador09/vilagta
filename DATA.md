# VILA world data: the real-town layer (formats)

This is what makes VILA *the real Vila Real de Santo António*: not modelled by eye, measured.
Every file below is baked, committed in `public/world/`, and **independent of the renderer**:
any engine/graphics code can consume it.

**Coordinates everywhere:** metres, **x = east, z = south** (three.js: north is -z), y = up.
Origin = centre of Praça Marquês de Pombal, lat **37.19463**, lon **-7.41563**.
Convert: `x = (lon + 7.41563) * 88708.0`, `z = -(lat - 37.19463) * 110985.0` (~0.1% accurate here).
"dm" = decimetres (divide by 10).

## Sources and why they matter

| Source | Resolution / date | What it gives | Licence |
|---|---|---|---|
| OpenStreetMap | current | every street (class, width, lanes, one-way, names), 3,866 building footprints, land use, shops, POIs | ODbL |
| DGT OrtoSat aerial photo | 30 cm, 2023 | real roof colour and kind per building, every tree crown position, ground texture, boat positions | CC BY 4.0 |
| DGT LiDAR | 50 cm, 2024 | **measured** height of every building (eaves + ridge), real terrain, real tree heights | CC BY 4.0 |
| Mapillary street photos | 2021–2024 | real facade colours per building (if facades.json exists) | CC BY-SA 4.0 |

## Files

### `world.json` (from OSM, `tools/bake.mjs`)
```
{ origin:{lat,lon}, play:[minx,minz,maxx,maxz], wide:[...], names:[string],
  roads:[{ n:nameIndex|-1, c:highwayClass, w:width_m, l:lanes, o:oneway(1|-1|0), d:drivable(0|1),
           ra:roundabout, br:bridge, s:surface|null, p:[x_dm,z_dm,...] }],
  buildings:[{ id:osmId, t:type, lv:levels, h:height_m(OSM/guess), mh:minHeight, rs:roofShape,
               c:colour|null, rc:roofColour|null, n:nameIndex, p:[x_dm,z_dm,...] (ring, CCW) }],
  areas:[{ k:'water'|'park'|'plaza'|'parking'|'pitch'|'forest'|'marsh'|..., p:[...dm], h:[[holes]] }],
  pois:[{name,k,x_dm,z_dm}], shops:[{name,k,x_dm,z_dm}], props:[[kind,x_dm,z_dm]] }
```

### `align.json` (OSM registered to the LiDAR, `tools/bake-align.mjs`; applied at load by `src/world/align.ts`)
OSM outlines are slid ~1 m (median) off the 2024 survey and most streets carry their class's default width on an
off-centre line, so pavements came out too narrow on one side. This file corrects both, without touching world.json:
```
{ b:     { "<buildingId>": [x_dm, z_dm, ...] }   corrected ring: same vertices, same order (edge indices stay valid)
  g:     { "<buildingId>": blockId }             touching buildings share a block and move together
  nodes: { "<x_dm>,<z_dm>": [dx_dm, dz_dm] }     road nodes moved onto the measured kerb midline (shared nodes once)
  w:     { "<x0>,<z0>,<x1>,<z1>": width_m | [width_m per segment] }  kerb-to-kerb; a list = the way is split
                                                 where its width changes (key = the way's end nodes in dm) }
```
Buildings: each block slid (±3 m) to best overlap the LiDAR building mask (surface − bare earth > 2.5 m), then edges
still sticking out > 0.4 m past it pulled in to that line − 0.3 m. Roads: the kerb step (6–35 cm) in the bare earth,
averaged over 3 m along the road. The game leaves hand-built landmarks (and their blocks), Rua Reinaldo, the
riverfront fronts and roads within 6 m of a landmark as they were, and puts back any block that would stand on a road.
Heights of the moved buildings are re-measured on their corrected rings (bake-align writes them into heights.json;
bake-lidar.mjs also reads align.json). Re-run after a new OSM bake: `node tools/bake-align.mjs [lidarDir]`.

### `heights.json` (LiDAR, `tools/bake-lidar.mjs`): **use these instead of OSM heights**
`{ "<buildingId>": [wallHeight_m, ridgeHeight_m] }` above the building's ground. 3,043 buildings.
Tile roofs: wall = eave line (18th percentile of the roof surface), ridge = 96th percentile, so
`ridge - wall` = real roof rise (gives the pitch). Flat roofs: wall = terrace level.

### `dtm.bin` + `dtm.json` (LiDAR bare earth)
Float32 row-major altitude in metres, `nx × nz` grid every `step` (2 m) over `box`; row 0 = minz,
col 0 = minx. Praça = 3.70 m. The game uses `y = altitude - 3.7`; river surface ≈ y -3.4.

### `roofs.json` (aerial photo, `tools/bake-ortho.mjs`)
`{ "<buildingId>": { c:"#rrggbb" real roof colour, k:"tile"|"flat"|"metal", t:tileShare 0..1, u:unevenness 0..1 } }`

### `trees.json` (aerial infrared + LiDAR)
`{ trees: [[x_dm, z_dm, crownRadius_dm, inPineForest 0|1, height_dm]] }`, ~34k crowns.
height 0 = LiDAR saw nothing above 1.5 m → probably lawn/bush, not a tree.

### `street-trees.json` (aerial infrared, `tools/bake-street-trees.mjs`)
`{ trees: [[x_dm, z_dm, crownRadius_dm]] }`, ~290 small street trees the crown detector misses (the orange
trees round the praça, young trees in sidewalk pits): compact infrared blobs on paved ground only (plazas,
sidewalks, pedestrian streets), never where trees.json already has a crown. No LiDAR height: the game sizes
them by species. Street rows (one species per street) and tree pits: `src/world/trees/streets.ts`, `pits.ts`.

### Ponta da Areia (`tools/fetch-ponta.mjs` → `tools/bake-ponta.mjs`)
South of the near box (x -1831..1177, z 1713..3001): `ponta.json/bin/webp`, `ponta-mask.png` (ground from the 2023
photo), `ponta-trees.json` (the Mata's pine crowns there, trees.json's format). It also moves `coast.json`'s line
and beaches over that stretch out to the photo's waterline (OSM's is the high-water line); OSM's are kept as
`osmLine` / `osmBeaches`, so re-run it after `bake-coast.mjs`.

### `ortho.jpg`
The 2023 aerial photo resampled to 1 m/px over the near box (`play` ± 200 m); row 0 = minz.

### `facades.json` (Mapillary, if present)
`{ "<buildingId>": { c:"#rrggbb" wall colour, n:samples, conf:0..1, walls?:{edgeIdx:"#hex"}, trim?:"#hex" } }`

### Positions baked in code
- Marina pontoons + **243 boats** (position, heading, size, colour, from the photo): `src/world/landmarks/marinaData.ts`
- Obelisk (6.3, 4.15), lighthouse (-57.1, 864.8) (DGT survey point), ferry terminal, quays: `src/world/landmarks/*`
- ~3,500 street lamps placed along real streets/facades: `src/world/lamps/place.ts`

## Rebuild everything from scratch
```
node tools/fetch-osm.mjs && node tools/bake.mjs
node tools/fetch-ortho.mjs && node --max-old-space-size=6000 tools/bake-ortho.mjs && node tools/bake-street-trees.mjs
node tools/fetch-lidar.mjs && node --max-old-space-size=8000 tools/bake-lidar.mjs   # needs ~/.dgt
```
To extend the map (e.g. Monte Gordo), widen the bboxes in `fetch-osm.mjs`, `fetch-ortho.mjs`,
`fetch-lidar.mjs` and re-run: the whole pipeline is automatic.
