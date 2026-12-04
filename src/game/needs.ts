// The player's needs: health, hunger and thirst (0 empty .. 1 full), shown by the stats HUD (ui/statsHud.ts).
// God mode (on for now) takes nothing away: no damage, no hunger, no thirst. Food still fills them, and while both
// food and drink are full, health slowly comes back.
import type { FoodPart } from '../world/food/foodModels';

/** How much one part of an order feeds (hunger) and quenches (thirst). */
export function nutrition(parts: FoodPart[]): { food: number; drink: number } {
  let food = 0, drink = 0;
  for (const p of parts) {
    switch (p.k) {
      case 'burger': food += 0.3 + 0.06 * Math.max(0, (p.patties ?? 1) - 1) + (p.big ? 0.05 : 0); break;
      case 'wrap': food += 0.25; break;
      case 'box': food += 0.18; break;
      case 'fries': food += p.sauce ? 0.2 : 0.15; drink -= 0.02; break;
      case 'cone': food += 0.08; drink += 0.05; break;
      case 'cup': drink += p.drink === 'beer' ? 0.35 : 0.45; break;
      case 'water': drink += 0.55; break;
    }
  }
  return { food, drink };
}

export class Needs {
  health = 1;
  hunger = 1;
  thirst = 1;
  /** Nothing goes down while on (damage, hunger, thirst). */
  godmode = true;
  /** Seconds a full stomach lasts / a full drink lasts (when god mode is off). */
  hungerSeconds = 45 * 60;
  thirstSeconds = 30 * 60;
  /** Health back from empty to full while fed and watered (s). */
  regenSeconds = 240;
  /** Called when something the HUD should show changes: a hit, a step down in hunger/thirst, a meal. */
  onChange: (() => void) | null = null;
  private step = { hunger: 10, thirst: 10 };

  update(dt: number) {
    if (!this.godmode) {
      this.hunger = Math.max(0, this.hunger - dt / this.hungerSeconds);
      this.thirst = Math.max(0, this.thirst - dt / this.thirstSeconds);
      // starving or parched: health ebbs away
      if (this.hunger <= 0 || this.thirst <= 0) this.health = Math.max(0, this.health - dt / 600);
      // each 10 % lost shows the bars for a moment
      for (const k of ['hunger', 'thirst'] as const) {
        const s = Math.ceil(this[k] * 10);
        if (s < this.step[k]) this.onChange?.();
        this.step[k] = s;
      }
    }
    if (this.hunger > 0.98 && this.thirst > 0.98 && this.health < 1) this.health = Math.min(1, this.health + dt / this.regenSeconds);
  }

  /** A hit (0..1 of full health). */
  damage(amount: number) {
    if (this.godmode || amount <= 0) return;
    this.health = Math.max(0, this.health - amount);
    this.onChange?.();
  }

  /** Something eaten / drunk. */
  consume(parts: FoodPart[]) {
    const n = nutrition(parts);
    this.hunger = Math.min(1, Math.max(0, this.hunger + n.food));
    this.thirst = Math.min(1, Math.max(0, this.thirst + n.drink));
    this.step.hunger = Math.ceil(this.hunger * 10); this.step.thirst = Math.ceil(this.thirst * 10);
    this.onChange?.();
  }
}
