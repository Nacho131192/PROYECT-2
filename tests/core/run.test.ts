import { describe, expect, test } from 'vitest';
import {
  buyRelic, canAfford, priceOf, sellValue, continueAfterResult, finishBoard, leaveShop, newRun, applyPlace, repair, reroll, sellRelic,
  startBoard, useSaturnEye, useQuintessence, boardNumber, type RunState,
} from '../../src/core/run';
import { TARGETS } from '../../src/config/balance';
import { isComplete } from '../../src/core/board';

/** Coloca un ingrediente incorrecto en la primera casilla vacía. */
function makeError(run: RunState) {
  const b = run.board!;
  const cell = b.cells.findIndex((v) => v === null);
  const wrong = ((b.puzzle.solution[cell] + 1) % b.puzzle.layout.size) as never;
  return applyPlace(run, cell, wrong);
}

/** Resuelve el tablero actual sin errores. */
function solve(run: RunState) {
  const b = run.board!;
  b.cells.forEach((v, i) => { if (v === null) applyPlace(run, i, b.puzzle.solution[i]); });
}

describe('partida', () => {
  test('una partida nueva empieza en 4×4 con estabilidad 5 y oro 0', () => {
    const run = newRun(1);
    expect(run.stability).toBe(5);
    expect(run.gold).toBe(0);
    expect(run.phase).toBe('tablero');
    expect(run.board!.puzzle.layout.size).toBe(4);
    expect(run.board!.puzzle.givens.filter(Boolean)).toHaveLength(6);
  });

  test('un error resta 1 de estabilidad, y 2 con Pacto Volátil', () => {
    const run = newRun(1);
    makeError(run);
    expect(run.stability).toBe(4);
    run.relics = ['pacto-volatil'];
    makeError(run);
    expect(run.stability).toBe(2);
  });

  test('Frasco de Temple: el primer error del tablero es gratis', () => {
    const run = newRun(1);
    run.relics = ['frasco-de-temple'];
    startBoard(run);
    makeError(run);
    expect(run.stability).toBe(5);
    makeError(run);
    expect(run.stability).toBe(4);
  });

  test('con estabilidad 0 llega la derrota y nunca baja de 0', () => {
    const run = newRun(1);
    run.relics = ['pacto-volatil'];
    run.stability = 1;
    makeError(run);
    expect(run.stability).toBe(0);
    expect(run.phase).toBe('derrota');
  });

  test('no llegar al objetivo cuesta 1 de estabilidad', () => {
    const run = newRun(1);
    solve(run);
    run.board!.essence = 10;
    const r = finishBoard(run);
    expect(r.reached).toBe(false);
    expect(r.stabilityLost).toBe(1);
    expect(run.stability).toBe(4);
    expect(r.goldEarned).toBe(3);
  });

  test('oro: 3 más 1 por cada 20% sobre el objetivo, con máximo +5', () => {
    const run = newRun(1);
    solve(run);
    run.board!.essence = Math.round(TARGETS[0] * 1.5);
    expect(finishBoard(run).goldEarned).toBe(3 + 2);
    const run2 = newRun(2);
    solve(run2);
    run2.board!.essence = TARGETS[0] * 10;
    expect(finishBoard(run2).goldEarned).toBe(3 + 5);
  });
});

describe('tienda', () => {
  function inShop(seed = 3): RunState {
    const run = newRun(seed);
    solve(run);
    finishBoard(run);
    continueAfterResult(run);
    return run;
  }

  test('tras el resultado se abre la tienda con 3 ofertas distintas que no se tienen', () => {
    const run = inShop();
    expect(run.phase).toBe('tienda');
    expect(run.shop!.offers).toHaveLength(3);
    expect(new Set(run.shop!.offers).size).toBe(3);
  });

  test('la tienda es determinista', () => {
    const a = inShop(9), b = inShop(9);
    expect(a.shop!.offers).toEqual(b.shop!.offers);
  });

  test('reparar cuesta 4 y no pasa de 5', () => {
    const run = inShop();
    run.gold = 10;
    expect(repair(run)).toBe(false);
    run.stability = 3;
    expect(repair(run)).toBe(true);
    expect(run.stability).toBe(4);
    expect(run.gold).toBe(6);
  });

  test('renovar cuesta 2 y luego 3', () => {
    const run = inShop();
    run.gold = 10;
    expect(reroll(run)).toBe(true);
    expect(run.gold).toBe(8);
    expect(reroll(run)).toBe(true);
    expect(run.gold).toBe(5);
  });

  test('comprar con las ranuras llenas exige sustituir; vender devuelve la mitad', () => {
    const run = inShop();
    run.gold = 100;
    run.relics = ['sal-de-piedra', 'brasa-viva', 'rocio-del-alba', 'cuarzo-angular', 'ouroboros'];
    run.shop!.offers = ['bolsa-del-gremio', 'vapor-diagonal', 'pacto-volatil'];
    expect(buyRelic(run, 0)).toBe(false);
    expect(buyRelic(run, 0, 4)).toBe(true);
    expect(run.relics).toContain('bolsa-del-gremio');
    expect(run.relics).not.toContain('ouroboros');
    expect(run.gold).toBe(100 - 4 + 3);
    sellRelic(run, 0);
    expect(run.gold).toBe(99 + 2);
    expect(buyRelic(run, 0)).toBe(false);
  });

  test('con la mesa llena, lo que se obtiene al vender cuenta para pagar', () => {
    const run = inShop();
    run.relics = ['sal-de-piedra', 'brasa-viva', 'rocio-del-alba', 'cuarzo-angular', 'ouroboros'];
    run.shop!.offers = ['bolsa-del-gremio', 'vapor-diagonal', 'pacto-volatil'];
    const price = priceOf('bolsa-del-gremio');
    run.gold = price - sellValue('ouroboros');
    expect(canAfford(run, 0)).toBe(true);
    expect(buyRelic(run, 0, 4)).toBe(true);
    expect(run.gold).toBe(0);
  });

  test('con la mesa llena, si la venta no alcanza, no se compra ni se vende', () => {
    const run = inShop();
    run.relics = ['sal-de-piedra', 'brasa-viva', 'rocio-del-alba', 'cuarzo-angular', 'ouroboros'];
    run.shop!.offers = ['bolsa-del-gremio', 'vapor-diagonal', 'pacto-volatil'];
    run.gold = 0;
    const before = [...run.relics];
    expect(buyRelic(run, 0, 0)).toBe(false);
    expect(run.relics).toEqual(before);
    expect(run.gold).toBe(0);
  });

  test('sin oro suficiente no se compra', () => {
    const run = inShop();
    run.gold = 0;
    expect(buyRelic(run, 0)).toBe(false);
  });
});

describe('estructura', () => {
  test('el tercer tablero de cada círculo pasa por el aviso de jefe', () => {
    const run = newRun(4);
    for (let k = 0; k < 2; k++) {
      solve(run); finishBoard(run); continueAfterResult(run); leaveShop(run);
    }
    expect(run.phase).toBe('aviso-jefe');
    expect(boardNumber(run)).toBe(2);
  });

  test('tamaños y pistas por círculo, y victoria al completar el noveno', () => {
    const run = newRun(5);
    const sizes: number[] = [], clues: number[] = [];
    for (let k = 0; k < 9; k++) {
      if (run.phase === 'aviso-jefe') startBoard(run);
      sizes.push(run.board!.puzzle.layout.size);
      clues.push(run.board!.puzzle.givens.filter(Boolean).length);
      solve(run);
      expect(isComplete(run.board!)).toBe(true);
      run.board!.essence = 1e6;
      finishBoard(run);
      if (k < 8) { continueAfterResult(run); leaveShop(run); }
    }
    expect(sizes).toEqual([4, 4, 4, 6, 6, 6, 6, 6, 6]);
    expect(clues.slice(3, 5)).toEqual([14, 14]);
    expect(clues.slice(6, 8)).toEqual([11, 11]);
    expect(run.phase).toBe('victoria');
  });
});

describe('reactivos activos', () => {
  test('Ojo de Saturno revela un ingrediente una vez por tablero', () => {
    const run = newRun(6);
    run.relics = ['ojo-de-saturno'];
    startBoard(run);
    expect(useSaturnEye(run, 2)).toBe(true);
    const b = run.board!;
    expect(b.puzzle.solution.every((v, i) => v !== 2 || b.cells[i] === 2)).toBe(true);
    expect(useSaturnEye(run, 1)).toBe(false);
  });

  test('Piedra Filosofal coloca una Quintaesencia una vez por tablero', () => {
    const run = newRun(7);
    run.relics = ['piedra-filosofal'];
    startBoard(run);
    const cell = run.board!.cells.findIndex((v) => v === null);
    expect(useQuintessence(run, cell).kind).toBe('colocada');
    const other = run.board!.cells.findIndex((v) => v === null);
    expect(useQuintessence(run, other).kind).toBe('ignorada');
  });

  test('Sal de Piedra revela una casilla al empezar', () => {
    const run = newRun(8);
    run.relics = ['sal-de-piedra'];
    startBoard(run);
    expect(run.board!.revealed.filter(Boolean)).toHaveLength(1);
  });
});
