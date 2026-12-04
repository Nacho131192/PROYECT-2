import type { RunState } from './core/run';
import { RELICS } from './core/relics';

const RUN_KEY = 'transmuta-partida-v1';
const SETTINGS_KEY = 'transmuta-ajustes-v1';

/** `sound`: sonido y vibración (activados salvo que se silencien). */
export interface Settings { tutorialDone: boolean; best?: number; sound: boolean; tips: string[] }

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
    return { tutorialDone: data.tutorialDone === true, best: typeof data.best === 'number' ? data.best : undefined, sound: data.sound !== false, tips: Array.isArray(data.tips) ? data.tips.filter((t) => typeof t === 'string') : [] };
  } catch {
    return { tutorialDone: false, sound: true, tips: [] };
  }
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* nada */ }
}
