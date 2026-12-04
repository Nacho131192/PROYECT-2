import type { Ingredient } from '../core/types';
import { INGREDIENT_NAMES } from '../core/types';

/**
 * Gemas talladas del «taller vivo»: un corte por ingrediente (rubí triangular,
 * zafiro en lágrima, citrino hexagonal, esmeralda escalonada, perla y ámbar en
 * rombo) con su símbolo alquímico grabado en la mesa de la gema.
 */
// Tierra en verde bosque y Azufre en naranja encendido, para que no se confundan.
const BASE = ['#e0302a', '#2a78de', '#f2cf3f', '#157a40', '#efe8df', '#ff7410'];

export const INGREDIENT_GLOW = ['#ff7a45', '#5aa8ff', '#ffe066', '#6fdc6f', '#e8eef4', '#ffb340'];

/** Símbolos alquímicos en una caja de 100×100. */
const SYM = [
  'M50 14L86 78H14Z', // Fuego
  'M14 22H86L50 86Z', // Agua
  'M50 14L86 78H14Z M10 58H90', // Aire
  'M14 22H86L50 86Z M10 42H90', // Tierra
  'M50 16A34 34 0 1 1 49.9 16Z M14 50H86', // Sal
  'M50 8L76 50H24Z M50 50V94 M32 72H68', // Azufre
];

type Pt = [number, number];
/** `star`: la mesa se divide en facetas desde el centro. `glow`: brillo interior. */
interface Cut { pts: Pt[]; c: Pt; rings: number[]; star?: boolean; glow?: string }

const teardrop = (): Pt[] =>
  Array.from({ length: 18 }, (_, k) => {
    const t = (k / 18) * Math.PI * 2;
    return [50 + 37 * Math.sin(t) * Math.sin(t / 2), 7 + (86 * (1 - Math.cos(t))) / 2] as Pt;
  });

/** Cortes de cada gema; `null` es la perla (redonda, sin facetas). */
const CUTS: (Cut | null)[] = [
  { pts: [[50, 7], [94, 85], [6, 85]], c: [50, 60], rings: [0.74, 0.46], star: true, glow: '#ffc25a' }, // talla trillón con ascua
  { pts: teardrop(), c: [50, 60], rings: [0.55] },
  { pts: Array.from({ length: 6 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 3; return [50 + 44 * Math.cos(a), 51 + 44 * Math.sin(a)] as Pt; }), c: [50, 51], rings: [0.55] },
  { pts: [[27, 10], [73, 10], [90, 27], [90, 73], [73, 90], [27, 90], [10, 73], [10, 27]], c: [50, 50], rings: [0.78, 0.55] },
  null,
  { pts: [[50, 4], [92, 50], [50, 96], [8, 50]], c: [50, 50], rings: [0.48], glow: '#ffe08a' }, // ámbar con luz atrapada
];

const LIGHT = -2.3; // luz desde arriba a la izquierda

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** Aclara (t > 0) u oscurece (t < 0) un color. */
const shade = (h: string, t: number) => toHex(hex(h).map((v) => (t >= 0 ? v + (255 - v) * t : v * (1 + t))));
const r1 = (n: number) => Math.round(n * 10) / 10;
const pts = (p: Pt[]) => p.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');

/** Definiciones compartidas (degradados). Se inyectan una vez en el documento. */
export function installArtDefs(doc: Document = document): void {
  if (doc.getElementById('transmuta-defs')) return;
  const mesas = BASE.map((b, k) =>
    `<linearGradient id="gema-${k}" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${shade(b, 0.55)}"/><stop offset=".5" stop-color="${shade(b, 0.1)}"/><stop offset="1" stop-color="${shade(b, -0.25)}"/></linearGradient>`,
  ).join('');
  const brillos = CUTS.map((cut, k) => (cut?.glow
    ? `<radialGradient id="brillo-${k}"><stop offset="0" stop-color="#fff6d8" stop-opacity="1"/><stop offset=".4" stop-color="${cut.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${cut.glow}" stop-opacity="0"/></radialGradient>`
    : '')).join('');
  const perla = '<radialGradient id="perla-g" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#efe8df"/><stop offset=".85" stop-color="#b9aeb8"/><stop offset="1" stop-color="#8d8294"/></radialGradient>'
    + '<linearGradient id="perla-iris" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffd6f0" stop-opacity="0"/><stop offset=".4" stop-color="#d6f0ff" stop-opacity=".45"/><stop offset=".7" stop-color="#fff2c8" stop-opacity=".35"/><stop offset="1" stop-color="#ffd6f0" stop-opacity="0"/></linearGradient>';
  const wrap = doc.createElement('div');
  wrap.innerHTML = `<svg id="transmuta-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${mesas}${brillos}${perla}
  <radialGradient id="niebla-g" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#d9cbe8" stop-opacity=".95"/><stop offset="1" stop-color="#8f7fa6" stop-opacity=".85"/></radialGradient></defs></svg>`;
  doc.body.prepend(wrap.firstElementChild as Element);
}

/** Símbolo grabado: surco oscuro, halo claro y filo de luz, legible a tamaño pequeño. */
function engraving(ing: number, center: Pt): string {
  const b = BASE[ing], sc = 0.32;
  const line = (stroke: string, op: string, w: number, d = 0) =>
    `<path d="${SYM[ing]}" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${w}"${d ? ` transform="translate(${d} ${d * 1.4})"` : ''}/>`;
  return `<g transform="translate(${r1(center[0] - 50 * sc)} ${r1(center[1] - 50 * sc)}) scale(${sc})" fill="none" stroke-linecap="round" stroke-linejoin="round">`
    + line(shade(b, 0.6), '.4', 22) + line(shade(b, -0.75), '.95', 14) + line('#fff', '.9', 5, 2.5) + '</g>';
}

/** Facetas en estrella sobre la mesa: triángulos alternos de luz y sombra hacia el centro. */
function starFacets(table: Pt[], c: Pt): string {
  const n = table.length;
  let o = '';
  for (let k = 0; k < n; k++) {
    const a = table[k], b = table[(k + 1) % n];
    const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    o += `<polygon points="${pts([a, m, c])}" fill="#fff" fill-opacity=".3"/>`;
    o += `<polygon points="${pts([m, b, c])}" fill="#000" fill-opacity=".26"/>`;
  }
  return o;
}

/** Radio del brillo interior: la distancia media del centro a la mesa. */
const glowRadius = (table: Pt[], c: Pt) => table.reduce((s, [x, y]) => s + Math.hypot(x - c[0], y - c[1]), 0) / table.length * 1.05;

function gemBody(ing: number): string {
  const b = BASE[ing], cut = CUTS[ing];
  if (!cut) {
    return '<circle cx="50" cy="50" r="40" fill="url(#perla-g)"/><circle cx="50" cy="50" r="40" fill="url(#perla-iris)"/>'
      + '<circle cx="50" cy="50" r="40" fill="none" stroke="#6f6574" stroke-opacity=".5" stroke-width="1.5"/>'
      + engraving(ing, [50, 50])
      + '<ellipse cx="36" cy="32" rx="11" ry="7" fill="#fff" opacity=".85" transform="rotate(-30 36 32)"/><circle cx="62" cy="70" r="3" fill="#fff" opacity=".35"/>';
  }
  const [cx, cy] = cut.c, n = cut.pts.length;
  const ring = (s: number) => cut.pts.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * s] as Pt);
  const levels = [cut.pts, ...cut.rings.map(ring)];
  let facets = '';
  for (let L = 0; L < levels.length - 1; L++) {
    const A = levels[L], B = levels[L + 1];
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n;
      const ang = Math.atan2((A[k][1] + A[k2][1]) / 2 - cy, (A[k][0] + A[k2][0]) / 2 - cx);
      const tone = shade(b, Math.cos(ang - LIGHT) * 0.42 - 0.12 - L * 0.04);
      facets += `<polygon points="${pts([A[k], A[k2], B[k2], B[k]])}" fill="${tone}"/>`;
    }
  }
  const table = levels[levels.length - 1];
  const hl = table.slice(0, Math.max(2, Math.floor(n / 3)));
  const outline = pts(cut.pts);
  return `<polygon points="${outline}" fill="${shade(b, -0.35)}"/>${facets}`
    + `<polygon points="${pts(table)}" fill="url(#gema-${ing})"/>`
    + (cut.star ? starFacets(table, cut.c) : '')
    + (cut.glow ? `<circle cx="${cx}" cy="${cy}" r="${r1(glowRadius(table, cut.c))}" fill="url(#brillo-${ing})"/>` : '')
    + engraving(ing, cut.c)
    + `<polyline points="${pts(hl)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`
    + `<polygon points="${outline}" fill="none" stroke="${shade(b, -0.65)}" stroke-width="1.6" stroke-linejoin="round"/>`
    + `<path d="M${r1(cut.pts[0][0] - 1)} ${r1(cut.pts[0][1] + 6)}l-3 7" stroke="#fff" stroke-opacity=".9" stroke-width="2.5" stroke-linecap="round"/>`;
}

/** El cuerpo de cada gema es fijo: se calcula una vez. */
const BODIES = BASE.map((_, k) => gemBody(k));

export function ingredientSvg(ing: Ingredient, label = true): string {
  const aria = label ? `role="img" aria-label="${INGREDIENT_NAMES[ing]}"` : 'aria-hidden="true"';
  return `<svg class="gema" viewBox="0 0 100 100" ${aria}>${BODIES[ing]}</svg>`;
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
  menu: 'M6 9h20 M6 16h20 M6 23h20',
  ajustes: 'M16 11.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z M16 3v4 M16 25v4 M3 16h4 M25 16h4 M6.8 6.8l2.8 2.8 M22.4 22.4l2.8 2.8 M6.8 25.2l2.8-2.8 M22.4 9.6l2.8-2.8',
  estadisticas: 'M5 27h22 M8 27V17 M14 27V9 M20 27V13 M26 27V5',
  atras: 'M20 6L10 16l10 10',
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

/**
 * Círculo de transmutación en oro (caja de 320×320, trazo en `currentColor`).
 * Anillo con marcas, hexagrama, hexágono y círculo interior. Las capas `.gira` y
 * `.gira-inv` las anima el CSS de cada pantalla. Con `gems`, las seis gemas van en
 * los vértices; con `trace`, cada línea se dibuja al aparecer (pantalla de carga).
 */
/** Círculo tenue que gira detrás de un emblema (resultado, jefe, final). */
export const emblemBackdrop = () => `<span class="fondo-emb" aria-hidden="true">${transmutationCircleSvg()}</span>`;

export function transmutationCircleSvg(opts: { gems?: boolean; trace?: boolean } = {}): string {
  const c = 160, R = 132;
  const pts = Array.from({ length: 6 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 3; return [c + R * Math.cos(a), c + R * Math.sin(a)] as Pt; });
  const path = (ks: number[]) => `M${ks.map((k) => `${r1(pts[k][0])} ${r1(pts[k][1])}`).join('L')}Z`;
  const ticks = Array.from({ length: 72 }, (_, k) => {
    const a = (k * Math.PI) / 36, r2 = k % 6 ? 153 : 147;
    return `M${r1(c + 157 * Math.cos(a))} ${r1(c + 157 * Math.sin(a))}L${r1(c + r2 * Math.cos(a))} ${r1(c + r2 * Math.sin(a))}`;
  }).join('');
  const t = opts.trace ? ' class="traza" pathLength="1"' : '';
  const gems = opts.gems
    ? pts.map(([x, y], k) => `<g class="vertice" style="--k:${k}"><circle cx="${r1(x)}" cy="${r1(y)}" r="22" fill="#0b0a14" stroke="currentColor" stroke-width="1.3"/><svg x="${r1(x - 16)}" y="${r1(y - 16)}" width="32" height="32" viewBox="0 0 100 100" style="filter:drop-shadow(0 0 6px ${INGREDIENT_GLOW[k]})">${BODIES[k]}</svg></g>`).join('')
    : '';
  return `<svg viewBox="0 0 320 320" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g class="gira"><circle cx="160" cy="160" r="157"${t} stroke-width="1.4"/><path d="${ticks}" stroke-width="1"/><circle cx="160" cy="160" r="143"${t} stroke-width=".8" opacity=".6"/></g>
  <g class="gira-inv"><circle cx="160" cy="160" r="${R}"${t} stroke-width="1.1"/><path d="${path([0, 1, 2, 3, 4, 5])}"${t} stroke-width=".9" opacity=".55"/><path d="${path([0, 2, 4])}"${t} stroke-width="1.2"/><path d="${path([1, 3, 5])}"${t} stroke-width="1.2"/></g>
  <circle cx="160" cy="160" r="66"${t} stroke-width="1" opacity=".7"/><circle cx="160" cy="160" r="60"${t} stroke-width=".6" opacity=".45"/>${gems}</svg>`;
}
