import { boardNumber, type RunState } from '../core/run';
import { glyphSvg, emblemBackdrop } from './art';
import { countTo, fmt } from './dom';
import { circleLabel, miniHud } from './hud';

export function mountResultView(root: HTMLElement, run: RunState, onContinue: () => void): void {
  const r = run.lastResult!;
  const num = boardNumber(run);
  const bonus = r.goldEarned - 3 - r.bonusGold;
  const rows = [
    ['Oro base', '+3'],
    bonus > 0 ? ['Por superar el objetivo', `+${bonus}`] : null,
    r.bonusGold > 0 ? ['Reactivos', `+${r.bonusGold}`] : null,
  ].filter(Boolean) as [string, string][];
  root.innerHTML = `
  <section class="pantalla pantalla-resultado${r.reached ? ' logrado' : ' fallido'}">
    <header class="hud"><div class="nivel"><small>${circleLabel(run)}</small><b>Tablero ${(num % 3) + 1} de 3</b></div>${miniHud(run)}</header>
    <div class="resultado-centro">
      <div class="emblema">${emblemBackdrop()}${glyphSvg(r.reached ? 'caldero' : 'grieta', 1.4)}</div>
      <h1>${r.reached ? 'Tablero superado' : 'Objetivo no alcanzado'}</h1>
      <p class="cifra-grande"><b class="res-esencia">0</b><span>de esencia</span></p>
      <p class="objetivo-linea">Objetivo ${fmt(r.target)}${r.multiplier > 1 ? ` · Destilación Pura ×${String(r.multiplier).replace('.', ',')}` : ''}</p>
      ${r.stabilityLost ? '<p class="aviso-perdida">El caldero pierde 1 de estabilidad.</p>' : ''}
    </div>
    <div class="cuenta">
      ${rows.map(([a, b]) => `<div class="fila-cuenta"><span>${a}</span><b>${b}</b></div>`).join('')}
      <div class="fila-cuenta total"><span>Ganas</span><b>${glyphSvg('moneda', 2)} ${r.goldEarned} de oro</b></div>
    </div>
    <button type="button" class="boton" data-accion="tienda">Ir a la tienda</button>
  </section>`;
  countTo(root.querySelector('.res-esencia') as HTMLElement, 0, r.essence, 900);
  root.querySelector('[data-accion="tienda"]')!.addEventListener('click', onContinue);
}
