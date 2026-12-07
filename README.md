# VILA

An open-world game you play in the browser, set on the real town of **Vila Real de Santo António**, in the Algarve, Portugal. Walk the streets, steal a car, ride a bike down the avenida, get chased by the police, grab a burger. It's the actual town, street by street and building by building.

**Play it: https://diogosalvador09.github.io/vilagta/** (desktop with a decent graphics card, Chrome or Edge)

## What you can do

- **Walk around the whole town** on foot: run, jump, crouch, climb walls, vault over things, take cover.
- **Drive.** Get into any car, parked or in traffic. Your own car is a rear-wheel-drive BMW with a full interior you can sit in (first-person view), working lights and wipers, and it slides like you'd expect. There's a sport bike and a dirt bike too.
- **Fight and shoot.** Fists and a pistol, with a weapon wheel, reloads and a suppressor you screw on and off.
- **Get into trouble.** Crimes give you wanted stars, and police cars come after you. Get far enough away for long enough and the stars drop off.
- **Live in it.** Money, missions, health, hunger and thirst. Buy food at the burger place, buy a car at the SULDRIVE dealership.
- **Play ball.** Football and basketball courts with balls you can actually score with, dunks included.
- **Listen to the radio.** Live Portuguese, Algarve and Huelva stations while you drive.
- **Watch the day go by.** Full day and night with the real stars and moon, plus weather that changes by itself: clear, cloudy, drizzle, rain, thunderstorms.
- **Leave town.** The map goes north past Castro Marim and its castle, up the A22 and over the bridge into Spain.

## How the town was made

The idea is simple: don't make up a town, use the real one.

1. **The streets and buildings** come from OpenStreetMap, the free world map anyone can edit. That gives every street, every building's outline, every square.
2. **How tall everything is** comes from a 2024 laser scan of Portugal (LiDAR) by the national mapping agency, the DGT. A plane flies over and measures the height of every point on the ground, roof and tree. So each building is exactly as tall as the real one.
3. **What the roofs look like** comes from the DGT's 2023 aerial photos. The game reads the colour and type of each roof from above, and also finds every tree, where it stands and how big it is (about 34,000 of them).
4. **The important places are built by hand**: the church, the obelisk in the square, the lighthouse, the hotel, the marina (with each of its boats, placed from the photo), the stadium, the bridge, the esplanadas on the avenida and a lot more. These are built from photos of the real places, many taken in town just for this.
5. **Everything else** (textures, sounds, people, cars) comes from free libraries, and each one is credited at the bottom of this page.

It isn't affiliated with Rockstar and uses none of their names or art. It was inspired by *Sete Colinas*, a browser game set in Lisbon, but none of its code or assets are used.

## Controls

| Key | On foot | In a car / on a bike |
|---|---|---|
| W A S D | walk | drive |
| Shift | run | |
| Space | jump | handbrake |
| Ctrl (hold) | crouch | |
| F | get in the nearest car | get out |
| E | open doors, use shops | |
| Q | take cover | hold for the radio wheel |
| Tab | hold for the weapon wheel (and health, hunger, thirst, money); tap to swap weapon | |
| 1 / 2 | fists / pistol | |
| Right mouse (hold) | aim | |
| Left click | punch, or shoot while aiming | |
| R | reload | |
| X | suppressor on / off | |
| V / C | | change camera / look behind |
| Z | | first person (driver's seat, or helmet on the bike) |
| H | | headlights |
| B | | put the car back on its wheels |
| N | start the next mission | |
| T | skip ahead in the day | |
| Y | change the weather | |
| M / Esc | map (O switches to settings) | |
| G | free camera | |

## Run it on your computer

```bash
npm install
npm run dev          # http://localhost:5199, reloads when a file changes
npm run build        # production build to dist/
npx vite preview     # serve the build (use this to play while someone else is editing)
```

Needs Node 20+ and a desktop GPU (WebGL2). Every push to `main` updates the live game in about a minute.

Working on it with us? Read `CLAUDE.md` and `DATA.md` first.

## How it's built

- **three.js** for the 3D, **Rapier** for the physics, **TypeScript** and **Vite**. No framework: the whole game is one canvas.
- The map data is downloaded and baked once by the scripts in `tools/` into `public/world/`, which is committed. You don't need to run them to play.

```
src/
  main.ts        starts everything and runs the game loop
  core/          input, post-processing
  world/         the town: ground, roads, buildings, trees, lamps, signs, landmarks, sea, sky, weather, the north
  sim/           what moves: the player, cars, bikes, traffic, people, physics, weapons, balls
  game/          the game itself: money, missions, police, needs, the dealership, the burger place
  audio/         radio, engines, rain, town sounds
  ui/            HUD, minimap, map, menus
tools/           data pipeline and headless test scripts
public/world/    baked map data
public/assets/   models, textures, sounds, skies
```

### Map data pipeline (only re-run to refresh)

Raw downloads go to `data/raw/` (gitignored, ~1.5 GB).

| Step | Script | Output | Needs |
|---|---|---|---|
| OSM streets/buildings/areas | `node tools/fetch-osm.mjs` → `node tools/bake.mjs` | world.json | nothing |
| Aerial photo 2023 (30 cm, DGT) | `tools/fetch-ortho.mjs` → `tools/bake-ortho.mjs` | ortho.jpg, roofs.json, trees.json | nothing |
| LiDAR 2024 (50 cm, DGT) | `tools/fetch-lidar.mjs` → `tools/bake-lidar.mjs` | heights.json, dtm.bin/json, tree heights | free DGT account in `~/.dgt` |
| Ponta da Areia (DGT 2023 photo + OSM) | `tools/fetch-ponta.mjs` → `tools/bake-ponta.mjs` | ponta.json/bin/webp, ponta-mask.png | nothing |
| Street photos (Mapillary) | `tools/*mapillary*` | facades.json (real wall colours) | free Mapillary token in `~/.mapillary` |
| Skies + textures | `tools/fetch-assets.mjs`, `tools/fetch-ground-assets.mjs` | public/assets | nothing |
| Marina boats | `tools/landmark-marina.mjs` | src/world/landmarks/marinaData.ts | ortho tiles |
| Street signs + name plates | `node tools/bake-signs.mjs [--region centre\|all]` | signs.json | data/raw/osm.json |

Credential files (never commit them):
- `~/.dgt`: two lines, `login you@mail` and `password ...` (register at https://cdd.dgterritorio.gov.pt/)
- `~/.mapillary`: one line with the client token (https://www.mapillary.com/dashboard/developers)

### Testing (headless, doesn't take over your screen)

```bash
npm run dev                                   # in one terminal
node tools/playtest.mjs                       # scripted drive, screenshots to data/playtest/
node tools/shot.mjs out.png "<js>" 3000       # one screenshot after running JS in the page
```

`window.__vila` exposes `view([x,y,z],[lx,ly,lz],fov)`, `goto(x,z,heading)`, `setSky(0..6)`, `info()`, plus `car, player, traffic, sky, post, trees, lamps, signs, landmarks, world`.

Coordinates are in metres, **x = east, z = south**, with the origin at Praça Marquês de Pombal (37.19463, -7.41563).

## Credits / licences

- Map data © OpenStreetMap contributors (ODbL)
- Buildings OpenStreetMap doesn't have yet (`public/world/extra-buildings.json`): Microsoft Global ML Building
  Footprints (ODbL), roofs read from the DGT 2023 orthophoto
- Ortofotos 2023 and LiDAR 2024 © Direção-Geral do Território (CC BY 4.0)
- Street-level imagery: Mapillary contributors (CC BY-SA 4.0)
- Street signs (`tools/bake-signs.mjs`, `src/world/signs.ts`): positions from OpenStreetMap (ODbL). Placement rules
  were checked against street-level views of VRSA: Google Street View and Wikimedia Commons photos by Kolforn
  (CC BY 3.0). These were only looked at; no imagery is in the game or the repo. Sign artwork is drawn in code
  after the Regulamento de Sinalização do Trânsito (Decreto Regulamentar 22-A/98).
- First-person cockpit (Z in a car, src/sim/cockpit.ts): the dashboard, instrument cluster, steering wheel, seats,
  door cards, console and mirror are cut from "2014 Toyota Corolla E180 EU (with interior)" by armoredwave,
  https://sketchfab.com/3d-models/36f95efb0585464cae43a25a3b3392e8 (CC BY 4.0), by tools/bake-cockpit.mjs
  (interior nodes only, textures re-encoded; the maker's badge is taken off the wheel in code) into
  public/assets/cockpit/interior.glb. The roof lining, pillars and door tops are the car's own body shell.
  The manual gear lever's knob (src/sim/gearLever.ts) is "Blitz Gear Shift Knob Stick" by Silver10211,
  https://sketchfab.com/3d-models/blitz-gear-shift-knob-stick-fd8bf45eafa6429e875ee8bdea2990c7 (CC BY 4.0), baked
  by tools/bake-gearknob.mjs into public/assets/cockpit/gearknob.glb (scaled to 7.2 cm, the maker's logo on the cap
  replaced by a plain shift pattern); the leather boot, the bezel and the shift itself are made in code.
- The inside of the player's BMW (public/assets/vehicles/car/e46_cabin.glb: dashboard, seats, door cards, headliner,
  steering wheel) is from "BMW 3 Series (E46) 1998-2002" by szymonpasterczyk,
  https://sketchfab.com/3d-models/7846a8c9431648c1857546632c8ffa3c (CC BY 4.0), baked by `tools/bake-e46.py --cabin`
  and fitted into the car's own body in code (src/sim/cockpit.ts); its dial faces, needles and wheel roundel are
  drawn in code.
- Skies: Poly Haven (CC0). Textures: ambientCG (CC0). Cars: Kenney (CC0) + procedural.
  Character: Quaternius (CC0)
- Night sky (src/world/stars.ts, tools/bake-stars.mjs): the Milky Way from NASA/Goddard Space Flight Center
  Scientific Visualization Studio, "Deep Star Maps 2020" (milkyway_2020_8k, https://svs.gsfc.nasa.gov/4851; public
  domain), turned into public/assets/sky/milkyway_8k.jpg + milkyway_chroma.jpg; the stars from the Yale Bright Star
  Catalogue, 5th revised ed. (Hoffleit & Warren 1991, http://tdc-www.harvard.edu/catalogs/bsc5.html) in stars.bin.
  The Moon's face: NASA's Scientific Visualization Studio, "CGI Moon Kit" (LRO colour map lroc_color_2k,
  https://svs.gsfc.nasa.gov/4720) as public/assets/sky/moon_2k.jpg; its place and phase that night from the
  Astronomical Almanac's low-precision lunar series (stars.ts moonEq).
- From the VRSA project (merged in, see MERGE_NOTES.md):
  - HDRI skies, clay roof tiles and calçada textures, café chairs and tables: Poly Haven (CC0)
  - Pedestrians: 10 Microsoft Rocketbox adult avatars (MIT): Female_Adult_01/03/11/13/15, Male_Adult_01/03/04/05/16
    (tools/fetch-rocketbox.py), with Rocketbox mocap and Quaternius UAL clips (CC0) retargeted.
  - Player character and its mocap clips: Microsoft Rocketbox avatars and animations (MIT), the hero being Male_Adult_02 reshaped and repainted in Blender (tools/hero/); jumps, punches
    (jab, cross; the combo's third is the cross mirrored) and pistol clips from the Quaternius Universal
    Animation Library (CC0)
  - Climbs and mantle (src/sim/player.ts, public/assets/chars/climb.glb): Adobe Mixamo "Sprint To Wall Climb", "Braced
    Hang To Crouch" and "Freehang Climb" (https://www.mixamo.com, Mixamo terms: free to use in a game, raw files not
    redistributed), retargeted onto the hero
  - Vault and step-up (public/assets/chars/lafan/): Ubisoft La Forge Animation Dataset (LaFAN1), Harvey et al. 2020,
    https://github.com/ubisoft/ubisoft-laforge-animation-dataset, CC BY-NC-ND 4.0 (NonCommercial, NoDerivatives),
    takes obstacles2_subject2 and obstacles5_subject2, cut and retargeted onto the hero
  - Motorbike: "Ducati Panigale V4" by roy.3dartist, https://sketchfab.com/3d-models/47f87e3d70f644289e34cbff91255d0c (CC BY 4.0)
  - Water normal map: three.js examples (MIT)
- Facade walls and stone trims: photo-scanned textures from Poly Haven (CC0): "Painted Plaster Wall"
  (painted_plaster_wall), "Concrete Wall 003" (concrete_wall_003), "White Rough Plaster" (white_rough_plaster),
  "Rough Concrete" (rough_concrete) and "White Stucco" (white_stucco), baked to grey detail + normal/roughness by
  `tools/bake-facade-textures.mjs` (public/assets/textures/facade/)
- Escola de Hotelaria: "White Stucco", "Clay Roof Tiles 02", "Plastered Wall 03" textures and the "Modular Street Seating" bench, Poly Haven (CC0)
- Quiosque O Farol: "Exterior Aircon Unit", "Security Camera 02", Poly Haven (CC0); lettering in Righteous (Astigmatic, SIL OFL 1.1, public/assets/fonts)
- Banco Montepio: "Modern Arm Chair 01", "Pachira Aquatica 01", "Modern Ceiling Lamp 01", "Industrial Storage Cart", "Drawer Cabinet", "Korean Fire Extinguisher 01", "Projector Screen", "Fancy Picture Frame 01"; textures marble_01, granite_tile, white_plaster_02; Poly Haven (CC0)
- Rua Reinaldo nº 15 (the flat inside): textures laminate_floor_03, oak_veneer_01, leather_white, rough_linen, plastered_wall, marble_01; Poly Haven (CC0)
- Ponte Internacional do Guadiana (src/world/landmarks/ponteGuadiana.ts): "Painted Concrete 02" (painted_concrete_02) by
  Poly Haven, https://polyhaven.com/a/painted_concrete_02 (CC0), baked to the bridge's off-white paint
  (public/assets/tex/ponte/concrete_*.jpg); the deck asphalt reuses the town roads' detail texture. Modelled from OSM
  (ODbL), Google Photorealistic 3D Tiles (measurement only, nothing shipped) and the 2021 KartaView sequence 3854741
  (CC BY-SA 4.0) / Wikimedia Commons photos as references.
- Castelo de Castro Marim (`src/world/castelo.ts`): "Castle Wall Varriation" (castle_wall_varriation), "Plaster Stone
  Wall 01" (plaster_stone_wall_01) and "Old Sandstone 02" (old_sandstone_02, its colour lightened to the castle's
  ashlar) by Poly Haven, https://polyhaven.com (CC0), in public/assets/tex/ph_*; the courtyard reuses tex/dirt and the
  setts ph_cobblestone_05. Laid out from OSM (ODbL) and built from Wikimedia Commons photos (reference only).
- The north (Castro Marim, the A22 to the Ponte, Ayamonte; `src/world/norte.ts`, `tools/*norte*.mjs`):
  - Terrain: MDT05 (5 m) © Instituto Geográfico Nacional de España / CNIG (CC BY 4.0), and Copernicus DEM GLO-30
    © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European
    Union and ESA
  - Ground photo, and where its trees and scrub stand: DGT OrtoSat 2023 © Direção-Geral do Território (CC BY 4.0)
  - Roads, buildings, water: OpenStreetMap contributors (ODbL)
  - The A22's welcome arch and exit 18 sign (`src/world/a22.ts`): drawn in code after the 2021 KartaView sequence
    3854741 (CC BY-SA 4.0, reference only); the Turismo do Algarve's logo left out
- Lawn grass: "Bermuda Grass 01", Poly Haven (CC0), repacked into cards by `tools/bake-vegetation.mjs`
- Flower beds: "Gazania" (flower_gazania), Poly Haven (CC0), simplified by `tools/bake-shrubs.mjs`; the Mata's
  understory and the town's hedges are leaf-card bushes drawn from the trees' own procedural foliage atlas
- Weapons:
  - Pistol: "9mm Pistol" by TORI106, https://sketchfab.com/3d-models/9mm-pistol-43bc09f5aace4346a8a2b6e1580fc03f
    (CC BY 4.0), with a suppressor modelled in code; the weapon wheel's picture of it is a render of that model
  - Icons: "Fist" by Lorc and "Pistol gun" by John Colburn, https://game-icons.net (CC BY 3.0)
  - Sounds from Freesound (full list with links in `public/assets/sfx/credits.json`): "Pistol Shot (Close)
    (Mixed)" by EvanBoyerman, "Bullet Casing On Concrete 1/2" by CodyGudmundsen, "Bullet Impact 21/14"
    by OGsoundFX, the suppressor screwing on/off, "Drinkbottle, metalic, steel, unscrew, screw" by
    MattRuthSound, the reload's magazine release "Gun-Mag Release 2" by MGA95, and its magazine going in
    ("Pistol Inserting Loaded Magazine") and slide rack ("Pistol Charging 1") by DrinkingWindGames (CC BY); the
    suppressed shot "Springfield Armory 1911 Operator (Suppressed)" by areniporgen, ricochet by morganpurkis,
    holster by nioczkus, the empty magazine hitting the ground "Magazine Hitting Surface" by MootMcnoodles, dry
    fire by serøutōnin--deprivəd, body hit by magnuswaker (CC0)
  - Bike engines (src/audio/bikeEngine.ts): steady RPM loops rendered with engine-sim by Ange Yaghi (MIT,
    https://github.com/ange-yaghi/engine-sim): its Suzuki Hayabusa inline-4 for the superbike, a YZ450F-style single re-tuned from its Honda TRX520 script (tools/engine-sim/)
    for the dirt bike, its 2JZ inline-6 (unchanged) for the BMW (public/assets/sfx/eng6_car_*); the overrun pops from "Large backfiring motorbike passes by." by mudflea2 (CC0)
- HUD font (money, weapon wheel): "Barlow Condensed" by The Barlow Project Authors (SIL Open Font License 1.1,
  `public/assets/fonts/BarlowCondensed-OFL.txt`); the cash icon is drawn in code
- Money font: "Anton" by Vernon Adams and the Anton Project Authors (SIL Open Font License 1.1, `public/assets/fonts/Anton-OFL.txt`);
  the health / hunger / thirst icons are drawn in code
- Rain sound (src/audio/rain.ts, Freesound, all CC0, links in `public/assets/sfx/credits.json`):
  "EXT_HardRainOnPatio-SMOOTH" by jongrubbs, "Rain on concrete sound" by DBlover (first 30 s), "Hard Rain on
  Car Roof" by eRobb4 and "SuburbRain_OutdoorLoop" by PhilllChabbb (the lighter rain)
- Town ambience (src/audio/ambience.ts, Freesound, trimmed to loops and re-encoded, links in credits.json):
  "Exterior calm suburb ambience day time Soft palm trees" by visionear (CC0, the first 38 s), "Crickets At Night - Clean sound"
  by Defelozedd94 (CC0), "harbour, seagulls-48k" by Further_Roman (CC0), "Howling Wind Ambience" by DBlover (CC0),
  "20200409.passing.swifts.13" by dobroide (CC BY 4.0, https://freesound.org/s/512467/)
- Thunder (src/audio/thunder.ts, Freesound, all CC0): "Thunder, Close", "Thunderclap" and "Distant Thunder" 2-4 by
  Fission9, "Closeup Thunder Strike 01" by loganzsound, "Thunder med crack roll" by TRP
- Wipers (src/audio/cabin.ts, Freesound, cut into single strokes at runtime): "Windshield Wiper In Car.mp3" by
  RutgerMuller (CC0, https://freesound.org/s/50768/) and "Car Internal Wiper Mechanism" by d.n.audio.uk
  (CC BY 4.0, https://freesound.org/s/460392/). The wipers themselves and the rain on the windscreen
  (src/sim/car/wipers.ts, src/core/windscreen.ts) are built in code
- Weather (src/world/weather.ts): clear, cloudy, drizzle, rain, heavy rain and thunderstorm, changing by themselves
  on a schedule that is the same for every player at the same moment; Y steps through them. Lightning bolts are
  grown per strike (src/world/lightning.ts).
- Estádio Municipal: modelled from the DGT ortho and LiDAR, the user's photos and two Wikimedia Commons
  photos used as reference only (Anders Henrikson, CC BY 2.0; Lusitano FC 2016, CC BY-SA 4.0)
- 818 Centro Náutico (src/world/landmarks/nautico.ts): modelled in code from the DGT ortho and LiDAR and the OSM
  footprints, checked by eye against Google Photorealistic 3D Tiles (Cesium ion) used as reference only; nothing
  from them is stored or shipped
- Esplanadas of Av. da República (src/world/landmarks/esplanadas.ts: Os Arcos, O Pescador, Honoratos, Jardim and
  the awning): placed from the 2023 DGT ortho and heights sampled from Google's 3D tiles (reference only), checked
  against Wikimedia Commons photos used as reference only: Vitor Oliveira / Portuguese_eyes (CC BY-SA 2.0), Marc
  Ryckaert (CC BY-SA 4.0); furniture, parasols and canvas modelled in code
- Igreja Matriz (src/world/landmarks/church.ts): modelled from its OSM footprint, the DGT ortho and LiDAR, Google's
  3D tiles (heights and massing, reference only) and Wikimedia Commons photos used as reference only: Marc
  Ryckaert (CC BY 3.0), Manuel Correia (public domain), Vitor Oliveira (CC BY-SA 2.0), Peter Broster, Bert
  Kaufmann and Jose A. (CC BY 2.0), Kolforn (CC BY-SA 4.0), cingularite (CC BY-SA 2.0), Jl FilpoC (CC BY 4.0)
- Grande Hotel Guadiana and the Santander branch in its corner (src/world/landmarks/hotel.ts): modelled from the OSM
  footprint, the DGT ortho and LiDAR, Google's 3D tiles (heights and massing, reference only) and Wikimedia Commons
  photos used as reference only: Vitor Oliveira (CC BY-SA 2.0), cingularite (CC BY-SA 2.0), Jose A. (CC BY 2.0)
- Radio: live public streams of each station (no audio stored here)
- SULDRIVE car dealership (`src/world/suldrive.ts`): the SULDRIVE name and logo belong to the business and are used
  at its owner's request; redrawn in code (canvas), like all of that building's textures (no third-party assets).
  Modelled from the owner's photos, OSM way 1537677059, the DGT ortho and LiDAR, and Google Photorealistic 3D
  Tiles viewed through Cesium as reference only (nothing from them is stored or shipped)
