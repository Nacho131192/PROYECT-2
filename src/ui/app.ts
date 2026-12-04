import { MAX_STABILITY } from '../config/balance';
import { HOMUNCULUS_EVERY } from '../core/bosses';
import { RELICS } from '../core/relics';
import {
  applyPlace, continueAfterResult, currentTarget, finishBoard, modsOf, newRun, startBoard, useQuintessence, useSaturnEye,
  type RunState,
} from '../core/run';
import { toggleNote } from '../core/board';
import { INGREDIENT_NAMES, type Ingredient } from '../core/types';
import { installArtDefs, ingredientSvg } from './art';
import { mountBoardView, type BoardViewHandle, type SlotInfo } from './boardView';
import { bossInfo, mountBossView } from './bossView';
import { openSheet } from './dom';
import { mountEndView } from './endView';
import { circleLabel } from './hud';
import { relicCard } from './relicCard';
import { mountResultView } from './resultView';
import { mountShopView } from './shopView';

export interface AppController { run(): RunState; render(): void }
export interface AppOptions { seed?: number; skipHome?: boolean }

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

export function startApp(root: HTMLElement, opts: AppOptions = {}): AppController {
  installArtDefs();
  let run = newRun(opts.seed ?? randomSeed());
  let boardView: BoardViewHandle | null = null;

  const save = () => { /* guardado: tarea 9 */ };

  function slotInfo(): SlotInfo[] {
    return run.relics.map((id) => {
      const r = RELICS[id];
      const uses = id === 'ojo-de-saturno' ? run.perBoard.saturnEyeLeft : id === 'piedra-filosofal' ? run.perBoard.quintessenceLeft : undefined;
      return { glyph: r.glyph, name: r.name, uses, legendary: r.rarity === 'legendaria' };
    });
  }

  function relicSheet(index: number, selected: number | null) {
    const id = run.relics[index];
    const board = run.board!;
    let actions = '<button type="button" class="boton secundario" data-cerrar>Cerrar</button>';
    if (id === 'piedra-filosofal' && run.perBoard.quintessenceLeft > 0) {
      const ok = selected !== null && board.cells[selected] === null;
      actions += `<button type="button" class="boton" data-usar ${ok ? '' : 'disabled'}>${ok ? 'Colocar Quintaesencia' : 'Elige antes una casilla vacía'}</button>`;
    }
    let extra = '';
    if (id === 'ojo-de-saturno' && run.perBoard.saturnEyeLeft > 0) {
      const n = board.puzzle.layout.size;
      extra = `<p>¿Qué ingrediente quieres revelar?</p><div class="opciones-ing">${Array.from({ length: n }, (_, k) => `<button type="button" class="ingrediente" data-ojo="${k}" aria-label="${INGREDIENT_NAMES[k]}">${ingredientSvg(k as Ingredient, false)}<span class="resto">${INGREDIENT_NAMES[k]}</span></button>`).join('')}</div>`;
    }
    const sheet = openSheet(`${relicCard(id, { big: true })}${extra}<div class="acciones">${actions}</div>`, { label: RELICS[id].name });
    sheet.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.closest('[data-cerrar]')) { sheet.close(); return; }
      if (t.closest('[data-usar]') && selected !== null) {
        const out = useQuintessence(run, selected);
        sheet.close();
        if (out.kind === 'colocada') { save(); boardView?.afterExternal(selected, out); }
        return;
      }
      const ojo = t.closest<HTMLElement>('[data-ojo]');
      if (ojo && useSaturnEye(run, Number(ojo.dataset.ojo) as Ingredient)) {
        sheet.close();
        save();
        boardView?.afterExternal(null, null);
      }
    });
  }

  function bossStatus(): string {
    const boss = run.boss;
    if (!boss) return '';
    if (boss.id === 'niebla') return boss.fogged.length ? `Pistas bajo la niebla: ${boss.fogged.length}. Cierra sus grupos para despejarlas.` : 'La niebla se ha disipado.';
    if (boss.id === 'balanza-corrupta') return `Ingrediente maldito: ${INGREDIENT_NAMES[boss.cursed ?? 0]}. Vale 0 y no sube la racha.`;
    const left = HOMUNCULUS_EVERY - boss.sinceErase;
    return `El Homúnculo borrará un ingrediente en ${left} ${left === 1 ? 'colocación' : 'colocaciones'}, o al fallar.`;
  }

  function renderBoard() {
    const isBoss = run.boss !== null;
    boardView = mountBoardView(root, {
      board: () => run.board!,
      mods: modsOf(run),
      target: currentTarget(run),
      circleLabel: circleLabel(run),
      boardLabel: isBoss ? bossInfo(run.boss!.id).name : `Tablero ${run.boardIndex + 1} de 3`,
      stability: () => run.stability,
      maxStability: MAX_STABILITY,
      gold: () => run.gold,
      relics: slotInfo,
      place: (cell, ing) => { const out = applyPlace(run, cell, ing); save(); return out; },
      note: (cell, ing) => { toggleNote(run.board!, cell, ing); save(); },
      onError: () => { if (run.phase === 'derrota') window.setTimeout(render, 900); },
      onComplete: () => { finishBoard(run); save(); render(); },
      onRelicTap: (i, sel) => { relicSheet(i, sel); return false; },
      cursed: () => run.boss?.cursed ?? null,
      fogged: () => new Set(run.boss?.fogged ?? []),
      bossStatus: isBoss ? bossStatus : undefined,
    });
  }

  function render() {
    boardView?.destroy();
    boardView = null;
    root.innerHTML = '';
    window.scrollTo?.(0, 0);
    switch (run.phase) {
      case 'tablero': renderBoard(); break;
      case 'resultado': mountResultView(root, run, () => { continueAfterResult(run); save(); render(); }); break;
      case 'tienda': mountShopView(root, run, () => { save(); render(); }, () => { save(); render(); }); break;
      case 'aviso-jefe': mountBossView(root, run, () => { startBoard(run); save(); render(); }); break;
      case 'victoria':
      case 'derrota': mountEndView(root, run, () => { run = newRun(randomSeed()); save(); render(); }); break;
    }
  }

  render();
  return { run: () => run, render };
}
