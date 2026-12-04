// The player's food (items page of the Tab wheel): one stack per kind of food, up to 6 in each, newest on top.
// Kept between visits (localStorage).
import type { FoodPart } from '../world/food/foodModels';

export type FoodSlot = 'burger' | 'fries' | 'drink' | 'wrap' | 'side' | 'dessert';
export const FOOD_SLOTS: { id: FoodSlot; name: string; slot: number }[] = [
  { id: 'burger', name: 'Hambúrguer', slot: 1 }, { id: 'fries', name: 'Batatas', slot: 2 }, { id: 'drink', name: 'Bebida', slot: 3 },
  { id: 'wrap', name: 'Wrap', slot: 4 }, { id: 'side', name: 'Acompanhamento', slot: 5 }, { id: 'dessert', name: 'Sobremesa', slot: 6 },
];
export const MAX_STACK = 6;
export interface FoodEntry { name: string; part: FoodPart }

export function slotOf(p: FoodPart): FoodSlot {
  switch (p.k) {
    case 'burger': return 'burger';
    case 'fries': return 'fries';
    case 'cup': case 'water': return 'drink';
    case 'wrap': return 'wrap';
    case 'box': return 'side';
    case 'cone': return 'dessert';
  }
}
/** What a part is called on its own (a menu's fries and drink get their own names). */
export function partName(p: FoodPart, itemName: string): string {
  if (p.k === 'fries') return p.sauce ? 'Batata ao Molho' : 'Batatas Fritas';
  if (p.k === 'cup') return { sumol: 'Sumol', pepsi: 'Pepsi', pepsiZero: 'Pepsi Zero', beer: 'Super Bock' }[p.drink];
  if (p.k === 'water') return 'Água';
  return itemName.replace(/^Menu /, '');
}

const KEY = 'vila_food';
export class Inventory {
  private stacks: Record<FoodSlot, FoodEntry[]>;
  onChange?: () => void;
  constructor() {
    this.stacks = { burger: [], fries: [], drink: [], wrap: [], side: [], dessert: [] };
    try { const j = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const s of FOOD_SLOTS) if (Array.isArray(j[s.id])) this.stacks[s.id] = j[s.id].slice(0, MAX_STACK); } catch { /* fresh */ }
  }
  count(s: FoodSlot) { return this.stacks[s].length; }
  top(s: FoodSlot): FoodEntry | null { const a = this.stacks[s]; return a[a.length - 1] ?? null; }
  /** Room for all of these parts? */
  canAdd(parts: FoodPart[]) {
    const n: Partial<Record<FoodSlot, number>> = {};
    for (const p of parts) { const s = slotOf(p); n[s] = (n[s] ?? 0) + 1; }
    return Object.entries(n).every(([s, k]) => this.stacks[s as FoodSlot].length + k! <= MAX_STACK);
  }
  add(parts: FoodPart[], itemName: string) {
    for (const p of parts) this.stacks[slotOf(p)].push({ name: partName(p, itemName), part: p });
    this.save();
  }
  take(s: FoodSlot): FoodEntry | null { const e = this.stacks[s].pop() ?? null; this.save(); return e; }
  private save() { localStorage.setItem(KEY, JSON.stringify(this.stacks)); this.onChange?.(); }
}
