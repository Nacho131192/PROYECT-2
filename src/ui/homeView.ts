import { VERSION, VERSION_DATE } from '../config/version';
import { BOSSES } from '../core/bosses';
import type { BossId, Ingredient } from '../core/types';
import { INGREDIENT_NAMES } from '../core/types';
import type { Settings, Stats } from '../storage';
import { glyphSvg, ingredientSvg, transmutationCircleSvg, type GlyphName } from './art';
import { escapeText, fmt, openSheet } from './dom';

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

/* ---------- Carga ---------- */

/** El círculo se traza y las gemas se encienden una a una. Un toque lo salta. */
export function mountLoadingView(root: HTMLElement, calm: boolean, onDone: () => void): () => void {
  root.innerHTML = `
  <section class="pantalla pantalla-carga" aria-label="Cargando">
    <div class="carga-circulo">${transmutationCircleSvg({ gems: true, trace: !calm })}</div>
    <h1 class="marca">Transmuta</h1>
    <p class="lema">Trazando el círculo…</p>
  </section>`;
  let done = false;
  const finish = () => { if (done) return; done = true; window.clearTimeout(id); root.removeEventListener('click', finish); onDone(); };
  const id = window.setTimeout(finish, calm ? 500 : 2600);
  root.addEventListener('click', finish);
  return finish;
}

/* ---------- Portada ---------- */

export interface HomeOptions {
  canContinue: boolean;
  continueLabel?: string;
  best?: number;
  onContinue: () => void;
  onNew: () => void;
  onSettings: () => void;
  onStats: () => void;
  onCredits: () => void;
}

export function mountHomeView(root: HTMLElement, opts: HomeOptions): void {
  root.innerHTML = `
  <section class="pantalla pantalla-inicio">
    <div class="inicio-esquinas">
      <button type="button" class="redondo" data-accion="ajustes" aria-label="Ajustes">${glyphSvg('ajustes', 1.8)}</button>
      <button type="button" class="redondo" data-accion="estadisticas" aria-label="Estadísticas">${glyphSvg('estadisticas', 1.8)}</button>
    </div>
    <div class="inicio-circulo">${transmutationCircleSvg({ gems: true })}</div>
    <h1 class="marca">Transmuta</h1>
    <p class="lema">${opts.best ? `Récord: ${fmt(opts.best)} de esencia` : 'Sudoku alquímico con reactivos'}</p>
    <div class="inicio-acciones">
      ${opts.canContinue ? `<button type="button" class="boton" data-accion="continuar">Continuar${opts.continueLabel ? ` <small>${escapeText(opts.continueLabel)}</small>` : ''}</button>` : ''}
      <button type="button" class="boton${opts.canContinue ? ' secundario' : ''}" data-accion="nueva">Nueva partida</button>
    </div>
    <p class="inicio-pie"><button type="button" data-accion="reglas">Cómo se juega</button><button type="button" data-accion="creditos">Créditos</button></p>
  </section>`;
  const on = (a: string, fn: () => void) => root.querySelector(`[data-accion="${a}"]`)?.addEventListener('click', fn);
  on('continuar', opts.onContinue);
  on('reglas', openHowTo);
  on('ajustes', opts.onSettings);
  on('estadisticas', opts.onStats);
  on('creditos', opts.onCredits);
  on('nueva', () => {
    if (!opts.canContinue) { opts.onNew(); return; }
    const sheet = openSheet(`<h2>¿Empezar de cero?</h2><p>Se perderá la partida en curso.</p><div class="acciones"><button type="button" class="boton secundario" data-cerrar>Cancelar</button><button type="button" class="boton" data-si>Nueva partida</button></div>`, { label: 'Confirmar nueva partida', centered: true });
    sheet.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-cerrar]')) sheet.close();
      if (t.closest('[data-si]')) { sheet.close(); opts.onNew(); }
    });
  });
}

/** Cabecera de las pantallas secundarias, con botón de volver. */
const header = (title: string) => `<header class="sub-cab"><button type="button" class="redondo" data-accion="volver" aria-label="Volver">${glyphSvg('atras', 2)}</button><h1>${title}</h1></header>`;

/* ---------- Ajustes ---------- */

export interface SettingsOptions {
  settings: Settings;
  onChange: (s: Settings) => void;
  onReplayTutorial: () => void;
  onErase: () => void;
  onBack: () => void;
}

const runa = '<svg class="runa" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="14" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M17 6L27 23H7Z" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".55"/><circle class="lleno" cx="17" cy="17" r="8" fill="currentColor"/></svg>';

export function mountSettingsView(root: HTMLElement, opts: SettingsOptions): void {
  const s = { ...opts.settings };
  const toggle = (key: 'sound' | 'vibration' | 'calm', label: string, hint = '') =>
    `<div class="ajuste"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><button type="button" class="interruptor" role="switch" data-clave="${key}" aria-checked="${s[key]}" aria-label="${label}">${runa}</button></div>`;
  root.innerHTML = `
  <section class="pantalla pantalla-sub pantalla-ajustes">
    ${header('Ajustes')}
    <h2 class="seccion">Sonido</h2>
    ${toggle('sound', 'Efectos de sonido')}
    <div class="ajuste ajuste-volumen"><label for="volumen">Volumen</label><input id="volumen" type="range" min="0" max="100" step="5" value="${s.volume}"><output for="volumen">${s.volume}</output></div>
    ${toggle('vibration', 'Vibración', 'Solo en Android')}
    <h2 class="seccion">Pantalla</h2>
    ${toggle('calm', 'Reducir animaciones', 'El círculo deja de girar y no hay chispas ni destellos')}
    <div class="sub-acciones">
      <button type="button" class="boton secundario" data-accion="tutorial">Repetir el tutorial</button>
      <button type="button" class="boton peligro" data-accion="borrar">Borrar datos</button>
    </div>
  </section>`;
  root.querySelector('[data-accion="volver"]')!.addEventListener('click', opts.onBack);
  root.querySelectorAll<HTMLButtonElement>('.interruptor').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.clave as 'sound' | 'vibration' | 'calm';
    s[k] = !s[k];
    b.setAttribute('aria-checked', String(s[k]));
    opts.onChange({ ...s });
  }));
  const vol = root.querySelector<HTMLInputElement>('#volumen')!;
  const out = root.querySelector('output')!;
  vol.addEventListener('input', () => { out.textContent = vol.value; });
  vol.addEventListener('change', () => { s.volume = Number(vol.value); opts.onChange({ ...s }); });
  root.querySelector('[data-accion="tutorial"]')!.addEventListener('click', (e) => {
    opts.onReplayTutorial();
    (e.currentTarget as HTMLButtonElement).textContent = 'Saldrá en el próximo tablero';
  });
  root.querySelector('[data-accion="borrar"]')!.addEventListener('click', () => {
    const sheet = openSheet('<h2>¿Borrar todos los datos?</h2><p>Se perderán la partida en curso, las estadísticas, el récord y los ajustes. No se puede deshacer.</p><div class="acciones"><button type="button" class="boton secundario" data-cerrar>Cancelar</button><button type="button" class="boton peligro" data-si>Borrar</button></div>', { label: 'Confirmar borrado', centered: true });
    sheet.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-cerrar]')) sheet.close();
      if (t.closest('[data-si]')) { sheet.close(); opts.onErase(); }
    });
  });
}

/* ---------- Estadísticas ---------- */

const BOSS_IDS: BossId[] = ['niebla', 'balanza-corrupta', 'homunculo'];

function playTime(ms: number): string {
  const min = Math.floor(ms / 60000);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** Las cifras como constelación: cada estrella es un dato, unidas por un trazo de puntos. */
function constellation(nodes: [string, string][]): string {
  const pos = [[52, 52], [150, 30], [248, 64], [218, 150], [112, 168], [34, 128]];
  const lines = pos.map((p, k) => { const q = pos[(k + 1) % pos.length]; return `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`; }).join('');
  return `<svg class="constelacion" viewBox="0 0 280 205" role="img" aria-label="${nodes.map(([l, v]) => `${l}: ${v}`).join(', ')}">
    <path d="${lines}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 5" fill="none"/>
    ${nodes.map(([l, v], k) => { const [x, y] = pos[k]; return `<circle cx="${x}" cy="${y}" r="13" fill="#0b0a14" stroke="currentColor"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff4dc"/><text x="${x}" y="${y - 19}" class="c-rotulo">${escapeText(l)}</text><text x="${x}" y="${y + 31}" class="c-valor">${escapeText(v)}</text>`; }).join('')}</svg>`;
}

export function mountStatsView(root: HTMLElement, st: Stats, best: number | undefined, onBack: () => void): void {
  const bossWins = BOSS_IDS.reduce((a, id) => a + (st.bosses[id]?.[0] ?? 0), 0);
  const maxPlaced = Math.max(1, ...st.placed);
  const fav = st.placed.some((n) => n > 0) ? INGREDIENT_NAMES[st.placed.indexOf(Math.max(...st.placed))] : '—';
  root.innerHTML = `
  <section class="pantalla pantalla-sub pantalla-estadisticas">
    ${header('Estadísticas')}
    <div class="est-record"><span class="seccion">Mejor esencia</span><b>${best ? fmt(best) : '—'}</b></div>
    ${constellation([['Partidas', fmt(st.games)], ['Victorias', fmt(st.wins)], ['Racha', st.bestStreak ? `×${st.bestStreak}` : '—'], ['Triples', fmt(st.triples)], ['Jefes', fmt(bossWins)], ['Tableros', fmt(st.boardsCleared)]])}
    <h2 class="seccion">Jefes vencidos</h2>
    <div class="est-jefes">${BOSS_IDS.map((id) => { const [w, t] = st.bosses[id] ?? [0, 0]; return `<div class="est-jefe${w ? ' vencido' : ''}">${glyphSvg(BOSSES[id].glyph as GlyphName, 1.6)}<span>${escapeText(BOSSES[id].name)}</span><b>${w} de ${t}</b></div>`; }).join('')}</div>
    <h2 class="seccion">Ingredientes colocados</h2>
    <div class="est-barras">${st.placed.map((n, k) => `<div class="est-barra">${ingredientSvg(k as Ingredient)}<i style="width:${(n / maxPlaced) * 100}%"></i><b>${fmt(n)}</b></div>`).join('')}</div>
    <dl class="est-lista"><div><dt>Errores</dt><dd>${fmt(st.errors)}</dd></div><div><dt>Tiempo jugado</dt><dd>${playTime(st.playMs)}</dd></div><div><dt>Gema favorita</dt><dd>${fav}</dd></div><div><dt>Ganadas</dt><dd>${st.games ? Math.round((st.wins / st.games) * 100) : 0} %</dd></div></dl>
  </section>`;
  root.querySelector('[data-accion="volver"]')!.addEventListener('click', onBack);
}

/* ---------- Créditos ---------- */

export function mountCreditsView(root: HTMLElement, onBack: () => void): void {
  root.innerHTML = `
  <section class="pantalla pantalla-sub pantalla-creditos">
    ${header('Créditos')}
    <div class="creditos-circulo">${transmutationCircleSvg({ gems: true })}</div>
    <h2 class="marca marca-media">Transmuta</h2>
    <p class="lema">Versión ${VERSION} · ${VERSION_DATE}</p>
    <dl class="creditos">
      <dt>Diseño y dirección</dt><dd>Nacho</dd>
      <dt>Programación</dt><dd>Hecho con Claude</dd>
      <dt>Arte</dt><dd>Dibujado a mano en SVG y código</dd>
      <dt>Sonido</dt><dd>Sintetizado en el navegador</dd>
      <dt>Tipografías</dt><dd>Cinzel y Alegreya Sans (licencia OFL)</dd>
    </dl>
    <p class="gracias">Gracias por jugar</p>
  </section>`;
  root.querySelector('[data-accion="volver"]')!.addEventListener('click', onBack);
}
