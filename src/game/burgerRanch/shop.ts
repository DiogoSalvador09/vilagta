// Burger Ranch's counter: a worker stands behind the till; on foot in front of it "[E] Fazer pedido" opens the menu
// (the game waits while it's open, as at SULDRIVE):
//  - left / right (A / D) change section, up / down (W / S) choose, Enter buys, Esc or E closes;
//  - buying checks the money; what was bought appears on the red tray on the counter (the last 3 orders).
import * as THREE from 'three';
import type { Wallet } from '../dealership/dealership';
import type { BurgerSite } from '../../world/landmarks/burgerRanch';
import { MENU, type FoodItem } from './menu';
import { FoodMenu, eur2 } from '../../ui/foodMenu';
import { buildItem, renderThumbs } from '../../world/food/foodModels';
import { loadCrowd, makeCrowdPerson } from '../../sim/crowd';

interface Keys { pressed(code: string): boolean }
const REACH = 1.7;

export class BurgerShop {
  open = false;
  private sec = 0;
  private sel = 0;
  private thumbs: string[][] | null = null;
  private readonly ui = new FoodMenu(() => this.thumbs ?? (this.thumbs = MENU.map((s) => renderThumbs(s.items.map((i) => i.parts)))));
  readonly group = new THREE.Group();
  private readonly tray = new THREE.Group();
  private readonly orders: THREE.Group[] = [];
  private worker: { mixer: THREE.AnimationMixer; idle: THREE.AnimationAction | null; talk: THREE.AnimationAction | null; head: THREE.Object3D | null; cap: THREE.Object3D; capUp: number } | null = null;
  onSay?: (msg: string) => void;
  /** After a purchase: the order is eaten (the player's hunger and thirst, game/needs.ts). */
  onBought?: (it: FoodItem) => void;

  constructor(readonly site: BurgerSite, private readonly wallet: Wallet) {
    this.group.name = 'burger-shop';
    // the red tray with its paper sheet
    this.tray.position.copy(site.tray); this.tray.rotation.y = site.trayYaw;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.34), new THREE.MeshStandardMaterial({ color: '#b5121b', roughness: 0.45 }));
    t.position.y = 0.006; t.castShadow = t.receiveShadow = true; this.tray.add(t);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2ead6', roughness: 0.9 }));
    sheet.position.y = 0.0125; this.tray.add(sheet);
    this.group.add(this.tray);
    void this.spawnWorker();
  }

  private async spawnWorker() {
    const crowd = await loadCrowd().catch(() => null);
    if (!crowd?.length) return;
    const h = makeCrowdPerson(crowd[1 % crowd.length]);
    h.object.position.copy(this.site.worker); h.object.rotation.y = this.site.workerYaw;
    const idle = h.action('Idle_Loop'), talk = h.action('Idle_Talking_Loop');
    idle?.play(); talk?.play(); talk?.setEffectiveWeight(0);
    h.mixer.update(0.01);
    this.group.add(h.object);
    this.group.updateMatrixWorld(true);
    // a red Burger Ranch cap on the head (follows the head bone)
    const head = h.object.getObjectByName('Bip01_Head') ?? null;
    const cap = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: 0.6 });
    cap.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1.08), red));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.008, 20, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.1), red);
    brim.position.set(0, 0.004, 0.09); cap.add(brim);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), new THREE.MeshStandardMaterial({ color: '#f2b01e', roughness: 0.5 }));
    badge.position.set(0, 0.045, 0.106); badge.rotation.x = -0.45; cap.add(badge);
    cap.traverse((o) => { o.castShadow = true; });
    this.group.add(cap);
    const top = new THREE.Box3().setFromObject(h.object).max.y;
    const hp = head ? head.getWorldPosition(new THREE.Vector3()).y : top - 0.2;
    this.worker = { mixer: h.mixer, idle, talk, head, cap, capUp: top - hp - 0.03 };
    this.placeCap();
  }

  private placeCap() {
    const w = this.worker;
    if (!w) return;
    const p = w.head ? w.head.getWorldPosition(new THREE.Vector3()) : this.site.worker.clone().setY(this.site.worker.y + 1.55);
    w.cap.position.set(p.x, p.y + w.capUp, p.z);
    w.cap.rotation.y = this.site.workerYaw;
  }

  /** Every frame in play: `foot` is the player on foot (null otherwise); `use` reads the key. */
  update(dt: number, foot: THREE.Vector3 | null, use: () => boolean) {
    if (this.worker) {
      const w = this.worker, k = Math.min(1, dt * 3), talking = this.open ? 1 : 0;
      if (w.talk && w.idle) { const t = THREE.MathUtils.lerp(w.talk.getEffectiveWeight(), talking, k); w.talk.setEffectiveWeight(t); w.idle.setEffectiveWeight(1 - t); }
      w.mixer.update(dt);
      this.placeCap();
    }
    const o = this.site.order;
    const near = !!foot && Math.hypot(foot.x - o.x, foot.z - o.z) < REACH && Math.abs(foot.y - o.y) < 1.5;
    this.ui.prompt(near && !this.open);
    if (near && use()) this.show();
  }

  /** While the menu is open (instead of the game's frame). */
  input(keys: Keys, dt: number) {
    const ns = MENU.length, was = `${this.sec}:${this.sel}`;
    if (keys.pressed('ArrowLeft') || keys.pressed('KeyA')) { this.sec = (this.sec + ns - 1) % ns; this.sel = 0; }
    if (keys.pressed('ArrowRight') || keys.pressed('KeyD')) { this.sec = (this.sec + 1) % ns; this.sel = 0; }
    const n = MENU[this.sec].items.length;
    if (keys.pressed('ArrowUp') || keys.pressed('KeyW')) this.sel = (this.sel + n - 1) % n;
    if (keys.pressed('ArrowDown') || keys.pressed('KeyS')) this.sel = (this.sel + 1) % n;
    if (`${this.sec}:${this.sel}` !== was) this.ui.message('');
    if (keys.pressed('Enter') || keys.pressed('NumpadEnter') || keys.pressed('Space')) this.buy(this.sec, this.sel);
    if (keys.pressed('Escape') || keys.pressed('KeyE') || keys.pressed('Backspace')) this.close();
    if (this.open) this.ui.list(MENU, this.sec, this.sel, this.wallet.money);
    if (this.worker) { this.worker.mixer.update(dt); this.placeCap(); }
  }

  show() {
    this.open = true;
    this.ui.prompt(false);
    this.ui.message('');
    this.ui.open(MENU, this.sec, this.sel, this.wallet.money);
  }

  close() { this.open = false; this.ui.close(); }

  /** Buy MENU[sec].items[i]: false (and the message) if the money doesn't reach. */
  buy(sec: number, i: number): boolean {
    const it = MENU[sec]?.items[i];
    if (!it) return false;
    if (this.wallet.money < it.price) { this.ui.message('Dinheiro insuficiente', true); return false; }
    this.wallet.addMoney(-it.price);
    // on the tray: the newest order at the front, older ones behind (3 at most)
    const g = buildItem(it.parts);
    const sz = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    if (sz.x > 0.4) g.scale.setScalar(0.4 / sz.x);
    this.orders.unshift(g); this.tray.add(g);
    while (this.orders.length > 3) { const old = this.orders.pop()!; this.tray.remove(old); }
    this.orders.forEach((o, k) => { o.position.set(0, 0.013, 0.1 - k * 0.1); });
    this.ui.message(`${it.name}: ${eur2(it.price)}. Está no tabuleiro.`);
    this.onSay?.(`${it.name} comprado.`);
    this.onBought?.(it);
    return true;
  }
}
