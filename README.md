# VILA

An open-world browser game set on the real town of Vila Real de Santo António, in the Algarve.

**[Play it in your browser](https://diogosalvador09.github.io/vilagta/)** · desktop, Chrome or Edge, a decent graphics card

## How it was made

Nothing in the town was made up. Every street, building and tree is where it is in real life, and it was built from public data, not by eye.

**The map.** The streets, squares and building outlines come from OpenStreetMap. A script downloads the town once and bakes it into the file the game loads, so every road meets every other road the way it really does.

**The heights.** In 2024 Portugal's mapping agency (DGT) flew a plane over the country with a laser scanner (LiDAR) that measures the height of the ground, every roof and every tree to about half a metre. VILA reads that scan, so the ground rises and falls like the real one and every building is as tall as the one in the street.

**The roofs and the trees.** The DGT's 2023 aerial photos are sharp to 30 cm. The game reads the colour and shape of each roof from them, and finds the trees: around 34,000, each in its real spot, at its real height from the laser scan. The marina's boats were placed the same way, one by one from the photo.

**The buildings you'd recognise.** The data gives every building a shape and a height but not a face. So the places people know were rebuilt by hand from photos: the church, the obelisk in the praça, the lighthouse, the Grande Hotel Guadiana, the esplanadas on the avenida, the stadium, the bridge to Spain, the castle in Castro Marim, and more than a thousand houses and shopfronts street by street. Where no good photo existed, someone went out and took one.

**Everything else.** The people, cars, textures, sounds and skies come from free libraries (Poly Haven, Rocketbox, Sketchfab, Freesound and others). The street signs are drawn in code following Portugal's real traffic sign rules. The radio plays the real stations live. The night sky uses a real star catalogue, and the moon is in the right place with the right phase.

**The engine.** It runs in the browser with [three.js](https://threejs.org) for the 3D and [Rapier](https://rapier.rs) for the physics, written in TypeScript. No game engine and no download: the whole town streams into one web page.

Inspired by *Sete Colinas*, a browser game set in Lisbon. None of its code or assets are used. Not affiliated with Rockstar Games.

## Run it yourself

```bash
npm install
npm run dev          # http://localhost:5199
npm run build        # production build to dist/
```

Needs Node 20+ and a GPU with WebGL2. Every push to `main` updates the live game in about a minute. If you're working on it, read `CLAUDE.md` and `DATA.md` first.

<details>
<summary>Project layout, map data pipeline and test tools</summary>

```
src/
  main.ts        starts everything and runs the game loop
  core/          input, post-processing
  world/         the town: ground, roads, buildings, trees, lamps, signs, landmarks, sea, sky, weather, the north
  sim/           what moves: player, cars, bikes, traffic, people, physics, weapons, balls
  game/          money, missions, police, needs, shops
  audio/         radio, engines, rain, town sounds
  ui/            HUD, minimap, map, menus
tools/           data pipeline and headless test scripts
public/world/    baked map data (committed, so you don't need to run the pipeline to play)
public/assets/   models, textures, sounds, skies
```

**Map data pipeline** (raw downloads go to `data/raw/`, gitignored, ~1.5 GB):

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

Credential files, never commit them: `~/.dgt` (two lines, `login you@mail` and `password ...`, register at https://cdd.dgterritorio.gov.pt/) and `~/.mapillary` (one line, the client token from https://www.mapillary.com/dashboard/developers).

**Headless tests** (they don't take over your screen): `node tools/playtest.mjs` drives a scripted route and saves screenshots to `data/playtest/`; `node tools/shot.mjs out.png "<js>" 3000` takes one screenshot after running JS in the page. `window.__vila` exposes `view()`, `goto(x,z,heading)`, `setSky(0..6)`, `info()` and the main systems. Coordinates are metres, x = east, z = south, origin at Praça Marquês de Pombal (37.19463, -7.41563).

</details>

## Credits / licences

- Map data © OpenStreetMap contributors (ODbL)
- Buildings OpenStreetMap doesn't have yet (`public/world/extra-buildings.json`): Microsoft Global ML Building
  Footprints (ODbL), roofs read from the DGT 2023 orthophoto
- Ortofotos 2023 and LiDAR 2024 © Direção-Geral do Território (CC BY 4.0)
- Street-level imagery: Mapillary contributors (CC BY-SA 4.0)
- Shop interiors behind the shop windows (`public/assets/textures/facade/interior0.jpg`, `interior1.jpg`, baked by
  `tools/bake-shop-interiors.mjs` from photos on Wikimedia Commons: cropped, colour-matched and resized). The two atlas
  images are an adaptation of the photos below and are shared under **CC BY-SA 4.0** (several sources are BY-SA):
  - tile 0 (cafe): Food for sale at the counter of Malt Cafe, Worthing 2026-10-08.jpg, Andy Li, CC0, https://commons.wikimedia.org/wiki/File:Food_for_sale_at_the_counter_of_Malt_Cafe,_Worthing_2026-10-08.jpg
  - tile 1 (cafe): Dash Coffee at Gate 1 Dasma café counter — 15 May 2025.jpg, UndueMarmot, CC0, https://commons.wikimedia.org/wiki/File:Dash_Coffee_at_Gate_1_Dasma_caf%C3%A9_counter_%E2%80%94_15_May_2025.jpg
  - tile 2 (cafe): Food for sale at the counter of Bloom Cafe, Holy Trinity Brompton 2026-09-03.jpg, Andy Li, CC0, https://commons.wikimedia.org/wiki/File:Food_for_sale_at_the_counter_of_Bloom_Cafe,_Holy_Trinity_Brompton_2026-09-03.jpg
  - tile 3 (restaurant): Restaurant room of Amantaka luxury Resort & Hotel in Luang Prabang Laos.jpg, Basile Morin, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Restaurant_room_of_Amantaka_luxury_Resort_%26_Hotel_in_Luang_Prabang_Laos.jpg
  - tile 4 (restaurant): White tablecloth on restaurant table at Amantaka luxury Resort & Hotel in Luang Prabang Laos.jpg, Basile Morin, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:White_tablecloth_on_restaurant_table_at_Amantaka_luxury_Resort_%26_Hotel_in_Luang_Prabang_Laos.jpg
  - tile 5 (clothes): Interior sports clothing store Cala Millor.jpg, Steffen Mokosch, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Interior_sports_clothing_store_Cala_Millor.jpg
  - tile 6 (supermarket): REMA 1000 dyreartikler dyremat - supermarket grocery store interior aisle shelves pet food - Tønsberg Norway 2017-11-03.jpg, Wolfmann, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:REMA_1000_dyreartikler_dyremat_-_supermarket_grocery_store_interior_aisle_shelves_pet_food_-_T%C3%B8nsberg_Norway_2017-11-03.jpg
  - tile 7 (supermarket): REMA 1000 rengjøringsmidler Klorin Jif - supermarket grocery store interior aisle shelves cleaning products - Tønsberg Norway 2017-11-03 a.jpg, Wolfmann, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:REMA_1000_rengj%C3%B8ringsmidler_Klorin_Jif_-_supermarket_grocery_store_interior_aisle_shelves_cleaning_products_-_T%C3%B8nsberg_Norway_2017-11-03_a.jpg
  - tile 8 (supermarket): REMA 1000 rengjøringsmidler Krystal grønnsåpe Salmiakk - supermarket grocery store interior aisle shelves cleaning products - Tønsberg Norway 2017-11-03 b.jpg, Wolfmann, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:REMA_1000_rengj%C3%B8ringsmidler_Krystal_gr%C3%B8nns%C3%A5pe_Salmiakk_-_supermarket_grocery_store_interior_aisle_shelves_cleaning_products_-_T%C3%B8nsberg_Norway_2017-11-03_b.jpg
  - tile 9 (hairdresser): Salon fryzjerski w Białymstoku (Dworzec kolejowy PKP).jpg, Henryk Borawski, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Salon_fryzjerski_w_Bia%C5%82ymstoku_(Dworzec_kolejowy_PKP).jpg
  - tile 10 (hairdresser): Salon de Coiffure Le Temps d’une Coupe Estrablin 06.jpg, Jlgay38, CC BY 4.0, https://commons.wikimedia.org/wiki/File:Salon_de_Coiffure_Le_Temps_d%E2%80%99une_Coupe_Estrablin_06.jpg
  - tile 11 (hairdresser): Hair salon - Arlington, MA.jpg, Daderot, CC0, https://commons.wikimedia.org/wiki/File:Hair_salon_-_Arlington,_MA.jpg
  - tile 12 (jewelry): Interior of Sophies Silver jewelry store at Sankt Hansgatan 34, Visby, Sweden 4.jpg, W.carter, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Interior_of_Sophies_Silver_jewelry_store_at_Sankt_Hansgatan_34,_Visby,_Sweden_4.jpg
  - tile 13 (jewelry): Interior of Sophies Silver jewelry store at Sankt Hansgatan 34, Visby, Sweden 8.jpg, W.carter, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Interior_of_Sophies_Silver_jewelry_store_at_Sankt_Hansgatan_34,_Visby,_Sweden_8.jpg
  - tile 14 (bank): Hancock Whitney Bank, Carrollton Branch, New Orleans March 2026 - 5.jpg, Infrogmation, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Hancock_Whitney_Bank,_Carrollton_Branch,_New_Orleans_March_2026_-_5.jpg
  - tile 15 (bank): Hancock Whitney Bank, Carrollton Branch, New Orleans March 2026 - 4.jpg, Infrogmation, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Hancock_Whitney_Bank,_Carrollton_Branch,_New_Orleans_March_2026_-_4.jpg
  - tile 16 (pharmacy): Pharmacie in Paulista Avenue.jpg, Wilfredo Rodríguez (Wilfredor), CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Pharmacie_in_Paulista_Avenue.jpg
  - tile 17 (pharmacy): Antica Farmacia Sant'Anna Genova 3.png, Zenawiki, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Antica_Farmacia_Sant%27Anna_Genova_3.png
  - tile 18 (pharmacy): Farmacia de la Estrella (Barcelona - 2014) 02.JPG, Jordiferrer, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Farmacia_de_la_Estrella_(Barcelona_-_2014)_02.JPG
  - tile 19 (toys): Interior view of toy & confectionary aisle at B&M discount store, 134-142 High Street, Gillingham, Kent, England, showing promotional displays, board games, puzzles, dolls and toy vehicles with yellow price labels.jpg, see file page, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Interior_view_of_toy_%26_confectionary_aisle_at_B%26M_discount_store,_134-142_High_Street,_Gillingham,_Kent,_England,_showing_promotional_displays,_board_games,_puzzles,_dolls_and_toy_vehicles_with_yellow_price_labels.jpg
  - tile 20 (toys): Close-up view of novelty candy, Halloween-themed toys, and confectionery displays in toy aisle at B&M discount store, 134-142 High Street, Gillingham, Kent, England.jpg, see file page, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Close-up_view_of_novelty_candy,_Halloween-themed_toys,_and_confectionery_displays_in_toy_aisle_at_B%26M_discount_store,_134-142_High_Street,_Gillingham,_Kent,_England.jpg
  - tile 21 (furniture): Downham Market, 'Living in Paradise' furniture store (interior) 2 - geograph.org.uk - 7073473.jpg, Michael Garlick, CC BY-SA 2.0, https://commons.wikimedia.org/wiki/File:Downham_Market,_%27Living_in_Paradise%27_furniture_store_(interior)_2_-_geograph.org.uk_-_7073473.jpg
  - tile 22 (furniture): Downham Market, 'Living in Paradise' furniture store (interior) 1 - geograph.org.uk - 7073469.jpg, Michael Garlick, CC BY-SA 2.0, https://commons.wikimedia.org/wiki/File:Downham_Market,_%27Living_in_Paradise%27_furniture_store_(interior)_1_-_geograph.org.uk_-_7073469.jpg
  - tile 23 (furniture): Downham Market, 'Living in Paradise' furniture store (interior) 3 - geograph.org.uk - 7073613.jpg, Michael Garlick, CC BY-SA 2.0, https://commons.wikimedia.org/wiki/File:Downham_Market,_%27Living_in_Paradise%27_furniture_store_(interior)_3_-_geograph.org.uk_-_7073613.jpg
  - tile 24 (bar): Busy bar shelf (Unsplash).jpg, Eaters Collective eaterscollective, CC0, https://commons.wikimedia.org/wiki/File:Busy_bar_shelf_(Unsplash).jpg
  - tile 25 (bar): Modern bar interior featuring a wide selection of spirits.jpg, Shixart1985, CC BY 2.0, https://commons.wikimedia.org/wiki/File:Modern_bar_interior_featuring_a_wide_selection_of_spirits.jpg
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
- Ground detail (8 Dec 2026): "Forrest Sand 01" (pine needles on sand), "Coast Sand 01", "Grass Ground" (dry grass); the west strip's dry grass clumps from "Grass Medium 01" (dry colour map + alpha); Poly Haven (CC0, https://polyhaven.com)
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
  - Fight moves and the fight area's guard stance (public/assets/chars/lafan/fight_*.bvh): the same LaFAN1 dataset and
    licence: knee, lead hook to the body and teep (fightAndSports1_subject4), front kick (fight1_subject5), high kick
    (fight1_subject2) and the guard (fight1_subject3), found by tools/bvh-strikes.mjs, cut and retargeted onto the hero
    and the Rocketbox opponents
  - Fight moves in public/assets/chars/fight_pack.json (jab, crosses, uppercuts, 1-2, knee, side kick, jump kick):
    "Motifect Combat Motion Pack" by Motifect, https://motifect.itch.io/motifect-combat-motion-pack (free for personal
    and commercial use; AI-generated motions; the raw files may not be redistributed, so only our retargeted, fitted,
    cut clips are in the repo, baked by tools/fight-bake.mjs)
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
