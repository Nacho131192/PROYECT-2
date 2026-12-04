import { describe, expect, test } from 'vitest';
import { createBoard, place, placeQuintessence } from '../../src/core/board';
import { RELICS, buildMods, errorCost, relicBoardEnd, relicBoardStart, type RelicId } from '../../src/core/relics';
import { SOL4, puzzle4 } from './fixture';

const board = (owned: RelicId[]) => {
  const mods = buildMods(owned);
  return { mods, s: createBoard(puzzle4(), mods) };
};

describe('catálogo', () => {
  test('hay 15 reactivos con precio según rareza', () => {
    expect(Object.keys(RELICS)).toHaveLength(15);
    expect(RELICS['alambique-doble'].rarity).toBe('rara');
    expect(RELICS['piedra-filosofal'].rarity).toBe('legendaria');
    expect(RELICS['sal-de-piedra'].name).toBe('Sal de Piedra');
  });
});

describe('puntuación', () => {
  test('Brasa Viva: un Fuego vale 10', () => {
    const { mods, s } = board(['brasa-viva']);
    expect(place(s, 6, 0, mods)).toMatchObject({ points: 10 });
  });

  test('Rocío del Alba: un Agua vale 10', () => {
    const { mods, s } = board(['rocio-del-alba']);
    expect(place(s, 1, 1, mods)).toMatchObject({ points: 10 });
  });

  test('Cuarzo Angular: una esquina vale 15', () => {
    const { mods, s } = board(['cuarzo-angular']);
    expect(place(s, 3, 3, mods)).toMatchObject({ points: 15 });
  });

  test('Mortero de Bronce: cerrar una región con racha 1 deja la racha en 3', () => {
    const { mods, s } = board(['mortero-de-bronce']);
    place(s, 1, 1, mods); // fila 0 aún abierta (falta la 3)
    place(s, 4, 2, mods);
    place(s, 5, 3, mods); // cierra la región superior izquierda
    expect(s.streak).toBe(3);
  });

  test('Alambique Doble: dos grupos cerrados juntos multiplican por 3', () => {
    const { mods, s } = board(['alambique-doble']);
    s.cells = SOL4.map((v, i) => (i === 5 || i === 6 ? null : v));
    // la casilla 5 cierra columna 1 y región 0 (la fila 1 sigue abierta por la 6)
    const r = place(s, 5, 3, mods);
    expect(r).toMatchObject({ points: 5 + 40 * 3 });
  });

  test('Ouroboros: solo la primera colocación sin cierre conserva la racha', () => {
    const { mods, s } = board(['ouroboros']);
    s.streak = 3;
    place(s, 1, 1, mods);
    expect(s.streak).toBe(3);
    place(s, 4, 2, mods);
    expect(s.streak).toBe(1);
  });

  test('Vapor Diagonal: cerrar una diagonal puntúa', () => {
    const { mods, s } = board(['vapor-diagonal']);
    // diagonal principal: 0,5,10,15. Rellenamos todo salvo 15 y la columna/fila/región de 15 ya cerradas no.
    s.cells = SOL4.map((v, i) => (i === 15 || i === 14 || i === 11 ? null : v));
    const r = place(s, 15, 0, mods);
    expect(r).toMatchObject({ points: 5 + 20 });
    expect(r.kind === 'colocada' && r.closed[0].kind).toBe('diagonal');
  });

  test('Pacto Volátil: toda la esencia vale el doble', () => {
    const { mods, s } = board(['pacto-volatil']);
    expect(place(s, 1, 1, mods)).toMatchObject({ points: 10 });
  });

  test('Piedra Filosofal: los cierres de la Quintaesencia puntúan doble', () => {
    const { mods, s } = board(['piedra-filosofal']);
    s.cells = SOL4.map((v, i) => (i === 5 ? null : v));
    expect(placeQuintessence(s, 5, mods)).toMatchObject({ points: 5 + 60 * 3 * 2 });
  });
});

describe('inicio y final de tablero', () => {
  test('ayudas al empezar', () => {
    expect(relicBoardStart(['sal-de-piedra', 'frasco-de-temple', 'ojo-de-saturno', 'piedra-filosofal'])).toEqual({ extraReveals: 1, freeErrors: 1, quintessence: 1, saturnEye: 1 });
    expect(relicBoardStart([])).toEqual({ extraReveals: 0, freeErrors: 0, quintessence: 0, saturnEye: 0 });
  });

  test('Destilación Pura: ×1,5 sin errores', () => {
    expect(relicBoardEnd(['destilacion-pura'], { errors: 0, stability: 5, essence: 100 }).essenceMultiplier).toBe(1.5);
    expect(relicBoardEnd(['destilacion-pura'], { errors: 1, stability: 5, essence: 100 }).essenceMultiplier).toBe(1);
  });

  test('Bolsa del Gremio: +2 de oro; Balanza de Plata: oro igual a la estabilidad', () => {
    expect(relicBoardEnd(['bolsa-del-gremio'], { errors: 0, stability: 4, essence: 0 }).extraGold).toBe(2);
    expect(relicBoardEnd(['balanza-de-plata'], { errors: 0, stability: 4, essence: 0 }).extraGold).toBe(4);
  });

  test('coste de un error', () => {
    expect(errorCost([])).toBe(1);
    expect(errorCost(['pacto-volatil'])).toBe(2);
  });
});

describe('Ouroboros (revisión)', () => {
  test('no se gasta en una colocación sin cierre con racha ×1', () => {
    const { mods, s } = board(['ouroboros']);
    place(s, 1, 1, mods); // racha ×1: no hay nada que salvar
    s.streak = 3;
    place(s, 4, 2, mods);
    expect(s.streak).toBe(3);
    place(s, 6, 0, mods);
    expect(s.streak).toBe(1);
  });
});
