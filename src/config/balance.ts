/** Todos los números ajustables del juego. */
export const BASE_VALUE = 5;
export const START_STABILITY = 5;
export const MAX_STABILITY = 5;

/** Objetivo de esencia de cada tablero (0 a 8). Ajustado con `tools/simulate.ts`. */
export const TARGETS = [1410, 1450, 1330, 4590, 4590, 3140, 4340, 4360, 2790];
/** Pistas por tablero normal en cada círculo. */
export const CLUES_BY_CIRCLE = [6, 14, 11];
/** Pistas del jefe La Niebla (4×4), de las que 2 van cubiertas. */
export const FOG_CLUES = 7;
export const FOG_COUNT = 2;

export const GOLD_BASE = 3;
export const GOLD_BONUS_MAX = 5;
export const PRICES = { comun: 4, rara: 7, legendaria: 10 } as const;
export const REPAIR_COST = 4;
export const REROLL_BASE = 2;
export const SLOTS = 5;
export const RARITY_WEIGHTS = { comun: 0.65, rara: 0.28, legendaria: 0.07 } as const;
