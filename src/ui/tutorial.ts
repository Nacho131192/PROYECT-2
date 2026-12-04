import type { PlaceOutcome } from '../core/board';
import { escapeText } from './dom';

const STEPS = [
  { title: 'Coloca un ingrediente', text: 'Cada ingrediente aparece una vez por fila, columna y región. Toca una casilla vacía y elige el que falta.' },
  { title: 'Cierra un grupo', text: 'Completa una fila, columna o región para destilar la suma de su esencia. Cada cierre seguido sube la racha.' },
  { title: 'Busca reacciones', text: 'Si una sola colocación cierra dos o tres grupos a la vez, la esencia se multiplica. Guarda esas casillas para el final.' },
];

export interface Tutorial { notify(out: PlaceOutcome): void; destroy(): void }

/** Avisos de una sola vez fuera del tablero, con el mismo estilo que el tutorial. */
export const TIPS = {
  tienda: {
    title: 'Cómo funciona la tienda',
    text: (slots: number, repair: number) => `Con el oro de cada tablero compras reactivos: cartas que doblan las reglas a tu favor. Tienes ${slots} ranuras; si se llenan, sustituyes uno y te devuelven la mitad de lo que costó. «Renovar» cambia las ofertas y «Reparar caldero» devuelve un frasco de estabilidad por ${repair} de oro.`,
  },
  jefe: {
    title: 'Tu primer jefe',
    text: () => 'El último tablero de cada círculo es un jefe: cambia una regla en tu contra durante ese tablero. Léela con calma; durante la partida la recordarás debajo del tablero. Si lo superas, pasas al siguiente círculo.',
  },
} as const;
export type TipId = keyof typeof TIPS;

/** Muestra un aviso con botón «Entendido» y lo coloca tras `after` (o al final de `host`). */
export function showTip(host: HTMLElement, title: string, text: string, onDone: () => void, after?: Element | null): void {
  const el = document.createElement('div');
  el.className = 'tutorial';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="tutorial-cab"><b>${escapeText(title)}</b><button type="button" class="tutorial-saltar">Entendido</button></div><p>${escapeText(text)}</p>`;
  el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.tutorial-saltar')) { el.remove(); onDone(); } });
  if (after) after.after(el);
  else host.appendChild(el);
}

/** Tres avisos que se cierran al hacer lo que piden. */
export function startTutorial(host: HTMLElement, onDone: () => void): Tutorial {
  let step = 0;
  const el = document.createElement('div');
  el.className = 'tutorial';
  el.setAttribute('role', 'status');
  host.appendChild(el);
  const render = () => {
    const s = STEPS[step];
    el.innerHTML = `<div class="tutorial-cab"><b>${step + 1}/3 · ${escapeText(s.title)}</b><button type="button" class="tutorial-saltar">${step === 2 ? 'Entendido' : 'Saltar'}</button></div><p>${escapeText(s.text)}</p>`;
  };
  const finish = () => { el.remove(); onDone(); };
  el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.tutorial-saltar')) finish(); });
  render();
  return {
    notify(out) {
      if (out.kind !== 'colocada') return;
      const done = step === 0 || (step === 1 && out.closed.length >= 1) || (step === 2 && out.closed.length >= 2);
      if (!done) return;
      step++;
      if (step >= STEPS.length) finish();
      else render();
    },
    destroy() { el.remove(); },
  };
}
