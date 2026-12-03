# OVERNIGHT LOG: GTA-feel physics and mechanics

Goal (Diogo, 3 Dec 2026): make VILA's physics and mechanics feel as close to GTA V/VI as possible (ragdolls, cars,
bikes, fighting, on foot, world reactions) with no loss of performance or load time. This file is the plan and
the progress record; it survives context compaction. Newest entries at the bottom of each section.

## Rules I work by
- Measure before/after every change: `node tools/phys-bench.mjs` on my own build (`vila-my-dist`, port 5391).
- QA with frame sequences I actually look at; tsc + build green; never push anything that breaks loading.
- Commit only my files; push through the temp-worktree loop. Don't touch the hero's face or buildings/landmarks.
- Keep his controls (W walk, Shift sprint, Shift+W wheelie, Shift+S stoppie). New controls go to "Needs approval".
- Never copy Rockstar files/code/art: learn the behaviour, build our own.

## Baseline (3 Dec, commit c671238, before any change)
`tools/phys-bench.mjs`, headless Chromium, RTX GPU, 1280x720, vsync off, 2 runs:

| scene | avg ms | p95 | max | hitches >33 ms |
|---|---|---|---|---|
| idle on foot | 7.7 | 10.7 | 12.7 | 0 |
| 3 ragdolls falling | 7.9 / 8.2 | 11.1 | 17.1 | 0 |
| ragdolls at rest | 7.9 / 8.2 | 11.0 | 18.3 | 0 |
| driving (W) | 8.9 / 9.8 | 11.7 / 13.6 | 175-185 | 3 (pre-existing: first seconds in the car) |
Load: 37.4 s headless from the local python server (the live site loads ~11 s; compare like with like).

## Plan (rotate areas, one item at a time)
1. RAGDOLL R1: active ragdoll (muscles that fight to stay up, catch-fall arms, writhe on the ground), hit
   location (head/body/leg/shoulder), get-up blend for non-lethal knockdowns.
2. CAR C1: weight transfer you can see (dive/squat/roll), suspension on kerbs; chase camera lag/pull-back/shake.
3. BIKE B1: rider thrown as ragdoll on crash, bike tumbles on its own, pick it up again.
4. COMBAT F1: lock-on, hit stop + camera nudge + sound, location-based reactions, NPCs fight back / flee / cower.
5. ON FOOT O1: momentum (starts/stops/turns), lean into turns, bump reactions, player ragdoll + get-up.
6. WORLD W1: knockable props (bins, chairs, bollards), NPCs dodge speeding cars.
7. ANIMATIONS A1 (Diogo, added 3 Dec): moves that don't exist yet: crouch (idle + walk), get in / out of the
   car (door, sit, close), get on / off the bike, get-up from the ground (front/back), stumble, cower,
   hands up, vault/climb. UAL already has Crouch_Idle_Loop + Crouch_Fwd_Loop (CC0); car/bike entry has no clip:
   build them as IK-driven moves (hand to the door handle, step in, sit) or find CC0/CC-BY clips.
Then a second pass on each (crash deformation, ped vs car wrap, vault/climb, takedown, etc.).

## Sources
- Euphoria behaviour set as exposed to GTA V scripts (BodyBalance, CatchFall, BodyWrithe, BodyRelax,
  ConfigureBalance): https://docs.ragecoop.com/SHVDN/GTA.NaturalMotion.html
- NaturalMotion Euphoria overview (Dynamic Motion Synthesis, stagger, arms protect head, catch):
  https://en.wikipedia.org/wiki/Euphoria_(software)
- Protective arm response when falling ("breaking the fall" with the outstretched hand; arm absorbs energy;
  older adults ~45% less): https://pmc.ncbi.nlm.nih.gov/articles/PMC2822282 ;
  experimental backward/sideways falls, upper-limb responses: https://pmc.ncbi.nlm.nih.gov/articles/PMC7054927

## Progress

### R1 Active ragdolls + get-up (3 Dec) — DONE
What changed (`src/sim/ragdoll.ts`, `src/sim/peds.ts`, 2 lines in `main.ts`, 1 clip in `crowd.ts`):
- **Muscles**: every joint is a strength-limited PD controller run on each 60 Hz physics step (peak torques from
  adult strength data: knee ~110, hip ~150, trunk ~170, shoulder 45, elbow 28, neck 22 N m). Tone sets stiffness.
- **Behaviours** (Euphoria-style phases): *stagger* (holds the pose; balance assist fades over 0.3-0.4 s, capped
  at 90 N m, so they fight then tip) → *air* (thrown by a fast car: arms windmill, legs cycle) → *fall* (arms
  reach toward where the head is going and down, braced at 60%; chin tucked on a backward fall) → *ground*
  (fatal: limp in ~1 s so the bodies sleep; otherwise knees drawn up, hands to the belly, a slow rocking writhe).
- **Where it hit**: the nearest body part takes the blow (punch 4 N s, 9 mm ~3 N s, from real impulse figures,
  instead of the old whole-body shove); a leg shot buckles that knee (no strength in it, trunk barely pushed) and
  is NOT a kill; a shoulder/arm hit spins the trunk; a slow car (< 6 m/s) shoves with no lift, a fast one sweeps
  the legs; car hits are fatal above ~40 km/h (pedestrian fatality risk climbs steeply past 40-50 km/h).
- **Get-up** (non-fatal: punch finisher, third punch, slow car, leg shot): after ≥2.2 s on the ground and 0.6 s
  still, the root is re-placed at the pelvis facing the feet (on the back) or the head (face down) without moving
  a bone, the lying pose blends into a crouch (feet planted on the ground), the crouch into standing, then they
  run off away from the player and rejoin the pavements once out of sight.
- Bugs found and fixed on the way: `slerpQuaternions(a, self, w)` aliases (the pose held then popped at the end);
  the retargeted crouch carries the hips ~0.4 m low on Rocketbox legs (fixed by planting the feet); a 14 N s punch
  impulse made a backflip; balance assist + buckled leg made a headstand.

QA (`node tools/rag-qa.mjs`, contact sheets in data/ragqa/, side camera following the pelvis): punch finisher
(staggers back, falls on his back, writhes, sits up via crouch, stands, runs), slow car 20 km/h (shoved, hands out
to catch the fall, gets up), fast car 50 km/h (thrown, arms windmill, lands, limp), leg shot (knee goes, totters,
falls, gets up), chest shot (crumples, limp).

Measured (interleaved A/B, same minutes, base = c671238 vs R1):
| | base idle | R1 idle | base 3 rags falling | R1 3 rags falling | base load | R1 load |
|---|---|---|---|---|---|---|
| run 1 | 8.89 ms | 8.57 ms | 8.98 | 8.75 | 40.4 s | 38.8 s |
| run 2 | 9.56 ms | 9.26 ms | 8.75 | 9.80 | 39.6 s | 38.9 s |
No measurable cost (differences within run-to-run noise; the PC was busier than at the first baseline).
Still to improve later (R2): the on-ground writhe is subtle; a limp after a leg wound; hands clutching the exact
wound; people hit by a car at speed onto the bonnet (needs the car's shape, with C-items).

### C1 Car weight transfer + chase camera (3 Dec) — DONE
- **Body on springs** (`vehicle.ts`): roll/pitch are a damped spring (1.4 Hz, ζ 0.42; real passenger-car body
  modes are ~1-1.5 Hz) driven by the chassis acceleration measured on the fixed 60 Hz step (it was a first-order
  lag on render-frame velocity differences: no overshoot, jittery). Gradients: roll 0.011 rad per m/s² (~6°/g,
  family hatch range 5-7°/g), dive 0.0085 (~4.8°/g), squat 0.0055 (power squats less than braking dives).
- **Chase cam** (`camera.ts`): swings 45% toward the direction of travel in a slide (you see the car side-on and
  can catch it); impact shake from the crash speed change (trauma² noise on position + roll, decays 1.5/s) wired to
  `car.onCrash`; faint buzz above 110 km/h; height follows a smoothed average (kerbs/bumps don't jolt the view);
  snaps in front of a wall instead of easing through it. Existing lag, pull-back and FOV-with-speed kept.
- QA `node tools/car-qa.mjs` (timeline + chase-cam sheet data/carqa.png): squat −2.2°, brake dive peak 5.3° holding
  4.3°, release rebound −0.6° then settles 0.3° (the nose rocks back), hard turn 8° peak ~6.5° held, handbrake flick
  +6.7° → −8.7°. Frames: car shrinks in frame as speed builds, slide shows the car side-on.
- Perf, interleaved A/B on a heavily loaded PC: idle base 14.0/12.8 vs C1 13.5/13.5 ms; drive base 14.6/14.9 vs
  C1 14.5/13.9 ms; load equal. No cost.
- Next for cars (C2): per-class handling (mass/power/grip for the traffic fleet), crash deformation where hit +
  panels coming loose, ejection through the windscreen, pedestrian onto the bonnet.

### B1 Bike crash: rider thrown as ragdoll, bike slides on, pick it up (3 Dec) — DONE
- **Player ragdoll** (`player.ts` `knockDown()`): the hero becomes the same active ragdoll as NPCs, from the pose
  he's in (riding, walking). The camera follows the pelvis; weapons, punches and F are blocked while down; he gets
  up ~1.1 s after coming to rest (`src/sim/getup.ts`, now shared with NPCs: lying -> crouch -> standing, feet
  planted) and control returns.
- **Crash** (`main.ts` leaveBike): thrown along the bike's path (90% of its velocity, +1.3 m/s up) and off to the
  right, away from the side the bike goes down on.
- **The bike** (`bike.js`): slides on its side with Coulomb friction, drag factor 0.5 (accident-reconstruction tests
  of motorcycles sliding on asphalt: 0.3-0.7, ~0.45 typical; the old exp(-2.5 t) decay meant ~4 g and a 4 m slide).
  It stays down until someone presses F at it, then it is lifted upright over ~1 s (was: stood itself up after 2 s).
  While down, its upright collision capsule and tyre spheres touch nothing (the capsule was an invisible post
  the rider got up standing on, arms out balancing); its movement ignores ragdolls (its own rider's body stopped it dead).
- QA `node tools/bike-crash-qa.mjs <url> 1400` (sheet data/bikecrash.png): 56 km/h crash -> rider flails, tumbles,
  slides face down, gets up via crouch; bike slides 22 m over ~3.2 s; F lifts it. Measured: 56->47->37->27->18->8->0 km/h.
- Perf (A/B, busy PC): idle base 11.2 vs B1 9.4 ms; drive 12.0 vs 11.0; load 41.2 vs 41.4 s (hero crouch clip
  retarget, within noise).
- Later (B2): the bike tumbling end over end at high speed, a highside, rider sliding friction tuning, a proper
  pick-up animation (A1).

## Needs approval (new controls etc.)
