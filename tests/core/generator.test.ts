import { describe, expect, test } from 'vitest';
import { createRng } from '../../src/core/rng';
import { LAYOUT_4, LAYOUT_6, groupsOf, type Layout } from '../../src/core/layout';
import { countSolutions } from '../../src/core/solver';
import { generatePuzzle } from '../../src/core/generator';
import type { Ingredient } from '../../src/core/types';

function isValidSolution(layout: Layout, sol: Ingredient[]): boolean {
  return groupsOf(layout).every((g) => new Set(g.cells.map((c) => sol[c])).size === layout.size);
}

describe('semilla', () => {
  test('la misma semilla da la misma secuencia', () => {
    const a = createRng(42), b = createRng(42);
    const xs = Array.from({ length: 5 }, a), ys = Array.from({ length: 5 }, b);
    expect(xs).toEqual(ys);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe('geometría', () => {
  test('4×4 tiene 12 grupos', () => {
    expect(groupsOf(LAYOUT_4)).toHaveLength(12);
  });
  test('6×6 con diagonales tiene 20 grupos', () => {
    const g = groupsOf(LAYOUT_6, true);
    expect(g).toHaveLength(20);
    expect(g.filter((x) => x.kind === 'diagonal')).toHaveLength(2);
    expect(g.filter((x) => x.kind === 'region').every((x) => x.cells.length === 6)).toBe(true);
  });
  test('las regiones de 6×6 son de 2 filas por 3 columnas', () => {
    const region0 = groupsOf(LAYOUT_6).filter((x) => x.kind === 'region')[0];
    expect(region0.cells).toEqual([0, 1, 2, 6, 7, 8]);
  });
});

describe('generador', () => {
  const cases: [Layout, number][] = [[LAYOUT_4, 6], [LAYOUT_6, 14]];
  for (const [layout, clues] of cases) {
    test(`${layout.size}×${layout.size}: 200 semillas con solución válida y única`, () => {
      for (let seed = 1; seed <= 200; seed++) {
        const p = generatePuzzle(layout, seed, clues);
        expect(isValidSolution(layout, p.solution)).toBe(true);
        const grid = p.solution.map((v, i) => (p.givens[i] ? v : null));
        expect(countSolutions(layout, grid, 2)).toBe(1);
        expect(p.givens.filter(Boolean).length).toBe(clues);
      }
    });
  }

  test('la misma semilla da el mismo tablero', () => {
    expect(generatePuzzle(LAYOUT_6, 7, 14)).toEqual(generatePuzzle(LAYOUT_6, 7, 14));
  });

  test('con pistas con niebla, el tablero es único sin ellas', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const p = generatePuzzle(LAYOUT_4, seed, 7, 2);
      expect(p.fogged).toHaveLength(2);
      expect(p.fogged.every((c) => p.givens[c])).toBe(true);
      const grid = p.solution.map((v, i) => (p.givens[i] && !p.fogged.includes(i) ? v : null));
      expect(countSolutions(LAYOUT_4, grid, 2)).toBe(1);
    }
  });
});

describe('niebla (revisión)', () => {
  test('cada pista con niebla tiene alguna casilla vacía en todos sus grupos', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const p = generatePuzzle(LAYOUT_4, seed, 7, 2);
      for (const c of p.fogged) {
        for (const g of groupsOf(LAYOUT_4).filter((x) => x.cells.includes(c))) {
          expect(g.cells.some((x) => !p.givens[x])).toBe(true);
        }
      }
    }
  });
});
