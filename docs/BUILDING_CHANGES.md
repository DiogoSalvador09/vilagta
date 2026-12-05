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

### 2026-12-05 · Rua Manuel Caldeira, the yellow house 1300728545
- **Changed:** Rebuilt from its photo: yellow render between white corner pilasters over a blue dado, white cornice and
  panelled parapet, a grilled white door between two shuttered windows.
- **Files:** `src/world/landmarks/ref/b_caldeira_yellow_545.ts`
- **Built from:** Ricardo's Street View survey shots (local, not committed)
- **Commit:** Rua Manuel Caldeira: the yellow house 1300728545 …

![Rua Manuel Caldeira 1300728545](building-changes/2026-12-05-manuel-caldeira-545.jpg)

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
