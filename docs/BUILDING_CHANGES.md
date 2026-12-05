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
