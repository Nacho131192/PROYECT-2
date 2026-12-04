// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createBoard, defaultMods, place, toggleNote, type BoardMods, type BoardState } from '../../src/core/board';
import { buildMods } from '../../src/core/relics';
import { mountBoardView, type BoardViewContext } from '../../src/ui/boardView';
import { SOL4, puzzle4 } from '../core/fixture';

let root: HTMLElement;
let completed = 0;
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="r"></div>';
  root = document.getElementById('r')!;
  completed = 0;
});
afterEach(() => vi.useRealTimers());

function ctx(board: BoardState, mods: BoardMods = defaultMods()): BoardViewContext {
  return {
    board: () => board, mods, target: 100, circleLabel: 'c', boardLabel: 'b', stability: () => 5, maxStability: 5, gold: () => 0,
    relics: () => [], place: (c, i) => place(board, c, i, mods), note: (c, i) => toggleNote(board, c, i), onComplete: () => { completed++; },
  };
}

describe('revisión final', () => {
  test('un tablero ya completo al montarse (recarga durante la animación) termina igualmente', () => {
    const b = createBoard(puzzle4(), defaultMods());
    b.cells = SOL4.slice();
    mountBoardView(root, ctx(b));
    vi.advanceTimersByTime(2000);
    expect(completed).toBe(1);
  });

  test('destruir la vista antes de que acabe la animación cancela el aviso de fin', () => {
    const b = createBoard(puzzle4(), defaultMods());
    b.cells = SOL4.map((v, i) => (i === 5 ? null : v));
    const view = mountBoardView(root, ctx(b));
    root.querySelectorAll<HTMLElement>('[role="gridcell"]')[5].click();
    root.querySelector<HTMLButtonElement>('.bandeja [data-ing="3"]')!.click();
    view.destroy();
    vi.advanceTimersByTime(2000);
    expect(completed).toBe(0);
  });

  test('con Alambique Doble, el aviso de doble reacción dice ×3', () => {
    const mods = buildMods(['alambique-doble']);
    const b = createBoard(puzzle4(), mods);
    b.cells = SOL4.map((v, i) => (i === 5 || i === 6 ? null : v));
    mountBoardView(root, ctx(b, mods));
    root.querySelectorAll<HTMLElement>('[role="gridcell"]')[5].click();
    expect(root.querySelector('.pista')!.textContent).toContain('×3');
  });
});
