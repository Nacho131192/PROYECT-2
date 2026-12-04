import { describe, expect, test } from 'vitest';
import { BOSSES, homunculusErase } from '../../src/core/bosses';
import { createBoard, defaultMods, place, wouldClose } from '../../src/core/board';
import { createRng } from '../../src/core/rng';
import { buildMods } from '../../src/core/relics';
import { applyPlace, continueAfterResult, finishBoard, leaveShop, newRun, startBoard, type RunState } from '../../src/core/run';
import { countSolutions } from '../../src/core/solver';
import { SOL4, puzzle4 } from './fixture';

function solve(run: RunState) {
  const b = run.board!;
  b.cells.forEach((v, i) => { if (v === null) applyPlace(run, i, b.puzzle.solution[i]); });
}

/** Avanza la partida hasta el aviso del jefe del círculo indicado y lo empieza. */
function toBoss(seed: number, circle: number): RunState {
  const run = newRun(seed);
  for (let k = 0; k < circle * 3 + 2; k++) {
    if (run.phase === 'aviso-jefe') startBoard(run);
    solve(run);
    run.board!.essence = 1e6;
    finishBoard(run);
    continueAfterResult(run);
    leaveShop(run);
  }
  startBoard(run);
  return run;
}

describe('catálogo', () => {
  test('tres jefes con nombre y regla', () => {
    expect(BOSSES.niebla.name).toBe('La Niebla');
    expect(BOSSES['balanza-corrupta'].name).toBe('La Balanza Corrupta');
    expect(BOSSES.homunculo.name).toBe('El Homúnculo');
  });
});

describe('La Niebla', () => {
  test('cubre exactamente 2 pistas y el tablero es único sin ellas', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const run = toBoss(seed, 0);
      const b = run.board!;
      expect(run.boss!.id).toBe('niebla');
      expect(run.boss!.fogged).toHaveLength(2);
      expect(run.boss!.fogged.every((c) => b.puzzle.givens[c])).toBe(true);
      const grid = b.cells.map((v, i) => (run.boss!.fogged.includes(i) ? null : v));
      expect(countSolutions(b.puzzle.layout, grid, 2)).toBe(1);
    }
  });

  test('la niebla de una pista se disipa al cerrar un grupo que la contiene', () => {
    const run = toBoss(1, 0);
    const b = run.board!;
    const fog = run.boss!.fogged[0];
    const row = Math.floor(fog / 4);
    for (let c = 0; c < 4; c++) {
      const i = row * 4 + c;
      if (b.cells[i] === null) applyPlace(run, i, b.puzzle.solution[i]);
    }
    expect(run.boss!.fogged).not.toContain(fog);
  });
});

describe('La Balanza Corrupta', () => {
  test('el ingrediente maldito vale 0 y no cambia la racha', () => {
    const mods = buildMods([], { cursed: 3 });
    const s = createBoard(puzzle4(), mods);
    s.cells = SOL4.map((v, i) => (i === 5 ? null : v));
    s.streak = 2;
    const r = place(s, 5, 3, mods);
    // la fila, la columna y la región suman 15 cada una (el maldito vale 0)
    expect(r).toMatchObject({ kind: 'colocada', points: 0 + (15 * 3) * 3 * 2 });
    expect(s.streak).toBe(2);
  });

  test('la partida asigna un ingrediente maldito en el jefe del Círculo II', () => {
    const run = toBoss(2, 1);
    expect(run.boss!.id).toBe('balanza-corrupta');
    expect(run.boss!.cursed).not.toBeNull();
    expect(run.board!.puzzle.layout.size).toBe(6);
  });
});

describe('El Homúnculo', () => {
  test('nunca borra pistas ni casillas de grupos cerrados, y rompe la racha', () => {
    const mods = defaultMods();
    const s = createBoard(puzzle4(), mods);
    place(s, 1, 1, mods);
    place(s, 3, 3, mods); // cierra la fila 0
    place(s, 4, 2, mods); // no cierra nada
    s.streak = 4;
    const rng = createRng(3);
    for (let k = 0; k < 20; k++) {
      const t = structuredClone(s);
      const erased = homunculusErase(t, rng);
      expect(erased).toBe(4);
      expect(t.cells[4]).toBeNull();
      expect(t.streak).toBe(1);
    }
  });

  test('si no hay casilla elegible no hace nada', () => {
    const s = createBoard(puzzle4(), defaultMods());
    expect(homunculusErase(s, createRng(1))).toBeNull();
  });

  test('actúa cada 8 colocaciones correctas y tras cada error', () => {
    const run = toBoss(3, 2);
    expect(run.boss!.id).toBe('homunculo');
    const b = run.board!;
    const empties = () => b.cells.flatMap((v, i) => (v === null ? [i] : []));
    // casillas que no cierran grupos, para que el Homúnculo siempre tenga qué borrar
    const open = () => empties().filter((i) => wouldClose(b, i) === 0);
    let erasedCount = 0;
    for (let k = 0; k < 8; k++) {
      const before = empties().length;
      const i = open()[0];
      applyPlace(run, i, b.puzzle.solution[i]);
      if (empties().length === before) erasedCount++;
    }
    expect(erasedCount).toBe(1);
    const before = empties().length;
    const i = open()[0];
    applyPlace(run, i, ((b.puzzle.solution[i] + 1) % 6) as never);
    expect(run.lastErased).not.toBeNull();
    expect(empties().length).toBe(before + 1);
  });
});
