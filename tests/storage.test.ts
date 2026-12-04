// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest';
import { clearAll, clearRun, DEFAULT_SETTINGS, emptyStats, loadRun, loadStats, saveRun, loadSettings, saveSettings, saveStats } from '../src/storage';
import { applyPlace, continueAfterResult, finishBoard, newRun } from '../src/core/run';

beforeEach(() => localStorage.clear());

test('guardar y cargar devuelve el mismo estado, con las mismas ofertas', () => {
  const run = newRun(21);
  const b = run.board!;
  let placed = 0;
  b.cells.forEach((v, i) => { if (v === null && placed < 3) { applyPlace(run, i, b.puzzle.solution[i]); placed++; } });
  saveRun(run);
  expect(loadRun()).toEqual(run);
  b.cells.forEach((v, i) => { if (v === null) applyPlace(run, i, b.puzzle.solution[i]); });
  finishBoard(run);
  continueAfterResult(run);
  saveRun(run);
  const loaded = loadRun()!;
  expect(loaded.phase).toBe('tienda');
  expect(loaded.shop!.offers).toEqual(run.shop!.offers);
});

test('una partida guardada con el tablero dañado devuelve null', () => {
  const run = newRun(5);
  saveRun({ ...run, board: { ...run.board!, cells: run.board!.cells.slice(0, 3) } });
  expect(loadRun()).toBeNull();
  saveRun({ ...run, relics: 'nada' as unknown as typeof run.relics });
  expect(loadRun()).toBeNull();
  saveRun({ ...run, gold: Number.NaN });
  expect(loadRun()).toBeNull();
  saveRun({ ...run, phase: 'tienda', shop: null });
  expect(loadRun()).toBeNull();
});

test('un JSON corrupto o de otra versión devuelve null', () => {
  localStorage.setItem('transmuta-partida-v1', '{roto');
  expect(loadRun()).toBeNull();
  localStorage.setItem('transmuta-partida-v1', JSON.stringify({ version: 99 }));
  expect(loadRun()).toBeNull();
});

test('borrar la partida', () => {
  saveRun(newRun(1));
  clearRun();
  expect(loadRun()).toBeNull();
});

test('ajustes: tutorial visto', () => {
  expect(loadSettings().tutorialDone).toBe(false);
  saveSettings({ ...DEFAULT_SETTINGS, tutorialDone: true });
  expect(loadSettings().tutorialDone).toBe(true);
});

test('ajustes: el sonido está activado salvo que se silencie', () => {
  expect(loadSettings().sound).toBe(true);
  saveSettings({ ...DEFAULT_SETTINGS, sound: false });
  expect(loadSettings().sound).toBe(false);
});

test('ajustes antiguos: silenciar el sonido también silenciaba la vibración', () => {
  localStorage.setItem('transmuta-ajustes-v1', JSON.stringify({ tutorialDone: true, sound: false }));
  const s = loadSettings();
  expect(s.vibration).toBe(false);
  expect(s.volume).toBe(70);
  expect(s.calm).toBe(false);
});

test('estadísticas: se guardan, se sanean y «Borrar datos» lo quita todo', () => {
  expect(loadStats()).toEqual(emptyStats());
  const st = { ...emptyStats(), games: 3, triples: 5, bosses: { niebla: [1, 2] as [number, number] } };
  saveStats(st);
  expect(loadStats()).toEqual(st);
  localStorage.setItem('transmuta-estadisticas-v1', JSON.stringify({ games: -4, placed: 'x' }));
  expect(loadStats().games).toBe(0);
  saveRun(newRun(3));
  saveSettings({ ...DEFAULT_SETTINGS, tutorialDone: true });
  clearAll();
  expect(loadRun()).toBeNull();
  expect(loadSettings().tutorialDone).toBe(false);
  expect(loadStats()).toEqual(emptyStats());
});
