# GTA car reference (GTA V numbers for VILA's E46)

Researched 2026-12-07. Purpose: numbers to tune VILA's car (three.js + Rapier raycast vehicle) so it drives like a
GTA V RWD saloon/coupe, closest to a 1999 BMW E46 328i.
Rule used: every number has a source. "not found" means I looked and found nothing I would trust.
Status tags: **[file]** = straight from the game's handling data, **[measured]** = Broughy1322 in-game test,
**[doc]** = community documentation of what a field does, **[uncertain]** = flagged.

## Sources (short keys used below)

| Key | What it is | URL |
|---|---|---|
| GC-s3 | gtacars.net (run by Broughy1322), Sentinel Classic, full handling.meta | https://gtacars.net/gta5/sentinel3 |
| GC-sxs | Sentinel XS (model `sentinel`, handling ID `sentinel`) | https://gtacars.net/gta5/sentinel |
| GC-s | Sentinel convertible (model `sentinel2`, also handling ID `sentinel`) | https://gtacars.net/gta5/sentinel2 |
| GC-zion | Zion | https://gtacars.net/gta5/zion |
| GC-ora | Oracle XS (model `oracle`) | https://gtacars.net/gta5/oracle |
| GC-ora2 | Oracle (model `oracle2`) | https://gtacars.net/gta5/oracle2 |
| GC-asea | Asea (family FWD saloon, contrast) | https://gtacars.net/gta5/asea |
| GC-prem | Premier (family FWD saloon, contrast) | https://gtacars.net/gta5/premier |
| DUMP | DurtyFree gta-v-data-dumps `vehicleHandlings.json` | https://github.com/DurtyFree/gta-v-data-dumps |
| GTAMODS | GTAMods wiki, handling.meta field documentation | https://gtamods.com/wiki/Handling.meta |
| EDD | eddlm Handling-Tools guide | https://eddlm.github.io/Handling-Tools/guide |
| TS | Broughy1322 top speed methodology | https://gtacars.net/gta5/topspeed |
| LT | Broughy1322 lap time methodology | https://gtacars.net/gta5/laptime |

Naming trap: in the game files `sentinel` = **Sentinel XS** (hardtop) and `sentinel2` = **Sentinel** (convertible).
Both use handling ID `sentinel`, so their handling is identical (GC-sxs, GC-s, DUMP lists models `sentinel`, `sentinel2`).
Zion and Zion Cabrio share handling ID `zion` (DUMP). The "Oracle" in the brief: both Oracle XS (`oracle`) and
Oracle (`oracle2`) are listed; they differ slightly.
Cross-check: DUMP and the gtacars pages agree on every value I compared (mass, drag, drive force, max flat vel,
brakes, handbrake, steering lock, all traction fields) for all eight cars.
Game update the data reflects: not stated by either source.

---

## 1. handling.meta [file]

All values from DUMP, confirmed on the GC pages. Vectors are (x, y, z); GTA axes: y = forward, z = up.

| Field | Sentinel Classic | Sentinel XS / Sentinel | Zion | Oracle XS | Oracle | Asea | Premier |
|---|---|---|---|---|---|---|---|
| fMass (kg) | 1100 | 1400 | 1400 | 1850 | 1900 | 1400 | 1600 |
| fInitialDragCoeff | 8.5 | 5.5 | 5.5 | 8 | 8 | 8 | 8 |
| vecCentreOfMassOffset | 0,0,0 | 0,0,0 | 0,0,0 | 0,0,0 | 0,0,0 | 0,0,0 | 0,0,0 |
| vecInertiaMultiplier | 1.2,1.4,1.1 | 1.2,1.6,1.7 | 1.0,1.6,1.6 | 1.0,1.4,1.6 | 1.0,1.4,1.6 | 1.0,1.0,1.1 | 1.0,1.0,1.3 |
| fDriveBiasFront | 0 (RWD) | 0 (RWD) | 0 (RWD) | 0 (RWD) | 0 (RWD) | 1 (FWD) | 1 (FWD) |
| nInitialDriveGears | 5 | 6 | 6 | 5 | 5 | 5 | 5 |
| fInitialDriveForce | 0.265 | 0.21 | 0.22 | 0.26 | 0.27 | 0.20 | 0.20 |
| fDriveInertia | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| fClutchChangeRateScaleUpShift | 5.2 | 2.1 | 1.9 | 1.9 | 1.9 | 1.6 | 1.6 |
| fClutchChangeRateScaleDownShift | 6.0 | 2.1 | 1.9 | 1.9 | 1.9 | 1.6 | 2.0 |
| fInitialDriveMaxFlatVel | 140 | 142 | 145 | 150 | 150 | 145 | 145 |
| fBrakeForce | 0.8 | 0.9 | 0.9 | 0.9 | 0.9 | 0.4 | 0.6 |
| fBrakeBiasFront | 0.5 | 0.425 | 0.425 | 0.425 | 0.425 | 0.65 | 0.65 |
| fHandBrakeForce | 0.35 | 0.6 | 0.6 | 0.45 | 0.45 | 0.7 | 0.8 |
| fSteeringLock (deg) | 40 | 40 | 40 | 40 | 40 | 34 | 38 |
| fTractionCurveMax | 2.25 | 2.45 | 2.6 | 2.25 | 2.25 | 2.05 | 2.1 |
| fTractionCurveMin | 1.95 | 2.15 | 2.45 | 1.85 | 1.95 | 1.6 | 1.8 |
| fTractionCurveLateral (deg) | 22.5 | 22.5 | 22.5 | 22.5 | 22.5 | 20.5 | 21.5 |
| fTractionSpringDeltaMax (m) | 0.15 | 0.15 | 0.15 | 0.15 | 0.15 | 0.15 | 0.02 |
| fLowSpeedTractionLossMult | 1.1 | 1.2 | 1.0 | 0.8 | 0.8 | 1.0 | 1.0 |
| fCamberStiffnesss (sic) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fTractionBiasFront | 0.495 | 0.487 | 0.485 | 0.493 | 0.49 | 0.481 | 0.485 |
| fTractionLossMult | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 |
| fSuspensionForce | 2.2 | 2.2 | 2.6 | 2.1 | 2.1 | 2.1 | 2.0 |
| fSuspensionCompDamp | 2.0 | 1.3 | 1.4 | 1.1 | 1.1 | 0.9 | 1.2 |
| fSuspensionReboundDamp | 6.0 | 2.1 | 3.2 | 1.9 | 1.9 | 1.6 | 1.8 |
| fSuspensionUpperLimit (m) | 0.085 | 0.07 | 0.08 | 0.09 | 0.09 | 0.15 | 0.15 |
| fSuspensionLowerLimit (m) | -0.12 | -0.10 | -0.10 | -0.14 | -0.14 | -0.14 | -0.14 |
| fSuspensionRaise | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fSuspensionBiasFront | 0.49 | 0.5 | 0.49 | 0.47 | 0.47 | 0.5 | 0.5 |
| fAntiRollBarForce | 0.8 | 0.8 | 0.8 | 0.9 | 0.9 | 0.1 | 0.7 |
| fAntiRollBarBiasFront | 0.4 | 0.62 | 0.55 | 0.64 | 0.64 | 0.6 | 0.7 |
| fRollCentreHeightFront (m) | 0.15 | 0.11 | 0.18 | 0.49 | 0.09 | 0.35 | 0.27 |
| fRollCentreHeightRear (m) | 0.15 | 0.12 | 0.20 | 0.50 | 0.00 | 0.35 | 0.27 |

Patterns worth noticing:
- Every RWD car here: steering lock 40, lateral 22.5, CoM offset 0, traction bias just under 0.5 (0.485-0.495),
  fTractionLossMult 1.0, camber 0. The "sporty" difference is mostly grip (CurveMax 2.25 -> 2.6) and the max-min gap.
- Max-min gap = how much grip is lost once sliding: Zion 0.15 (very planted), Sentinel XS 0.30, Classic 0.30,
  Oracle XS 0.40, Asea 0.45 (sloppiest).
- Family FWD cars: lower grip (2.05-2.1), softer brakes (0.4-0.6), less lock (34-38), lateral 20.5-21.5.
- Sentinel Classic is the "drift" one: lightest (1100 kg), weakest handbrake (0.35), brake bias 0.5 (more front than the
  others' 0.425), very stiff rebound (6.0), anti-roll biased rear (0.4).

## 2. What each field does [doc]

**Traction curve (the core of GTA feel).**
- fTractionCurveMax: peak grip coefficient before grip is lost (GTAMODS). EDD: "Grip is measured in G-Forces"; this is
  the base maximum g the tyres can work with (accelerating, braking and cornering share it). So ~2.25-2.6 is NOT 2.25 g
  of lateral grip in a straight comparison with real cars; it is the game's unit. **[uncertain]** whether in-game
  lateral g equals CurveMax: no trustworthy in-game lateral g measurement found (see section 3).
- fTractionCurveMin: grip once sliding (wheelspin, oversteer, understeer) (GTAMODS, EDD).
- fTractionCurveLateral: slip angle shape, in degrees. GTAMODS: "peak traction position in degrees sideways =
  fTractionCurveLateral / 2", so 22.5 -> peak grip at **11.25 deg** of slip, then grip falls toward CurveMin. Lower =
  more responsive, less forgiving; higher = lazier but more forgiving. EDD words it as "best grip at the top half of
  this value" **[uncertain]**: the two sources do not say the identical thing; GTAMODS gives an explicit formula, use it.
- fTractionSpringDeltaMax: lateral sidewall travel in metres; a spring pulls the car back, felt as a small inward pull in
  a slide and when a slide stops (GTAMODS).
- fLowSpeedTractionLossMult: artificial grip cut at low speed; it is what makes burnouts / wheelspin from a stop.
  0 = normal grip, default 1.0, higher = more burnout (GTAMODS).
- fTractionBiasFront: grip split front/rear, 0.01-0.99; 0.5 = equal. Below 0.5 = rear has more grip (stable, mild
  understeer). 0.0 or 1.0 breaks the car (GTAMODS).
- fTractionLossMult: how much off-road surfaces (grass, dirt) cut grip; 1.0 for all cars here (GTAMODS, EDD).
- fCamberStiffnesss: pushes the car toward its roll direction; 0 on all these cars (GTAMODS).
- Load sensitivity: EDD says V simulates grip gain on the loaded (outside) tyres and loss on the unloaded side, so body
  roll and CoM matter for grip, most visible on FWD launches **[doc]**.

**Steering.** fSteeringLock = max steered-wheel angle in degrees (GTAMODS). The game's steering assist cuts steering
at speed as a percentage of this lock. GTAMODS rule of thumb: ideal lock ~ Lateral x 1.25 + 10 (22.5 -> ~38), and the
common 22.5 / 40 pair is fine. Meaning: at speed the assisted steering should land the fronts at the peak slip angle,
not past it. The exact speed-to-steering reduction curve: not found.

**Brakes.** fBrakeForce multiplies the game's deceleration; 1.0 = unmodified; more brake force does not help once
tyres are traction limited (GTAMODS). EDD: brake force applies per wheel, so roughly 1/4 of CurveMax uses all grip
**[uncertain]**: GTAMODS' text instead says brake force must exceed CurveMax to use all traction; they disagree.
fBrakeBiasFront: 0.5 = equal, 1.0 = front only, 0.0 = rear only; typical 0.55-0.7, lower = more oversteer under
braking (EDD). These RWD cars sit at 0.425 (rear-heavy, tail-happy on braking); Sentinel Classic 0.5.

**Handbrake.** fHandBrakeForce = handbrake braking power, bigger = harder (GTAMODS). It acts on the rear wheels
**[uncertain]**: neither source states the axle explicitly, but it is the universal GTA behaviour. The lock-up kills
rear grip down to the sliding (CurveMin) side of the curve, which is what swings the tail. Higher value = harder
stop + snappier rotation; Sentinel Classic's 0.35 is a soft one, family cars 0.7-0.8 are harder.

**Engine / gearbox.** fInitialDriveForce = base drive force (EDD: torque expressed in g, multiplied by gear ratio;
first gear 3.33, top 0.9 regardless of gear count). fInitialDriveMaxFlatVel = speed at redline in top gear;
x 1.32 = km/h, x 0.82 = mph (GTAMODS). Real top speed is where drive g meets drag g (EDD). fDriveInertia: how fast
revs climb, 1.0 default (GTAMODS). fClutchChangeRateScale: shift speed, higher = quicker shifts.

**Suspension / body.** fSuspensionForce = spring strength; Comp/ReboundDamp = damping, bigger = stiffer; Upper/Lower
limit = wheel travel in m; BiasFront > 0.5 = stiffer front. fAntiRollBarForce: larger = less roll; BiasFront splits it.
fRollCentreHeight F/R: EDD says the car pivots around the roll centre on the ground, around CoM in the air.
vecInertiaMultiplier scales rotational inertia per axis (higher z = lazier yaw) **[doc, inferred from name; no source
gave a formula]**.

## 3. Measured behaviour (Broughy1322) [measured]

Method (TS): fully upgraded car, 0.2 mile flat straight, 5 runs, frame-timed; max spread 4 frames.
Lap times (LT): fully upgraded, balanced setup, same circuit. Stock cars will be a bit slower than these.

| Car | Top speed (km/h) | Lap time | Class rank (lap) |
|---|---|---|---|
| Sentinel Classic | 188.7 | 1:04.732 | 73rd / 116 Sports |
| Sentinel XS | 186.68 | 1:09.119 | 11th / 21 Coupes |
| Sentinel (conv.) | 181.05 | 1:10.787 | 15th / 21 Coupes |
| Zion | 189.9 | 1:06.512 | 5th / 21 Coupes |
| Oracle XS | 184.67 | 1:11.822 | 17th / 21 Coupes |
| Oracle | 185.88 | 1:11.021 | 16th / 21 Coupes |
| Asea | 171.39 | 1:14.708 | 34th / 43 Sedans |
| Premier | 168.58 | 1:14.391 | 32nd / 43 Sedans |

Note Sentinel XS vs convertible: same handling, 5.6 km/h and 1.7 s apart, so model/drag/aero flags differ outside the
fields above **[uncertain]** why.
0-60 / 0-100 time: not found (no trustworthy in-game measurement for these cars).
Braking distance: not found.
Lateral g measured in-game: not found.

## 4. Targets for VILA's E46

| Target | Value | Source |
|---|---|---|
| Top speed | ~185-190 km/h (fully upgraded; stock a bit lower) | [measured] TS, Sentinel XS 186.7 / Zion 189.9 |
| Redline speed in top gear | 142-145 x 1.32 = 187-191 km/h | [file] DUMP fInitialDriveMaxFlatVel + [doc] GTAMODS |
| Peak grip (game g) | 2.45 (Sentinel XS); range 2.25-2.6 | [file]; real-g equivalence [uncertain] |
| Sliding grip | 2.15 (88% of peak) | [file] Sentinel XS |
| Slip angle at peak grip | 11.25 deg (Lateral 22.5 / 2) | [file] + [doc] GTAMODS |
| Steering lock | 40 deg (ideal per formula ~38) | [file] + [doc] GTAMODS |
| Brake strength | fBrakeForce 0.9, bias 0.425 front | [file] Sentinel XS / Zion / Oracle |
| Handbrake | 0.6 rear, locks rears -> slide on CurveMin grip | [file] + [doc] GTAMODS, axle [uncertain] |
| Front/rear traction bias | 0.487 (slightly rear) | [file] Sentinel XS |
| Burnout from a stop | fLowSpeedTractionLossMult 1.2 (more than default 1.0) | [file] + [doc] GTAMODS |
| Mass / drive | 1400 kg, RWD, 6 gears, drive force 0.21 | [file] Sentinel XS |
| 0-100 km/h, braking distance, lateral g | not found | - |

## 5. Behaviour from footage (added 2026-12-07) [video]

How GTA V's driving behaves, from video (handling.meta gives the fields, not the feel). Each point with where it shows.

| Behaviour | What GTA does | Source |
|---|---|---|
| Response | Reacts at once to every input; small stick moves give big, quick turns | Dark Space, https://youtu.be/C8shCbLM-Sw?t=406, ?t=1886 |
| Grip | "Glued to the road"; downforce on every car growing with speed; swerving never tips it | ?t=1115; eddlm: 0 -> 0.035 g per wheel at top speed |
| Body motion | "Just a simple tilt animation"; the driver doesn't lean | ?t=706, ?t=785; LM670 Sentinel XS chase cam, https://youtu.be/TbnjszSL2Bg?t=388 (a few degrees of lean) |
| Bumps / kerbs | Minor bumps unnoticed; wheels snap up kerbs | ?t=814 |
| Brakes / control | Stops "unbelievably fast"; "never really out of control" unless airborne at speed | ?t=918, ?t=1886 |
| In the air | Tilt the car mid-air; roll back over from the roof | ?t=1047, ?t=976 |
| Drifts | Throttle + counter-steer; the auto box upshifts mid-drift (players tap the handbrake to stay in 1st); stock cars mostly do handbrake slides | StevieWunderKid, https://youtu.be/VorXTcWJZUk?t=499 |
| Handbrake turn | The tail swings ~45 deg within ~0.5-1 s, smoke from the rears, the camera keeps behind and shows the side | LM670 ?t=298-302 (2 fps sheet) |
| Gear change | Power off while shifting: clutch rate 2.1 on the Sentinel, "1 = 0.9 s" -> ~0.43 s | GTAMods handling.meta |
| Chase camera | Measured at ~55 km/h on a straight (1920x1080): car roof at 52.0% of the screen's height, rear tyres at 82.4%, horizon at 45.8%, car 20% of the width -> the camera ~1.7 m up, ~4.1 m behind the rear axle, tilted ~2.7 deg down | LM670 frame https://youtu.be/TbnjszSL2Bg?t=391 |

What VILA's E46 does now (tools/car-metrics.mjs, 7 Dec), engine kept at the real 328i's (Diogo's choice):
100-0 km/h 25 m (nose dive 2.5 deg); body roll 2.2-2.8 deg at up to 2 g; 1.67 g at 60 km/h full lock, 1.9 g at 100;
braking in a full-lock turn at 80: rear axle slide 0-1 deg (stability pull once the rear slides past ~6 deg, off after
the handbrake); launch wheelspin ~3.6 m/s for ~0.6 s; upshift power cut 0.2 s (real E46 0-100 kept ~7.3 s); handbrake 180
from 50 km/h ~150 deg; mid-air W/S pitch 1.1 rad/s, A/D roll 0.9 rad/s after 0.3 s in the air; chase cam 1.7 m up,
horizon 45.9%, roof 51.2%, tyres 82.1% (matched). Video: tools/car-video.mjs.
