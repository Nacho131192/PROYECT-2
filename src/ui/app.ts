import { MAX_STABILITY, REPAIR_COST, SLOTS } from '../config/balance';
import { HOMUNCULUS_EVERY } from '../core/bosses';
import { RELICS } from '../core/relics';
import {
  applyPlace, boardNumber, continueAfterResult, currentTarget, finishBoard, modsOf, newRun, startBoard, useQuintessence, useSaturnEye,
  type RunState,
} from '../core/run';
import { toggleNote } from '../core/board';
import { INGREDIENT_NAMES, type Ingredient } from '../core/types';
import { installAmbience } from './ambiente';
import { installArtDefs, ingredientSvg } from './art';
import { mountBoardView, type BoardViewHandle, type SlotInfo } from './boardView';
import { bossInfo, mountBossView } from './bossView';
import { openSheet } from './dom';
import { isSoundOn, setSoundOn, sfx } from './sonido';
import { mountEndView } from './endView';
import { circleLabel } from './hud';
import { relicCard } from './relicCard';
import { mountHomeView, openHowTo } from './homeView';
import { showTip, startTutorial, TIPS, type TipId, type Tutorial } from './tutorial';
import { clearRun, loadRun, loadSettings, saveRun, saveSettings } from '../storage';
import { mountResultView } from './resultView';
import { mountShopView } from './shopView';

export interface AppController { run(): RunState; render(): void }
export interface AppOptions { seed?: number; skipHome?: boolean }

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

export function startApp(root: HTMLElement, opts: AppOptions = {}): AppController {
  installArtDefs();
  installAmbience();
  let run: RunState = opts.seed !== undefined ? newRun(opts.seed) : loadRun() ?? newRun(randomSeed());
  let hasSaved = opts.seed === undefined && loadRun() !== null;
  let boardView: BoardViewHandle | null = null;
  let tutorial: Tutorial | null = null;
  let pending: number | null = null;
  const clearPending = () => { if (pending !== null) { window.clearTimeout(pending); pending = null; } };
  const settings = loadSettings();
  setSoundOn(settings.sound);

  const save = () => {
    if (run.phase === 'victoria' || run.phase === 'derrota') {
      if (!settings.best || run.totalEssence > settings.best) { settings.best = run.totalEssence; saveSettings(settings); }
      clearRun();
      hasSaved = false;
    } else {
      saveRun(run);
      hasSaved = true;
    }
  };

  function newGame() {
    run = newRun(randomSeed());
    save();
    render();
  }

  function showHome() {
    clearPending();
    boardView?.destroy();
    boardView = null;
    tutorial?.destroy();
    tutorial = null;
    mountHomeView(root, { canContinue: hasSaved, best: settings.best, onContinue: render, onNew: newGame });
  }

  function menu() {
    const sheet = openSheet(`<h2>Pausa</h2><p>La partida se guarda sola en este dispositivo.</p>
      <div class="opciones">
        <button type="button" class="opcion" data-m="sonido" aria-pressed="${isSoundOn()}"><span></span><span>Sonido y vibración</span><small>${isSoundOn() ? 'Activados' : 'Silenciados'}</small></button>
        <button type="button" class="opcion" data-m="reglas"><span></span><span>Cómo se juega</span><small></small></button>
        <button type="button" class="opcion" data-m="tutorial"><span></span><span>Repetir el tutorial</span><small></small></button>
        <button type="button" class="opcion" data-m="inicio"><span></span><span>Volver al inicio</span><small></small></button>
        <button type="button" class="opcion" data-m="abandonar"><span></span><span>Abandonar la partida</span><small></small></button>
      </div>
      <div class="acciones"><button type="button" class="boton" data-cerrar>Seguir jugando</button></div>`, { label: 'Menú' });
    sheet.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const m = t.closest<HTMLElement>('[data-m]')?.dataset.m;
      if (t.closest('[data-cerrar]')) sheet.close();
      if (m === 'sonido') {
        settings.sound = !isSoundOn();
        setSoundOn(settings.sound);
        saveSettings(settings);
        const b = t.closest<HTMLElement>('[data-m]')!;
        b.setAttribute('aria-pressed', String(settings.sound));
        b.querySelector('small')!.textContent = settings.sound ? 'Activados' : 'Silenciados';
        if (settings.sound) sfx.colocar(2);
      }
      if (m === 'reglas') { sheet.close(); openHowTo(); }
      if (m === 'tutorial') {
        // Vuelven a salir los avisos del tablero (ahora mismo), de la tienda y del primer jefe.
        settings.tutorialDone = false;
        settings.tips = [];
        saveSettings(settings);
        sheet.close();
        startBoardTutorial();
      }
      if (m === 'inicio') { sheet.close(); showHome(); }
      if (m === 'abandonar') {
        sheet.close();
        const c = openSheet('<h2>¿Abandonar la partida?</h2><p>Se perderá el progreso de esta partida.</p><div class="acciones"><button type="button" class="boton secundario" data-cerrar>Cancelar</button><button type="button" class="boton" data-si>Abandonar</button></div>', { label: 'Confirmar abandono', centered: true });
        c.el.addEventListener('click', (ev) => {
          const x = ev.target as HTMLElement;
          if (x.closest('[data-cerrar]')) c.close();
          if (x.closest('[data-si]')) { c.close(); clearRun(); hasSaved = false; run = newRun(randomSeed()); showHome(); }
        });
      }
    });
  }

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
      onError: () => { if (run.phase === 'derrota') { sfx.estallido(); clearPending(); pending = window.setTimeout(() => { pending = null; render(); }, 900); } },
      onComplete: () => { finishBoard(run); save(); render(); },
      onRelicTap: (i, sel) => { relicSheet(i, sel); return false; },
      onPlaced: (out) => tutorial?.notify(out),
      onMenu: menu,
      cursed: () => run.boss?.cursed ?? null,
      fogged: () => new Set(run.boss?.fogged ?? []),
      bossStatus: isBoss ? bossStatus : undefined,
    });
    if (!settings.tutorialDone && boardNumber(run) === 0 && !opts.skipHome) startBoardTutorial();
  }

  /** Tutorial del tablero: tres avisos que se cierran al hacer lo que piden. */
  function startBoardTutorial() {
    const host = root.querySelector('.pantalla-tablero') as HTMLElement | null;
    if (!host || tutorial) return;
    tutorial = startTutorial(host, () => { settings.tutorialDone = true; saveSettings(settings); tutorial = null; });
    host.insertBefore(host.querySelector('.tutorial') as HTMLElement, host.querySelector('.bandeja'));
  }

  /** Aviso de una sola vez (tienda, primer jefe), colocado tras `after`. */
  function tipOnce(id: TipId, host: string, after: string) {
    if (opts.skipHome || settings.tips.includes(id)) return;
    const el = root.querySelector<HTMLElement>(host);
    if (!el) return;
    const tip = TIPS[id];
    showTip(el, tip.title, tip.text(SLOTS, REPAIR_COST), () => { settings.tips.push(id); saveSettings(settings); }, el.querySelector(after));
  }

  function render() {
    clearPending();
    boardView?.destroy();
    boardView = null;
    tutorial?.destroy();
    tutorial = null;
    root.innerHTML = '';
    window.scrollTo?.(0, 0);
    try {
      renderPhase();
    } catch (err) {
      // Partida guardada que no se puede mostrar: se descarta y se vuelve al inicio.
      console.error('Partida guardada dañada', err);
      clearRun();
      hasSaved = false;
      run = newRun(randomSeed());
      showHome();
    }
  }

  function renderPhase() {
    switch (run.phase) {
      case 'tablero': renderBoard(); break;
      case 'resultado': mountResultView(root, run, () => { continueAfterResult(run); save(); render(); }); break;
      case 'tienda':
        mountShopView(root, run, () => { save(); render(); }, () => { save(); render(); });
        tipOnce('tienda', '.pantalla-tienda', '.tienda-intro');
        break;
      case 'aviso-jefe':
        mountBossView(root, run, () => { startBoard(run); save(); render(); });
        tipOnce('jefe', '.jefe-centro', '.jefe-regla');
        break;
      case 'victoria':
      case 'derrota': mountEndView(root, run, newGame); break;
    }
  }

  if (opts.skipHome) render();
  else showHome();
  return { run: () => run, render };
}
