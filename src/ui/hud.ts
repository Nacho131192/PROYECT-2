import { MAX_STABILITY } from '../config/balance';
import { CIRCLE_NAMES, type RunState } from '../core/run';
import { flaskSvg, glyphSvg } from './art';

export const ROMAN = ['I', 'II', 'III'] as const;
export const circleLabel = (run: RunState) => `Círculo ${ROMAN[run.circle]} · ${CIRCLE_NAMES[run.circle]}`;

/** Frascos de estabilidad y oro, para las cabeceras de pantalla. */
export function miniHud(run: RunState): string {
  const flasks = Array.from({ length: MAX_STABILITY }, (_, k) => flaskSvg(k < run.stability)).join('');
  return `<div class="hud-datos"><span class="estabilidad" role="img" aria-label="Estabilidad ${run.stability} de ${MAX_STABILITY}">${flasks}</span><span class="oro">${glyphSvg('moneda', 2)}<b class="oro-valor">${run.gold}</b></span></div>`;
}
