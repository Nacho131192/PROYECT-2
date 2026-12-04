import { RELICS } from '../core/relics';
import type { RunState } from '../core/run';
import { glyphSvg, emblemBackdrop } from './art';
import { countTo, escapeText, fmt } from './dom';

export function mountEndView(root: HTMLElement, run: RunState, onNew: () => void): void {
  const win = run.phase === 'victoria';
  const relics = run.relics.map((id) => `<span class="ranura${RELICS[id].rarity === 'legendaria' ? ' legendaria' : ''}" title="${escapeText(RELICS[id].name)}">${glyphSvg(RELICS[id].glyph)}</span>`).join('');
  root.innerHTML = `
  <section class="pantalla pantalla-final ${win ? 'victoria' : 'derrota'}">
    <div class="final-centro">
      <div class="emblema grande">${emblemBackdrop()}${glyphSvg(win ? 'corona' : 'grieta', 1.3)}</div>
      <h1>${win ? 'La Gran Obra está completa' : 'El caldero ha estallado'}</h1>
      <p class="final-sub">${win ? 'Has transmutado los tres círculos.' : 'La mezcla se volvió inestable. Otra vez será.'}</p>
      <p class="cifra-grande"><b class="fin-esencia">0</b><span>de esencia total</span></p>
    </div>
    <dl class="estadisticas">
      <div><dt>Tableros superados</dt><dd>${run.stats.boardsCleared} de 9</dd></div>
      <div><dt>Mejor colocación</dt><dd>${fmt(run.stats.bestPlacement)}</dd></div>
      <div><dt>Errores</dt><dd>${run.stats.errors}</dd></div>
      <div><dt>Oro sin gastar</dt><dd>${run.gold}</dd></div>
    </dl>
    ${relics ? `<div class="final-reactivos"><h2>Tus reactivos</h2><div class="ranuras">${relics}</div></div>` : ''}
    <button type="button" class="boton" data-accion="nueva">Nueva partida</button>
  </section>`;
  countTo(root.querySelector('.fin-esencia') as HTMLElement, 0, run.totalEssence, 1200);
  root.querySelector('[data-accion="nueva"]')!.addEventListener('click', onNew);
}
