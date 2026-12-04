// @vitest-environment happy-dom
import { expect, test } from 'vitest';
import { isSoundOn, setSoundOn, sfx, vibrate } from '../../src/ui/sonido';

test('sin audio en el navegador, los sonidos no fallan', () => {
  expect(() => { sfx.colocar(0); sfx.cierre(); sfx.reaccion(); sfx.error(); sfx.monedas(); vibrate(40); }).not.toThrow();
});

test('el silencio se puede activar y desactivar', () => {
  setSoundOn(false);
  expect(isSoundOn()).toBe(false);
  setSoundOn(true);
  expect(isSoundOn()).toBe(true);
});
