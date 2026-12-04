import { candidates, countSolutions } from './solver';
import { createRng, shuffle, type Rng } from './rng';
import { groupsOf, type Layout } from './layout';
import type { Ingredient } from './types';

export interface Puzzle {
  layout: Layout;
  solution: Ingredient[];
  givens: boolean[];
  /** Pistas que el jefe La Niebla puede cubrir: el tablero es único sin ellas. */
  fogged: number[];
  seed: number;
}

function fullSolution(layout: Layout, rng: Rng): Ingredient[] {
  const g: (Ingredient | null)[] = Array(layout.size * layout.size).fill(null);
  const fill = (i: number): boolean => {
    if (i === g.length) return true;
    for (const v of shuffle(candidates(layout, g, i), rng)) {
      g[i] = v;
      if (fill(i + 1)) return true;
    }
    g[i] = null;
    return false;
  };
  fill(0);
  return g as Ingredient[];
}

function attempt(layout: Layout, seed: number, clues: number, foggedCount: number): Puzzle {
  const rng = createRng(seed);
  const solution = fullSolution(layout, rng);
  const grid: (Ingredient | null)[] = solution.slice();
  let count = grid.length;
  for (const cell of shuffle(grid.map((_, i) => i), rng)) {
    if (count === clues) break;
    const keep = grid[cell];
    grid[cell] = null;
    if (countSolutions(layout, grid, 2) === 1) count--;
    else grid[cell] = keep;
  }
  const givens = grid.map((v) => v !== null);
  let fogged: number[] = [];
  if (foggedCount > 0) {
    const givenCells = shuffle(givens.flatMap((g, i) => (g ? [i] : [])), rng);
    const chosen: number[] = [];
    const probe = grid.slice();
    const groups = groupsOf(layout);
    // Una pista en un grupo formado solo por pistas perdería la niebla con el primer movimiento.
    const coverable = (c: number) => groups.every((g) => !g.cells.includes(c) || g.cells.some((x) => grid[x] === null));
    for (const c of givenCells) {
      if (chosen.length === foggedCount) break;
      if (!coverable(c)) continue;
      probe[c] = null;
      if (countSolutions(layout, probe, 2) === 1) chosen.push(c);
      else probe[c] = grid[c];
    }
    fogged = chosen.length === foggedCount ? chosen.sort((a, b) => a - b) : [];
  }
  return { layout, solution, givens, fogged, seed };
}

/**
 * Genera un tablero con exactamente `clues` pistas y solución única.
 * Con `foggedCount`, elige además ese número de pistas sin las que el tablero sigue siendo único.
 * Si una semilla no llega, prueba con las siguientes (hasta 20) y se queda con la más cercana por encima.
 */
export function generatePuzzle(layout: Layout, seed: number, clues: number, foggedCount = 0): Puzzle {
  let best: Puzzle | null = null;
  for (let k = 0; k < 20; k++) {
    const p = attempt(layout, seed + k * 7919, clues, foggedCount);
    const n = p.givens.filter(Boolean).length;
    const ok = n === clues && p.fogged.length === foggedCount;
    if (ok) return { ...p, seed };
    if (!best || n < best.givens.filter(Boolean).length) best = p;
  }
  return { ...(best as Puzzle), seed };
}
