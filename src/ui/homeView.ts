import type { Ingredient } from '../core/types';
import { glyphSvg, ingredientSvg } from './art';
import { fmt, openSheet } from './dom';

/** Escena del inicio: caldero de cobre con gemas flotando a la luz de las velas. */
function heroSvg(): string {
  const gems = ([
    [44, 70, 0, 0], [292, 58, 1, 0.6], [22, 160, 2, 1.2], [314, 150, 3, 1.8], [96, 22, 4, 2.4], [246, 14, 5, 3],
  ] as [number, number, Ingredient, number][])
    .map(([x, y, ing, d]) => `<g class="gema-flota" style="animation-delay:-${d}s">${ingredientSvg(ing, false).replace('<svg class="gema"', `<svg x="${x}" y="${y}" width="44" height="44"`)}</g>`)
    .join('');
  const bubbles = [150, 172, 196, 214, 184].map((x, k) => `<circle class="burbuja" cx="${x}" cy="150" r="${3 + (k % 3) * 2}" style="animation-delay:-${k * 0.7}s"/>`).join('');
  return `<svg class="escena" viewBox="0 0 360 300" role="img" aria-label="Caldero de cobre con ingredientes flotando">
  <defs>
    <radialGradient id="h-halo" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#ffb35c" stop-opacity=".55"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
    <linearGradient id="h-cobre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2c08a"/><stop offset=".35" stop-color="#c98a4f"/><stop offset=".75" stop-color="#7a4522"/><stop offset="1" stop-color="#3d200e"/></linearGradient>
    <radialGradient id="h-liquido" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff1b8"/><stop offset=".4" stop-color="#ffb347"/><stop offset="1" stop-color="#c2561c"/></radialGradient>
  </defs>
  <ellipse cx="180" cy="170" rx="175" ry="130" fill="url(#h-halo)"/>
  <ellipse cx="180" cy="284" rx="120" ry="10" fill="#000" opacity=".45"/>
  <path d="M112 262l-12 22M248 262l12 22M180 268v18" stroke="#5a3218" stroke-width="9" stroke-linecap="round"/>
  <path d="M76 150h208c0 74-46 122-104 122S76 224 76 150z" fill="url(#h-cobre)"/>
  <path d="M92 170c6 46 38 82 88 88" fill="none" stroke="#ffd9a6" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>
  <path d="M76 150c0 30 8 56 22 76" fill="none" stroke="#2b1408" stroke-opacity=".35" stroke-width="3"/>
  <ellipse cx="180" cy="150" rx="112" ry="22" fill="#5a3218"/>
  <ellipse cx="180" cy="148" rx="100" ry="16" fill="url(#h-liquido)"/>
  <ellipse cx="160" cy="144" rx="40" ry="5" fill="#fff6d6" opacity=".6"/>
  <path d="M60 150a120 24 0 0 0 240 0" fill="none" stroke="#f2c08a" stroke-width="4" stroke-opacity=".7"/>
  <g fill="#ffe3a8">${bubbles}</g>
  ${gems}
</svg>`;
}

export const HOW_TO_HTML = `
  <h2>Cómo se juega</h2>
  <div class="reglas">
    <section><h3>El tablero</h3><p>Cada ingrediente aparece una sola vez en cada fila, columna y región. Toca una casilla vacía y elige el ingrediente. Todo se resuelve con lógica: nunca hace falta adivinar.</p>
      <div class="fila-gemas">${[0, 1, 2, 3, 4, 5].map((k) => ingredientSvg(k as Ingredient)).join('')}</div></section>
    <section><h3>La esencia</h3><p>Cada ingrediente da 5 de esencia. Al completar una fila, columna o región, destilas la suma de sus casillas.</p>
      <p class="formula">Cierre = suma de los grupos × grupos cerrados a la vez × racha</p>
      <p>Cerrar fila, columna y región con una sola colocación es una <b>triple reacción</b>. Cada cierre seguido sube la <b>racha</b>; una colocación que no cierra nada la reinicia. Tú decides el orden.</p></section>
    <section><h3>La estabilidad</h3><p>El caldero tiene 5 frascos de estabilidad para toda la partida. Pierdes uno por cada error y otro si terminas un tablero sin llegar al objetivo de esencia. Sin frascos, el caldero estalla.</p></section>
    <section><h3>La tienda</h3><p>Tras cada tablero ganas oro para comprar reactivos: cartas que doblan las reglas. Tienes 5 ranuras. También puedes reparar el caldero.</p></section>
    <section><h3>Los jefes</h3><p>La partida tiene tres círculos de tres tableros. El último de cada círculo es un jefe con una regla en contra: La Niebla, La Balanza Corrupta y El Homúnculo.</p></section>
  </div>`;

export function openHowTo(): void {
  const sheet = openSheet(`${HOW_TO_HTML}<div class="acciones"><button type="button" class="boton" data-cerrar>Entendido</button></div>`, { label: 'Cómo se juega' });
  sheet.el.querySelector('[data-cerrar]')!.addEventListener('click', () => sheet.close());
  sheet.el.querySelector('.hoja')!.classList.add('hoja-larga');
}

export interface HomeOptions {
  canContinue: boolean;
  best?: number;
  onContinue: () => void;
  onNew: () => void;
}

export function mountHomeView(root: HTMLElement, opts: HomeOptions): void {
  root.innerHTML = `
  <section class="pantalla pantalla-inicio">
    <div class="inicio-escena">${heroSvg()}</div>
    <h1 class="marca">Transmuta</h1>
    <p class="lema">Sudoku alquímico con reactivos</p>
    ${opts.best ? `<p class="record">${glyphSvg('corona', 1.8)} Mejor partida: ${fmt(opts.best)} de esencia</p>` : ''}
    <div class="inicio-acciones">
      ${opts.canContinue ? '<button type="button" class="boton" data-accion="continuar">Continuar partida</button>' : ''}
      <button type="button" class="boton${opts.canContinue ? ' secundario' : ''}" data-accion="nueva">Nueva partida</button>
      <button type="button" class="boton secundario" data-accion="reglas">${glyphSvg('libro', 2)} Cómo se juega</button>
    </div>
  </section>`;
  root.querySelector('[data-accion="continuar"]')?.addEventListener('click', opts.onContinue);
  root.querySelector('[data-accion="reglas"]')!.addEventListener('click', openHowTo);
  root.querySelector('[data-accion="nueva"]')!.addEventListener('click', () => {
    if (!opts.canContinue) { opts.onNew(); return; }
    const sheet = openSheet(`<h2>¿Empezar de cero?</h2><p>Se perderá la partida en curso.</p><div class="acciones"><button type="button" class="boton secundario" data-cerrar>Cancelar</button><button type="button" class="boton" data-si>Nueva partida</button></div>`, { label: 'Confirmar nueva partida', centered: true });
    sheet.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-cerrar]')) sheet.close();
      if (t.closest('[data-si]')) { sheet.close(); opts.onNew(); }
    });
  });
}
