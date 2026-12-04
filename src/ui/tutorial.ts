import type { PlaceOutcome } from '../core/board';
import { escapeText } from './dom';

const STEPS = [
  { title: 'Coloca un ingrediente', text: 'Cada ingrediente aparece una vez por fila, columna y región. Toca una casilla vacía y elige el que falta.' },
  { title: 'Cierra un grupo', text: 'Completa una fila, columna o región para destilar la suma de su esencia. Cada cierre seguido sube la racha.' },
  { title: 'Busca reacciones', text: 'Si una sola colocación cierra dos o tres grupos a la vez, la esencia se multiplica. Guarda esas casillas para el final.' },
];

export interface Tutorial { notify(out: PlaceOutcome): void; destroy(): void }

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
