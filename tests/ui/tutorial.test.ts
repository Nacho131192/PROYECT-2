// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest';
import { showTip, TIPS } from '../../src/ui/tutorial';
import { loadSettings, saveSettings } from '../../src/storage';

beforeEach(() => { document.body.innerHTML = '<section id="h"><p class="intro"></p><footer></footer></section>'; localStorage.clear(); });

test('el aviso aparece tras el elemento indicado y se cierra con «Entendido»', () => {
  const host = document.getElementById('h')!;
  let done = 0;
  showTip(host, TIPS.tienda.title, TIPS.tienda.text(5, 4), () => done++, host.querySelector('.intro'));
  const tip = host.querySelector('.tutorial')!;
  expect(tip.previousElementSibling?.className).toBe('intro');
  expect(tip.textContent).toContain('5 ranuras');
  (tip.querySelector('.tutorial-saltar') as HTMLButtonElement).click();
  expect(host.querySelector('.tutorial')).toBeNull();
  expect(done).toBe(1);
});

test('los avisos vistos se guardan en los ajustes', () => {
  expect(loadSettings().tips).toEqual([]);
  saveSettings({ ...loadSettings(), tips: ['tienda'] });
  expect(loadSettings().tips).toEqual(['tienda']);
});
