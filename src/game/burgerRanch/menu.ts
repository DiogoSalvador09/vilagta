// Burger Ranch's menu: the sections and what each item is made of (the 3D parts in world/food/foodModels.ts).
// Prices are placeholders (cents avoided in the maths: stored in euros with 2 decimals).
import type { FoodPart } from '../../world/food/foodModels';

export interface FoodItem { name: string; price: number; parts: FoodPart[] }
export interface MenuSection { name: string; items: FoodItem[] }

const B = {
  triplo: { k: 'burger', patties: 3, cheese: true } as FoodPart,
  gigante: { k: 'burger', patties: 2, cheese: true, lettuce: true, middle: true, big: true } as FoodPart,
  egg: { k: 'burger', patties: 1, cheese: true, egg: true, bacon: true } as FoodPart,
  mega: { k: 'burger', patties: 2, cheese: true, bacon: true, lettuce: true, tomato: true, big: true } as FoodPart,
  big: { k: 'burger', patties: 1, cheese: true, lettuce: true, tomato: true, big: true } as FoodPart,
  galinha: { k: 'burger', chicken: true, lettuce: true } as FoodPart,
  h55: { k: 'burger', patties: 1 } as FoodPart,
};
const MENU_SIDE: FoodPart[] = [{ k: 'fries' }, { k: 'cup', drink: 'pepsi' }];

export const MENU: MenuSection[] = [
  { name: 'Menus', items: [
    { name: 'Menu Triplo', price: 8.95, parts: [B.triplo, ...MENU_SIDE] },
    { name: 'Menu Gigante', price: 8.5, parts: [B.gigante, ...MENU_SIDE] },
    { name: 'Menu Egg Dumpty', price: 8.95, parts: [B.egg, ...MENU_SIDE] },
    { name: 'Menu Mega Ranch', price: 9.5, parts: [B.mega, ...MENU_SIDE] },
    { name: 'Menu Big Ranch', price: 8.5, parts: [B.big, ...MENU_SIDE] },
    { name: "Menu Galinha D'Ouro", price: 8.25, parts: [B.galinha, ...MENU_SIDE] },
  ] },
  { name: 'Hambúrgueres', items: [
    { name: 'Triplo', price: 6.45, parts: [B.triplo] },
    { name: 'Gigante', price: 5.95, parts: [B.gigante] },
    { name: 'Egg Dumpty', price: 6.45, parts: [B.egg] },
    { name: 'Mega Ranch', price: 6.95, parts: [B.mega] },
    { name: 'Big Ranch', price: 5.95, parts: [B.big] },
    { name: "Galinha D'Ouro", price: 5.75, parts: [B.galinha] },
    { name: 'Hamburger 55', price: 2.95, parts: [B.h55] },
  ] },
  { name: 'Wraps', items: [
    { name: 'Wrap Frango Panado', price: 4.95, parts: [{ k: 'wrap' }] },
    { name: 'Wrap Frango Grelhado', price: 5.25, parts: [{ k: 'wrap', grilled: true }] },
  ] },
  { name: 'Acompanhamentos', items: [
    { name: 'Nuggets', price: 3.95, parts: [{ k: 'box', fill: 'nuggets' }] },
    { name: 'Aros de Cebola', price: 3.25, parts: [{ k: 'box', fill: 'rings' }] },
    { name: 'Batata ao Molho', price: 3.45, parts: [{ k: 'fries', sauce: true }] },
  ] },
  { name: 'Bebidas', items: [
    { name: 'Água', price: 1.5, parts: [{ k: 'water' }] },
    { name: 'Sumol', price: 2.2, parts: [{ k: 'cup', drink: 'sumol' }] },
    { name: 'Pepsi', price: 2.2, parts: [{ k: 'cup', drink: 'pepsi' }] },
    { name: 'Pepsi Zero', price: 2.2, parts: [{ k: 'cup', drink: 'pepsiZero' }] },
    { name: 'Super Bock', price: 2.5, parts: [{ k: 'cup', drink: 'beer' }] },
  ] },
  { name: 'Sobremesas', items: [
    { name: 'Sundae', price: 2.5, parts: [{ k: 'cone', top: 'sundae' }] },
    { name: 'Breeze Mix', price: 3.25, parts: [{ k: 'cone', top: 'breeze' }] },
  ] },
];
