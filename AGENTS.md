# Instructions for AI agents working on this repo

Read [CLAUDE.md](CLAUDE.md) first: it holds all the rules for this repo, for every agent and human.

## Mandatory: building changes

Any change to a building, facade, roof, shopfront, balcony, sign or building colour must follow
"Buildings: one-to-one with real life" in CLAUDE.md:

1. **Build it exactly like the real building**, from photos of that building. No photo? Don't invent it: tell Diogo.
2. **Every push that changes a building includes an image of the change**: a game screenshot in
   `docs/building-changes/` plus an entry at the top of [docs/BUILDING_CHANGES.md](docs/BUILDING_CHANGES.md),
   in the same commit. Game renders only, never the reference photos. No image, no push.
