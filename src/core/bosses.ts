import type { BoardState } from './board';
import type { Rng } from './rng';
import type { GlyphName } from '../ui/art';
import type { BossId } from './types';

export const BOSSES: Record<BossId, { name: string; circle: string; text: string; glyph: GlyphName }> = {
  niebla: {
    name: 'La Niebla', circle: 'Círculo I', glyph: 'niebla',
    text: 'Dos pistas están cubiertas de niebla: sabes que hay pista, pero no cuál. La niebla se disipa al cerrar un grupo que la contenga.',
  },
  'balanza-corrupta': {
    name: 'La Balanza Corrupta', circle: 'Círculo II', glyph: 'balanza-corrupta',
    text: 'Un ingrediente queda maldito: vale 0 y sus cierres no suben la racha.',
  },
  homunculo: {
    name: 'El Homúnculo', circle: 'Círculo III', glyph: 'homunculo',
    text: 'Cada 8 colocaciones, y tras cada error, borra uno de tus ingredientes y rompe la racha.',
  },
};

/** Colocaciones correctas entre dos borrados del Homúnculo. */
export const HOMUNCULUS_EVERY = 8;

/**
 * El Homúnculo borra al azar un ingrediente colocado por el jugador que no esté en ningún grupo ya puntuado.
 * Nunca toca pistas ni casillas reveladas. Rompe la racha. Devuelve la casilla borrada o `null`.
 */
export function homunculusErase(s: BoardState, rng: Rng): number | null {
  const locked = new Set<number>();
  s.groups.forEach((g, gi) => { if (s.scoredGroups[gi]) g.cells.forEach((c) => locked.add(c)); });
  const eligible = s.cells.flatMap((v, i) => (v !== null && !s.puzzle.givens[i] && !s.revealed[i] && !locked.has(i) ? [i] : []));
  if (eligible.length === 0) return null;
  const cell = eligible[Math.floor(rng() * eligible.length)];
  s.cells[cell] = null;
  s.streak = 1;
  return cell;
}

/** Quita la niebla de las pistas que pertenezcan a algún grupo completo. */
export function liftFog(s: BoardState, fogged: number[]): number[] {
  return fogged.filter((c) => !s.groups.some((g) => g.cells.includes(c) && g.cells.every((x) => s.cells[x] !== null)));
}
