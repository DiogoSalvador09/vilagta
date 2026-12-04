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
8. Diogo's systemic-detail list (3 Dec), full write-up with data in `docs/GTA_SYSTEMS.md`. Folded in as:
   C2 tyre pop + mechanical degradation + per-panel deformation; W2 surface friction (rain/dirt/grass, burnouts);
   O2 foot IK on stairs/slopes/kerbs; F2 weapon weight, posture, holster, inertia; F3 context cover (key needs
   approval); O3 mantle/vault; W1 breakable props + every NPC (sitters, chatters) hittable; F1 personality reactions
   (flee/film/call/fight). Later goals: swimming + buoyancy (before boats), locked cars + hotwire, emergency
   services, traffic awareness (needs traffic AI back on).
   Order from here: F1 → O1/O2 → W1 → C2 → W2 → F2 → O3 → F3.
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

### F1 Fighting: lock-on, hits that connect, where they land, people who fight back (3 Dec) — DONE
- **Lock-on + step-in** (`player.ts`): a target within 3.2 m and ±70° is locked at the blow's start; during the
  wind-up the player steps in (up to 5.5 m/s) to land at ~0.95 m instead of whiffing at air.
- **Connect** (`main.ts`): hit-stop (world at 8% speed for 70 ms jab / 100 ms cross / 150 ms finisher), camera
  nudged along the punch, a thud (`body_hit`, pitched lower and louder for the knockdown, + `impact_1`); whiffs are
  silent. A dedicated punch sound needs a FREESOUND_API_KEY (not set on this PC): see Needs approval.
- **Where it lands** (`peds.ts`): the jab aims at the head (snaps back and away ~0.4 s), the cross at the body
  (doubles over, held ~0.7 s), both layered on the person's animation, plus a stagger back (~0.3 m) that drifts back
  onto their walking line.
- **Personality** (rolled per person, stable): ~55% run off, ~25% cower (crouch facing you ~5 s, then turn and run),
  ~20% fight back (walk in, guard, a jab every ~1.2 s from ~1 m; each one shoves you, snaps your head and nudges the
  view; three inside 5 s and you go down as a ragdoll and get up). Fighters stand over you while you're down and
  break off after ~12 s or if you're 25 m away. Bystanders within 15 m either stop and watch (3-7 s) or run.
- Clips: the NPCs' crouch + jab and the hero's crouch are retargeted AFTER boot, one clip per 150 ms slice (doing
  them at load cost +0.4 s; in one go they made 36-43 ms frames). Measured: warm load base 14.9/14.2 s vs F1
  14.5/14.9/14.3 s; first 9 s of play max frame base 29 ms vs F1 32 ms, none over 33.
- Frame time (A/B, busy PC): idle base 10.9 vs F1 9.8 ms; drive 11.4 vs 11.3 ms.
- QA `node tools/fight-qa.mjs <flee|cower|fight> <blows>` (side cam sheet data/fight-<temper>.png). Note: headless
  synthetic mouse clicks don't reach the game's input, so the QA calls `player.punch()` (the click path is unchanged).
- Later (F1b): a guard stance clip for fighters, dodge + counter, takedown from behind, punching on the run, shoving
  through crowds, police reacting to fights, filming with phones (needs a phone prop + pose).

### O2 Foot IK on kerbs, steps and slopes (3 Dec) — DONE
- `player.ts` `footIK()`: after the pose is final, a ray under each foot finds the ground there; the body drops by
  what the lower foot needs (≤ 35 cm), the other leg bends up with two-bone IK (knee kept in its own plane), the
  animation's own lift is kept (swinging feet still swing), and a planted foot tilts to the surface (≤ 25°). Off in
  the air, while knocked down and during punches; thigh/calf/foot are reset to the clip each step (no drift).
- QA `node tools/foot-qa.mjs <url> <tag>` on a 13.3 cm kerb (data/foot-base.png vs data/foot-mine.png): standing along
  the kerb, base sank the lower foot 13.1 cm into the kerb; now both feet sit on their surface (0.0 / 0.0 cm).
  Walking across it (50 planted-foot samples): worst error 8.2 → 3.5 cm, frames with a foot sunk >3 cm 2 → 0.
- Perf: two rays + a little IK on the player only; A/B idle 9.7 vs 9.9 ms (noise).

### W1 Knockable street furniture + every NPC hittable (3 Dec) — DONE
- Built by helper agent 2 (commit 9998bb3, `src/world/breakables.ts` + registration in `streetlife.ts`), reviewed
  and extended by me. Café chairs (break at 1.5 m/s, 4 kg), menu boards (2 m/s, 8 kg), café tables (2.5, 12 kg),
  bins (2.5, 15 kg), benches (4, 40 kg): a car/bike touching one faster than that knocks it loose (static collider
  removed, a dynamic body takes its place with the vehicle's velocity, lift and spin) and the vehicle loses speed
  by the prop's mass. ≤ 40 simulating, then the oldest freeze where they lie. 4 m grid: no work when nothing is near.
  No bollards exist in the town data; lamp posts not yet (snap at the base: later).
- Mine: the chatting pairs and café customers (`peds.ts` "extras") can now be run over (car or bike), punched,
  and shot (head/torso fatal, legs not) like walkers: active ragdoll, put back only when out of sight. A café
  chair knocked loose takes its customer with it (`breakables.onBreak` -> `peds.chairGone`).
- QA `node tools/props-qa.mjs` (side camera on a terrace, data/props.png): 35 km/h into a café terrace: 3 pieces
  loose (ended 0.8-1.7 m away, against the building wall), the seated customer and a bystander knocked down.
- Seen and queued: the chatting woman beside the crash doesn't react at all (extras have no danger reaction yet).

### W2 Surface + rain grip (3 Dec) — DONE
- Built by helper agent 1 (commit f6b4e30, `src/sim/surface.ts`): grip multiplier per surface (asphalt 1.0,
  paving 0.95, dirt 0.6, grass 0.5; from μ dry 0.8 / wet 0.5 / loose 0.47 / grass 0.4) × wetness (paved ×0.62 when
  soaked, dirt/grass ×0.85), read from the rain system's ground wetness. Applied per wheel to the car's friction
  and to the bikes' lean grip, braking and launch traction.
- Mine: the dirt bike's knobbly tyres keep ≥ 0.8 on dirt and grass; the car's brake force per wheel is held at
  what its tyre can pass (brake × grip, ABS-like), because the vehicle model's grip cap alone left wet braking
  unchanged (17.5 m both).
- QA `node tools/grip-qa.mjs`: 60 km/h to a stop: dry 17.3 m, soaked 22.9 m = 1.32x (real ABS figures 14 -> 19 m,
  1.36x).
- Perf (A/B, two runs): drive base 10.2/10.5 vs W1+W2 10.7/10.4 ms; idle 9.0 vs 9.2 (noise).

### O3 Vault / mantle (3 Dec) — DONE (v1)
- `player.ts` `probeTraversal()` + `tickTrav()`: Space with something in front (reach 1.3 m standing, up to 2.1 m
  running): a waist ray finds the face, a ray down its top, then headroom and depth. 0.45-1.2 m and thin → vault
  (arc clearing the top by ~18 cm, lands ~0.9 m past the far face on whatever ground is there, keeps ~85% of the
  run speed); up to 2 m with a top to stand on → mantle (rise to the edge, step onto it); else the normal hop. The
  body follows the path kinematically (no capsule snagging), legs tucked by the jump pose, hands IK'd onto the top
  edge (one for a vault, both for a climb). No new control.
- Bug found on the way (also in my B1 bike code): Rapier's default collision groups have every membership bit
  set, so `(groups >>> 16) & 0x8` ("is a ragdoll") matched every bench, wall and car. Now `=== 0x0008` (exact
  ragdoll membership) in the vault probe and in the downed bike's move filter / wall slide (a crashed bike could
  have slid through walls).
- QA `node tools/vault-qa.mjs` (side camera, data/vault-bench.png, data/vault-car.png): bench (0.84 m) → vault, lands
  on the far side at ground level; beside the car → climbs onto the roof (+1.4 m).
- Looks to improve (A1): the vault is a tucked hop-over (GTA swings the legs sideways with a hand on top); the climb
  reads as floating up with tucked knees: both need proper keyframed poses (hands-on-edge pull-up, knee onto top).

### C2 Flat tyres + engine damage (3 Dec) — DONE
- Helper agent (f799c96) + my fixes (455ab1c). `car.shootAt()`: a pistol shot within 0.38 m of a wheel (or whose ray
  passed that close in its last 3 m) bursts the tyre: deflates over 0.4 s to 70% radius (physics + visual), keeps
  35% grip, extra rolling drag, a steady pull to that side. Engine health 1000: hard hits −dv²·4, shots into the
  front −25; < 400 weaker, < 300 thin bonnet smoke, < 100 thicker + stalls, 0 dead. teleport()/respawn repair.
- QA `node tools/tyre-qa.mjs`: 3 s of W with no steering: intact 25.3 m, 0.01 m off line; front-left flat 19.1 m,
  1.44 m off line to the left, 6.9° heading change, 48 vs 62 km/h.
- Bugs found and fixed: (1) a teleport of a moving car read as a 60→0 km/h crash (dents, shattered glass, and now
  a dead engine) — already denting cars on every respawn before this goal; teleport now resets the velocity
  history. (2) Engine smoke at 22 puffs/s of growing sprites whited out the screen; now 4-8/s, small.
- To improve: the "thick" smoke can't be darker (shares the tyre-smoke material).

### C3 Panels that bend and come off (3 Dec) — v2 merged (ec45ab1)
- Helper agent (0c5ebf8): the generated body is split by region into bonnet, boot, bumpers and 4 doors on hinge
  pivots (+8 draw calls on the player car only). Hits add damage near the impact: > 0.35 bent (bonnet up 8-15°, door
  ajar 10-20°, bumper hanging 10-20°), > 0.8 on a hit with dv > 12 the part comes off as a physics body (bumper 6 kg,
  bonnet 15, door 22). Merge conflict resolved by me: one repair() (engine, tyres, bodywork).
- QA (`node tools/panels-qa.mjs`, data/panels.png): with a door and the front bumper off, the car became a skeleton
  (cut-out regions far too large, no inner shell, the interior showing; the bent bonnet floats above the body).
  Reverted; sent back with the screenshot. v2 (agent, verified with screenshots this time): panel regions tight to the
  real panels (doors between the pillars, sill to window line; bonnet only the top inside the wings), plus one dark
  inner lining per car shown through any opening (door aperture with the seats inside, engine bay, crash-bar area).
  +9 draw calls on the player car only. data: vila-agentC3-shots/after1.png.

### F2 Pistol weight, carry, draw/holster (3 Dec) — merged, QA pending
- Helper agent (350ccf0): low-ready carry when not aiming (gun by the thigh, muzzle down, chest +3°, free arm swing
  −40%), sprint carry close to the chest, 0.3 s draw/holster via the hip, aim sway spring (~0.12 s lag, slight
  overshoot; shots still go to the aim point).

### NPC danger reactions (3 Dec) — merged, QA pending
- Helper agent (73ce885): walkers in the path of a vehicle > 25 km/h (time to contact < 1.2 s, within 1.5 m of its
  path) jump ~1.8 m aside (25% react 0.3 s late and can still be hit), then run; bystanders < 12 m stop and look.
  Chatting pairs look or run at fights/crashes/shots (always run at gunfire); café customers turn toward trouble
  and get up and run at gunfire within 25 m; `peds.crash()` from car.onCrash raises an alarm by crash strength.

### F3 Context cover, Q on foot (3 Dec) — DONE (v1)
- Diogo picked Q (GTA's PC key; Q stays the radio in vehicles). `player.toggleCover()`: rays (camera direction first,
  then the body's) find a wall within 2.5 m; a ray down behind its face gives the height: < 1.3 m = low cover
  (crouched behind it), else stand flush. Slides in over 0.3 s; A/D move along it (camera-relative), facing along
  the wall with the shoulder to it, crouch-walking behind low cover, stopping at its end; a step away (S / away from
  the wall) or Q again leaves; aiming pops up (the normal aim takes over while held). Crouch-walk clip (UAL
  Crouch_Fwd_Loop) retargeted onto the hero 5.5 s after boot (no load cost).
- QA `node tools/cover-qa.mjs`: bench → LOW, moves along and stops at its end, S leaves; building wall → HIGH, slides
  along. To improve: peeking round corners / blind fire; the stand-flush pose is plain Idle (no back-to-wall clip).

### Tester agent findings (3 Dec) and what came of them
- Walkers' feet floating ~19 cm over the road: REAL. Walkers stood on the LiDAR terrain + 13 cm. Now a ray onto
  the town's surface for people on screen (72b8273). `node tools/feet-qa.mjs`: ankle height over the surface,
  15 walkers: base 5.4-19.7 cm (2 over 15 cm, median 6.3 = soles sunk), now 9.2-12.3 cm (median 10.1, the same as
  the player's ankle on flat ground).
- Ragdoll "stretched 5.9 m and sunk": NOT real: the tester's span included the root bone left at the hit spot.
  Measured the physics capsules (hits at 5, 9, 14 m/s): never below the surface (worst −0.00 m), body span 1.1-1.6 m.
- Player floating 28 cm after a bike fall: not reproduced: measured at 4 s, mid get-up; once standing the foot is
  10.3 cm up (normal ankle height).
- A 404 on every load: pre-existing, not investigated yet.

### City realism (Diogo, 3 Dec): audit + builders
- Auditor agent → `docs/CITY_REALISM_AUDIT.md` (zone types of VRSA buildings, ranked problems with screenshots, 8
  work packages). Builders running: WP1+2+4+7 (zone-typed facades, variation, blank walls, industrial), WP5 (roads,
  ground), WP6 (street furniture, parked cars).
- WP1+2+4+7 merged (00203a2): facade type from data where no photo spec exists (~85% of buildings): outside the
  grid, eaves ≥ 8.5 m → 1950s-80s apartment block (solid parapet balconies on ~72%, glazed marquises, roller-shutter
  boxes, stone/tile/darker ground floor, cream/off-white/pale-yellow walls), marina/riverfront tall → modern block,
  low → cottage; party walls get whitewash + barra + coping; small industrial → corrugated sheds, big halls → cannery
  look. The agent found and fixed a branchy shader check that crashed the GPU context on D3D11.
- WP5 merged (f899092): real zebra crossings at the 201 OSM crossings (were random at ~80% of junctions), give-way
  teeth at the 49 OSM give-way/stop nodes, the dark 'crack squiggles' replaced by thin sealed seams, tyre-wear
  paths, ochre packed-earth lots with gravel and dry weeds. No new meshes.
- WP6 merged (d182762 + 5963b89): 3,455 parked cars (2,417 kerbside, 1,038 in 43 OSM car parks; clear of
  junctions, crossings, driveways, trees, bus stops), first with cartoon Kenney models — sent back — now instanced
  copies of the game's own procedural car (7 instanced meshes, 100 m chunk frustum culling, full detail ≤ 30 m, drawn
  to 110 m; trimmed by me from 45/190 m after measuring); 768 bollards (old grid), 144 benches, 139 planters, 65
  bins on avenues, 53 more ecopontos, 60 scooters, all knockable (breakables).
- Perf for the whole city batch (`node tools/spots-bench.mjs`, 5 street views, vsync off, several rounds): grid,
  praça, north, river level with the base within noise; the heaviest view (west, 1,450 draw calls) reads ~+0.5-1 ms
  on average but swings 16-20 ms run to run (median with/without WP1: 17.37 vs 17.05 ms). Queued: make the new
  facade shader cheaper and re-measure that view.
- WP3 merged (186ec8c): 36 photo specs added (incl. the 23 outer ones) and 7 updated in facade-specs.json (333 →
  369), via tools/merge-findings.mjs; 75 geometry items (statue swap, praça lamps, water tower, port warehouses,
  arcade, EV bays...) listed for a later geometry pass.

### O4 Brushing through crowds (3 Dec) — DONE
- `peds.ts` `bump()`: walking into someone shoulders them aside (a step back 15 cm walking / 25 cm running, a body
  flinch, they stop and look at you 1-2 s), a sprint (> 5.2 m/s) knocks them over half the time (they get up); you
  get a small shove back (speed 1.4 → 1.0 m/s). Bodies no longer pass through each other: any overlap pushes both
  apart sideways to your run (the walker gives way more), so you slide past their shoulder instead of through them.
- QA `node tools/bump-qa.mjs` (walk / sprint, side camera).

### R2 Pedestrians onto the bonnet + cars hit everyone (3 Dec) — DONE
- `ragdoll.ts`: a car hit between ~15 and 57 km/h now sweeps the legs (full speed, scooped up 7-12%) while the
  pelvis/arms/chest/head take 70/45/35/25% of it: the body folds over the front and the car carries it onto the
  bonnet (the wrap trajectory of real pedestrian impacts); faster hits still throw the body.
- Bug fixed (`peds.ts`): anyone watching, fighting, cowering, running off or getting up skipped the vehicle-hit check:
  cars drove through bystanders. The check now runs first for every standing person.
- QA `node tools/carhit-qa.mjs 35` (a person held in the road, the car driven into them, side camera): legs taken,
  folds onto the bonnet, carried, slides off.

### C4 Through the windscreen (3 Dec) — DONE
- `main.ts` eject(): a car crash with a speed change > 17 m/s (~60 km/h stopped dead) throws the driver out of the
  front (1.7 m ahead, 1 m up) as a ragdoll with 70% of the impact speed + 2.4 m/s up, glass bursting with him; he
  gets up and is on foot. Engine damage per crash halved (dv² x 2: one 60 km/h hit leaves it smoking, two kill it).
- QA `node tools/eject-qa.mjs` (the real wall run was blocked by parked cars/bollards on the way, so the crash event
  is fired at 60 km/h): thrown, arcs ~3 m high, lands, tumbles, gets up, walks.

### Batch pushed d494bf1 (3 Dec)
- Crowd bumping (O4), pedestrians onto the bonnet + cars hit everyone (R2), through the windscreen (C4), praça
  candelabra / statue swap / south promenade boulders + white marina railing / Rotunda Norte water tower (agent;
  the tower first came out on tall stilts, sent back with photo 401: now a squat 7 m tank on 3.3 m piers), car and
  bike get-in / get-out animations (agent: walk to the door, open, sit, legs in, close ~1.4 s, W/S skips; bike mount
  0.9 s), start area cleared (parked cars used the spawn target, not the real start: the dirt bike stood on a car).
- Facade shader optimisation (agent): no measurable gain (west 19.92 vs 20.00 ms); the heavy view is bound by its
  ~1,450 draw calls, the same as before WP1. Not merged (more memory, no gain).
- Perf (`tools/spots-bench.mjs`, settled round): grid 7.79/7.88, praça 8.70/8.80, north 4.94/5.06, west
  18.34/18.32, river 8.03/7.86 ms (base / now).

### Batch: crouch/dodge/takedown, city round 2, bike B2, and a big CPU win (3 Dec)
- Crouch on Left Ctrl + crouch-walk 1.3 m/s, camera 0.35 m lower (agent; it also fixed the retargeted crouch-walk
  clip's feet sitting 0.46 m underground, which cover used too). Dodge on Space in a fight (0.35 s, 0.8 m, jab
  slips), counter (Power blow, always knocks down, 0.18 s hit-stop), takedown from behind (unaware, ±60°, ≤ 1.6 m).
  Ctrl+W would close the tab: a "Leave site?" guard once playing (can't be blocked outright without fullscreen).
- Knockdowns fell into backflips: the player's movement controller shoved the fresh ragdoll during the step-in, and
  the shins got a forward kick. Now the player's movement ignores ragdoll bodies (native interaction groups, not a JS
  predicate), knees give only a little, punch head impulse 2 N s. Measured legs-over-head height: ≤ 0.25 m in 4/5
  knockdowns (one 0.36), no somersaults in the sheets.
- City round 2 (agent): Bombeiros ground-floor arcade (round arches, shops set back 2.6 m), port: 5 gabled sheds on
  OSM 665223630 (the 2023 ortho shows 5, not 6), praça limestone flagstone apron (3.8 m band, slot drains). The
  'blank wall' from the audit was the audit camera standing inside a footprint.
- Bike B2 (agent): tumble above 50 km/h, highside, lowside, sourced; thresholds made GTA-forgiving by me on dry
  tarmac (lowside only on wet/loose ground or past the lean cap; highside from > 60 km/h at > 32° held 0.5 s).
- **CPU win**: a profile showed `updateMatrixWorld` at ~2 ms/frame, ~1.2 ms of it the ~10k bones of the ~100 people
  NOT on screen (three r187 walks every child; matrixWorldAutoUpdate only skips the object's own multiply). Hidden
  people now get a no-op updateMatrixWorld (restored when drawn / ragdolling / getting up); the scene root and the
  people's container are static. scene.updateMatrixWorld 1.30 → 0.17 ms.
- Perf vs the ORIGINAL baseline (c671238), `tools/spots-bench.mjs`, 2 rounds: grid 7.3 → 5.35 ms, praça 8.25 → 6.47,
  north 4.8 → 3.06, west 16.8 → 14.9, river 7.5 → 5.5; phys-bench idle 7.3, ragdolls 7.6, drive 8.4 ms; warm load
  13.7/13.8 vs 13.9/14.0 s. The goal's "never slower than today" is met with room to spare.

### Merge with macaconhanha's 15 commits (3 Dec, 8b6fff3)
- He built his own crouch on Ctrl in parallel (shooter-style combat crouch, leg IK, works aiming; then 'hold Ctrl
  instead of a toggle'). Kept HIS crouch (co-owner, already live); from my F4 helper kept only the dodge / counter /
  takedown, the crouch-walk clip root fix (cover uses it) and the reset calls. Note for Diogo: crouch is now HOLD
  Ctrl (his change), not the toggle approved earlier.
- He also turned kerbside parked cars off "until the streets have real parking lanes and bays" (car parks stay) and
  fixed post-processing (it had silently fallen back to direct rendering on every load), which makes frames heavier
  on purpose. Fair baseline is therefore his main: my batch on top of it is ~2-2.5 ms FASTER at every street view
  (grid 8.0 → 5.6, praça 8.75 → 6.5, north 5.0 → 3.1, west 19.1 → 16.6, river 7.7 → 5.7 ms), from the hidden-people fix.

### O5 Falls and cars knock the player down (3 Dec)
- `player.ts`: after ~4 m of free fall (vy < −8.8 m/s) the body goes ragdoll mid-air (the thrown mode: arms and legs
  flail), lands, and stays down longer the higher the drop (+0.3 s per metre still to fall, ≤ 3 s), then gets up.
- `main.ts`: a police car (`police.cars`, new getter) or his own rolling car moving > 15 km/h toward the player on foot
  knocks him down (thrown with 80% of its velocity). The test is the car's box + the player's radius: the player's
  kinematic capsule is a wall to the car, so it stopped dead just short of an exact box test. His own car is ignored
  for 1.5 s after getting out.
- QA `node tools/fallhit-qa.mjs`: 12 m drop → goes limp at ~4 m, lands, down, gets up; car at 47 km/h → thrown, car
  carries on.

### Tester round 2 (3 Dec) and fixes
- Cover lock (HIGH): S at an angle to the wall didn't leave cover, F and teleports were ignored. Now S always leaves,
  any step away from the wall leaves, spawnAt (teleports, getting out of vehicles) and F end cover first.
  While fixing it I briefly broke F everywhere (`input.pressed()` consumes the key; I tested it before `inCover`) —
  caught in the same test run before any push.
- Low cover sank the feet 25 cm (the retargeted crouch clip's low hips): the model is lifted until the lower ankle
  sits ~10 cm up, eased, reset on leaving. Measured ankle in low cover 0.097-0.114 m (was −0.253).
- A one-frame flash of the lying pose right after an NPC got up: three.js restores a bone's ORIGINAL value when the
  last action on it is deactivated; the get-up clips were stopped before the run started. Run first, then stop, then
  pose (per-frame trace: first 'free' frame pelvis 0.13 → 0.82 m).
- 'Player feet 10 cm under the ground': not real (measured ankles 0.103 m, toes 0.007 m; the tester's bone choice).
- The 404 on load is `/favicon.ico` (browsers ask for it; index.html links favicon.png). Harmless.

## Approved by Diogo (3 Dec)
- Q on foot = take cover (Q stays the radio in vehicles).
- Left Ctrl = crouch / crouch-walk on foot.
- Space while in a fist fight = dodge (counter = punch right after a dodge; takedown = punch an unaware person from
  behind).

## Needs approval
- A dedicated punch impact sound: needs a Freesound API key on this PC (`FREESOUND_API_KEY`), or tell me a CC0
  pack you'd like used. Until then punches use the licensed body-hit and impact sounds already in the game. (new controls etc.)

## 2026-12-04: bike sound fixed, reverse back, tighter turns

- 9732f0c: the superbike's engine sound "bugged" = a 22 Hz flutter from overlapping 45 ms grains (they shrank with
  pitch and overlapped out of phase). Now one continuous voice per bank, re-seated in whole engine cycles only when
  the pitch bend gets big. Flutter at the hop rate 3.4x -> ~1x on in-game recordings (tools/engine-sound-qa.mjs).
- f95a55b: reverse works again on the rigid bike; dirt bike leans to 45 deg.
- 50e0857: the sump hitbox scraped the road from ~42 deg of lean (fast corners ran wide); narrowed. Sport at 68 km/h
  R 63 -> 47 m. Off-throttle wheelie lands without slamming.

## 2026-12-04 (night 2): real-motorcycle plan from docs/MOTORCYCLE_RESEARCH.md (approved by Diogo)
- 73a7ccf: arcade bike default again ("rode better before") with the rigid bike's wheelie feel ported in.
- 2cd0014: NPCs paused (NPCS_PAUSED in main.ts).
- 7ffb3f5: prop-knock hitch 279 ms -> none (loose-prop shader warmed at boot); boot: no frame > 50 ms in 30 s.
- 9258ed3 step 1: engine rpm free of the wheel (auto clutch), S1000RR 14,200 / YZ450F 11,700 limiters, real idles,
  hard-cut limiter bounce, 50 ms quickshifts + 80 ms blips (tools/drivetrain-qa.mjs).
- 000cea1 step 2: burnouts (W+S stopped), rotating with A/D, smoke + rubber marks, launch on S release
  (tools/burnout-qa.mjs).
- Next: step 3 engine sound from the R6 recording (candidates to Diogo's Downloads first), step 4 rider posture.
- 8e7655a step 4: rider tucks on the throttle, hangs off with the lean, sits up at idle; MX rider in the seat pocket
  with elbows up; burnout stance (tools/rider-shots.mjs contact sheets).
- Step 3 (sound) WAITING FOR DIOGO: candidate A (eng3: R6 freesound 855305 cleaned by a harmonic mask, real to
  ~7,300 rpm, extended to 14,500 with tools/engine-extend.py) vs B (live eng2) in his Downloads. Banks parked in
  C:\Users\diogo\projects\vila-sound-pending; uncommitted src/audio/bikeEngine.ts in the main checkout points sport at
  eng3 and turns the wind layer down. Key finding: every recording I had was labelled an octave too high (idle check:
  R6 + S1000R idle read 1,200-1,375 raw), and no CC0 superbike recording goes above ~7,000 rpm.

## 2026-12-04 (morning): smoothness, goal "0 chops" (Diogo: choppy, worst when moving the mouse)
- 2413cd0 + 66ab390: raw mouse (pointer lock unadjustedMovement); test ground warm-up, meter; the test ground drew a
  450x225 canvas stretched over the window (setSize commented out by a comment on the same line): fixed.
- c39f34b: Rapier's world.step() re-mapped every collider in a JS callback each step (~25 MB/s garbage -> 200-380 ms
  GC freezes): now only after removals. core/pacer.ts: his monitor is 239 Hz; frames are paced to every n-th refresh
  (240 Hz -> 120 / 80 / 60 fps, 144 -> 72, 60 -> 60), ?fps=N, ?nopace, ?perf = frame meter in the game.
  materialSplit (instanced + plain users of one material re-derived their shader ~80x a frame), shadowCull,
  matrices once a frame, per-phase timers (__vila.perfLast).
- 7b32250: shadow depth-material pool (26 re-derivations a frame riding -> 0), loose props' own material copies,
  copies keep onBeforeCompile (a 155 ms mid-ride compile), river mirror every 8th frame when 100+ m from water.
- Tools: tools/smooth-probe.mjs (full game: foot + bike; per-frame interval, game JS, phases, GC, new shaders; leaves
  out seconds when another session's headless browser runs; UNCAPPED=1 + ?nopace = true cost; ALLOC=1 / PROFILE=1),
  tools/ab-probe.mjs (A/B a toggle in one page), tools/testbed-perf.mjs.
- Now (uncapped, clean): riding p99 ~13 ms, on foot ~14-17 ms in the praca/riverfront; capped 60 Hz: riding 0 frames
  over 25 ms, on foot 1 in 906. Remaining cost is draw calls (~690 main + ~370 shadow at the riverfront; materials
  are nearly all unique, so merging by look saves little: tested, 42 meshes).

## 2026-12-04 (day): bikes toward GTA V (goal: movement, jumps, gravity, crashes, getting on within 90% of GTA 5)
- Method: docs/GTA_BIKE_REFERENCE.md (research agent: handling.meta via gtacars.net, Broughy1322 top speeds) +
  tools/bike-metrics.mjs (numbers on the test ground) + QA agents that record every scenario headless, cut contact
  sheets and score vs GTA V per category (round 1 40/100, round 2 52, round 3 56). Videos in vila-perf/data/bike-qa.
- aa1a6e7: wall hits throw the rider (the head-on check ran a step late), GTA top speeds (237 / 184), brakes ~1.2 g,
  shown lean at town speeds, get-on 1.5 s, test ground = game get-on / off / throw.
- 6eb00a4: backflips land (wrapped angle, level to nearest upright), no mid-air knock-off, stoppie balance, no crash
  bounce, burnout quicker, horizon level.
- 51f76f5: core/camBlend.ts camera glide on hand-overs, five-ray wall check, landing dip, visible suspension squat.
- 690b694: ramp-lip camera pop, crash camera, crash body keeps pitch, air steer + flip momentum, crest launch,
  landing consequences, ragdoll solver passes, get-up floor clamp.
- 595af3e: 'thrown' ragdoll blow: over the bars head-first (bike crashes used the pedestrian 'car' wrap).
- 6df8647: crash body never starts inside the ground (back landings stopped dead / fell through), flips keep
  turning, air steer yaw-only, rear brake 0.55 g, get-up bones above the floor, low-side push clear of the bike.
- Wheelie physics untouched (Diogo approved them; self-holding wheelie was his 3 Dec no).
