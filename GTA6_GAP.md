# VILA vs the GTA VI benchmark (graphics, physics, NPCs, cars)

Benchmark = what GTA VI's public trailers show (Leonida/Vice City): dense, lived-in streets; realistic
global lighting and reflections; huge crowds with individual behaviour; detailed, damageable cars;
weather; a seamless world. VILA is a browser game (WebGL2), so the bar is "the same ingredients at
web scale". Status as of 2 Dec 2026, verified headless on the live build.

| Area | GTA VI hallmark | VILA now | Gap |
|---|---|---|---|
| World fidelity | Real-feeling city, every block detailed | **Real** VRSA: OSM streets, LiDAR heights/terrain, aerial-photo roofs, Mapillary wall colours, 34k real trees, landmarks, marina boats | Small: interiors of shops, more façade variety |
| Lighting | Ray-traced GI, soft shadows, bounce light | HDR sky (real photos), sun from a solar model, continuous day/night, bounce fill, GTAO, bloom, colour grade | Medium: no GI/ray-traced reflections (screen-space at best on web) |
| Reflections | Wet streets mirror neon, glass reflects city | Screen-space reflections on river, marina and roads (on when water is ahead or it rains), env-map reflections, puddles | Small-medium: SSR costs ~15 fps, so it is situational; glass shows env only |
| Weather | Storms, wet surfaces, wind | Rain with wet/puddled ground, overcast sky, haze | Medium: no lightning, wind gusts, wet-dry by surface |
| Night | Neon, signage, car light trails | Street lamps with pools + halos, lit windows, headlights | Medium: no neon/shop signs glowing, no light trails |
| Vegetation | Dense, wind-animated | Instanced, wind-animated, LOD impostors | Small |
| Crowds | Hundreds, varied, reactive | 60 realistic clothed humans (4 garments), walk/jog/flee, knock-down | Medium: count, behaviours (sitting, talking, phones), faces |
| Player | Detailed, many animations | Realistic body, clothes, hair, walk/sprint/punch/drive, pistol aim (RMB) + shoot (LMB) with muzzle flash and hits | Small-medium: no climb/vault |
| Car physics | Weight, suspension, drifts | Ray-cast vehicle, body roll/pitch, handbrake drift, skids + smoke | Small |
| Car damage | Deformation, glass, parts | Body dents, glass shards, bumper/trim pieces fly off and stay on the road | Small: parts are generic, not torn from the mesh |
| Traffic | Dense, rule-following, reactive | 30 cars, junction routing, one-ways, follow distance, recycling | Medium: no signals/lane changes, no reaction to crashes |
| Police | Escalating response | Wanted stars, physics police chase, roadblocks from 3 stars, escape cools heat | Small-medium: no arrests on foot, no helicopters |
| Performance | 30/60 on console | 60 fps (RTX 3070 Ti), ~11 s load live | OK |

## Biggest gaps, in order of visual impact
1. ~~Reflections~~ (done: situational SSR on water and wet roads).
2. ~~Night neon / glowing shop signs~~ (done: every real shop sign lights up after dark, 4 sign colours).
3. Crowd behaviours: ~~idle chatting groups~~ (done: pairs talking outside real cafés/shops); still to do: sitting, phones, more people.
4. ~~Glass breaking~~ (done: glass shards burst on hard impacts and settle on the road); detached parts still to do.
5. Traffic lights: not applicable (OSM has no signals in the playable VRSA area; the town runs on roundabouts and give-ways). Lane changes still to do.
