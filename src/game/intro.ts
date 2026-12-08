// The intro cutscene ("Fronteira", a CONCEPT: plays only with ?intro in the URL). Night, heavy rain: the E46 comes
// over the Ponte Internacional do Guadiana from Spain, a hard cut into town, down the Avenida da República, into
// Rua 5 de Outubro and onto the praça, where he gets out (the get-out sequence from player.ts), lights a cigar and
// she's waiting for him there: a short talk in the rain (voiced in pt-PT, subtitled: public/assets/cine/marina, made
// by tools/talk-voices.py), she walks off, and the camera swings round into the normal game camera. No credits.
//
// Everything is in-engine and live: the real car physics drive it (a path follower feeds car.drive() the same
// throttle / brake / steer object the keyboard does), so the engine sound, revs, lights, spray and skids are the
// game's own. The director owns the camera after the game's camera code has run each frame (main.ts), so the
// cockpit keeps posing the driver in his seat. Cuts hide the two teleports (bridge -> town) and the stand-up.
import * as THREE from 'three';
import type { Car, DriveInput } from '../sim/vehicle';
import type { Player, FootCam, CarSeqHost } from '../sim/player';
import type { SkySystem } from '../world/sky';
import type { Weather } from '../world/weather';
import type { Input } from '../core/input';
import { ponteDeckY } from '../world/landmarks/ponteGuadiana';
import { Letterbox } from '../ui/letterbox';

export interface IntroDeps {
  camera: THREE.PerspectiveCamera;
  car: Car;
  carSeq: CarSeqHost;
  player: Player;
  footCam: FootCam;
  sky: SkySystem;
  weather: Weather;
  input: Input;
  heightAt: (x: number, z: number) => number;
  /** the weather the player chose (index, or null = automatic): put back at the end */
  weatherAfter: () => number | null;
  /** the tail lights' glow in the rain (main.ts tailGain): side-on it shows through the bodywork as a red disc */
  setTailGain: (k: number) => void;
  /** the headlight beams' strength in the rain (main.ts beamGain): head-on they white the frame out */
  beamGain: { get(): number; set(k: number): void };
  /** where the other character goes */
  scene: THREE.Object3D;
  /** the woman he meets (one of the crowd's people, crowd.ts makeCrowdPerson) */
  npc?: () => Promise<Npc>;
  /** the voice lines' folder (lines.json + the .ogg files) */
  linesUrl: string;
  /** the voices' volume (the game's effects channel) */
  voiceGain: () => number;
}

export interface Npc { object: THREE.Group; mixer: THREE.AnimationMixer; action(name: string): THREE.AnimationAction | null; walkSpeed: number }
interface Line { who: 'him' | 'her'; text: string; file: string; dur: number; env: number[]; at: number; audio: HTMLAudioElement | null }
/** a jaw bone and what it was before this frame's opening (the hero's clips move it, hers don't) */
interface Jaw { bone: THREE.Object3D; base: THREE.Quaternion; wrote: THREE.Quaternion }
/** pause before each line (s): the beat before "Havia polícia", the one before "Da última vez", before "Às três" */
const GAP = [0, 1.4, 0.55, 0.5, 0.7, 0.45, 0.55, 0.9, 0.8, 1.3, 0.6];
/** the camera on each line: shot / reverse shot over the shoulder, close-ups on the lines that matter */
const LINE_SHOT = ['two', 'otsHim', 'otsHer', 'otsHim', 'closeHer', 'otsHim', 'otsHer', 'closeHim', 'closeHer', 'closeHim', 'two'];
/** the jaw: opens about its local z (Rocketbox Bip01 MJaw), up to this many radians on a loud syllable. Him only a
 *  little (he talks round the cigar): his refitted face (tools/hero) left the teeth and the inside of the mouth where
 *  the stock head had them, so opened wide the misplaced inside showed through (Diogo: 'the texture is bugged'). */
const JAW_AXIS = new THREE.Vector3(0, 0, 1);
const JAW_MAX = { him: 0.035, her: 0.12 };

type V3 = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (u: number) => u * u * (3 - 2 * u);
const easeIO = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const _q = new THREE.Quaternion();
function findJaw(root: THREE.Object3D): Jaw | null {
  let bone: THREE.Object3D | null = null;
  root.traverse((o) => { if (!bone && /MJaw$/.test(o.name)) bone = o; });
  if (!bone) return null;
  const b = bone as THREE.Object3D;
  return { bone: b, base: b.quaternion.clone(), wrote: new THREE.Quaternion(NaN, NaN, NaN, NaN) };
}

// ---- the bridge: its axis (ponteGuadiana.ts A0 -> A1), the westbound lane at t = -3.5 m (north of the axis) ----
const AX0 = -1176.3, AZ0 = -4774.845, AZ1 = -4770.975, ALEN = 1120;
const axisZ = (x: number) => AZ0 + ((x - AX0) / ALEN) * (AZ1 - AZ0);
/** a point on the bridge: station x, height over the road, t metres south of the axis */
const B = (x: number, dy: number, t: number) => v3(x, ponteDeckY(x) + dy, axisZ(x) + t);

// ---- the town route: Avenida da República southbound (right lane), right into Rua 5 de Outubro, onto the praça ----
const AVENIDA: [number, number][] = [[81, -113], [96, -55], [97, -53], [114, 11]];
const RUA5: [number, number][] = [[114, 11], [78, 21], [52, 28], [44, 27.5], [33, 23.5]];
/** a polyline moved `off` metres to the right of its direction of travel */
function rightOf(pts: [number, number][], off: number): [number, number][] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / n) * off, p[1] + (dx / n) * off];   // right of (dx, dz) is (-dz, dx)
  });
}

interface Route { pts: THREE.Vector2[]; speed: number[]; len: number[] }
function route(pts: [number, number][], speed: number[]): Route {
  const P = pts.map(([x, z]) => new THREE.Vector2(x, z));
  const len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  return { pts: P, speed, len };
}

const BRIDGE = route([[-60, axisZ(-60) - 3.5], [-1170, axisZ(-1170) - 3.5]], [29, 29]);
const AV = rightOf(AVENIDA, 1.8);
const TOWN_PTS: [number, number][] = [AV[0], AV[1], AV[2], [AV[2][0] + (AV[3][0] - AV[2][0]) * 0.72, AV[2][1] + (AV[3][1] - AV[2][1]) * 0.72], ...RUA5];
// speeds at each point: cruising down the Avenida, slow for the right turn, rolling onto the praça, stop
const TOWN = route(TOWN_PTS, [15, 15, 15, 15, 8, 10, 8, 5, 0]);
/** where the town drive starts: on the Avenida's first leg, 62% of the way down */
const TOWN_START = (() => { const a = TOWN.pts[0], b = TOWN.pts[1]; return a.clone().lerp(b, 0.42); })();

// ---- timeline (seconds; the car starts on the bridge at t = 0, the black pre-roll runs from -PRE) ----
const PRE = 3.2;
const T = {
  pylon: 0, carGo: 2.4, lights: 6.2, track: 11.8, inside: 16.8, avenida: 21.6, chase: 27.4, arrive: 34.4, out: 39.4,
  cigar: 44.0, close: 49.2, handoff: 53.2, end: 56.2,
  /** she turns and walks off (set from the lines once they're loaded; no lines = no talk) */
  walk: 1e9,
};

type CamPose = { pos: V3; look: V3; fov: number; roll?: number; shake?: number };

export class Intro {
  active = false;
  /** the drive input the director wants this frame (main.ts hands it to car.drive) */
  readonly drive: DriveInput & { tuck: boolean } = { throttle: 0, brake: 0, steer: 0, handbrake: false, tuck: false };
  t = -PRE;
  private bars: Letterbox | null = null;
  private fired = new Set<string>();
  private lookS = new THREE.Vector3();   // damped look target (operator-panned shots)
  private posS = new THREE.Vector3();    // damped position (the chase)
  private shot = '';
  private handFrom: { pos: V3; q: THREE.Quaternion; fov: number } | null = null;
  private exitDone = false;
  private beam0 = 0;
  /** x the bloom's strength this frame (main.ts applies it while the intro plays) */
  bloomK = 1;
  /** the talk: the lines on the timeline, her, where they stand */
  private lines: Line[] | null = null;
  private her: Npc | null = null;
  private herAct: THREE.AnimationAction | null = null;
  private herTail = 0;
  private spot: { P: V3; Q: V3; dir: V3; side: V3; off: V3 } | null = null;
  private jaws: { him: Jaw | null; her: Jaw | null } = { him: null, her: null };

  constructor(private d: IntroDeps) {}

  start() {
    const { car, player, sky, weather } = this.d;
    this.active = true;
    this.t = -PRE;
    this.bars ??= new Letterbox();
    this.bars.show(true);
    this.bars.black(1);
    this.d.setTailGain(0.3);
    this.beam0 = this.d.beamGain.get();
    this.d.beamGain.set(this.beam0 * 0.35);
    void sky.apply(6);          // night
    weather.set(4);             // heavy rain (and the odd strike)
    // he starts at the wheel, cigar off (he lights it on the praça)
    (player as unknown as { smokingOn: boolean }).smokingOn = false;
    player.seatIn(car.root);
    this.placeOnBridge();
    this.loadTalk();
  }

  /** The lines (timed from the cigar on) and her: both load while the car crosses the bridge. */
  private loadTalk() {
    void fetch(this.d.linesUrl + 'lines.json').then((r) => r.json()).then((ls: Omit<Line, 'at' | 'audio'>[]) => {
      let at = T.cigar + 3.4;
      this.lines = ls.map((l, i) => {
        if (i) at += GAP[i] ?? 0.6;
        let audio: HTMLAudioElement | null = null;
        try { audio = new Audio(this.d.linesUrl + l.file); audio.preload = 'auto'; } catch { audio = null; }
        const line = { ...l, at, audio };
        at += l.dur;
        return line;
      });
      T.walk = at + 0.5; T.close = T.walk + 3.2; T.handoff = T.close + 4.0; T.end = T.handoff + 3.0;
    }).catch(() => { this.lines = null; });
    void this.d.npc?.().then((n) => {
      this.her = n;
      n.object.visible = false;
      this.d.scene.add(n.object);
      this.jaws.her = findJaw(n.object);
    }).catch(() => { this.her = null; });
  }

  /** Her mark: two metres out from him on the open side (away from the car), facing him. */
  private placeHer() {
    const pl = this.d.player, P = pl.position().clone();
    const c = this.d.car.position, away = v3(P.x - c.x, 0, P.z - c.z);
    if (away.lengthSq() < 1e-4) away.set(Math.sin(pl.heading), 0, Math.cos(pl.heading));
    away.normalize();
    const Q = P.clone().addScaledVector(away, 2.05);
    Q.y = this.d.heightAt(Q.x, Q.z);
    // she leaves across the open praça, toward the obelisk (straight on, she walked into a shop door)
    const off = v3(6.3 - Q.x, 0, 4.15 - Q.z).normalize();
    this.spot = { P, Q, dir: away, side: v3(-away.z, 0, away.x), off };
    this.jaws.him = findJaw(pl.mesh);
    const n = this.her;
    if (!n) return;
    n.object.position.copy(Q);
    n.object.rotation.y = Math.atan2(-away.x, -away.z);
    n.object.visible = true;
    this.herPlay('Idle_Loop', 0);
  }

  private herPlay(name: string, fade = 0.35) {
    const a = this.her?.action(name);
    if (!a || a === this.herAct) return;
    a.reset().play();
    if (this.herAct) a.crossFadeFrom(this.herAct, fade, false);
    this.herAct = a;
  }

  /** the line being spoken at t (with how far into it), or null */
  private speaking(t: number) {
    for (const l of this.lines ?? []) if (t >= l.at && t < l.at + l.dur) return { l, k: t - l.at };
    return null;
  }

  /** Her each frame: idle, talking while she speaks, and walking off at the end (on after the hand-off too). */
  private updateHer(dt: number) {
    const n = this.her;
    if (!n || !n.object.visible) return;
    n.mixer.update(dt);
    const t = this.t, sp = this.spot;
    if (t >= T.walk && sp) {
      if (this.herAct !== n.action('Walk_Loop')) n.object.rotation.y = Math.atan2(sp.off.x, sp.off.z);
      this.herPlay('Walk_Loop', 0.25);
      const o = n.object.position;
      o.addScaledVector(sp.off, n.walkSpeed * dt);
      o.y = this.d.heightAt(o.x, o.z);
    } else {
      const s = this.speaking(t);
      this.herPlay(s?.l.who === 'her' ? 'Idle_Talking_Loop' : 'Idle_Loop');
    }
  }

  /** Voices: each line starts on its time; subtitles from just before to a moment after. */
  private updateTalk() {
    const t = this.t;
    let sub: string | null = null;
    for (const l of this.lines ?? []) {
      if (t >= l.at && !this.fired.has('line:' + l.file)) {
        this.fired.add('line:' + l.file);
        if (l.audio) { l.audio.volume = Math.min(1, Math.max(0, this.d.voiceGain())); void l.audio.play().catch(() => {}); }
      }
      if (t >= l.at - 0.05 && t < l.at + l.dur + 0.35) sub = l.text;
    }
    this.bars?.say(t < T.walk + 0.2 ? sub : null);
  }

  /** The speaker's jaw follows the voice (the line's envelope, 30 a second); the other's stays shut. */
  private moveJaws() {
    const s = this.speaking(this.t);
    for (const who of ['him', 'her'] as const) {
      const j = this.jaws[who];
      if (!j) continue;
      let open = 0;
      if (s && s.l.who === who) { const e = s.l.env, i = s.k * 30, a = Math.floor(i); open = (e[a] ?? 0) + ((e[a + 1] ?? 0) - (e[a] ?? 0)) * (i - a); }
      if (!j.bone.quaternion.equals(j.wrote)) j.base.copy(j.bone.quaternion);   // the clip set it this frame: open from there
      j.bone.quaternion.copy(j.base).multiply(_q.setFromAxisAngle(JAW_AXIS, open * JAW_MAX[who]));
      j.wrote.copy(j.bone.quaternion);
    }
  }

  private placeOnBridge() {
    const p = BRIDGE.pts[0];
    this.d.car.teleport(v3(p.x, ponteDeckY(p.x) + 0.7, p.y), -Math.PI / 2);
    this.d.car.gear = 1;
  }

  /** Teleport the car onto a route point already rolling at `speed` (behind a cut). */
  private launch(x: number, z: number, heading: number, speed: number, y = this.d.heightAt(x, z)) {
    const { car } = this.d;
    car.teleport(v3(x, y + 0.75, z), heading);
    const vel = { x: Math.sin(heading) * speed, y: 0, z: Math.cos(heading) * speed };
    car.body.setLinvel(vel, true);
    // and it already was going that fast: otherwise the crash check reads 0 -> speed as a hit (dents, ejection)
    const cv = car as unknown as { prevVel: V3; stepVel: V3 };
    cv.prevVel.set(vel.x, vel.y, vel.z); cv.stepVel.set(vel.x, vel.y, vel.z);
    const ray = (car as unknown as { ray: { wheels: { ws: number; driven: boolean }[] } | null }).ray;
    if (ray) for (const w of ray.wheels) if (w.driven) w.ws = speed;
    car.gear = speed > 22 ? 4 : speed > 15 ? 3 : 2;
  }

  /** Called at the top of the frame, before the game reads its input. */
  update(dt: number) {
    if (!this.active) {
      // after the hand-off she keeps walking away for a while, then goes
      if (this.her?.object.visible && (this.herTail -= dt) > 0) { this.t += dt; this.updateHer(dt); }
      else if (this.her?.object.visible) { this.her.object.visible = false; this.her.object.removeFromParent(); }
      return;
    }
    const inp = this.d.input as unknown as { down: Set<string>; hits: Set<string> };
    const skip = inp.hits.has('Enter') || inp.hits.has('Escape') || inp.hits.has('NumpadEnter');
    // the player's keys and mouse do nothing while it plays
    inp.hits.clear(); inp.down.clear();
    this.d.input.mouseDX = 0; this.d.input.mouseDY = 0; this.d.input.wheel = 0; this.d.input.mouseDown = false;
    if (skip && this.t < T.handoff) { this.skipToEnd(); return; }
    this.t += dt;
    const t = this.t;

    this.events(t);
    // black: the pre-roll, a fade in at 0, dips at the hard cuts (one frame) handled by the cut itself
    const blk = t < 0 ? 1 : t < 1.6 ? 1 - ease(t / 1.6) : 0;
    this.bars!.black(blk);

    // the drive
    if (t < T.avenida) this.follow(BRIDGE, dt);
    else if (t < T.out) this.follow(TOWN, dt);
    else { Object.assign(this.drive, { throttle: 0, brake: 1, steer: 0, handbrake: true }); }
    if (t < T.carGo) Object.assign(this.drive, { throttle: 0, brake: 1, steer: 0, handbrake: true });

    this.updateHer(dt);
    this.updateTalk();

    if (t >= T.end) this.finish();
  }

  private once(k: string, at: number, fn: () => void) { if (this.t >= at && !this.fired.has(k)) { this.fired.add(k); fn(); } }

  private events(t: number) {
    const { player } = this.d;
    // the car comes off the Spanish end already at speed (a standing start in the wet is too slow for the shots)
    this.once('go', T.carGo, () => { const p = BRIDGE.pts[0]; this.launch(p.x, p.y, -Math.PI / 2, 22, ponteDeckY(p.x)); });
    this.once('town', T.avenida, () => {
      const a = TOWN.pts[0], b = TOWN.pts[1];
      this.launch(TOWN_START.x, TOWN_START.y, Math.atan2(b.x - a.x, b.y - a.y), 14.5);
    });
    this.once('out', T.out, () => {
      player.exitCar(this.d.carSeq, () => { this.exitDone = true; });
    });
    this.once('turn', T.cigar, () => {
      // behind the cut: standing a step from the door, turned toward the obelisk
      const p = player.position();
      const h = Math.atan2(6.3 - p.x, 4.15 - p.z);
      if (!this.exitDone) { (player as unknown as { cs: unknown }).cs = null; this.d.carSeq.openDoor(0); }
      player.spawnAt(v3(p.x, this.d.heightAt(p.x, p.z), p.z), h);
      player.sync(1);
    });
    this.once('cigar', T.cigar + 0.5, () => { player.useCigar(); });
    this.once('her', T.cigar, () => this.placeHer());
    // "Demoraste." comes from behind him; on the cut after it he has turned to her
    if (this.lines) this.once('face', this.lines[0].at + this.lines[0].dur + 0.15, () => {
      const sp = this.spot; if (!sp) return;
      const h = Math.atan2(sp.dir.x, sp.dir.z), pv = player as unknown as { facing: number; vis: { f0: number; f1: number } };
      pv.facing = h; pv.vis.f0 = pv.vis.f1 = h; player.mesh.rotation.y = h;
    });
    this.once('handoff', T.handoff, () => {
      this.d.footCam.behind(player.heading, player.camTarget());
      this.bars!.bars(false);
    });
  }

  // ---- the path follower: pure pursuit for the steering, a P controller on speed, a braking curve to the end ----
  private follow(r: Route, _dt: number) {
    const { car } = this.d;
    const p = new THREE.Vector2(car.position.x, car.position.z);
    const v = car.speed;
    // nearest point on the route (segment + distance along)
    let best = Infinity, bi = 0, bu = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], ab = b.clone().sub(a), L2 = ab.lengthSq() || 1;
      const u = clamp01(p.clone().sub(a).dot(ab) / L2);
      const q = a.clone().addScaledVector(ab, u), dd = q.distanceToSquared(p);
      if (dd < best) { best = dd; bi = i; bu = u; }
    }
    const s = r.len[bi - 1] + (r.len[bi] - r.len[bi - 1]) * bu, total = r.len[r.len.length - 1];
    const at = (ss: number) => {
      ss = Math.min(total, Math.max(0, ss));
      let i = 1; while (i < r.len.length - 1 && r.len[i] < ss) i++;
      const u = (ss - r.len[i - 1]) / ((r.len[i] - r.len[i - 1]) || 1);
      return { p: r.pts[i - 1].clone().lerp(r.pts[i], u), v: r.speed[i - 1] + (r.speed[i] - r.speed[i - 1]) * u };
    };
    const Ld = 5 + Math.abs(v) * 0.55;
    const tgt = at(s + Ld).p;
    const h = car.heading, fx = Math.sin(h), fz = Math.cos(h);
    const dx = tgt.x - p.x, dz = tgt.y - p.y;
    const alpha = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz);   // + = target to the right (x east, z south)
    const delta = Math.atan((2 * 2.72 * Math.sin(alpha)) / Math.max(Ld, 1));
    const lock = 0.6 / (1 + Math.abs(v) / 18);
    this.drive.steer = THREE.MathUtils.clamp(-delta / lock, -1, 1);   // the car's steer: + = left
    // speed: the profile, and never faster than lets it stop at the end (4.5 m/s^2)
    const left = total - s;
    let vt = Math.min(at(s + Math.abs(v) * 0.8).v, at(s).v);
    vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * 4.5 * (left - 0.5))));
    const e = vt - v;
    this.drive.throttle = e > 0 ? THREE.MathUtils.clamp(e * 0.45, 0, 1) : 0;
    this.drive.brake = e < -0.8 ? THREE.MathUtils.clamp(-e * 0.35, 0, 1) : 0;
    this.drive.handbrake = left < 0.8 && Math.abs(v) < 0.6;
    if (this.drive.handbrake) { this.drive.brake = 1; this.drive.throttle = 0; }
  }

  // ---- the camera: called after the game's own camera code, so it simply takes over the camera ----
  camera(dt: number) {
    if (!this.active) return;
    const cam = this.d.camera, t = this.t;
    if (t >= T.cigar) {
      // the ember: a dot, not a pink disc, this close (player.ts drives it hot for the lighting move)
      const em = (this.d.player as unknown as { ember: THREE.MeshStandardMaterial | null }).ember;
      if (em) em.emissiveIntensity = Math.min(em.emissiveIntensity, t >= T.close || this.shot.startsWith('close') ? 0.5 : t >= T.cigar + 3 ? 0.9 : 1.6);
    }
    this.moveJaws();
    if (t >= T.handoff) { this.handoff(); return; }
    const pose = this.pose(t, dt);
    cam.position.copy(pose.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(pose.look);
    // a hand-held operator: slow drift, two octaves, never a jitter
    const sh = (pose.shake ?? 0.25) * (Math.PI / 180);
    if (sh > 0) {
      cam.rotateY(sh * (Math.sin(t * 0.83 + 1.3) * 0.7 + Math.sin(t * 2.11 + 0.4) * 0.3));
      cam.rotateX(sh * (Math.sin(t * 0.67 + 2.1) * 0.7 + Math.sin(t * 1.93 + 3.3) * 0.3));
    }
    if (pose.roll) cam.rotateZ(pose.roll);
    cam.fov = pose.fov;
    cam.zoom = 1;
    cam.updateProjectionMatrix();
    this.beamsFor(cam.position);
    this.handFrom = { pos: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
  }

  /** The headlight beams scatter in the rain (core/beams.ts): looking into them from in front of the car, that haze
   *  hazes the frame, and the bloom of the lamps whites it out. Side-on and from behind they stay at the intro's level; the further in front of the
   *  car the camera sits, the more they're turned down. */
  private beamsFor(p: V3) {
    const c = this.d.car, h = c.heading;
    const dx = p.x - c.root.position.x, dz = p.z - c.root.position.z, l = Math.hypot(dx, dz) || 1;
    const front = (Math.sin(h) * dx + Math.cos(h) * dz) / l;   // 1 = dead ahead of the car, -1 = behind
    const k = THREE.MathUtils.smoothstep(front, 0.2, 0.85);
    this.d.beamGain.set(this.beam0 * THREE.MathUtils.lerp(0.35, 0.04, k));
    // and the bloom: the lamps' bloom is the white-out head-on (beams alone barely change it); 30% keeps the mist
    this.bloomK = THREE.MathUtils.lerp(1, 0.3, k);
  }

  private carL(x: number, y: number, z: number): V3 {
    const c = this.d.car;
    c.root.updateMatrixWorld();
    return c.root.localToWorld(v3(x, c.groundY + y, z));
  }

  private damp(cur: V3, to: V3, rate: number, dt: number, snap: boolean) {
    if (snap) cur.copy(to); else cur.lerp(to, 1 - Math.exp(-rate * dt));
    return cur;
  }

  private pose(t: number, dt: number): CamPose {
    const car = this.d.car;
    const cut = (name: string) => { const s = this.shot !== name; this.shot = name; return s; };
    const carC = () => car.position.clone().add(v3(0, 0.55, 0));
    if (t < T.lights) {
      // 1. under the pylon, craning down the stays to the lane, where headlights grow in the spray
      cut('pylon');
      const u = easeIO(clamp01(t / (T.lights - 0.4)));
      const p0 = B(-196, 64, -18), p1 = B(-209, 22, -14.5), p2 = B(-221, 2.6, -11.2);
      const l0 = B(-244.5, 70, 0), l1 = B(-232, 30, -4), l2 = B(-120, 1.2, -3.5);
      const pos = u < 0.5 ? p0.clone().lerp(p1, ease(u * 2)) : p1.clone().lerp(p2, ease(u * 2 - 1));
      const look = u < 0.5 ? l0.clone().lerp(l1, ease(u * 2)) : l1.clone().lerp(l2, ease(u * 2 - 1));
      return { pos, look, fov: 52 - 12 * u, shake: 0.12 };
    }
    if (t < T.track) {
      // 2. low on the lane edge, long lens: the car comes out of the spray and blows past; the operator whips round
      const snap = cut('lights');
      const pos = B(-256, 0.42, -6.1);
      const look = this.damp(this.lookS, carC().addScaledVector(v3(-1, 0, 0), 2.5), 7, dt, snap);
      return { pos, look, fov: 24 + 10 * ease(clamp01((t - T.lights) / 5)), shake: 0.18 };
    }
    if (t < T.inside) {
      // 3. tracking alongside at speed, median side, the pylon and its stays sliding past behind
      cut('track');
      const u = clamp01((t - T.track) / (T.inside - T.track));
      const pos = this.carL(4.4 - 0.3 * u, 1.05, 1.8 - 3.2 * ease(u));
      const look = this.carL(0, 0.75, 0.9 - 0.8 * u);
      return { pos, look, fov: 40, shake: 0.35, roll: -0.012 };
    }
    if (t < T.avenida) {
      // 4. inside, from the passenger seat: the driver in profile, then the road ahead through the screen
      cut('inside');
      const u = ease(clamp01((t - T.inside - 1.2) / 2.8));
      const pos = this.carL(-0.38, 1.12, -0.42);
      const look = this.carL(0.38, 1.08, -0.1).lerp(this.carL(0.15, 1.0, 8), u);
      return { pos, look, fov: 56, shake: 0.3 };
    }
    if (t < T.chase) {
      // 5. town. Low on the riverside edge of the Avenida, long lens up the wet road: the car comes at us and past
      const snap = cut('avenida');
      const pos = v3(111.2, this.d.heightAt(111.2, -9) + 0.55, -9);
      const look = this.damp(this.lookS, carC(), 6, dt, snap);
      return { pos, look, fov: 30, shake: 0.2 };
    }
    if (t < T.arrive) {
      // 6. the low chase: behind and a little off the left wheel, lagging through the right turn
      const snap = cut('chase');
      const want = this.carL(0.9, 0.78, -5.6);
      const pos = this.damp(this.posS, want, 5, dt, snap);
      const look = this.damp(this.lookS, this.carL(0, 0.9, 4), 8, dt, snap);
      return { pos, look, fov: 48, shake: 0.4 };
    }
    if (t < T.out) {
      // 7. wide across the praça (the obelisk's base at the edge of frame): the car rolls in and stops by the Câmara
      const snap = cut('arrive');
      const u = ease(clamp01((t - T.arrive) / (T.out - T.arrive)));
      // north of where it stops, side on: it rolls in across the frame and pulls up; the beams never face the lens
      const pos = v3(41.5 - 1.5 * u, this.d.heightAt(41, 18.5) + 1.05 - 0.1 * u, 18.2 + 0.6 * u);
      void snap;
      // a slow, set pan from the mouth of Rua 5 de Outubro to where it pulls up (the car crosses into it)
      const look = v3(51, 0, 27).lerp(v3(39.5, 0, 25.4), ease(clamp01((t - T.arrive) / 4.2)));
      look.y = this.d.heightAt(look.x, look.z) + 0.85;
      return { pos, look, fov: 40 - 5 * u, shake: 0.15 };
    }
    if (t < T.cigar) {
      // 8. low behind the car on the driver's side: the door opens and he gets out into the rain
      cut('out');
      const u = ease(clamp01((t - T.out) / (T.cigar - T.out)));
      const pos = this.carL(2.7 + 0.2 * u, 0.6, -4.4 + 0.4 * u);
      const look = this.carL(1.35, 1.0 + 0.15 * u, 0.2);
      return { pos, look, fov: 40, shake: 0.22 };
    }
    // 9-10. on foot: framed off his own position and heading (he faces the obelisk)
    const pl = this.d.player, pp = pl.position(), h = pl.heading;
    const fwd = v3(Math.sin(h), 0, Math.cos(h)), left = v3(Math.cos(h), 0, -Math.sin(h));
    const head = pp.clone().add(v3(0, 1.6, 0));
    const L = this.lines, cut0 = L && this.spot ? L[0].at + L[0].dur + 0.15 : T.close;
    if (t < Math.min(T.close, cut0)) {
      // 9. medium, three-quarter front: he lights the cigar under the lamps
      cut('cigar');
      const u = ease(clamp01((t - T.cigar) / (Math.min(T.close, cut0 + 1.5) - T.cigar)));
      const pos = pp.clone().addScaledVector(fwd, 2.25 - 0.35 * u).addScaledVector(left, 0.95).add(v3(0, 1.45, 0));
      const look = pp.clone().add(v3(0, 1.38 + 0.12 * u, 0)).addScaledVector(left, 0.12);
      return { pos, look, fov: 34, shake: 0.28 };
    }
    if (L && this.spot && t < T.close) return this.talkShot(t, cut, cut0);
    // 10. close-up, a slow push in on his face
    cut('close');
    const u = ease(clamp01((t - T.close) / (T.handoff - T.close)));
    const pos = head.clone().addScaledVector(fwd, 1.25 - 0.3 * u).addScaledVector(left, -0.45 + 0.1 * u).add(v3(0, -0.02, 0));
    return { pos, look: head.clone().add(v3(0, -0.02, 0)), fov: 27, shake: 0.18 };
  }

  /** 9b. the talk: a two-shot, over-the-shoulder shot / reverse shot, close-ups, all on one side of the line between
   *  them; then from behind him as she walks off into the rain. */
  private talkShot(t: number, cut: (n: string) => boolean, cut0: number): CamPose {
    const L = this.lines!, sp = this.spot!;
    const { dir, side } = sp;
    const H = this.d.player.position().clone().add(v3(0, 1.62, 0));
    const her = this.her?.object.position ?? sp.Q;
    const S = her.clone().add(v3(0, 1.5, 0)), S0 = sp.Q.clone().add(v3(0, 1.5, 0));
    let name = 'two', a = cut0, b = L.length > 1 ? L[1].at - 0.3 : T.walk;
    if (t >= T.walk) { name = 'walk'; a = T.walk; b = T.close; }
    else for (let i = 1; i < L.length; i++) if (t >= L[i].at - 0.3) { name = LINE_SHOT[i] ?? 'two'; a = L[i].at - 0.3; b = i + 1 < L.length ? L[i + 1].at - 0.3 : T.walk; }
    cut(name + ':' + a.toFixed(2));
    const u = ease(clamp01((t - a) / Math.max(0.5, b - a)));
    const mid = H.clone().lerp(S0, 0.5);
    switch (name) {
      case 'otsHim': {   // over her shoulder onto him
        const pos = S0.clone().addScaledVector(dir, 0.95).addScaledVector(side, 0.56).add(v3(0, 0.06, 0)).lerp(H, 0.05 * u);
        return { pos, look: H.clone().addScaledVector(side, -0.1).add(v3(0, -0.04, 0)), fov: 30, shake: 0.2 };
      }
      case 'otsHer': {   // over his shoulder onto her
        const pos = H.clone().addScaledVector(dir, -0.95).addScaledVector(side, 0.56).add(v3(0, 0.02, 0)).lerp(S0, 0.05 * u);
        return { pos, look: S.clone().addScaledVector(side, -0.1).add(v3(0, -0.04, 0)), fov: 30, shake: 0.2 };
      }
      case 'closeHim': {
        const pos = H.clone().addScaledVector(dir, 1.1 - 0.15 * u).addScaledVector(side, 0.4).add(v3(0, -0.04, 0));
        return { pos, look: H.clone().add(v3(0, -0.03, 0)), fov: 26, shake: 0.16 };
      }
      case 'closeHer': {
        const pos = S0.clone().addScaledVector(dir, -1.1 + 0.15 * u).addScaledVector(side, 0.4).add(v3(0, -0.02, 0));
        return { pos, look: S.clone().add(v3(0, -0.03, 0)), fov: 26, shake: 0.16 };
      }
      case 'walk': {     // behind him, past his shoulder: she goes off into the rain
        const pos = H.clone().addScaledVector(dir, -2.4).addScaledVector(side, 1.3).add(v3(0, -0.1, 0));
        return { pos, look: S.clone().lerp(H, 0.25).add(v3(0, -0.15, 0)), fov: 36 - 4 * u, shake: 0.2 };
      }
      default: {         // the two of them in profile, the car behind him
        const pos = mid.clone().addScaledVector(side, 3.5 - 0.3 * u).add(v3(0, -0.15, 0));
        return { pos, look: mid.clone().add(v3(0, -0.2, 0)), fov: 34, shake: 0.22 };
      }
    }
  }

  /** 11. from the close-up round into the game's own camera (already placed by the game this frame). */
  private handoff() {
    const cam = this.d.camera, f = this.handFrom;
    if (!f) return;
    const k = easeIO(clamp01((this.t - T.handoff) / (T.end - T.handoff)));
    const gp = cam.position.clone(), gq = cam.quaternion.clone(), gf = cam.fov;
    // round him, not through him: orbit his head from the close-up to the game's camera (yaw the short way, the
    // radius bowed out a little mid-swing)
    const piv = this.d.player.position().clone().add(v3(0, 1.55, 0));
    const a = f.pos.clone().sub(piv), b = gp.clone().sub(piv);
    const ra = a.length(), rb = b.length();
    const ya = Math.atan2(a.x, a.z), yb = Math.atan2(b.x, b.z);
    let dy = yb - ya; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    const pa = Math.asin(THREE.MathUtils.clamp(a.y / ra, -1, 1)), pb = Math.asin(THREE.MathUtils.clamp(b.y / rb, -1, 1));
    const y = ya + dy * k, pt = pa + (pb - pa) * k, r = ra + (rb - ra) * k + Math.sin(Math.PI * k) * 0.6;
    cam.position.set(piv.x + Math.sin(y) * Math.cos(pt) * r, piv.y + Math.sin(pt) * r, piv.z + Math.cos(y) * Math.cos(pt) * r);
    cam.quaternion.copy(f.q).slerp(gq, k);
    cam.fov = f.fov + (gf - f.fov) * k;
    cam.updateProjectionMatrix();
  }

  private skipToEnd() {
    const { car, player } = this.d;
    // parked where the drive ends, him standing at the door, cigar lit
    const e = TOWN.pts[TOWN.pts.length - 1], b = TOWN.pts[TOWN.pts.length - 2];
    const h = Math.atan2(e.x - b.x, e.y - b.y);
    car.teleport(v3(e.x, this.d.heightAt(e.x, e.y) + 0.7, e.y), h);
    (player as unknown as { cs: unknown }).cs = null;
    // beside the driver's door (car frame x = +1.7: its left); worked out here, car.root only moves on the next step
    const dx = e.x + Math.cos(h) * 1.7, dz = e.y - Math.sin(h) * 1.7;
    player.spawnAt(v3(dx, this.d.heightAt(dx, dz), dz), h);
    (player as unknown as { smokingOn: boolean }).smokingOn = true;
    for (const l of this.lines ?? []) l.audio?.pause();
    if (this.her) { this.her.object.visible = false; this.her.object.removeFromParent(); }
    this.d.footCam.behind(player.heading, player.camTarget());
    this.finish();
  }

  private finish() {
    this.active = false;
    this.bars?.say(null);
    this.herTail = 12;
    this.bars?.hide();
    this.d.setTailGain(1);
    this.d.beamGain.set(this.beam0);
    this.d.weather.pick(this.d.weatherAfter());   // eased: the rain doesn't pop off at the hand-off
    Object.assign(this.drive, { throttle: 0, brake: 0, steer: 0, handbrake: false });
  }

  /** the voice lines on the timeline (recording: tools/intro-record.mjs mixes them into the MP4) */
  get talkLines() { return (this.lines ?? []).map((l) => ({ file: l.file, at: l.at, who: l.who })); }
  /** for tests / recording */
  get time() { return this.t; }
  get length() { return T.end; }
  get preroll() { return PRE; }
}
