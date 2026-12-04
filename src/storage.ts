import type { RunState } from './core/run';

const RUN_KEY = 'transmuta-partida-v1';
const SETTINGS_KEY = 'transmuta-ajustes-v1';

/** `sound`: sonido y vibración (activados salvo que se silencien). */
export interface Settings { tutorialDone: boolean; best?: number; sound: boolean }

export function saveRun(run: RunState): void {
  try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* sin almacenamiento: se juega igual */ }
}

export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<RunState>;
    if (data.version !== 1 || typeof data.seed !== 'number' || !data.phase) return null;
    if (data.phase === 'tablero' && !data.board) return null;
    return data as RunState;
  } catch {
    return null;
  }
}

export function clearRun(): void {
  try { localStorage.removeItem(RUN_KEY); } catch { /* nada */ }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const data = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    return { tutorialDone: data.tutorialDone === true, best: typeof data.best === 'number' ? data.best : undefined, sound: data.sound !== false };
  } catch {
    return { tutorialDone: false, sound: true };
  }
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* nada */ }
}
