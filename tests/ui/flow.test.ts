// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { startApp, type AppController } from '../../src/ui/app';
import { loadStats } from '../../src/storage';

let root: HTMLElement;
let app: AppController;

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="app"></div>';
  root = document.getElementById('app')!;
  app = startApp(root, { seed: 11, skipHome: true });
});
afterEach(() => vi.useRealTimers());

function solveByTaps() {
  const b = app.run().board!;
  const cells = root.querySelectorAll<HTMLElement>('[role="gridcell"]');
  b.cells.forEach((v, i) => {
    if (v !== null) return;
    cells[i].click();
    root.querySelector<HTMLButtonElement>(`.bandeja [data-ing="${b.puzzle.solution[i]}"]`)!.click();
  });
  vi.advanceTimersByTime(2000);
}

describe('flujo de la partida', () => {
  test('las estadísticas registran colocaciones, errores y tableros superados', () => {
    const b = app.run().board!;
    const empty = b.cells.findIndex((v) => v === null);
    const wrong = (b.puzzle.solution[empty] + 1) % 4;
    root.querySelectorAll<HTMLElement>('[role="gridcell"]')[empty].click();
    root.querySelector<HTMLButtonElement>(`.bandeja [data-ing="${wrong}"]`)!.click();
    root.querySelectorAll<HTMLElement>('[role="gridcell"]')[empty].click(); // deselecciona
    solveByTaps();
    const st = loadStats();
    expect(st.errors).toBe(1);
    expect(st.boardsCleared).toBe(1);
    expect(st.placed.reduce((a, n) => a + n, 0)).toBe(b.cells.length - b.puzzle.givens.filter(Boolean).length);
    expect(st.triples).toBeGreaterThanOrEqual(1);
  });

  test('completar un tablero muestra el resultado con esencia, objetivo y oro', () => {
    solveByTaps();
    const res = root.querySelector('.pantalla-resultado');
    expect(res).not.toBeNull();
    expect(res!.textContent).toContain('Objetivo');
    expect(res!.textContent).toContain('oro');
  });

  test('«Ir a la tienda» abre la tienda con 3 cartas', () => {
    solveByTaps();
    root.querySelector<HTMLButtonElement>('[data-accion="tienda"]')!.click();
    expect(root.querySelectorAll('.pantalla-tienda .oferta .carta')).toHaveLength(3);
  });

  test('comprar pone la carta en una ranura y resta el oro', () => {
    solveByTaps();
    root.querySelector<HTMLButtonElement>('[data-accion="tienda"]')!.click();
    app.run().gold = 50;
    app.render();
    const before = app.run().gold;
    root.querySelector<HTMLButtonElement>('[data-comprar="0"]')!.click();
    expect(app.run().relics).toHaveLength(1);
    expect(app.run().gold).toBeLessThan(before);
    expect(root.querySelectorAll('.pantalla-tienda .mis-ranuras .ranura:not(.vacia)')).toHaveLength(1);
  });

  test('sin oro suficiente, el botón de compra está desactivado', () => {
    solveByTaps();
    root.querySelector<HTMLButtonElement>('[data-accion="tienda"]')!.click();
    app.run().gold = 0;
    app.render();
    expect(root.querySelector<HTMLButtonElement>('[data-comprar="0"]')!.disabled).toBe(true);
  });

  test('con la estabilidad a 0 aparece la derrota con «Nueva partida»', () => {
    const run = app.run();
    run.stability = 1;
    const b = run.board!;
    const cell = b.cells.findIndex((v) => v === null);
    root.querySelectorAll<HTMLElement>('[role="gridcell"]')[cell].click();
    root.querySelector<HTMLButtonElement>(`.bandeja [data-ing="${(b.puzzle.solution[cell] + 1) % 4}"]`)!.click();
    vi.advanceTimersByTime(2000);
    const end = root.querySelector('.pantalla-final');
    expect(end).not.toBeNull();
    expect(end!.textContent).toContain('Nueva partida');
  });
});
