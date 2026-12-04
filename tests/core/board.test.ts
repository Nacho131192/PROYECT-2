import { describe, expect, test } from 'vitest';
import { LAYOUT_4 } from '../../src/core/layout';
import type { Puzzle } from '../../src/core/generator';
import type { Ingredient } from '../../src/core/types';
import {
  closingKinds, createBoard, defaultMods, isComplete, place, placeQuintessence, reveal, toggleNote, wouldClose,
  type BoardState,
} from '../../src/core/board';

const SOL = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0] as Ingredient[];
const GIVEN = new Set([0, 2, 7, 9, 12]);
const puzzle = (): Puzzle => ({ layout: LAYOUT_4, solution: SOL, givens: SOL.map((_, i) => GIVEN.has(i)), fogged: [], seed: 1 });
const mods = defaultMods();

/** Rellena directamente todas las casillas salvo las indicadas, sin puntuar. */
function fillExcept(s: BoardState, except: number[]) {
  s.cells = SOL.map((v, i) => (except.includes(i) ? null : v));
}

describe('colocar', () => {
  test('colocar sin efecto: en una pista o casilla llena se ignora', () => {
    const s = createBoard(puzzle(), mods);
    expect(place(s, 0, 0, mods)).toEqual({ kind: 'ignorada' });
    place(s, 1, 1, mods);
    expect(place(s, 1, 2, mods)).toEqual({ kind: 'ignorada' });
    expect(s.errorsThisBoard).toBe(0);
  });

  test('colocar mal cuenta un error, no coloca y rompe la racha', () => {
    const s = createBoard(puzzle(), mods);
    s.streak = 3;
    expect(place(s, 1, 0, mods)).toEqual({ kind: 'error' });
    expect(s.errorsThisBoard).toBe(1);
    expect(s.cells[1]).toBeNull();
    expect(s.streak).toBe(1);
  });

  test('colocar bien sin cerrar nada da el valor base', () => {
    const s = createBoard(puzzle(), mods);
    const r = place(s, 1, 1, mods);
    expect(r).toMatchObject({ kind: 'colocada', points: 5, closed: [] });
    expect(s.essence).toBe(5);
    expect(s.streak).toBe(1);
  });

  test('triple reacción con racha 2 da 365 y sube la racha a 3', () => {
    const s = createBoard(puzzle(), mods);
    fillExcept(s, [5]);
    s.streak = 2;
    const r = place(s, 5, 3, mods);
    expect(r.kind).toBe('colocada');
    if (r.kind !== 'colocada') return;
    expect(r.points).toBe(365);
    expect(r.closed.map((g) => g.kind).sort()).toEqual(['columna', 'fila', 'region']);
    expect(r.streakBefore).toBe(2);
    expect(s.streak).toBe(3);
  });

  test('las pistas cuentan en la suma del grupo', () => {
    const s = createBoard(puzzle(), mods);
    place(s, 1, 1, mods);
    const r = place(s, 3, 3, mods);
    expect(r).toMatchObject({ kind: 'colocada', points: 5 + 20 });
    expect(s.streak).toBe(2);
  });

  test('cada grupo puntúa una sola vez', () => {
    const s = createBoard(puzzle(), mods);
    place(s, 1, 1, mods);
    place(s, 3, 3, mods);
    s.cells[3] = null;
    const r = place(s, 3, 3, mods);
    expect(r).toMatchObject({ kind: 'colocada', points: 5, closed: [] });
  });
});

describe('notas', () => {
  test('toggleNote activa y desactiva', () => {
    const s = createBoard(puzzle(), mods);
    toggleNote(s, 1, 2);
    expect(s.notes[1]).toBe(1 << 2);
    toggleNote(s, 1, 2);
    expect(s.notes[1]).toBe(0);
  });

  test('colocar borra las notas de la casilla y ese ingrediente de sus vecinas', () => {
    const s = createBoard(puzzle(), mods);
    toggleNote(s, 1, 1);
    toggleNote(s, 1, 3);
    toggleNote(s, 3, 1);
    toggleNote(s, 3, 3);
    place(s, 1, 1, mods);
    expect(s.notes[1]).toBe(0);
    expect(s.notes[3]).toBe(1 << 3);
  });

  test('no se anota en una casilla llena', () => {
    const s = createBoard(puzzle(), mods);
    toggleNote(s, 0, 1);
    expect(s.notes[0]).toBe(0);
  });
});

describe('ayudas', () => {
  test('revelar rellena sin sumar esencia', () => {
    const s = createBoard(puzzle(), mods);
    reveal(s, 1);
    expect(s.cells[1]).toBe(1);
    expect(s.revealed[1]).toBe(true);
    expect(s.essence).toBe(0);
  });

  test('la Quintaesencia en la triple reacción da 725', () => {
    const s = createBoard(puzzle(), mods);
    fillExcept(s, [5]);
    s.streak = 2;
    const r = placeQuintessence(s, 5, mods);
    expect(r).toMatchObject({ kind: 'colocada', points: 725 });
  });

  test('wouldClose cuenta los grupos que cerraría una casilla', () => {
    const s = createBoard(puzzle(), mods);
    fillExcept(s, [5]);
    expect(wouldClose(s, 5)).toBe(3);
    const t = createBoard(puzzle(), mods);
    expect(wouldClose(t, 5)).toBe(0);
    expect(closingKinds(s, 5).sort()).toEqual(['columna', 'fila', 'region']);
  });
});

test('isComplete solo con todas las casillas llenas', () => {
  const s = createBoard(puzzle(), mods);
  expect(isComplete(s)).toBe(false);
  fillExcept(s, [5]);
  expect(isComplete(s)).toBe(false);
  place(s, 5, 3, mods);
  expect(isComplete(s)).toBe(true);
});
