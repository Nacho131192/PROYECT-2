import { BOSSES } from '../core/bosses';
import { BOSS_ORDER, type RunState } from '../core/run';
import type { BossId } from '../core/types';
import { emblemBackdrop, glyphSvg } from './art';
import { escapeText } from './dom';
import { ROMAN } from './hud';

export const bossInfo = (id: BossId) => BOSSES[id];

export function mountBossView(root: HTMLElement, run: RunState, onStart: () => void): void {
  const id = BOSS_ORDER[run.circle];
  const b = BOSSES[id];
  root.innerHTML = `
  <section class="pantalla pantalla-jefe jefe-${id}">
    <div class="jefe-centro">
      <p class="jefe-circulo">Círculo ${ROMAN[run.circle]} · Jefe</p>
      <div class="emblema jefe">${emblemBackdrop()}${glyphSvg(b.glyph, 1.2)}</div>
      <h1>${escapeText(b.name)}</h1>
      <p class="jefe-regla">${escapeText(b.text)}</p>
    </div>
    <button type="button" class="boton" data-accion="enfrentar">Enfrentarse</button>
  </section>`;
  root.querySelector('[data-accion="enfrentar"]')!.addEventListener('click', onStart);
}
