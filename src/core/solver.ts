import { peersOf, type Layout } from './layout';
import type { Ingredient } from './types';

const peerCache = new Map<number, number[][]>();
function peers(layout: Layout): number[][] {
  let p = peerCache.get(layout.size);
  if (!p) peerCache.set(layout.size, (p = peersOf(layout)));
  return p;
}

/** Candidatos posibles de una casilla vacía según sus vecinas. */
export function candidates(layout: Layout, grid: (Ingredient | null)[], cell: number): Ingredient[] {
  const used = new Set<number>();
  for (const p of peers(layout)[cell]) if (grid[p] !== null) used.add(grid[p] as number);
  const out: Ingredient[] = [];
  for (let v = 0; v < layout.size; v++) if (!used.has(v)) out.push(v as Ingredient);
  return out;
}

/** Cuenta soluciones hasta `limit` (vuelta atrás eligiendo la casilla con menos candidatos). */
export function countSolutions(layout: Layout, grid: (Ingredient | null)[], limit: number): number {
  const g = grid.slice();
  let found = 0;
  const solve = (): boolean => {
    let best = -1;
    let bestCands: Ingredient[] = [];
    for (let i = 0; i < g.length; i++) {
      if (g[i] !== null) continue;
      const c = candidates(layout, g, i);
      if (c.length === 0) return false;
      if (best === -1 || c.length < bestCands.length) { best = i; bestCands = c; if (c.length === 1) break; }
    }
    if (best === -1) { found++; return found >= limit; }
    for (const v of bestCands) {
      g[best] = v;
      if (solve()) return true;
    }
    g[best] = null;
    return false;
  };
  solve();
  return found;
}
