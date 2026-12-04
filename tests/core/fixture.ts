import { LAYOUT_4 } from '../../src/core/layout';
import type { Puzzle } from '../../src/core/generator';
import type { Ingredient } from '../../src/core/types';

/** Tablero de 4×4 de la maqueta: solución fija y 5 pistas. */
export const SOL4 = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0] as Ingredient[];
export const GIVEN4 = new Set([0, 2, 7, 9, 12]);
export const puzzle4 = (): Puzzle => ({ layout: LAYOUT_4, solution: SOL4, givens: SOL4.map((_, i) => GIVEN4.has(i)), fogged: [], seed: 1 });
