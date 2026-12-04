# GTA bike reference (GTA V numbers, GTA VI notes)

Researched 2026-12-04. Purpose: numbers to tune VILA's bike physics against GTA V.
Rule used: every number has a source. "not found" means I looked and found nothing I would trust.
Status tags: **[file]** = straight from the game's handling data, **[measured]** = Broughy1322 in-game test,
**[doc]** = community documentation of what a field does, **[uncertain]** = flagged.

## Sources (short keys used below)

| Key | What it is | URL |
|---|---|---|
| GC-bati | gtacars.net (run by Broughy1322), Bati 801 page, full handling.meta incl. bike block | https://gtacars.net/gta5/bati |
| GC-bati2 | Bati 801RR page (uses the same handling ID `bati`) | https://gtacars.net/gta5/bati2 |
| GC-hak | Hakuchou page | https://gtacars.net/gta5/hakuchou |
| GC-aku | Akuma page | https://gtacars.net/gta5/akuma |
| GC-san | Sanchez page | https://gtacars.net/gta5/sanchez |
| GC-man | Manchez page | https://gtacars.net/gta5/manchez |
| GC-bmx | BMX page (for fJumpForce comparison) | https://gtacars.net/gta5/bmx |
| DUMP | DurtyFree gta-v-data-dumps `vehicleHandlings.json` (cross-check of the main handling block; it has no bike sub-block) | https://github.com/DurtyFree/gta-v-data-dumps |
| GTAMODS | GTAMods wiki, handling.meta field documentation | https://gtamods.com/wiki/Handling.meta |
| GLOSS | gtacars.net glossary (flags, fields) | https://gtacars.net/gta5/glossary |
| TS | Broughy1322 top speed methodology | https://gtacars.net/gta5/topspeed |
| LT | Broughy1322 lap time methodology | https://gtacars.net/gta5/laptime |
| GB | gtabase.com Bati 801 (confirms 135.00 mph credited to Broughy1322) | https://www.gtabase.com/grand-theft-auto-v/vehicles/Pegassi-Bati-801 |

Cross-check: DUMP and the gtacars pages agree on every main-block value I compared
(mass, drag, drive force, max flat vel, gears, steering lock, suspension, CoM, inertia) for all five bikes.
Bati 801 and Bati 801RR share handling ID `bati`, so they are identical (GC-bati2, DUMP lists models `bati`, `bati2`).
DUMP also maps `sanchez` and `sanchez2` (the livery variant) to the same handling entry.
Game update the data reflects: not stated by either source (gtacars says "directly from the game's handling files").

---

## 1. handling.meta: main block [file]

| Field | Bati 801 / 801RR | Hakuchou | Akuma | Sanchez | Manchez |
|---|---|---|---|---|---|
| fMass (kg) | 230 | 250 | 250 | 220 | 190 |
| fInitialDragCoeff | 8 | 8.5 | 10 | 12.3 | 10.275 |
| fInitialDriveForce | 0.30 | 0.315 | 0.40 | 0.28 | 0.295 |
| fInitialDriveMaxFlatVel | 150 | 152 | 145 | 118 | 145 |
| nInitialDriveGears | 6 | 6 | 5 | 4 | 5 |
| fDriveInertia | 1 | 1 | 1 | 1 | 1 |
| fClutchChangeRateScaleUpShift | 2 | 2 | 2 | 3 | 3 |
| fClutchChangeRateScaleDownShift | 3 | 3 | 2 | 3 | 3 |
| fBrakeForce | 1.4 | 1.4 | 1.2 | 1.1 | 1.2 |
| fBrakeBiasFront | 0.65 | 0.65 | 0.60 | 0.60 | 0.60 |
| fHandBrakeForce | 1.65 | 1.65 | 1.3 | 1.15 | 1.15 |
| fSteeringLock (deg) | 45 | 24 | 42 | 36 | 40 |
| fTractionCurveMax | 2.32 | 2.30 | 2.15 | 2.15 | 2.15 |
| fTractionCurveMin | 2.31 | 2.29 | 2.13 | 2.07 | 2.07 |
| fTractionCurveLateral (deg) | 22.5 | 22.5 | 22.5 | 22.5 | 22.5 |
| fTractionSpringDeltaMax | 0.06 | 0.03 | 0.06 | 0.06 | 0.06 |
| fLowSpeedTractionLossMult | 0.8 | 0.8 | 0.8 | 0 | 0 |
| fCamberStiffnesss (sic) | 1.1 | 1.12 | 0.9 | 0 | 0 |
| fTractionBiasFront | 0.45 | 0.45 | 0.465 | 0.48 | 0.45 |
| fTractionLossMult | 0.8 | 0.8 | 1.0 | 0.5 | 0.4 |
| fSuspensionForce | 7.5 | 7.5 | 7.0 | 6.0 | 5.0 |
| fSuspensionCompDamp | 2.56 | 5.5 | 2.48 | 1.5 | 2.5 |
| fSuspensionReboundDamp | 5.13 | 10.8 | 4.95 | 3.0 | 4.0 |
| fSuspensionUpperLimit (m) | 0.20 | 0.18 | 0.20 | 0.21 | 0.15 |
| fSuspensionLowerLimit (m) | -0.16 | -0.15 | -0.16 | -0.20 | -0.16 |
| fSuspensionRaise | 0 | 0 | 0 | 0 | 0 |
| fSuspensionBiasFront | 0.49 | 0.50 | 0.53 | 0.50 | 0.50 |
| fAntiRollBarForce | 0 | 0 | 0 | 0 | 0 |
| fRollCentreHeightFront / Rear | 0.2 / 0.2 | 0.2 / 0.2 | 0.25 / 0.25 | 0.14 / 0.24 | 0.14 / 0.24 |
| vecCentreOfMassOffset (x,y,z m) | 0, -0.01, -0.10 | 0, -0.01, -0.10 | 0, 0, -0.15 | 0, 0.08, -0.15 | 0, 0, -0.15 |
| vecInertiaMultiplier (x,y,z) | 1, 1, 1 | 1, 1, 1 | 1, 1, 1 | 1, 1, 1 | 1, 1.2, 1.4 |
| fCollisionDamageMult | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 |
| strHandlingFlags (hex) | 1 | 1 | 1 | 20001 | 40020001 |
| Max engine upgrade drive force | 0.36 | not checked | 0.48 | not checked | not checked |

Sources: GC-bati, GC-hak, GC-aku, GC-san, GC-man; cross-checked against DUMP.
Hakuchou's 24 deg steering lock looks odd next to the others, but both GC-hak and DUMP say 24.
"Max engine upgrade drive force" is from the "Handling (Basic)" panel on GC-bati / GC-aku (Engine maxed 0.36 / 0.48).

Flags decoded (GLOSS, GC-man): `0x1` = smoothed_compression, `0x20000` = tyres_can_clip,
`0x40000000` = **low_speed_wheelies** ("Allows a motorcycle to perform wheelies at very low speeds").
So of these five, **only the Manchez has low_speed_wheelies**. Also note `force_no_tc_or_sc` (bit 25) "Allows motorcycles to lose traction" (GLOSS): none of these five have it, i.e. stock GTA V bikes run with the game's built-in traction/stability help.

## 2. handling.meta: CBikeHandlingData (bike sub-block) [file]

Note: the real field name is **fWheelieSteerMult** (there is no fWheelieSteerCurve).

| Field | Bati 801 / 801RR | Hakuchou | Akuma | Sanchez | Manchez | (BMX, for contrast) |
|---|---|---|---|---|---|---|
| fLeanFwdCOMMult | 0 | 0 | 0 | 0 | 0 | 0 |
| fLeanFwdForceMult | 12.25 | 12.25 | 12.25 | 12 | 12.5 | 28.5 |
| fLeanBakCOMMult | 0 | 0 | 0 | 0 | 0 | 0 |
| fLeanBakForceMult | 13 | 14 | 13 | 13.5 | 11.5 | 40 |
| fMaxBankAngle (deg) | 38 | 38 | 42 | 40 | 37.5 | 20 |
| fFullAnimAngle (deg) | 38 | 38 | 38 | 38 | 38 | 28 |
| fDesLeanReturnFrac | 0.16 | 0.16 | 0.16 | 0.10 | 0.10 | 0.14 |
| fStickLeanMult | 1 | 1 | 1 | 1 | 1 | 1 |
| fBrakingStabilityMult | -1 | -1 | -1 | -1.5 | -1.5 | -8 |
| fInAirSteerMult | -2.5 | -2.5 | -2.5 | -2.5 | -2.5 | -9 |
| fWheelieBalancePoint | 10 | 10 | 8 | 10 | 30 | 8 |
| fStoppieBalancePoint | -10 | -10 | -10 | -10 | -20 | -10 |
| fWheelieSteerMult | -0.5 | -0.5 | -0.5 | -0.5 | -20.5 | -0.5 |
| fRearBalanceMult | 60 | 60 | 65 | 60 | 100 | 200 |
| fFrontBalanceMult | 85 | 85 | 85 | 85 | 65 | 145 |
| fBikeGroundSideFrictionMult | 1.4 | 1.4 | 1.4 | 1.4 | 1.4 | 1.4 |
| fBikeWheelGroundSideFrictionMult | 1.1 | 1.1 | 1.1 | 1.1 | 1.1 | 1.1 |
| fBikeOnStandLeanAngle (deg) | -10.85 | -10.85 | -15 | -15 | -15 | 6.3 |
| fBikeOnStandSteerAngle | 0.3 | 0.3 | 0.3 | 0.3 | 0.3 | 0.3 |
| fJumpForce | **0** | **0** | **0** | **0** | **0** | **4** |

Sources: GC-bati, GC-bati2, GC-hak, GC-aku, GC-san, GC-man, GC-bmx. (DUMP does not contain this block.)

Takeaways (my reading of the table, not a source claim):
- Every motorbike banks to ~38-42 deg max; rider body anim tops out at 38 deg.
- fLeanFwd/BakCOMMult = 0 on all of them: leaning does **not** move the centre of mass; the lean input works purely as an applied force/torque (~12-14).
- The Manchez is the "wheelie bike": balance point 30 (vs 10), rear balance 100, wheelie steer -20.5, plus the low_speed_wheelies flag.
- fJumpForce is 0 on all motorbikes; only bicycles (BMX = 4) have a hop.

## 3. What each field does [doc]

From GTAMODS unless another source is named. Quoted/close-paraphrased; "no description" = GTAMODS has none.

| Field | Meaning in game |
|---|---|
| fMass | Weight in kg. "Only used in collisions with other vehicles or non-static objects." Range 0-10000+. |
| fInitialDragCoeff | Drag proportional to velocity squared; higher = lower top speed. |
| fInitialDriveForce | Drive force at the wheels; 1.0 = unmodified game calc; most vehicles 0.10-0.40. |
| fInitialDriveMaxFlatVel | Speed at redline in top gear (not a guaranteed top speed). GTAMODS gives two conversions: km/h = value x 1.2 / 0.9, and "multiply by 1.32 for km/h" (they disagree slightly). GLOSS: engine top speed with no drag/hills; also sets the final drive ratio. |
| nInitialDriveGears | Forward gears (1-8, 1-10 after game build 1604). |
| fDriveInertia | How fast the engine revs (caps RPM change rate); default 1.0. |
| fClutchChangeRateScaleUp/DownShift | Shift speed multiplier; **1 = about 0.9 s per shift**, higher = faster. Power is cut during the shift (eddlm guide, https://eddlm.github.io/Handling-Tools/guide). |
| fBrakeForce | Multiplier on deceleration; can't brake past traction limit. |
| fBrakeBiasFront | 0 = rear only, 0.5 = even, 1 = front only. |
| fHandBrakeForce | Handbrake strength (higher = stronger). |
| fSteeringLock | Max front wheel steer angle in degrees (range 1-90, usually ~40). |
| fTractionCurveMax / Min | Peak grip / grip while sliding, "roughly in g's" (GLOSS). |
| fTractionCurveLateral | Lateral grip curve: **peak grip at fTractionCurveLateral / 2 deg of slip angle** (so 11.25 deg here). |
| fTractionLossMult | How much grip changes off asphalt (grass, dirt). Higher = more loss. Dirt bikes use 0.4-0.5 vs 0.8-1.0 on sport bikes. |
| fLowSpeedTractionLossMult | Approx. low-speed traction = 1 / (1 + value) (GLOSS). |
| fSuspensionForce | Spring strength (unitless game value). |
| fSuspensionCompDamp / ReboundDamp | Damping in compression / rebound; higher = stiffer. |
| fSuspensionUpper / LowerLimit | Wheel travel up / down from rest (metres; CoM offsets are documented in metres). |
| fSuspensionRaise | Raises body off wheels; tiny steps only. |
| vecCentreOfMassOffset | CoM shift in metres: X right, Y forward, Z up. |
| vecInertiaMultiplier | Rotational resistance per axis; **"Motorcycles ignore this value."** |
| fLeanFwdCOMMult / fLeanBakCOMMult | How much leaning forward / back moves the centre of mass. |
| fLeanFwdForceMult / fLeanBakForceMult | Force applied when leaning forward / back (this is what pitches the bike in the air and lifts/drops the front on the ground). |
| fMaxBankAngle | Max bike lean from vertical when cornering. |
| fFullAnimAngle | Max rider body lean from vertical when cornering. |
| fDesLeanReturnFrac | How fast bike + rider return upright when changing direction; **higher = slower** (per GTAMODS; I have not verified the direction). |
| fStickLeanMult | Scales lean response to stick input; negative inverts. |
| fBrakingStabilityMult | Whether the rear swings out when braking + turning; lower/negative prevents it. |
| fInAirSteerMult | Strength of in-air steering. **Zero also disables self-levelling in the air.** |
| fBikeGroundSideFrictionMult | GTAMODS: limits sudden pitch changes (e.g. hitting a steep ramp) to keep the bike level; "seems intended for the Derailed mission". [uncertain: wiki's own guess] |
| fBikeWheelGroundSideFrictionMult | GTAMODS marks its own description as uncertain. |
| fWheelieBalancePoint, fStoppieBalancePoint, fWheelieSteerMult, fRearBalanceMult, fFrontBalanceMult, fBikeOnStandLeanAngle, fBikeOnStandSteerAngle, fJumpForce | No description on GTAMODS. Names suggest: wheelie/stoppie balance pitch (deg), steering during a wheelie, balance assist strength rear/front, kickstand lean angle when parked, steer angle when parked, bunny-hop impulse. [uncertain: inferred from names] |

## 4. Measured performance [measured]

All fully upgraded, Broughy1322 tests, as listed on the gtacars pages (km/h). mph = km/h / 1.609344
(the km/h figures are exact conversions of quarter-mph values, matching Broughy's 0.25 mph rounding).

| Bike | Top speed mph | Top speed km/h | Lap time (Cutting Coroners GP) | Class rank (top speed / lap) | Source |
|---|---|---|---|---|---|
| Bati 801 / 801RR | **135.00** | 217.26 | **0:58.625** | 5th / 6th of 53 | GC-bati, GB |
| Hakuchou | 134.00 | 215.65 | 1:00.760 | 6th / 11th of 53 | GC-hak |
| Akuma | 121.25 | 195.13 | 0:58.892 | 16th / 7th of 53 | GC-aku |
| Sanchez | 119.50 | 192.32 | 1:03.665 | 18th / 23rd of 53 | GC-san |
| Manchez | 113.50 | 182.66 | 1:06.465 | 28th / 34th of 53 | GC-man |
| BMX (contrast) | 35.25 | 56.73 | not checked | 5th of 6 cycles | GC-bmx |

Test method (TS, LT):
- Top speed: fully upgraded; flat, straight, smooth regular road with a long run-up; timed over **exactly 0.2 miles**
  between two creator checkpoints; 5 runs, frame-counted at 1/59.94 s, averaged; rounded to nearest 0.25 mph.
  Broughy says in-game speedometers and menu stats are inaccurate. No motorcycle-specific notes (tucking etc.).
- Lap time: Broughy's own "Cutting Coroners GP" track (not Rockstar's shorter Cutting Coroners), ~10 laps, best lap kept, all performance upgrades, no kerb/brake boosting. Track length: not stated on the page.
- Both run on GTA V Expanded & Enhanced, where fps does not affect performance.

Handling value vs measured: fInitialDriveMaxFlatVel x 1.32 gives Bati 198 km/h, Hakuchou 201, Akuma 191, Sanchez 156, Manchez 191,
vs measured 217 / 216 / 195 / 192 / 183 km/h **fully upgraded**. So the file value is only a rough guide; the Sanchez in particular beats its "max flat vel" by ~36 km/h. [my arithmetic, not a source claim]

Not found (no trustworthy source):
- 0-60 mph / 0-100 km/h times for any of these bikes. Only unattributed claims exist (e.g. "low 2-second range" for the Akuma). The Bati's "0-80 in 2.3 seconds" is in-game advert flavour text (GB), not a test.
- Braking distances. gtabase's "Braking 46.67" is a Rockstar menu rating, not a measurement (GB).

## 5. World physics facts

| Fact | Value | Source |
|---|---|---|
| World gravity | **9.8 m/s^2** (`GRAV_EARTH`). Other levels: 2.4 (moon), "very low" (0.1 per forum), 0 | `SET_GRAVITY_LEVEL` enum, https://raw.githubusercontent.com/citizenfx/natives/master/MISC/SetGravityLevel.md ; levels 0.1/0.0 from https://forum.cfx.re/t/how-to-set-gravity/56004 |
| Vehicle-specific gravity | Exists as separate controls: `SET_VEHICLE_GRAVITY(vehicle, toggle)` (on/off) and FiveM's `SET_VEHICLE_GRAVITY_AMOUNT(vehicle, float)`. **Default per-vehicle amount: not found** in docs (fields are undocumented). Nothing found saying stock vehicles use a value other than world gravity. | https://raw.githubusercontent.com/citizenfx/natives/master/VEHICLE/SetVehicleGravity.md , https://raw.githubusercontent.com/citizenfx/fivem/master/ext/native-decls/SetVehicleGravityAmount.md |
| Units | CoM offsets and suspension limits are in metres (GTAMODS) | GTAMODS |

### Jumps and air control
- In-air pitch: the lean forward/back input applies fLeanFwdForceMult (~12-12.5) / fLeanBakForceMult (~11.5-14) as force; COM mults are 0, so it is torque-only (section 2, 3).
- In-air yaw: fInAirSteerMult = -2.5 on every motorbike here (BMX -9). Setting it to 0 kills in-air steering **and** the automatic self-levelling (GTAMODS). So stock GTA V bikes self-level in the air.
- Ramp hits: fBikeGroundSideFrictionMult (1.4 on all) is described as damping sudden pitch changes on steep ramps [uncertain].
- Bunny hop: fJumpForce = 0 on Bati, Hakuchou, Akuma, Sanchez, Manchez, so **motorbikes cannot hop**. BMX has fJumpForce = 4 (GC-bmx). gtacars' Enduro, Manchez Scout, Deathbike, Cliffhanger also show 0 (search result summary of gtacars pages, not re-opened). How high the BMX hop goes in metres: not found.
- The `jumping_car` flag (Ruiner 2000-style car jump) is separate; GLOSS says "The jump force can be modified through handling files."

### Falling off / ejection
| Item | Finding | Source |
|---|---|---|
| Script control | `SET_PED_CAN_BE_KNOCKED_OFF_VEHICLE(ped, state)` with enum `KNOCKOFFVEHICLE_DEFAULT, NEVER, EASY, HARD` (this is the "seatbelt"-style setting for bikes) | https://raw.githubusercontent.com/citizenfx/natives/master/PED/SetPedCanBeKnockedOffVehicle.md , https://alloc8or.re/gta5/doc/enums/eKnockOffVehicle.txt |
| Collision speed threshold | **not found.** No published stock number. | - |
| Landing angle threshold | **not found.** | - |
| Wheelie/stoppie over-rotation dismount | Documented for the Vice City-era games (lean too far back in a wheelie / forward in a stoppie throws you); **not documented for GTA V** | https://gta.wiki/w/Involuntary_Ejection |
| GTA V vs IV | GTA V keeps IV's ejection system but ejections are rarer; when they happen they hurt more, often killing the player. In GTA Online only bikes can eject you. Ragdoll (Euphoria) after the dismount. | https://gta.wiki/w/Involuntary_Ejection |
| Helmet | Helmet = head impacts do no damage after ejection (stated for GTA IV) | https://gta.wiki/w/Involuntary_Ejection |
| How the rider is thrown | Speed/direction carried: **not documented.** A FiveM fall-physics mod added "keep the ped's velocity matching the bike's" as a fix, which hints stock does not fully do this [uncertain]. Its thresholds: `maxAllowedAccelerationBeforeFalloff = 80`, `maxAllowedUpDownAccelerationBeforeFalloff = 95` (units not stated; mod values, NOT stock). | https://forum.cfx.re/t/release-improved-bike-fall-physics/686175 |
| Ped fall-height ragdoll | Stock ped ragdoll-on-fall threshold described by a mod as **3-8 m** (on foot, not bike) [uncertain: mod author's claim] | https://id.gta5-mods.com/misc/fall-height-threshold-config |

## 6. Getting on / off

Animation clip names (GTA V anim dicts, from DUMP `animDictsCompact.json`):

| Dict | Clips |
|---|---|
| `veh@bike@sport@front@ds` (driver side) | get_in, get_on_quick, get_out, jump_out, jack_base_perp, jack_base_victim, jack_dead_perp, jack_dead_victim, dead_fall_out, shuffle_seat |
| `veh@bike@sport@front@ps` (passenger side) | same minus shuffle_seat |
| `veh@bike@dirt@front@ds` / `@ps` | get_in, get_on_quick, get_out, jump_out, jack_base_perp/victim, jack_dead_perp/victim, dead_fall_out |
| `veh@bike@sport@front@base` / `veh@bike@dirt@front@base` | still, sit, sit_low, sit_high, sit_fast, sit_balance_fwd, sit_balance_bwd, lean_l/r_slow, lean_l/r_fast, lean_*_extreme, still_to_sit, sit_to_still, burnout, reverse, start_engine, put_on_helmet, visor_up/down, die, shunt_from_front/back/left/right |
| `veh@bike@common@front@base` | take_off_helmet_stand / walk, horn, pov_visor_up/down |

So GTA V has distinct clips for: normal mount (get_in), quick mount (get_on_quick), pulling a rider off (jack_base_perp + jack_base_victim), stopped dismount (get_out), dismount at speed (jump_out), dead rider sliding off (dead_fall_out), and lean-forward/back rider poses (sit_balance_fwd/bwd).

Durations of these clips (seconds): **not found** in any published source. To get them, run `GET_ANIM_DURATION("veh@bike@sport@front@ds", "get_in")` in-game (FiveM/ScriptHook), or frame-count gameplay video.

## 7. GTA VI (released 19 Nov 2026)

No measured numbers found (no lean angles, no tyre-deformation measurements, no tested top speeds).
Fan sites list "estimated" top speeds that conflict with each other, so they are left out on purpose.
What is concrete:

| Claim | Who | Source |
|---|---|---|
| Rockstar "completely rewrote the vehicle simulation for every vehicle type"; dirt bikes tuned with the two-wheel vs four-wheel and on/off-road difference in mind | Ben Lyons, Rockstar technical director for physics (TechRadar, 24 Nov 2026) | https://www.techradar.com/gaming/gta-6-technical-director-explains-how-rockstar-completely-rewrote-the-vehicle-simulation-for-believability-and-how-unique-aircraft-offered-a-higher-fidelity-experience-every-gta-is-an-evolution-from-the-last |
| Motorcycle handling "upright and stiff" vs previous games | IGN review, as quoted by Traxion (18 Nov 2026) | https://traxion.gg/grand-theft-auto-6-reviews-praise-series-best-car-handling/ |
| Dirt-bike racing with "rich surface deformation" and "tactile vehicle physics"; handling between GTA IV weight and GTA V responsiveness | Digital Foundry, as quoted by Traxion | same |
| Bikes have a realistic "death wobble" (tank slapper); clutch/shift/throttle animated by hands and feet | GameSpot article (403 when fetched, title + secondhand summary only) | https://www.gamespot.com/articles/gta-6-motorcycles-have-one-terrifyingly-realistic-feature-that-riders-will-recognize/ , https://www.bozokmedia.com/en/entertainment/2026/12/03/gta-6-s-motorcycles-deliver-uncannily-real-riding-mechanics-461159/ |
| One high-speed bump can still throw riders (GameSpot via search summary) vs "no longer catapults" riders (BozokMedia). **These contradict each other** [uncertain]. | - | same |

## 8. Quick tuning targets for VILA (derived, check against our own units)

| Target | GTA V value | Basis |
|---|---|---|
| Sport bike top speed (fully upgraded) | 217 km/h = 60.4 m/s | Bati, section 4 |
| Dirt bike top speed | 182-192 km/h = 50.7-53.4 m/s | Manchez/Sanchez |
| Max lean, sport | 38 deg (Akuma 42) | fMaxBankAngle |
| Max lean, dirt | 37.5-40 deg | fMaxBankAngle |
| Rider body lean cap | 38 deg | fFullAnimAngle |
| Steering lock | 36-45 deg (Hakuchou 24) | fSteeringLock |
| Peak grip | ~2.15-2.32 g, peak at 11.25 deg slip | fTractionCurveMax, Lateral / 2 |
| Brake split | 60-65% front | fBrakeBiasFront |
| Gear shift time | ~0.3-0.45 s (0.9 s / 2-3) [derived from the "1 = ~0.9 s" rule] | GTAMODS |
| Suspension travel | +0.15-0.21 m up, -0.15-0.20 m down | limits |
| Mass | 190-250 kg (bike, no rider) | fMass |
| Gravity | 9.8 m/s^2 | SET_GRAVITY_LEVEL |
| Motorbike hop | none (fJumpForce 0) | section 2 |
| In-air | self-levelling on, yaw steer -2.5, pitch by lean force ~12-14 | section 2, 3 |
