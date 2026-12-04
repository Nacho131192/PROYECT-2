import type { Ingredient } from '../core/types';
import { INGREDIENT_NAMES } from '../core/types';

/** Gemas de los ingredientes en el estilo «Taller a la luz de las velas». */
const SHAPES: { main: string; circle?: boolean; up?: boolean; bar?: [number, number]; cross?: boolean }[] = [
  { main: 'M50 12L88 80H12Z', up: true }, // Fuego
  { main: 'M12 20H88L50 88Z' }, // Agua
  { main: 'M50 12L88 80H12Z', up: true, bar: [60, 26] }, // Aire
  { main: 'M12 20H88L50 88Z', bar: [42, 26] }, // Tierra
  { main: '', circle: true, bar: [50, 28] }, // Sal
  { main: 'M50 8L78 52H22Z', up: true, cross: true }, // Azufre
];

const GEM: [string, string, string][] = [
  ['#ffb08a', '#ff5a2e', '#a8200f'],
  ['#aee0ff', '#3f95f0', '#14468f'],
  ['#fffbe0', '#ffe066', '#c7951c'],
  ['#d6ffc7', '#5ccf5c', '#1f6e2c'],
  ['#ffffff', '#dfe7ee', '#8c9aa8'],
  ['#ffe2a6', '#ffaa2a', '#b35a0a'],
];

export const INGREDIENT_GLOW = ['#ff7a45', '#5aa8ff', '#ffe066', '#6fdc6f', '#e8eef4', '#ffb340'];

/** Definiciones compartidas (degradados). Se inyectan una vez en el documento. */
export function installArtDefs(doc: Document = document): void {
  if (doc.getElementById('transmuta-defs')) return;
  const grads = GEM.map(([a, b, c], k) =>
    `<linearGradient id="gema-${k}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
  ).join('');
  const wrap = doc.createElement('div');
  wrap.innerHTML = `<svg id="transmuta-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${grads}
  <radialGradient id="niebla-g" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#d9cbe8" stop-opacity=".95"/><stop offset="1" stop-color="#8f7fa6" stop-opacity=".85"/></radialGradient></defs></svg>`;
  doc.body.prepend(wrap.firstElementChild as Element);
}

export function ingredientSvg(ing: Ingredient, label = true): string {
  const s = SHAPES[ing];
  const dark = GEM[ing][2];
  const main = s.circle ? '<circle cx="50" cy="50" r="34"/>' : `<path d="${s.main}"/>`;
  let o = `<g fill="url(#gema-${ing})" stroke="${dark}" stroke-width="3" stroke-linejoin="round">${main}</g>`;
  const hl = s.circle ? 'M30 40Q34 28 46 24' : s.up ? 'M40 46L48 31' : 'M26 28H50';
  o += `<path d="${hl}" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  if (s.bar) o += `<path d="M${50 - s.bar[1]} ${s.bar[0]}H${50 + s.bar[1]}" stroke="${dark}" stroke-width="5.5" stroke-linecap="round" stroke-opacity=".75"/>`;
  if (s.cross) {
    o += `<path d="M50 54V94M34 74H66" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>`;
    o += `<path d="M50 56V92M36 74H64" stroke="url(#gema-${ing})" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  const aria = label ? `role="img" aria-label="${INGREDIENT_NAMES[ing]}"` : 'aria-hidden="true"';
  return `<svg class="gema" viewBox="0 0 100 100" ${aria}>${o}</svg>`;
}

/** Glifos de línea (32×32) para reactivos, jefes e interfaz. */
const GLYPHS = {
  cristal: 'M16 3l9 6v14l-9 6-9-6V9z M7 9l9 6 9-6 M16 15v14',
  frasco: 'M12 4h8 M13 4v8L6 24a3 3 0 0 0 3 4h14a3 3 0 0 0 3-4l-7-12V4 M9.5 19h13',
  llama: 'M16 29c-5.5 0-9-3.6-9-8.6 0-6 5.5-8.4 5-15.4 3.6 2.4 5.2 5.6 5.2 8.8 1.8-.8 3-2.6 3.2-4.6 3 3 4.6 6.8 4.6 11.2 0 5-3.5 8.6-9 8.6z',
  gota: 'M16 3c5 7.6 9 12 9 17.2a9 9 0 0 1-18 0C7 15 11 10.6 16 3z',
  gota2: 'M16 3c5 7.6 9 12 9 17.2a9 9 0 0 1-18 0C7 15 11 10.6 16 3z M11 20.5a5 5 0 0 0 5 5',
  cuarzo: 'M16 3l8 10-8 16-8-16z M8 13h16 M12.5 13L16 29l3.5-16L16 3z',
  mortero: 'M4 15h24 M6.5 15c0 7 4.2 11.5 9.5 11.5S25.5 22 25.5 15 M18 12.5l8.5-8.5 M11 28h10',
  bolsa: 'M12 5h8l-2.6 4.2C23 11.4 26 16 26 21c0 4-2.8 6.5-6.5 6.5h-7C8.8 27.5 6 25 6 21c0-5 3-9.6 8.6-11.8z M13 9.2h6 M16 15v8 M13.5 17.2h4a1.6 1.6 0 0 1 0 3.2h-3a1.6 1.6 0 0 0 0 3.2h4',
  alambique: 'M4 27h14 M11 27v-3 M5 24a6 6 0 0 1 12 0z M11 18v-5 M11 13c3-5 10-6 15 0 M26 13v9 M23.5 22h5',
  ouroboros: 'M24.5 9.5A10.5 10.5 0 1 0 26.5 16 M26.5 16l-3.6-2.6 M26.5 16l2.4-3.8',
  diagonal: 'M5 5h22v22H5z M5 5l22 22 M27 5L5 27',
  balanza: 'M16 4v23 M10 28h12 M6 9h20 M6 9l-3.5 8h7z M26 9l-3.5 8h7z',
  ojo: 'M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16z M20 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  piedra: 'M16 3.5l10.8 6.2v12.6L16 28.5 5.2 22.3V9.7z M16 10l5.6 3.2v5.6L16 22l-5.6-3.2v-5.6z',
  reloj: 'M8 4h16 M8 28h16 M9.5 4c0 7 6.5 8.6 6.5 12S9.5 21 9.5 28 M22.5 4c0 7-6.5 8.6-6.5 12s6.5 5 6.5 12',
  moneda: 'M16 4a12 12 0 1 1 0 24 12 12 0 0 1 0-24z M16 9.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z',
  niebla: 'M6 6h20v20H6z M6 12.7h20 M6 19.3h20 M12.7 6v20 M19.3 6v20 M2 17q3.5-3 7 0t7 0 7 0 7 0 M2 23q3.5-3 7 0t7 0 7 0 7 0',
  'balanza-corrupta': 'M16 4v23 M10 28h12 M5 12l22-5 M5 12l-3.5 8h7z M27 7l-3.5 8h7z M14 3l4 2',
  homunculo: 'M12.5 3h7 M13.5 3v7L6 24a3 3 0 0 0 3 4h14a3 3 0 0 0 3-4l-7.5-14V3 M16 17a2 2 0 1 1 0 4 2 2 0 0 1 0-4z M16 21v4 M13.5 23h5',
  lapiz: 'M5 27l2-7L21 6l5 5-14 14z M18 9l5 5 M5 27l7-2',
  caldero: 'M5 12h22 M7 12c0 9 3.6 14 9 14s9-5 9-14 M9 26l-2 3 M23 26l2 3 M11 8c0-2 2-2 2-4 M16 8c0-2 2-2 2-4 M21 8c0-2 2-2 2-4',
  corona: 'M5 24h22 M5 24L3 10l7 6 6-10 6 10 7-6-2 14',
  grieta: 'M12 4h8 M13 4v8L6 24a3 3 0 0 0 3 4h14a3 3 0 0 0 3-4l-7-12V4 M14 17l3 3-2 3 2 3',
  cerrar: 'M8 8l16 16 M24 8L8 24',
  libro: 'M4 6c4-1 8-1 12 2 4-3 8-3 12-2v20c-4-1-8-1-12 2-4-3-8-3-12-2z M16 8v20',
} as const;

export type GlyphName = keyof typeof GLYPHS;

export function glyphSvg(name: GlyphName, stroke = 1.8): string {
  return `<svg class="glifo" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${GLYPHS[name]}"/></svg>`;
}

/** Frasco de estabilidad: lleno (con líquido luminoso) o vacío y agrietado. */
export function flaskSvg(full: boolean): string {
  const liquid = full
    ? '<path d="M8.2 20h15.6l2.1 3.8a2.6 2.6 0 0 1-2.3 3.9H8.4a2.6 2.6 0 0 1-2.3-3.9z" fill="#ff9a45"/><path d="M9 21.5h7" stroke="#ffe0b0" stroke-width="1.4" stroke-linecap="round"/>'
    : '<path d="M14 17l3 3-2 3 2 3" fill="none" stroke="currentColor" stroke-width="1.4"/>';
  return `<svg class="frasco${full ? '' : ' vacio'}" viewBox="0 0 32 32" aria-hidden="true">${liquid}<path d="${GLYPHS.frasco}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
