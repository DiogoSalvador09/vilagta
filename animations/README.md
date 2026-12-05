# VILA animation stash

Raw animation files for VILA, to try out and retarget. Nothing in here is in the game yet.

| Folder | What | Rig | Licence |
|---|---|---|---|
| `*.fbx`, `Scary Zombie Pack.zip` (root) | Mixamo: climb, hang, shimmy, ladder, rope, wall run, stairs, enter/exit car, zombies | Mixamo (`mixamorig:*`), retarget with `src/vrsa/retarget.js` | Adobe Mixamo terms: use inside the game is fine, don't redistribute the raw files publicly |
| `rocketbox-mocap/` | Microsoft Rocketbox, all 471 human mocap clips: walk/run styles, turns, starts/stops, idles, sit down/stand up, sitting idles, drink, phone, newspaper, umbrella, gestures, crouch. `static` = in place, `xy` / `xyz` = root motion kept | **Same Bip01 rig as our people**, no retarget needed | MIT (Microsoft) |
| `cmu-mocap-bvh/` | 253 Carnegie Mellon takes: jumps, run jump over, walk and step over, stepstool climb/step/jump, 3 steps, stairs, jump off ledge, leaps, hops. Long raw takes at 120 fps, trim the good part | CMU BVH skeleton (`Hips`, `LeftUpLeg`...) | Free for any use (CMU Graphics Lab, BVH port by Bruce Hahne) |
| `ubisoft-lafan1/` | Ubisoft LaFAN1: obstacles1-6 (vaults over obstacles), jumps, walk, run, sprint, fall and get up, push, fight, ground | LaFAN1 BVH skeleton | CC BY-NC-ND 4.0 (NonCommercial, NoDerivatives). Diogo's call (5 Dec 2026): the vault and step-up in the game are cut from obstacles2_subject2 / obstacles5_subject2 (public/assets/chars/lafan/, see CLAUDE.md); fine while the game isn't sold |

Gaps: no smoking, and no clean waist-high vault / step-up we can ship. Those come from Mixamo (search `vault`, `jump over`, `obstacle`, `step up`, `parkour`, `smoking`).

Lives outside public/, so none of this ships in the build. Credit Rocketbox and CMU in the game README for any clip that ships.
