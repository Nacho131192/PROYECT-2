// @vitest-environment happy-dom
import { beforeEach, describe, expect, test } from 'vitest';
import { LAYOUT_4 } from '../../src/core/layout';
import type { Puzzle } from '../../src/core/generator';
import type { Ingredient } from '../../src/core/types';
import { createBoard, defaultMods, place, toggleNote, type BoardState } from '../../src/core/board';
import { mountBoardView, type BoardViewContext } from '../../src/ui/boardView';

const SOL = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0] as Ingredient[];
const GIVEN = new Set([0, 2, 7, 9, 12]);
const puzzle = (): Puzzle => ({ layout: LAYOUT_4, solution: SOL, givens: SOL.map((_, i) => GIVEN.has(i)), fogged: [], seed: 1 });

let root: HTMLElement;
let board: BoardState;
let errors = 0;
const mods = defaultMods();

function ctx(): BoardViewContext {
  return {
    board: () => board,
    mods,
    target: 150,
    circleLabel: 'Círculo I · Nigredo',
    boardLabel: 'Tablero 1 de 3',
    stability: () => 5,
    maxStability: 5,
    gold: () => 0,
    relics: () => [],
    place: (cell, ing) => place(board, cell, ing, mods),
    note: (cell, ing) => toggleNote(board, cell, ing),
    onError: () => { errors++; },
    onComplete: () => {},
  };
}

const cell = (i: number) => root.querySelectorAll<HTMLElement>('[role="gridcell"]')[i];
const ingBtn = (i: number) => root.querySelector<HTMLButtonElement>(`.bandeja [data-ing="${i}"]`)!;

beforeEach(() => {
  document.body.innerHTML = '<div id="r"></div>';
  root = document.getElementById('r')!;
  board = createBoard(puzzle(), mods);
  errors = 0;
  mountBoardView(root, ctx());
});

describe('teclado', () => {
  test('con una ventana abierta, las teclas no tocan el tablero', () => {
    const empty = board.cells.findIndex((v) => v === null);
    cell(empty).click();
    const veil = document.createElement('div');
    veil.className = 'velo';
    document.body.appendChild(veil);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(SOL[empty] + 1) }));
    expect(board.cells[empty]).toBeNull();
    veil.remove();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(SOL[empty] + 1) }));
    expect(board.cells[empty]).toBe(SOL[empty]);
  });
});

describe('pantalla del tablero', () => {
  test('pinta 16 casillas en 4×4', () => {
    expect(root.querySelectorAll('[role="gridcell"]')).toHaveLength(16);
  });

  test('tocar casilla y luego el ingrediente correcto la rellena y suma esencia', () => {
    cell(1).click();
    ingBtn(1).click();
    expect(cell(1).dataset.ing).toBe('1');
    expect(root.querySelector('.esencia-valor')!.textContent).toBe('5');
  });

  test('un ingrediente erróneo sacude la casilla y avisa una vez', () => {
    cell(1).click();
    ingBtn(0).click();
    expect(cell(1).classList.contains('sacudida')).toBe(true);
    expect(errors).toBe(1);
    expect(cell(1).dataset.ing).toBeUndefined();
  });

  test('en modo notas se anota y no se coloca', () => {
    cell(1).click();
    root.querySelector<HTMLButtonElement>('[data-accion="notas"]')!.click();
    ingBtn(2).click();
    expect(board.notes[1]).toBe(1 << 2);
    expect(cell(1).dataset.ing).toBeUndefined();
    expect(cell(1).querySelectorAll('.notas .gema')).toHaveLength(1);
  });

  test('un ingrediente completo muestra «listo» y sigue pulsable', () => {
    for (const [c, i] of [[6, 0], [11, 3]] as const) board.cells[c] = i;
    board.cells[15] = 0;
    // Fuego: casillas 0 (pista), 6, 9 (pista), 15
    mountBoardView(root, ctx());
    expect(ingBtn(0).textContent).toContain('listo');
    expect(ingBtn(0).disabled).toBe(false);
  });

  test('sin casilla seleccionada, pulsar un ingrediente no hace nada', () => {
    ingBtn(1).click();
    expect(errors).toBe(0);
    expect(board.essence).toBe(0);
  });
});
