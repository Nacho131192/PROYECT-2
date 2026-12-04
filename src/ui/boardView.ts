import { closingKinds, isComplete, type BoardMods, type BoardState, type PlaceOutcome } from '../core/board';
import { peersOf, type GroupKind } from '../core/layout';
import type { Ingredient } from '../core/types';
import { INGREDIENT_NAMES } from '../core/types';
import { flaskSvg, glyphSvg, ingredientSvg, INGREDIENT_GLOW, type GlyphName } from './art';
import { setWarmth } from './ambiente';
import { createSparks } from './chispas';
import { sfx, vibrate } from './sonido';
import { countTo, escapeText, flash, fmt, reducedMotion } from './dom';

export interface SlotInfo {
  glyph: GlyphName;
  name: string;
  /** Usos disponibles en este tablero (reactivos activables). `undefined` si es pasivo. */
  uses?: number;
  /** Activo y esperando a que se elija casilla o ingrediente. */
  armed?: boolean;
  legendary?: boolean;
}

export interface BoardViewContext {
  board: () => BoardState;
  mods: BoardMods;
  target: number;
  circleLabel: string;
  boardLabel: string;
  stability: () => number;
  maxStability: number;
  gold: () => number;
  relics: () => SlotInfo[];
  place: (cell: number, ing: Ingredient) => PlaceOutcome;
  note: (cell: number, ing: Ingredient) => void;
  onError?: () => void;
  onComplete: () => void;
  /** Toque en una ranura de reactivo. Devuelve `true` si cambia algo que haya que repintar. */
  onRelicTap?: (index: number, selectedCell: number | null) => boolean | void;
  /** Ingrediente maldito (La Balanza Corrupta). */
  cursed?: () => Ingredient | null;
  /** Pistas cubiertas de niebla. */
  fogged?: () => ReadonlySet<number>;
  /** Tras cada colocación correcta (tutorial). */
  onPlaced?: (out: PlaceOutcome) => void;
  /** Botón de menú en la cabecera. */
  onMenu?: () => void;
  /** Estado del jefe bajo el tablero (se actualiza en cada cambio). */
  bossStatus?: () => string;
}

const KIND_NAME: Record<GroupKind, string> = { fila: 'fila', columna: 'columna', region: 'región', diagonal: 'diagonal' };

function listKinds(kinds: GroupKind[]): string {
  const names = kinds.map((k) => KIND_NAME[k]);
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

export interface BoardViewHandle {
  update(): void;
  destroy(): void;
  select(cell: number | null): void;
  /** Tras un cambio externo (Quintaesencia, Ojo de Saturno, Homúnculo): repinta, anima y comprueba el final. */
  afterExternal(cell: number | null, out: PlaceOutcome | null): void;
  selected(): number | null;
}

/** Remaches y esquinas labradas del marco de cobre. */
function decorateFrame(frame: HTMLElement): void {
  const rivets: [number, number][] = [[4, 4], [50, 4], [96, 4], [4, 50], [96, 50], [4, 96], [50, 96], [96, 96]];
  const corner = '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M3 31V9a6 6 0 0 1 6-6h22"/><path d="M8 26V13a5 5 0 0 1 5-5h13"/><path d="M13 13c4 0 6 2 6 6"/><circle cx="19" cy="19" r="1.6" fill="currentColor"/></svg>';
  const corners: [string, string, number][] = [['left:2px', 'top:2px', 0], ['right:2px', 'top:2px', 90], ['right:2px', 'bottom:2px', 180], ['left:2px', 'bottom:2px', 270]];
  frame.insertAdjacentHTML('afterbegin',
    rivets.map(([x, y]) => `<i class="remache" aria-hidden="true" style="left:calc(${x}% - 4px);top:calc(${y}% - 4px)"></i>`).join('')
    + corners.map(([h, v, rot]) => `<span class="esquina" style="${h};${v};transform:rotate(${rot}deg)">${corner}</span>`).join(''));
}

export function mountBoardView(root: HTMLElement, ctx: BoardViewContext): BoardViewHandle {
  const s0 = ctx.board();
  const n = s0.puzzle.layout.size;
  const { regionRows, regionCols } = s0.puzzle.layout;
  const peers = peersOf(s0.puzzle.layout);
  let selected: number | null = null;
  let notesMode = false;
  let shownEssence = s0.essence;
  let shownStability = ctx.stability();
  let shownStreak = s0.streak;
  let finished = false;
  let destroyed = false;
  const timers = new Set<number>();
  /** Temporizador que se cancela al destruir la vista. */
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
    timers.add(id);
  };
  /** Multiplicador real de una reacción con k grupos (Alambique Doble convierte ×2 en ×3). */
  const reactionMult = (k: number) => {
    const g = ctx.board().groups[0];
    return ctx.mods.groupPoints(g, 1, k);
  };

  root.innerHTML = `
  <section class="pantalla pantalla-tablero" aria-label="Tablero">
    <header class="hud">
      <div class="nivel"><small>${escapeText(ctx.circleLabel)}</small><b>${escapeText(ctx.boardLabel)}</b></div>
      <div class="hud-datos"><span class="estabilidad" role="img"></span><span class="oro">${glyphSvg('moneda', 2)}<b class="oro-valor"></b></span>${ctx.onMenu ? `<button type="button" class="menu-btn" data-accion="menu" aria-label="Menú">${glyphSvg('libro', 2)}</button>` : ''}</div>
    </header>
    <div class="esencia">
      <div class="esencia-fila"><span class="esencia-rotulo">Esencia</span><b class="esencia-valor">0</b><span class="esencia-obj">/ ${fmt(ctx.target)}</span><span class="racha"></span></div>
      <div class="medidor"><i></i></div>
    </div>
    <div class="ranuras"></div>
    <div class="tablero-marco">
      <div class="tablero" role="grid" aria-label="Tablero de ${n} por ${n}" style="--n:${n}"></div>
      <div class="efectos" aria-hidden="true"></div>
    </div>
    <p class="pista" aria-live="polite"></p>
    ${ctx.bossStatus ? '<p class="nota-jefe" aria-live="polite"></p>' : ''}
    <div class="bandeja" style="--n:${n + 1}"></div>
  </section>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const grid = q<HTMLElement>('.tablero');
  const fx = q<HTMLElement>('.efectos');
  const essenceEl = q<HTMLElement>('.esencia-valor');
  const meter = q<HTMLElement>('.medidor');
  const streakEl = q<HTMLElement>('.racha');
  const hint = q<HTMLElement>('.pista');
  const tray = q<HTMLElement>('.bandeja');
  const slots = q<HTMLElement>('.ranuras');
  const stabEl = q<HTMLElement>('.estabilidad');
  const goldEl = q<HTMLElement>('.oro-valor');

  // Mesa: las regiones se separan con una franja de madera (pista extra en la rejilla).
  const SEP = 'var(--sep,5px)';
  const tracks = (size: number, step: number) =>
    Array.from({ length: size / step }, () => `repeat(${step},minmax(0,1fr))`).join(` ${SEP} `);
  grid.style.gridTemplateColumns = tracks(n, regionCols);
  grid.style.gridTemplateRows = tracks(n, regionRows);
  const frame = q<HTMLElement>('.tablero-marco');
  decorateFrame(frame);
  const sparks = createSparks(frame);
  /** Centro de una casilla en píxeles del marco. */
  const centerOf = (i: number): [number, number] => {
    const a = cells[i].getBoundingClientRect(), b = frame.getBoundingClientRect();
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
  };

  // Casillas
  const cells: HTMLElement[] = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n;
    const el = document.createElement('div');
    el.setAttribute('role', 'gridcell');
    el.tabIndex = i === 0 ? 0 : -1;
    el.className = 'casilla';
    if ((c + 1) % regionCols === 0 && c < n - 1) el.classList.add('borde-d');
    if ((r + 1) % regionRows === 0 && r < n - 1) el.classList.add('borde-b');
    el.dataset.i = String(i);
    el.style.gridColumn = String(c + 1 + Math.floor(c / regionCols));
    el.style.gridRow = String(r + 1 + Math.floor(r / regionRows));
    grid.appendChild(el);
    cells.push(el);
  }

  // Bandeja
  tray.innerHTML =
    Array.from({ length: n }, (_, k) => `<button type="button" class="ingrediente" data-ing="${k}" aria-label="${INGREDIENT_NAMES[k]}">${ingredientSvg(k as Ingredient, false)}<span class="resto"></span></button>`).join('') +
    `<button type="button" class="ingrediente notas-btn" data-accion="notas" aria-pressed="false">${glyphSvg('lapiz', 2)}<span>Notas</span></button>`;

  /** Ingredientes que faltan por colocar. Las pistas con niebla no cuentan: no se sabe qué son. */
  function remaining(s: BoardState, ing: number): number {
    const fog = ctx.fogged?.() ?? new Set<number>();
    return n - s.cells.filter((v, i) => v === ing && !fog.has(i)).length;
  }

  function renderCells() {
    const s = ctx.board();
    const fog = ctx.fogged?.() ?? new Set<number>();
    const cursed = ctx.cursed?.() ?? null;
    const selIng = selected !== null && !fog.has(selected) ? s.cells[selected] : null;
    cells.forEach((el, i) => {
      const v = s.cells[i];
      const isGiven = s.puzzle.givens[i] || s.revealed[i];
      el.classList.toggle('pista-fija', isGiven && v !== null);
      el.classList.toggle('sel', i === selected);
      el.classList.toggle('guia', selected !== null && i !== selected && peers[selected].includes(i));
      el.classList.toggle('igual', selIng !== null && v === selIng && i !== selected && !fog.has(i));
      el.classList.toggle('maldita', v !== null && v === cursed);
      const fogged = fog.has(i);
      el.classList.toggle('con-niebla', fogged);
      const key = fogged ? 'niebla' : v === null ? `n${s.notes[i]}` : `v${v}`;
      const prev = el.dataset.key;
      if (prev === key) return;
      el.dataset.key = key;
      if (prev?.startsWith('v') && key.startsWith('n')) flash(el, 'borrada', 900);
      if (prev === 'niebla' && key.startsWith('v')) flash(el, 'disipa', 900);
      if (fogged) {
        delete el.dataset.ing;
        el.innerHTML = '<span class="niebla"></span>';
        el.setAttribute('aria-label', 'Pista cubierta de niebla');
      } else if (v !== null) {
        el.dataset.ing = String(v);
        el.innerHTML = ingredientSvg(v);
        el.setAttribute('aria-label', `${INGREDIENT_NAMES[v]}${isGiven ? ', pista' : ''}`);
      } else {
        delete el.dataset.ing;
        const notes = s.notes[i];
        el.innerHTML = notes
          ? `<span class="notas" style="--n:${n === 4 ? 2 : 3}">${Array.from({ length: n }, (_, k) => (notes & (1 << k) ? ingredientSvg(k as Ingredient, false) : '<i></i>')).join('')}</span>`
          : '';
        el.setAttribute('aria-label', notes ? 'Vacía, con notas' : 'Vacía');
      }
    });
  }

  function renderHud() {
    const s = ctx.board();
    const stab = ctx.stability();
    stabEl.innerHTML = Array.from({ length: ctx.maxStability }, (_, k) => flaskSvg(k < stab)).join('');
    stabEl.setAttribute('aria-label', `Estabilidad ${stab} de ${ctx.maxStability}`);
    if (stab < shownStability) {
      const lost = stabEl.children[stab];
      if (lost) flash(lost, 'rompe', 700);
    }
    shownStability = stab;
    goldEl.textContent = String(ctx.gold());
    if (s.essence !== shownEssence) countTo(essenceEl, shownEssence, s.essence);
    else essenceEl.textContent = fmt(s.essence);
    shownEssence = s.essence;
    const pct = Math.min(100, (s.essence / ctx.target) * 100);
    (meter.firstElementChild as HTMLElement).style.width = `${pct}%`;
    meter.classList.toggle('logrado', s.essence >= ctx.target);
    streakEl.textContent = `Racha ×${s.streak}`;
    streakEl.classList.toggle('activa', s.streak > 1);
    if (s.streak > shownStreak) flash(streakEl, 'sube', 500);
    setWarmth((s.streak - 1) / 4);
    shownStreak = s.streak;
    const slotData = ctx.relics();
    slots.innerHTML = Array.from({ length: 5 }, (_, k) => {
      const r = slotData[k];
      if (!r) return '<span class="ranura vacia" aria-hidden="true"></span>';
      const uses = r.uses !== undefined ? `<span class="usos">${r.uses}</span>` : '';
      return `<button type="button" class="ranura${r.legendary ? ' legendaria' : ''}${r.armed ? ' armada' : ''}${r.uses === 0 ? ' gastada' : ''}" data-ranura="${k}" aria-label="${escapeText(r.name)}">${glyphSvg(r.glyph)}${uses}</button>`;
    }).join('');
    tray.querySelectorAll<HTMLButtonElement>('[data-ing]').forEach((b) => {
      const k = Number(b.dataset.ing);
      const left = remaining(s, k);
      b.classList.toggle('hecho', left === 0);
      b.classList.toggle('maldito', ctx.cursed?.() === k);
      (b.querySelector('.resto') as HTMLElement).textContent = left === 0 ? 'listo' : `${left} más`;
    });
    const nb = tray.querySelector('[data-accion="notas"]') as HTMLElement;
    nb.setAttribute('aria-pressed', String(notesMode));
  }

  function renderHint() {
    const s = ctx.board();
    if (selected === null) { hint.textContent = 'Toca una casilla vacía y elige un ingrediente.'; hint.className = 'pista'; return; }
    if ((ctx.fogged?.() ?? new Set()).has(selected)) { hint.textContent = 'Pista cubierta de niebla.'; hint.className = 'pista'; return; }
    if (s.cells[selected] !== null) { hint.textContent = `${INGREDIENT_NAMES[s.cells[selected] as number]}.`; hint.className = 'pista'; return; }
    const kinds = closingKinds(s, selected);
    hint.className = 'pista';
    if (kinds.length >= 3) { hint.textContent = `Triple reacción: ${listKinds(kinds)} · ×${reactionMult(kinds.length)}`; hint.classList.add('reaccion'); }
    else if (kinds.length === 2) { hint.textContent = `Doble reacción: ${listKinds(kinds)} · ×${reactionMult(2)}`; hint.classList.add('reaccion'); }
    else if (kinds.length === 1) hint.textContent = `Cierra la ${KIND_NAME[kinds[0]]}.`;
    else hint.textContent = notesMode ? 'Modo notas: elige ingredientes para apuntarlos.' : 'Elige el ingrediente.';
  }

  function update() {
    renderCells();
    renderHud();
    renderHint();
    const note = root.querySelector<HTMLElement>('.nota-jefe');
    if (note && ctx.bossStatus) note.textContent = ctx.bossStatus();
  }

  function select(i: number | null) {
    selected = i;
    cells.forEach((el, k) => (el.tabIndex = k === (i ?? 0) ? 0 : -1));
    renderCells();
    renderHint();
  }

  function floatText(cell: number, text: string, big = false) {
    const el = document.createElement('span');
    el.className = big ? 'flota grande' : 'flota';
    el.textContent = text;
    const r = Math.floor(cell / n), c = cell % n;
    el.style.left = `${((c + 0.5) / n) * 100}%`;
    el.style.top = `${((r + 0.5) / n) * 100}%`;
    fx.appendChild(el);
    window.setTimeout(() => el.remove(), reducedMotion() ? 900 : 1300);
  }

  function banner(text: string) {
    const el = document.createElement('div');
    el.className = 'estandarte';
    el.textContent = text;
    fx.appendChild(el);
    window.setTimeout(() => el.remove(), 1500);
  }

  function attempt(ing: Ingredient) {
    if (selected === null || finished) return;
    const s = ctx.board();
    if (s.cells[selected] !== null) return;
    if (notesMode) {
      ctx.note(selected, ing);
      renderCells();
      return;
    }
    const cell = selected;
    const out = ctx.place(cell, ing);
    if (out.kind === 'ignorada') return;
    if (out.kind === 'error') {
      flash(cells[cell], 'sacudida', 520);
      sfx.error();
      vibrate(45);
      ctx.onError?.();
      update();
      return;
    }
    afterPlace(cell, out);
  }

  /** Efectos y comprobación de fin tras una colocación correcta (propia o de un reactivo). */
  function afterPlace(cell: number | null, out: PlaceOutcome | null) {
    update();
    if (cell !== null && out && out.kind === 'colocada') {
      ctx.onPlaced?.(out);
      flash(cells[cell], 'cae', 520);
      const placed = ctx.board().cells[cell] ?? 0;
      sfx.colocar(placed);
      const [px, py] = centerOf(cell);
      sparks.burst(px, py, INGREDIENT_GLOW[placed], 10, 0.6);
      const seen = new Set<number>();
      out.closed.forEach((g) => g.cells.forEach((c) => seen.add(c)));
      const big = out.closed.length >= 2;
      seen.forEach((c) => later(() => {
        flash(cells[c], 'brillo', 900);
        const v = ctx.board().cells[c];
        const [x, y] = centerOf(c);
        sparks.burst(x, y, INGREDIENT_GLOW[v ?? placed], big ? 16 : 9, big ? 1.2 : 0.8);
      }, reducedMotion() ? 0 : 60 * (Math.abs((c % n) - (cell % n)) + Math.abs(Math.floor(c / n) - Math.floor(cell / n)))));
      if (out.closed.length) {
        later(() => sfx.cierre(), 60);
        if (out.streakBefore >= 2) later(() => sfx.racha(out.streakBefore), 180);
      }
      if (big) { later(() => sfx.reaccion(), 40); vibrate([20, 40, 70]); }
      floatText(cell, `+${fmt(out.points)}`, out.closed.length >= 2);
      if (out.closed.length >= 3) banner(`Triple reacción ×${reactionMult(out.closed.length)}`);
      else if (out.closed.length === 2) banner(`Doble reacción ×${reactionMult(2)}`);
    }
    if (!finished && isComplete(ctx.board())) {
      finished = true;
      selected = null;
      renderCells();
      root.querySelector('.tablero-marco')?.classList.add('completo');
      later(() => sfx.completo(), 500);
      later(() => ctx.onComplete(), reducedMotion() ? 300 : 1100);
    }
  }

  grid.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[role="gridcell"]');
    if (!el || finished) return;
    const i = Number(el.dataset.i);
    select(selected === i && ctx.board().cells[i] === null ? null : i);
  });

  tray.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.accion === 'notas') {
      notesMode = !notesMode;
      b.setAttribute('aria-pressed', String(notesMode));
      root.querySelector('.pantalla-tablero')?.classList.toggle('modo-notas', notesMode);
      renderHint();
      return;
    }
    attempt(Number(b.dataset.ing) as Ingredient);
  });

  root.querySelector('[data-accion="menu"]')?.addEventListener('click', () => ctx.onMenu?.());

  slots.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-ranura]');
    if (!b || !ctx.onRelicTap) return;
    if (ctx.onRelicTap(Number(b.dataset.ranura), selected)) update();
  });

  const onKey = (e: KeyboardEvent) => {
    if (finished || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('.velo')) return; // hay una ventana abierta encima
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const cur = selected ?? 0;
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n };
    if (e.key in moves) {
      e.preventDefault();
      const d = moves[e.key];
      const r = Math.floor(cur / n), c = cur % n;
      const next = d === -1 ? (c > 0 ? cur - 1 : cur) : d === 1 ? (c < n - 1 ? cur + 1 : cur) : d < 0 ? (r > 0 ? cur - n : cur) : r < n - 1 ? cur + n : cur;
      select(next);
      cells[next].focus();
    } else if (/^[1-6]$/.test(e.key) && Number(e.key) <= n) {
      e.preventDefault();
      attempt((Number(e.key) - 1) as Ingredient);
    } else if (e.key === 'n' || e.key === 'N') {
      (tray.querySelector('[data-accion="notas"]') as HTMLButtonElement).click();
    }
  };
  document.addEventListener('keydown', onKey);

  update();
  // Si el tablero ya estaba completo (recarga durante la animación final), se termina igualmente.
  if (isComplete(ctx.board())) afterPlace(null, null);

  return {
    update,
    select,
    afterExternal: afterPlace,
    selected: () => selected,
    destroy() {
      destroyed = true;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      document.removeEventListener('keydown', onKey);
      sparks.destroy();
      setWarmth(0);
      root.innerHTML = '';
    },
  };
}
