// SULDRIVE's stock in the game: data only (the stand's logic is dealership.ts, its screen ui/dealerMenu.ts).
// Prices in euros. `visual` names the body the bought car gets: for now every car is the game's own procedural car
// ('carro'), so a model only changes the paint; new bodies get their own id here when they exist.

export type StockVisual = 'carro';

export interface StockCar {
  id: string;
  /** Shown in the list (pt-PT). */
  name: string;
  /** Euros. */
  price: number;
  /** Paint, CSS colour. */
  colour: string;
  visual: StockVisual;
}

export const STOCK: StockCar[] = [
  { id: 'utilitario', name: 'Utilitário usado', price: 450, colour: '#b8b3a7', visual: 'carro' },
  { id: 'citadino', name: 'Citadino 1.2', price: 6900, colour: '#e9e6dd', visual: 'carro' },
  { id: 'carrinha', name: 'Carrinha familiar', price: 12900, colour: '#2e3238', visual: 'carro' },
  { id: 'berlina', name: 'Berlina executiva', price: 24500, colour: '#1f3d6b', visual: 'carro' },
  { id: 'suv', name: 'SUV híbrido', price: 38900, colour: '#8f1d22', visual: 'carro' },
  { id: 'gt', name: 'Desportivo GT', price: 64900, colour: '#c9cbcc', visual: 'carro' },
];
