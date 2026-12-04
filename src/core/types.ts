/** Ingredientes, en orden: Fuego, Agua, Aire, Tierra, Sal, Azufre. */
export type Ingredient = 0 | 1 | 2 | 3 | 4 | 5;
export const INGREDIENT_NAMES = ['Fuego', 'Agua', 'Aire', 'Tierra', 'Sal', 'Azufre'] as const;
export type BossId = 'niebla' | 'balanza-corrupta' | 'homunculo';
