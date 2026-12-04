import type { RunState } from './core/run';
import { RELICS } from './core/relics';

const RUN_KEY = 'transmuta-partida-v1';
const SETTINGS_KEY = 'transmuta-ajustes-v1';
const STATS_KEY = 'transmuta-estadisticas-v1';

/**
 * Ajustes del dispositivo. `sound` y `vibration` van por separado; `volume` de 0 a 100;
 * `calm` es «Reducir animaciones».
 */
export interface Settings { tutorialDone: boolean; best?: number; sound: boolean; vibration: boolean; volume: number; calm: boolean; tips: string[] }

export const DEFAULT_SETTINGS: Settings = { tutorialDone: false, sound: true, vibration: true, volume: 70, calm: false, tips: [] };

export function saveRun(run: RunState): void {
  try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* sin almacenamiento: se juega igual */ }
}

export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<RunState>;
    return isValidRun(data) ? data : null;
  } catch {
    return null;
  }
}

const PHASES = ['tablero', 'resultado', 'tienda', 'aviso-jefe', 'victoria', 'derrota'];
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isArr = (v: unknown, len?: number): v is unknown[] => Array.isArray(v) && (len === undefined || v.length === len);

/** Comprueba la forma de una partida guardada para no fallar al continuar con datos dañados. */
function isValidRun(d: Partial<RunState>): d is RunState {
  if (d.version !== 1 || !isNum(d.seed) || !PHASES.includes(d.phase as string)) return false;
  if (![0, 1, 2].includes(d.circle as number) || ![0, 1, 2].includes(d.boardIndex as number)) return false;
  if (!isNum(d.stability) || !isNum(d.gold) || !isNum(d.totalEssence)) return false;
  if (!isArr(d.relics) || !d.relics.every((r) => typeof r === 'string' && r in RELICS)) return false;
  if (!d.perBoard || !d.stats) return false;
  if (d.phase === 'tablero') {
    const b = d.board;
    const size = b?.puzzle?.layout?.size;
    if (!b || (size !== 4 && size !== 6)) return false;
    const n = size * size;
    if (!isArr(b.cells, n) || !isArr(b.notes, n) || !isArr(b.revealed, n) || !isArr(b.puzzle.solution, n) || !isArr(b.puzzle.givens, n)) return false;
    if (!isArr(b.groups) || !isArr(b.scoredGroups, b.groups.length) || !isNum(b.streak) || !isNum(b.essence)) return false;
  }
  if (d.phase === 'tienda' && (!d.shop || !isArr(d.shop.offers) || !isArr(d.shop.sold))) return false;
  if (d.phase === 'resultado' && !d.lastResult) return false;
  return true;
}

export function clearRun(): void {
  try { localStorage.removeItem(RUN_KEY); } catch { /* nada */ }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const data = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    return {
      tutorialDone: data.tutorialDone === true,
      best: typeof data.best === 'number' ? data.best : undefined,
      sound: data.sound !== false,
      // Antes, «sound» silenciaba también la vibración: se respeta al leer ajustes antiguos.
      vibration: typeof data.vibration === 'boolean' ? data.vibration : data.sound !== false,
      volume: typeof data.volume === 'number' && data.volume >= 0 && data.volume <= 100 ? data.volume : 70,
      calm: data.calm === true,
      tips: Array.isArray(data.tips) ? data.tips.filter((t) => typeof t === 'string') : [],
    };
  } catch {
    return { ...DEFAULT_SETTINGS, tips: [] };
  }
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* nada */ }
}

/** Estadísticas de toda la vida del jugador en este dispositivo. */
export interface Stats {
  games: number;
  wins: number;
  bestStreak: number;
  triples: number;
  boardsCleared: number;
  errors: number;
  playMs: number;
  /** Por jefe: [vencidos, intentos]. */
  bosses: Record<string, [number, number]>;
  /** Ingredientes colocados, por ingrediente. */
  placed: number[];
}

export const emptyStats = (): Stats => ({ games: 0, wins: 0, bestStreak: 0, triples: 0, boardsCleared: 0, errors: 0, playMs: 0, bosses: {}, placed: [0, 0, 0, 0, 0, 0] });

export function loadStats(): Stats {
  const base = emptyStats();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return base;
    const d = JSON.parse(raw) as Partial<Stats>;
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
    return {
      games: num(d.games), wins: num(d.wins), bestStreak: num(d.bestStreak), triples: num(d.triples),
      boardsCleared: num(d.boardsCleared), errors: num(d.errors), playMs: num(d.playMs),
      bosses: d.bosses && typeof d.bosses === 'object' ? Object.fromEntries(Object.entries(d.bosses).filter(([, v]) => Array.isArray(v) && v.length === 2).map(([k, v]) => [k, [num(v[0]), num(v[1])] as [number, number]])) : {},
      placed: Array.isArray(d.placed) && d.placed.length === 6 ? d.placed.map(num) : base.placed,
    };
  } catch {
    return base;
  }
}

export function saveStats(s: Stats): void {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch { /* nada */ }
}

/** «Borrar datos»: partida, ajustes y estadísticas. */
export function clearAll(): void {
  for (const k of [RUN_KEY, SETTINGS_KEY, STATS_KEY]) {
    try { localStorage.removeItem(k); } catch { /* nada */ }
  }
}
