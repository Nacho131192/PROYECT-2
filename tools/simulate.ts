/**
 * Simulador de equilibrio: juega muchos tableros de cada posición con dos estrategias
 * y propone objetivos de esencia. Uso: npm run simular
 */
import { wouldClose, type BoardState } from '../src/core/board';
import { groupsOf } from '../src/core/layout';
import { applyPlace, newRun, startBoard, type RunState } from '../src/core/run';
import { candidates } from '../src/core/solver';
import type { Ingredient } from '../src/core/types';
import { createRng, type Rng } from '../src/core/rng';

type Strategy = 'ingenua' | 'azar' | 'codiciosa';

/** Casillas deducibles: candidato único o único sitio posible de un ingrediente en un grupo. */
function deducible(b: BoardState): number[] {
  const layout = b.puzzle.layout;
  const out = new Set<number>();
  b.cells.forEach((v, i) => { if (v === null && candidates(layout, b.cells, i).length === 1) out.add(i); });
  for (const g of groupsOf(layout)) {
    for (let ing = 0; ing < layout.size; ing++) {
      if (g.cells.some((c) => b.cells[c] === ing)) continue;
      const spots = g.cells.filter((c) => b.cells[c] === null && candidates(layout, b.cells, c).includes(ing as Ingredient));
      if (spots.length === 1) out.add(spots[0]);
    }
  }
  return [...out].sort((a, z) => a - z);
}

function choose(b: BoardState, strategy: Strategy, rng: Rng): number {
  let options = deducible(b);
  if (options.length === 0) options = b.cells.flatMap((v, i) => (v === null ? [i] : []));
  if (strategy === 'ingenua') return options[0];
  if (strategy === 'azar') return options[Math.floor(rng() * options.length)];
  const closers = options.filter((i) => wouldClose(b, i) > 0).sort((x, y) => wouldClose(b, y) - wouldClose(b, x));
  const quiet = options.filter((i) => wouldClose(b, i) === 0);
  if (b.streak > 1 && closers.length) return closers[0];
  if (quiet.length) return quiet[0];
  return closers[0];
}

function playBoard(seed: number, position: number, strategy: Strategy): number {
  const run: RunState = newRun(seed);
  run.circle = Math.floor(position / 3) as 0 | 1 | 2;
  run.boardIndex = (position % 3) as 0 | 1 | 2;
  startBoard(run);
  const b = run.board!;
  const rng = createRng(seed * 31 + 7);
  let guard = 0;
  while (b.cells.some((v) => v === null) && guard++ < 500) {
    const i = choose(b, strategy, rng);
    applyPlace(run, i, b.puzzle.solution[i]);
  }
  return b.essence;
}

const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, z) => a - z);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const N = Number(env.N ?? 300);
const rows: string[] = [];
const targets: number[] = [];
for (let pos = 0; pos < 9; pos++) {
  const res: Record<Strategy, number[]> = { ingenua: [], azar: [], codiciosa: [] };
  for (let k = 0; k < N; k++) {
    const seed = 1000 + pos * 100003 + k;
    res.ingenua.push(playBoard(seed, pos, 'ingenua'));
    res.azar.push(playBoard(seed, pos, 'azar'));
    res.codiciosa.push(playBoard(seed, pos, 'codiciosa'));
  }
  // Criterio: el Círculo I enseña (lo supera 3 de cada 4 jugadores al azar);
  // después, mediana al azar más el 40% del margen hasta la codiciosa (20% en los jefes).
  const ma = pct(res.azar, 0.5), mc = pct(res.codiciosa, 0.5);
  const raw = pos < 3 ? pct(res.azar, 0.25) : ma + (pos % 3 === 2 ? 0.2 : 0.4) * (mc - ma);
  const target = Math.round(raw / 10) * 10;
  targets.push(target);
  const f = (xs: number[]) => `${pct(xs, 0.25)} · ${pct(xs, 0.5)} · ${pct(xs, 0.75)}`;
  rows.push(`| ${pos + 1} | ${f(res.ingenua)} | ${f(res.azar)} | ${f(res.codiciosa)} | ${target} |`);
}
console.log('| Tablero | Ingenua (p25 · mediana · p75) | Al azar | Codiciosa | Objetivo propuesto |');
console.log('|---|---|---|---|---|');
console.log(rows.join('\n'));
console.log(`\nTARGETS = [${targets.join(', ')}]`);
