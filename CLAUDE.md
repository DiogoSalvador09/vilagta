# Instructions for Claude (and humans) working on this repo

Two projects are being merged: **VILA** (this repo, Diogo) and **the friend's project**.
Live build: https://diogosalvador09.github.io/vilagta/ (auto-deploys on every push to `main`).
Read README.md and **DATA.md** first.

> **OPEN ISSUES FROM THE FRIEND'S SIDE (4 Dec 2026): read `docs/NOTES_FOR_DIOGO.md` before adding or changing any
> building in `src/world/landmarks/ref/`.** Rebuilt houses lose their aerial-photo roofs and leave unphotographed walls
> blank, and several are stacked on top of other buildings.

## The merge strategy (decided by Diogo)

**Each side brings its strength:**

| Take from the FRIEND's project | Take from VILA (this repo) |
|---|---|
| Rendering & graphics: shaders, materials, lighting, post-processing, sky, water, facade/window look, vehicles, character, animation, effects, polish | **The real-world layer**: the data pipeline and everything in `public/world/`, the LiDAR heights and terrain, the aerial-photo roof colours/kinds, the real positions of every building, street, tree, lamp, boat and landmark |

**VILA's real-world layer is non-negotiable.** It is the project's core advantage:
- every building has its **measured LiDAR height and roof pitch** (heights.json), not a guess;
- the **terrain is the real 2024 LiDAR survey** (dtm.bin), quays and slopes included;
- **roof colours and tile/flat kind come from the 30 cm 2023 aerial photo** (roofs.json);
- **~34k trees sit at their real crowns with real heights**; 243 marina boats where they really are;
- landmarks at surveyed positions (obelisk, lighthouse from the DGT survey point, ferry, quays, church).
Never replace these with hand-placed or random content. If the friend's renderer does something by
eye (e.g. random building heights, a generic terrain, procedural tree scatter), switch its input to
this data. Improve the *look* of everything; keep the *where* and *how big* from the data.

## How to do it (friend's Claude: follow this)

1. **Pushing to `main` is allowed** (Diogo's call). Every push redeploys the live game, so before pushing: `npx tsc --noEmit` and `npm run build` must pass and the game must load (`node tools/shot.mjs`). Pull/rebase first; never force-push.
2. **Write `MERGE_NOTES.md` first**: list every system in both projects (map data, terrain,
   buildings/facades, roofs, ground/calçada, roads, trees, water, sky/lighting, night lights,
   post-processing, vehicles, character, traffic, pedestrians, UI/HUD/map, radio, missions), say which
   side is better *visually* and which is better *in data/accuracy*, with side-by-side screenshots of
   the same place (headless: `node tools/shot.mjs`; places: praça (0,0), riverfront (200,0), marina
   (200,-200), lighthouse (-57,865)).
3. **Unify the stack.** If the friend's engine differs (Babylon, R3F, Unity WebGL, other physics),
   pick ONE with Diogo. Default: keep this stack (Vite + TS + three r187 + Rapier) and port the
   friend's shaders/materials/models in; if his engine is clearly better, port the *data loaders*
   (DATA.md formats) to his engine instead. Either way the data files stay as they are.
4. **Port system by system**, one PR each, in this order: lighting/post/sky → building materials →
   ground → trees → vehicles/character → effects. For each: feed it VILA's data, screenshot the same
   viewpoints before/after, keep `npx tsc --noEmit` and `npm run build` green, check fps.
5. Ask Diogo before deleting a system, changing controls, changing the map area, or the name.

## Rules for everyone

- **Never commit secrets**: `~/.dgt`, `~/.mapillary`, tokens, `.env`.
- `data/` is gitignored (raw downloads ~1.5 GB); baked results in `public/world/` ARE committed.
- Exception (Diogo's decision, 2 Dec 2026): the loading screen's "GTA Vila" logo and its three artworks
  (public/assets/loading/) are his own and stay. Don't remove or rename them.
- Assets (Diogo's decision, 4 Dec 2026): any licence is OK, including Sketchfab models that aren't CC0 / CC-BY.
  Before modelling a prop, vehicle, texture or sound from scratch, look in the libraries we already pull from:
  Poly Haven (models, textures, HDRIs; `tools/fetch-polyhaven.mjs`), Sketchfab (`tools/fetch-sketchfab.mjs`),
  Kenney, Microsoft Rocketbox (`tools/fetch-rocketbox.py`) and Freesound for sounds (`tools/fetch-freesound.mjs`);
  any other good library is fine too. Not Quaternius (Diogo: it looks bad); its animation clips already retargeted
  onto the Rocketbox people stay until something better replaces them. Credit every
  asset in README with author, link and licence, and tell Diogo when one is NonCommercial (it would block ever
  selling the game) or NoDerivatives (can't be modified).
  Told and decided (5 Dec 2026): the climbs use Mixamo clips and the vault / step-up use Ubisoft LaFAN1 mocap
  (CC BY-NC-ND 4.0: NonCommercial AND NoDerivatives, and the shipped clips are cut + retargeted copies). Diogo's call:
  the game is non-commercial, keep them. Replace them before the game is ever sold. Still no GTA names/art and no assets ripped from other
  games (including gtalisbon / Sete Colinas).
- Test headless only (`tools/shot.mjs`, `tools/playtest.mjs`); while someone plays, use
  `npx vite preview` (dev server hot-reloads on every save).
- UI text in **Portuguese from Portugal** (pt-PT).
- Asset URLs are written as `/world/...` and `/assets/...`; `src/core/base.ts` rewrites them for
  GitHub Pages. Keep that pattern (or use `import.meta.env.BASE_URL`).
- Coordinates: metres, x = east, z = south, origin Praça Marquês de Pombal.
