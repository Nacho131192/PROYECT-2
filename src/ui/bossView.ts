import { BOSS_ORDER, type RunState } from '../core/run';
import { glyphSvg } from './art';
import { escapeText } from './dom';
import { ROMAN } from './hud';

const BOSS_INFO = {
  niebla: { name: 'La Niebla', glyph: 'niebla', text: 'Dos pistas están cubiertas de niebla: sabes que hay pista, pero no cuál. La niebla se disipa al cerrar un grupo que la contenga.' },
  'balanza-corrupta': { name: 'La Balanza Corrupta', glyph: 'balanza-corrupta', text: 'Un ingrediente queda maldito: vale 0 y sus cierres no suben la racha.' },
  homunculo: { name: 'El Homúnculo', glyph: 'homunculo', text: 'Cada 8 colocaciones, y tras cada error, borra uno de tus ingredientes y rompe la racha.' },
} as const;

export const bossInfo = (id: keyof typeof BOSS_INFO) => BOSS_INFO[id];

export function mountBossView(root: HTMLElement, run: RunState, onStart: () => void): void {
  const id = BOSS_ORDER[run.circle];
  const b = BOSS_INFO[id];
  root.innerHTML = `
  <section class="pantalla pantalla-jefe jefe-${id}">
    <div class="jefe-centro">
      <p class="jefe-circulo">Círculo ${ROMAN[run.circle]} · Jefe</p>
      <div class="emblema jefe">${glyphSvg(b.glyph, 1.2)}</div>
      <h1>${escapeText(b.name)}</h1>
      <p class="jefe-regla">${escapeText(b.text)}</p>
    </div>
    <button type="button" class="boton" data-accion="enfrentar">Enfrentarse</button>
  </section>`;
  root.querySelector('[data-accion="enfrentar"]')!.addEventListener('click', onStart);
}
