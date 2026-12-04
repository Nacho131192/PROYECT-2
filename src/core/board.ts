import { BASE_VALUE } from '../config/balance';
import { groupsOf, peersOf, type Group, type GroupKind } from './layout';
import type { Puzzle } from './generator';
import type { Ingredient } from './types';

/** Ganchos que rellenan reactivos y jefes. */
export interface BoardMods {
  /** Valor de un ingrediente en una casilla (colocación y suma de grupos). */
  cellValue(cell: number, ing: Ingredient, base: number, state: BoardState): number;
  /** Puntos de un grupo cerrado, antes de multiplicar por la racha. */
  groupPoints(group: Group, sum: number, closedTogether: number): number;
  /** Racha tras una colocación que cierra grupos (`next` es la racha + 1). */
  onStreak(next: number, closedKinds: GroupKind[], ing: Ingredient, state: BoardState): number;
  /** Tras una colocación correcta sin cierres: `true` conserva la racha. */
  onNoClose(state: BoardState): boolean;
  includeDiagonals: boolean;
  /** Multiplica toda la esencia ganada (Pacto Volátil). */
  pointsMultiplier?: number;
}

export function defaultMods(): BoardMods {
  return {
    cellValue: (_c, _i, base) => base,
    groupPoints: (_g, sum, together) => sum * together,
    onStreak: (next) => next,
    onNoClose: () => false,
    includeDiagonals: false,
  };
}

export interface BoardState {
  puzzle: Puzzle;
  cells: (Ingredient | null)[];
  /** Máscara de bits de notas por casilla. */
  notes: number[];
  /** Casillas rellenadas por una ayuda (no son pistas, pero tampoco del jugador). */
  revealed: boolean[];
  groups: Group[];
  scoredGroups: boolean[];
  streak: number;
  essence: number;
  errorsThisBoard: number;
  placements: number;
  /** Contadores por tablero que usan reactivos y jefes. */
  flags: Record<string, number>;
}

export type PlaceOutcome =
  | { kind: 'ignorada' }
  | { kind: 'error' }
  | { kind: 'colocada'; points: number; closed: Group[]; streakBefore: number };

const peerCache = new Map<number, number[][]>();
function peers(state: BoardState): number[][] {
  const l = state.puzzle.layout;
  let p = peerCache.get(l.size);
  if (!p) peerCache.set(l.size, (p = peersOf(l)));
  return p;
}

export function createBoard(puzzle: Puzzle, mods: BoardMods): BoardState {
  const n = puzzle.solution.length;
  return {
    puzzle,
    cells: puzzle.solution.map((v, i) => (puzzle.givens[i] ? v : null)),
    notes: Array(n).fill(0),
    revealed: Array(n).fill(false),
    groups: groupsOf(puzzle.layout, mods.includeDiagonals),
    scoredGroups: groupsOf(puzzle.layout, mods.includeDiagonals).map(() => false),
    streak: 1,
    essence: 0,
    errorsThisBoard: 0,
    placements: 0,
    flags: {},
  };
}

const full = (s: BoardState, g: Group) => g.cells.every((c) => s.cells[c] !== null);

/** Grupos que se cerrarían (y aún no han puntuado) si se rellenara `cell`. */
function closingGroups(s: BoardState, cell: number): number[] {
  const out: number[] = [];
  s.groups.forEach((g, gi) => {
    if (s.scoredGroups[gi] || !g.cells.includes(cell)) return;
    if (g.cells.every((c) => c === cell || s.cells[c] !== null)) out.push(gi);
  });
  return out;
}

export function closingKinds(s: BoardState, cell: number): GroupKind[] {
  return s.cells[cell] === null ? closingGroups(s, cell).map((gi) => s.groups[gi].kind) : [];
}

export function wouldClose(s: BoardState, cell: number): number {
  return s.cells[cell] === null ? closingGroups(s, cell).length : 0;
}

function commit(s: BoardState, cell: number, mods: BoardMods, groupMultiplier: number): PlaceOutcome {
  const ing = s.puzzle.solution[cell];
  const closing = closingGroups(s, cell);
  s.cells[cell] = ing;
  s.notes[cell] = 0;
  for (const p of peers(s)[cell]) s.notes[p] &= ~(1 << ing);
  s.placements++;
  const streakBefore = s.streak;
  let points = mods.cellValue(cell, ing, BASE_VALUE, s);
  const closed = closing.map((gi) => s.groups[gi]);
  if (closing.length > 0) {
    let groupTotal = 0;
    for (const gi of closing) {
      const g = s.groups[gi];
      const sum = g.cells.reduce((acc, c) => acc + mods.cellValue(c, s.cells[c] as Ingredient, BASE_VALUE, s), 0);
      groupTotal += mods.groupPoints(g, sum, closing.length);
      s.scoredGroups[gi] = true;
    }
    points += groupTotal * groupMultiplier * streakBefore;
    s.streak = mods.onStreak(streakBefore + 1, closed.map((g) => g.kind), ing, s);
  } else if (!mods.onNoClose(s)) {
    s.streak = 1;
  }
  points *= mods.pointsMultiplier ?? 1;
  s.essence += points;
  return { kind: 'colocada', points, closed, streakBefore };
}

export function place(s: BoardState, cell: number, ing: Ingredient, mods: BoardMods): PlaceOutcome {
  if (s.cells[cell] !== null) return { kind: 'ignorada' };
  if (s.puzzle.solution[cell] !== ing) {
    s.errorsThisBoard++;
    s.streak = 1;
    return { kind: 'error' };
  }
  return commit(s, cell, mods, 1);
}

/** Quintaesencia (Piedra Filosofal): siempre correcta; sus cierres puntúan el doble. */
export function placeQuintessence(s: BoardState, cell: number, mods: BoardMods): PlaceOutcome {
  if (s.cells[cell] !== null) return { kind: 'ignorada' };
  return commit(s, cell, mods, 2);
}

/** Rellena una casilla con su solución, sin puntos. Los grupos que complete quedan como puntuados. */
export function reveal(s: BoardState, cell: number): void {
  if (s.cells[cell] !== null) return;
  for (const gi of closingGroups(s, cell)) s.scoredGroups[gi] = true;
  const ing = s.puzzle.solution[cell];
  s.cells[cell] = ing;
  s.revealed[cell] = true;
  s.notes[cell] = 0;
  for (const p of peers(s)[cell]) s.notes[p] &= ~(1 << ing);
}

export function toggleNote(s: BoardState, cell: number, ing: Ingredient): void {
  if (s.cells[cell] !== null) return;
  s.notes[cell] ^= 1 << ing;
}

export function isComplete(s: BoardState): boolean {
  return s.cells.every((c) => c !== null);
}

export { full as isGroupFull };
