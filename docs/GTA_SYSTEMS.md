# What makes it GTA, not a generic open world

Written 3 Dec 2026 from Diogo's list + research. Companion to `docs/OVERNIGHT_LOG.md` (plan + progress).

## The difference, in one idea
A generic open world is a **backdrop with actors**: things play animations at you, the world doesn't care what you
did. GTA is a **simulation that answers back**: every push you make against the world gets a physical answer
(weight, grip, breakage, damage that changes how things work) and a logical answer (people notice, decide, and act
on what they saw, each a bit differently). Three rules come out of that:

1. **Consequences persist and compound.** A shot tyre stays flat and pulls the car; a dented door stays dented; a
   bench you hit stays knocked over; a witness remembers and calls the police. Nothing resets in front of you.
2. **Everything goes through the same physics.** The player, NPCs, cars and props share one set of rules (mass,
   friction, impulses), so unscripted combinations work: a car hits a bin that hits a person who stumbles into traffic.
3. **Micro behaviours are individual and probabilistic.** Not "all NPCs flee", but a spread (most flee, some film,
   a few fight), each with timing jitter, so crowds look like people, not a flock.

A good test for any feature: *if I push against it in a way the designer didn't plan, does it still answer sensibly?*

## Diogo's list (3 Dec), with how to build each in VILA
Priority: **P1** = inside the current physics/mechanics goal, **P2** = next goal, **P3** = later (needs AI/traffic first).

### Vehicles
| Mechanic | How GTA does it | How we build it | Data | Pri |
|---|---|---|---|---|
| Suspension + weight transfer true to life | handling.meta suspension force/damping, centre of mass, anti-roll | DONE C1: 1.4 Hz sprung body from physics acceleration, ~6°/g roll | body modes 1-1.5 Hz; roll 5-7°/g | done |
| Localised deformation | vertex deformation where hit + panels that bend/detach | have dents + glass + flying trim; next: deform per panel (bonnet, doors, bumpers) with hinge-detach | — | P1 (C2) |
| Mechanical degradation | engine health (smoke → fire → dies), tyre health, wheel knocked out of line | per-car state: engine (power ×, smoke), each tyre (pressure 0..1), wheel alignment offset | — | P1 (C2) |
| Shoot a tyre → it pops | tyre bursts, rim on the road, car pulls to that side, sparks | ray hit on a wheel → tyre deflates over ~0.4 s: radius −30%, friction ×0.35 on that wheel, steering pull from the drag difference, rim sparks + sound | flat-tyre grip ~1/3, pulls toward the flat | P1 (C2) |
| Surface friction (rain, dirt, grass) | materials.dat per-surface grip × fTractionLossMult per car | one friction table per surface, × wet factor from the rain system, applied to every wheel each step (cars, bikes, rider) | dry asphalt μ 0.7-0.9; wet 0.4-0.5; sand/loose ~0.45 (60 km/h stop: 14 m dry, 19 m wet, 24 m sandy) | P1 (W2) |
| Burnouts easier in the rain | falls out of the lower μ | same table: drive wheels spin when torque > μ·load | — | P1 (W2) |
| Locked car: smash window, hotwire | parked cars are locked; break the glass, hotwire anim, alarm | parked cars flagged locked (most); F = elbow the window (glass shards we already have) + 2 s hotwire pose + alarm chance | — | P2 (with A1 car entry) |

### On foot / combat
| Mechanic | How GTA does it | How we build it | Pri |
|---|---|---|---|
| Physics-driven animation | Euphoria active ragdoll + blends | DONE R1/B1: muscles, catch-fall, get-up; next: hit reactions while standing (additive) | done → F1 |
| Foot IK on stairs, slopes, kerbs | leg IK places each foot on the surface angle, pelvis drops for the lower foot | per foot: ray down at the animated foot, pelvis lowered by the larger drop, 2-bone leg IK, foot rotated to the surface normal (we already have 2-bone IK for the rider) | P1 (O2) |
| Weapon weight + holstering | pistol changes the idle/walk posture; draw/holster blend; aim sway | pistol-carry posture layer (arm bent, gun low-ready), holster/draw blend 0.25 s, lag spring on the arms when turning (inertia) | P1 (F2) |
| Context-aware cover | one button snaps to cover; crouches behind low cover, stands flush to tall; peek, blind fire | Q/cover key → probe the wall in front: height < 1.2 m = crouch behind (Crouch_Idle), else stand flush; slide along it; aim pops up/out | P1 (F3) — key needs approval |
| Mantle / vault | jump near a waist-high obstacle = vault; higher = climb/mantle | on jump: forward probes at knee/waist/chest/head height → vault (< 1.1 m, thin), mantle (< 2 m), else normal jump; root-motion arc + hand IK on the edge | P1 (O3) |
| Swimming + buoyancy | swim states, surface/dive, buoyancy for bodies and boats | water plane (we have the river/marina): below surface → swim state (UAL Swim clips exist), buoyancy force on ragdolls/props/boats by submerged volume | P2 (before boats) |

### World and people
| Mechanic | How GTA does it | How we build it | Pri |
|---|---|---|---|
| Breakable / pushable props | lamp posts snap, benches/chairs/tables fly, bollards bend; some carried on the bonnet | the street props we already place (benches, café chairs/tables, bins, bollards, signs, lamps) get a break threshold: a car/bike impulse above it swaps the static instance for a dynamic body (keeps its physics, can ride on the bonnet), lamps snap at the base | P1 (W1) |
| NPCs all individual, killable, run-overable | every ped is a full physical ped | walkers already are; café sitters and chatting pairs are not yet: give them the same hit/ragdoll path | P1 (W1) |
| Emergent reactions to gunfire (80% flee / 15% film or call / 5% fight) | per-ped personality + event response | personality roll per ped at spawn; events (shot, crash, fight) broadcast with a radius; each ped picks flee / cower / film / call / fight from its weights with a reaction delay | P1 (F1, on-foot peds) / P3 (drivers) |
| Emergency services loop | ambulances / fire trucks arrive, paramedics, hoses | after injuries with no wanted level: ambulance drives in, medics kneel by bodies | P3 |
| Traffic awareness (honk, flash, swerve) | AI drivers react to being blocked/cut off | needs traffic AI back on first | P3 |

## What GTA also does that the list didn't mention (to keep in mind)
- **Sound sells weight**: tyre squeal by slip, suspension thumps over kerbs, body impact sounds by mass, gravel crunch.
- **Persistence window**: wrecks, bodies and broken props stay while you're near, fade only out of view.
- **Animation layering**: upper body (aim, phone, holding things) over any lower-body gait; look-at heads toward
  interesting things (a crash, the player).
- **Ped-to-ped physics**: shoving through crowds, people bumping each other, a body knocking another person over.
- **Readable damage states**: smoke from the bonnet before the engine dies, a flat tyre visibly sagging.

## Sources
- Tyre-road friction: dry 0.7-0.9, wet 0.1-0.4 (tyre dependent): https://hyperphysics.gsu.edu/hbase/Mechanics/frictire.html ;
  braking distance d = V²/(254 f): https://www.webpages.uidaho.edu/niatt_labmanual/Chapters/geometricdesign/professionalpractice/BrakingDistance.htm ;
  ABS stops at 60 km/h dry 14 m / wet 19 m / sandy 24 m / snowy 26 m / icy 50 m: https://e-university.tu-sofia.bg/e-publ/files/10627_BulTrans-Sozopol_2022.pdf ;
  skid resistance overview: https://www.wikipedia.org/wiki/Skid_resistance
- GTA V surface grip = materials.dat per surface × fTractionLossMult per car: https://eddlm.github.io/Handling-Tools/guide ;
  https://github-wiki-see.page/m/5mods/tutorials/wiki/Handling-%E2%80%90-Understanding-and-editing-GTAV's-Handling
- GTA V cover: one-button snap, high/low switching by object height, peek, blind fire, cars as cover:
  https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/07/09/grand-theft-auto-v-gun-combat ;
  https://sportskeeda.com/gta/gta-v-how-take-cover-fights-brawls
