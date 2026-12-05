# Building the north: VRSA → Castro Marim → Ayamonte (sources)

Everything we know about the map data for the next area: north of the town, up the EN122 and the A22 to Castro Marim,
the marsh, the Ponte Internacional do Guadiana, and Ayamonte across the river. For the formats of the files already
baked, see [DATA.md](../DATA.md). For how buildings must be built (one-to-one, a picture with every building commit),
see CLAUDE.md.

## The area

`tools/norte-box.mjs` holds it, in game metres (x east, z south, origin Praça Marquês de Pombal):

| | x | z | lon / lat |
|---|---|---|---|
| NORTE box | -3600 .. 2300 | -5400 .. -150 | -7.45618 .. -7.38972 / 37.19598 .. 37.24329 |
| Far ring (40 m heights only) | -6131 .. 4826 | -7913 .. 367 | |

Convert with `lonOf(x)` / `latOf(z)` from `tools/norte-box.mjs` (or DATA.md's formula).
Rough centres: Castro Marim castle ≈ 37.2176, -7.4426 · Ayamonte centre ≈ 37.2131, -7.4056 · the bridge ≈ 37.2318, -7.4135.

## Already done (5 Dec 2026, `1cd4f48`)

`tools/fetch-norte.mjs` + `tools/bake-norte.mjs` → `public/world/norte.{bin,json,webp}`, `norte-mask.png`, `norte-world.json`:
the ground heights, the aerial photo, vegetation / salt-marsh / track mask, the roads graded into the ground, the bridge.
**No buildings yet**: that's the next job.

## Sources, checked live on 5 Dec 2026

### Portugal's side (Castro Marim, the EN122, the marsh)

| Source | What's there | Licence | How |
|---|---|---|---|
| **OpenStreetMap** | **2,239 buildings** in the box (Castro Marim + Ayamonte), every road, water, salt pans | ODbL | main API in tiles under its 50k-node cap (`fetch-norte.mjs osm`). The Overpass mirrors refused the big town fetch; small `out count` queries work |
| **DGT LiDAR 2024, 50 cm** | **covers the whole Portuguese side: 34 MDS + 34 MDT tiles** (lon -7.4574 .. -7.4005). Real height of every building, like the town | CC BY 4.0 | `tools/fetch-lidar.mjs` with its `BBOX` set to the box above; needs a free DGT account in `~/.dgt` (never commit it). Then run `tools/bake-lidar.mjs` the same way as for the town |
| **DGT OrtoSat 2023, 30 cm** | true colour + infrared: roof colour and kind per building, trees | CC BY 4.0 | `https://ogcapi.dgterritorio.gov.pt/collections/ortos-rgb/map?bbox=...` (and `ortos-irg`); already in `fetch-norte.mjs ortho` |
| **Microsoft building footprints** | buildings OSM misses | ODbL | `tools/fetch-msbuildings.mjs` → `tools/bake-extra-buildings.mjs` (widen their box) |

### Spain's side (Ayamonte)

| Source | What's there | Licence | How |
|---|---|---|---|
| **Catastro INSPIRE buildings** | every building's outline **split into parts, each with its number of floors** (`BU:BuildingPart`, `numberOfFloorsAboveGround`). Tested on central Ayamonte: 37 buildings, 640 parts, floors 1-4 | free, credit "Dirección General del Catastro" | WFS `http://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&version=2.0.0&request=GetFeature&typenames=BU:BuildingPart&srsname=EPSG::25829&bbox=<minE>,<minN>,<maxE>,<maxN>` in **UTM 29N metres** (a lon/lat bbox returns "No records"). Keep boxes small (a few hundred metres) |
| **IGN PNOA aerial photo** | true colour | CC BY 4.0 (scne.es) | WMS `https://www.ign.es/wms-inspire/pnoa-ma` (already in `fetch-norte.mjs`) |
| **IGN MDT05** | 5 m bare earth from Spain's LiDAR (also covers the Portuguese bank here) | CC BY 4.0 | WCS `https://servicios.idee.es/wcs-inspire/mdt` (already used for the ground) |
| **PNOA LiDAR point clouds** | building heights for Ayamonte, like DGT's for Portugal | CC BY 4.0 | CNIG download centre (centrodedescargas.cnig.es), LAZ tiles; download by hand |
| Copernicus GLO-30 | 30 m surface, fallback where nothing else covers | free | already in `fetch-norte.mjs dem` |

### Street photos (reference for facades)

| Source | In the box | Notes |
|---|---|---|
| **Mapillary** | **23,755 images**, recent ones plentiful: 2024 (4,996), 2025 (1,320), 2026 (2,452), 2022 (3,848), 2020 (3,427) | CC BY-SA 4.0. Token in `~/.mapillary` (never commit, never print). `tools/fetch-mapillary.mjs`: change its `BOX`; query in small cells (≤ 0.012°), the API caps each answer at 2,000 |
| **Wikimedia Commons** | ~307 geotagged files within 2 km of Castro Marim, ~120 of Ayamonte, ~42 of the bridge | licence per file. Geosearch: `commons.wikimedia.org/w/api.php?action=query&list=geosearch&gscoord=<lat>\|<lon>&gsradius=2000&gsnamespace=6&gslimit=500&format=json` (see `tools/civic-refs.mjs`) |
| **Panoramax** | 5 images (2025-26): almost nothing | `https://api.panoramax.xyz/api/search?bbox=<lon,lat,lon,lat>` |
| **Google Street View** | full coverage of every road | **reference only**, see below |

### Google Street View: look things up, never ship it (Diogo, 5 Dec 2026)

Agents should **look at Google Street View in a headless browser** (Playwright) to check what a building or street really
looks like, as well as the open sources above:
- Open a viewpoint with `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=<lat>,<lon>&heading=<0-360>&pitch=0&fov=80`.
  In the EU a cookie page comes first: click the reject/accept button, then wait for the panorama to load before
  screenshotting. One headless browser at a time, low priority, and not while Diogo is playing (same as `refphotos-shoot.mjs`).
- **Reference only.** Screenshots stay local in `data/` (gitignored). Never commit them, never put them in the game,
  in `docs/building-changes/` or in any texture. What ships is our own model of what the photo shows.
- Diogo's own Street View screenshots go in `data/refs/sv` and are indexed with `tools/refphotos-index.py`.

## Suggested order for the north

1. OSM buildings in the box into a `norte` building layer (same format as world.json's buildings).
2. Heights: DGT LiDAR on Portugal's side (`fetch-lidar` / `bake-lidar` with the north box); Catastro floors × ~3 m on
   Ayamonte's (PNOA LiDAR if you need the real eaves and ridges).
3. Roofs: colour and kind from the 2023 DGT photo (Portugal) / PNOA (Spain), like `bake-ortho.mjs`.
4. Facades: one building at a time from photos (Mapillary, Commons, Street View lookups), following CLAUDE.md's
   "Buildings: one-to-one with real life", with a picture in every building commit.
5. Landmarks first: Castro Marim castle and Forte de São Sebastião, the church, Ayamonte's riverfront and its ferry
   quay (the ferry already runs from VRSA), the bridge's pylons.
