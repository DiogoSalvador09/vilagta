// SULDRIVE, the stand that sells cars (the bones; the building itself is world/suldrive.ts and stays shut):
//  - on foot at its corner door, "[E] Ver carros" opens the list (the game waits while it's open);
//  - up / down (or W / S) choose, Enter buys, Esc or E closes;
//  - buying checks the money: "Dinheiro insuficiente", or the car is paid and delivered, parked at the kerb in front
//    of the big door (deliver(), wired in main.ts).
import type * as THREE from 'three';
import { STOCK, type StockCar } from './catalogue';
import type { DealerSite, KerbSpot } from '../../world/suldrive';
import { DealerMenu } from '../../ui/dealerMenu';

/** Where the money lives (GameLoop: money saved between visits). */
export interface Wallet { readonly money: number; addMoney(amount: number): void }
interface Keys { pressed(code: string): boolean }

const REACH = 2.6;   // metres from the door spot

export class Dealership {
  open = false;
  private sel = 0;
  private readonly ui = new DealerMenu();
  /** A line for the game's toast. */
  onSay?: (msg: string) => void;

  constructor(
    readonly site: DealerSite,
    private readonly wallet: Wallet,
    private readonly deliver: (car: StockCar, at: KerbSpot) => void,
    readonly stock: StockCar[] = STOCK,
  ) {}

  /** Every frame in play: `foot` is the player on foot (null in a car, on a bike, down...); `use` reads the key. */
  update(foot: THREE.Vector3 | null, use: () => boolean) {
    const d = this.site.door;
    const near = !!foot && Math.hypot(foot.x - d.x, foot.z - d.z) < REACH && Math.abs(foot.y - d.y) < 2.5;
    this.ui.prompt(near);
    if (near && use()) this.show();
  }

  /** While the list is open (instead of the game's frame). */
  input(keys: Keys) {
    const n = this.stock.length, was = this.sel;
    if (keys.pressed('ArrowUp') || keys.pressed('KeyW')) this.sel = (this.sel + n - 1) % n;
    if (keys.pressed('ArrowDown') || keys.pressed('KeyS')) this.sel = (this.sel + 1) % n;
    if (this.sel !== was) this.ui.message('');
    if (keys.pressed('Enter') || keys.pressed('NumpadEnter') || keys.pressed('Space')) this.buy(this.sel);
    if (keys.pressed('Escape') || keys.pressed('KeyE') || keys.pressed('Backspace')) this.close();
    if (this.open) this.ui.list(this.stock, this.sel, this.wallet.money);
  }

  show() {
    this.open = true;
    this.ui.prompt(false);
    this.ui.message('');
    this.ui.open(this.stock, this.sel, this.wallet.money);
  }

  close() {
    this.open = false;
    this.ui.close();
  }

  /** Buy stock[i]: false (and the message) if the money doesn't reach. */
  buy(i: number): boolean {
    const car = this.stock[i];
    if (!car) return false;
    if (this.wallet.money < car.price) { this.ui.message('Dinheiro insuficiente', true); return false; }
    this.wallet.addMoney(-car.price);
    this.deliver(car, this.site.kerb());
    this.close();
    this.onSay?.(`${car.name} comprado. Está estacionado à porta do stand.`);
    return true;
  }
}
