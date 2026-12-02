# Instructions for Claude (and humans) working on this repo

Two people build this game in parallel: **Diogo** (this codebase, "VILA") and **his friend**, who has
his own separate project on the same idea. The plan is to **merge the two projects**. Read README.md
first.

## If you are the friend's Claude: how to merge

1. **Don't overwrite this repo's `main`.** Push your project to a branch first:
   `git checkout -b friend/import`, put your project in a subfolder (e.g. `friend/`) or on that
   branch, and open a pull request. Diogo reviews before anything lands on `main`.
2. **Compare before merging.** Write `MERGE_NOTES.md`: for each system (map/data, buildings,
   ground, trees, lighting, sky, vehicles, character, traffic, UI, radio, missions) say which project
   does it better and why, with screenshots (`tools/shot.mjs`). Keep the better one; don't keep two.
3. **Keep the real-world data pipeline.** `public/world/*` (OSM + DGT aerial 2023 + LiDAR 2024 +
   Mapillary) is the base for fidelity. If your project uses another map source, port your features
   onto this world data rather than the reverse, unless yours is clearly more accurate.
4. **Stack:** this repo is Vite + TS + three r187 + Rapier + postprocessing. If yours differs (e.g.
   Babylon, React Three Fiber, another physics engine), port your features into this stack, one
   system at a time, each in its own commit/PR, and keep `npx tsc --noEmit` and `npm run build` green.
5. **Ask Diogo** before deleting a system, changing the controls, or changing the map area.

## Rules for everyone

- **Never commit secrets**: `~/.dgt`, `~/.mapillary`, tokens, `.env`. They stay outside the repo.
- `data/` is gitignored (raw downloads, screenshots). Baked results go in `public/world/` and ARE committed.
- Only CC0/CC-BY/open-licence assets, with credit added to README. No GTA names/art and no assets
  from other games (incl. gtalisbon / Sete Colinas).
- Test headless (`tools/shot.mjs`, `tools/playtest.mjs`): never open browser windows on the user's
  screen. While someone plays, they should use `npx vite preview` (no hot reload).
- UI text in **Portuguese from Portugal** (pt-PT), not Brazilian.
- Check `npx tsc --noEmit` before committing. Small, focused commits with clear messages.
- Coordinates: metres, x = east, z = south, origin Praça Marquês de Pombal.

## Where things are

See README.md → "Tech". Systems are separate modules with small interfaces; `src/main.ts` wires them.
Shared night lighting goes through `src/world/lighting.ts` (`LAMP_GLSL`, `bindNight`, `lampLight()`).

## Open work (good first tasks)

See README.md → "Known issues / next". Biggest wins: re-enable post-processing safely, fix the night
lamp map, apply `public/world/facades.json` colours in `buildings.ts`, a realistic character, then
missions / wanted level / GNR police.
