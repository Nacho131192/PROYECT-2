import {
  CLUES_BY_CIRCLE, FOG_CLUES, FOG_COUNT, GOLD_BASE, GOLD_BONUS_MAX, MAX_STABILITY, PRICES, RARITY_WEIGHTS,
  REPAIR_COST, REROLL_BASE, SLOTS, START_STABILITY, TARGETS,
} from '../config/balance';
import { createBoard, place, placeQuintessence, reveal, type BoardMods, type BoardState, type PlaceOutcome } from './board';
import { generatePuzzle } from './generator';
import { LAYOUT_4, LAYOUT_6 } from './layout';
import { RELICS, buildMods, errorCost, relicBoardEnd, relicBoardStart, type RelicId } from './relics';
import { createRng, shuffle } from './rng';
import { HOMUNCULUS_EVERY, homunculusErase, liftFog } from './bosses';
import type { BossId, Ingredient } from './types';

export type Phase = 'tablero' | 'resultado' | 'tienda' | 'aviso-jefe' | 'victoria' | 'derrota';

export interface ShopState { offers: RelicId[]; rerollCost: number; rerolls: number; sold: boolean[] }

export interface BoardResult {
  baseEssence: number;
  essence: number;
  target: number;
  reached: boolean;
  goldEarned: number;
  stabilityLost: number;
  bonusGold: number;
  multiplier: number;
}

export interface BossState { id: BossId; fogged: number[]; cursed: Ingredient | null; sinceErase: number }

export interface RunState {
  version: 1;
  seed: number;
  circle: 0 | 1 | 2;
  boardIndex: 0 | 1 | 2;
  stability: number;
  gold: number;
  relics: RelicId[];
  totalEssence: number;
  phase: Phase;
  board: BoardState | null;
  boss: BossState | null;
  shop: ShopState | null;
  lastResult: BoardResult | null;
  perBoard: { freeErrorsLeft: number; quintessenceLeft: number; saturnEyeLeft: number };
  stats: { errors: number; bestPlacement: number; boardsCleared: number };
  /** Última casilla borrada por el Homúnculo (para animarla). */
  lastErased: number | null;
}

export const BOSS_ORDER: BossId[] = ['niebla', 'balanza-corrupta', 'homunculo'];
export const CIRCLE_NAMES = ['Nigredo', 'Albedo', 'Rubedo'] as const;

export const boardNumber = (run: RunState) => run.circle * 3 + run.boardIndex;
export const currentTarget = (run: RunState) => TARGETS[boardNumber(run)];
export const isBossBoard = (run: RunState) => run.boardIndex === 2;

/** Mezcla determinista de enteros para derivar semillas. */
function mix(...xs: number[]): number {
  let h = 2166136261;
  for (const x of xs) { h ^= x >>> 0; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return h >>> 0;
}

export function newRun(seed: number): RunState {
  const run: RunState = {
    version: 1, seed, circle: 0, boardIndex: 0, stability: START_STABILITY, gold: 0, relics: [], totalEssence: 0,
    phase: 'tablero', board: null, boss: null, shop: null, lastResult: null,
    perBoard: { freeErrorsLeft: 0, quintessenceLeft: 0, saturnEyeLeft: 0 },
    stats: { errors: 0, bestPlacement: 0, boardsCleared: 0 },
    lastErased: null,
  };
  startBoard(run);
  return run;
}

/** Ganchos del tablero actual (reactivos y jefe). Se reconstruyen porque no se guardan. */
export function modsOf(run: RunState): BoardMods {
  return buildMods(run.relics, run.boss ? { cursed: run.boss.cursed } : undefined);
}

export function startBoard(run: RunState): void {
  const num = boardNumber(run);
  const seed = mix(run.seed, num);
  const rng = createRng(mix(seed, 99));
  const bossId = isBossBoard(run) ? BOSS_ORDER[run.circle] : null;
  const layout = run.circle === 0 ? LAYOUT_4 : LAYOUT_6;
  const fog = bossId === 'niebla';
  const puzzle = generatePuzzle(layout, seed, fog ? FOG_CLUES : CLUES_BY_CIRCLE[run.circle], fog ? FOG_COUNT : 0);
  run.boss = bossId
    ? { id: bossId, fogged: fog ? puzzle.fogged.slice() : [], cursed: bossId === 'balanza-corrupta' ? (Math.floor(rng() * layout.size) as Ingredient) : null, sinceErase: 0 }
    : null;
  const mods = modsOf(run);
  run.board = createBoard(puzzle, mods);
  const start = relicBoardStart(run.relics);
  run.perBoard = { freeErrorsLeft: start.freeErrors, quintessenceLeft: start.quintessence, saturnEyeLeft: start.saturnEye };
  const empty = shuffle(run.board.cells.flatMap((v, i) => (v === null ? [i] : [])), rng);
  for (let k = 0; k < start.extraReveals && k < empty.length; k++) reveal(run.board, empty[k]);
  run.shop = null;
  run.phase = 'tablero';
}

function loseStability(run: RunState, amount: number): void {
  run.stability = Math.max(0, run.stability - amount);
  if (run.stability === 0) run.phase = 'derrota';
}

export function applyPlace(run: RunState, cell: number, ing: Ingredient): PlaceOutcome {
  if (run.phase !== 'tablero' || !run.board) return { kind: 'ignorada' };
  const out = place(run.board, cell, ing, modsOf(run));
  if (out.kind === 'error') {
    run.stats.errors++;
    if (run.perBoard.freeErrorsLeft > 0) run.perBoard.freeErrorsLeft--;
    else loseStability(run, errorCost(run.relics));
  } else if (out.kind === 'colocada') {
    run.stats.bestPlacement = Math.max(run.stats.bestPlacement, out.points);
  }
  afterBoardChange(run, out);
  return out;
}

/** Efectos de jefe tras cualquier cambio del tablero. */
function afterBoardChange(run: RunState, out: PlaceOutcome | null): void {
  const boss = run.boss;
  const b = run.board;
  run.lastErased = null;
  if (!boss || !b) return;
  if (boss.fogged.length) boss.fogged = liftFog(b, boss.fogged);
  if (boss.id === 'homunculo' && out && out.kind !== 'ignorada' && run.phase === 'tablero') {
    let erase = out.kind === 'error';
    if (out.kind === 'colocada') {
      boss.sinceErase++;
      if (boss.sinceErase >= HOMUNCULUS_EVERY) erase = true;
    }
    if (erase && !b.cells.every((v) => v !== null)) {
      boss.sinceErase = 0;
      run.lastErased = homunculusErase(b, createRng(mix(run.seed, boardNumber(run), b.placements, run.stats.errors)));
    }
  }
}

export function useQuintessence(run: RunState, cell: number): PlaceOutcome {
  if (run.phase !== 'tablero' || !run.board || run.perBoard.quintessenceLeft <= 0) return { kind: 'ignorada' };
  const out = placeQuintessence(run.board, cell, modsOf(run));
  if (out.kind === 'colocada') {
    run.perBoard.quintessenceLeft--;
    run.stats.bestPlacement = Math.max(run.stats.bestPlacement, out.points);
  }
  afterBoardChange(run, out);
  return out;
}

export function useSaturnEye(run: RunState, ing: Ingredient): boolean {
  if (run.phase !== 'tablero' || !run.board || run.perBoard.saturnEyeLeft <= 0) return false;
  const b = run.board;
  b.puzzle.solution.forEach((v, i) => { if (v === ing && b.cells[i] === null) reveal(b, i); });
  run.perBoard.saturnEyeLeft--;
  afterBoardChange(run, null);
  return true;
}

export function finishBoard(run: RunState): BoardResult {
  const b = run.board as BoardState;
  const target = currentTarget(run);
  const end = relicBoardEnd(run.relics, { errors: b.errorsThisBoard, stability: run.stability, essence: b.essence });
  const essence = Math.round(b.essence * end.essenceMultiplier);
  const reached = essence >= target;
  const stabilityLost = reached ? 0 : 1;
  run.stability = Math.max(0, run.stability - stabilityLost);
  const bonus = reached ? Math.min(GOLD_BONUS_MAX, Math.floor(((essence - target) * 5) / target)) : 0;
  const extra = relicBoardEnd(run.relics, { errors: b.errorsThisBoard, stability: run.stability, essence }).extraGold;
  const goldEarned = GOLD_BASE + bonus + extra;
  run.gold += goldEarned;
  run.totalEssence += essence;
  run.stats.boardsCleared++;
  const result: BoardResult = { baseEssence: b.essence, essence, target, reached, goldEarned, stabilityLost, bonusGold: extra, multiplier: end.essenceMultiplier };
  run.lastResult = result;
  if (run.stability === 0) run.phase = 'derrota';
  else if (boardNumber(run) === 8) run.phase = 'victoria';
  else run.phase = 'resultado';
  return result;
}

function rollOffers(run: RunState): RelicId[] {
  const shop = run.shop;
  const rng = createRng(mix(run.seed, boardNumber(run), 7, shop?.rerolls ?? 0));
  const pool = (Object.keys(RELICS) as RelicId[]).filter((id) => !run.relics.includes(id));
  const offers: RelicId[] = [];
  while (offers.length < 3 && offers.length < pool.length) {
    const r = rng();
    const rarity = r < RARITY_WEIGHTS.legendaria ? 'legendaria' : r < RARITY_WEIGHTS.legendaria + RARITY_WEIGHTS.rara ? 'rara' : 'comun';
    let candidates = pool.filter((id) => RELICS[id].rarity === rarity && !offers.includes(id));
    if (candidates.length === 0) candidates = pool.filter((id) => !offers.includes(id));
    offers.push(candidates[Math.floor(rng() * candidates.length)]);
  }
  return offers;
}

export function continueAfterResult(run: RunState): void {
  if (run.phase !== 'resultado') return;
  openShop(run);
}

export function openShop(run: RunState): void {
  run.shop = { offers: [], rerollCost: REROLL_BASE, rerolls: 0, sold: [false, false, false] };
  run.shop.offers = rollOffers(run);
  run.phase = 'tienda';
}

export const priceOf = (id: RelicId) => PRICES[RELICS[id].rarity];
export const sellValue = (id: RelicId) => Math.floor(priceOf(id) / 2);

/** Si se puede pagar una oferta. Con la mesa llena cuenta lo que da vender el reactivo más valioso. */
export function canAfford(run: RunState, offerIndex: number): boolean {
  const id = run.shop?.offers[offerIndex];
  if (!id) return false;
  const best = run.relics.length >= SLOTS ? Math.max(0, ...run.relics.map(sellValue)) : 0;
  return run.gold + best >= priceOf(id);
}

export function buyRelic(run: RunState, offerIndex: number, replaceIndex?: number): boolean {
  const shop = run.shop;
  if (run.phase !== 'tienda' || !shop || shop.sold[offerIndex]) return false;
  const id = shop.offers[offerIndex];
  if (!id) return false;
  if (run.relics.length >= SLOTS) {
    const old = replaceIndex === undefined ? undefined : run.relics[replaceIndex];
    if (!old || run.gold + sellValue(old) < priceOf(id)) return false;
    sellRelic(run, replaceIndex!);
  } else if (run.gold < priceOf(id)) return false;
  run.gold -= priceOf(id);
  run.relics.push(id);
  shop.sold[offerIndex] = true;
  return true;
}

export function sellRelic(run: RunState, index: number): void {
  const id = run.relics[index];
  if (!id) return;
  run.gold += sellValue(id);
  run.relics.splice(index, 1);
}

export function repair(run: RunState): boolean {
  if (run.phase !== 'tienda' || run.gold < REPAIR_COST || run.stability >= MAX_STABILITY) return false;
  run.gold -= REPAIR_COST;
  run.stability++;
  return true;
}

export function reroll(run: RunState): boolean {
  const shop = run.shop;
  if (run.phase !== 'tienda' || !shop || run.gold < shop.rerollCost) return false;
  run.gold -= shop.rerollCost;
  shop.rerollCost++;
  shop.rerolls++;
  shop.offers = rollOffers(run);
  shop.sold = [false, false, false];
  return true;
}

export function leaveShop(run: RunState): void {
  if (run.phase !== 'tienda') return;
  if (run.boardIndex === 2) { run.circle = (run.circle + 1) as 0 | 1 | 2; run.boardIndex = 0; }
  else run.boardIndex = (run.boardIndex + 1) as 0 | 1 | 2;
  run.shop = null;
  if (isBossBoard(run)) { run.phase = 'aviso-jefe'; run.board = null; run.boss = null; }
  else startBoard(run);
}
