import './ui/styles.css';
import { createBoard, defaultMods, place, toggleNote, type BoardState } from './core/board';
import { generatePuzzle } from './core/generator';
import { LAYOUT_4 } from './core/layout';
import { installArtDefs } from './ui/art';
import { mountBoardView } from './ui/boardView';
import { fromHtml } from './ui/dom';

const app = document.getElementById('app') as HTMLElement;
installArtDefs();

function play() {
  const mods = defaultMods();
  const puzzle = generatePuzzle(LAYOUT_4, Math.floor(Math.random() * 1e9), 6);
  let board: BoardState = createBoard(puzzle, mods);
  let stability = 5;
  const view = mountBoardView(app, {
    board: () => board,
    mods,
    target: 150,
    circleLabel: 'Círculo I · Nigredo',
    boardLabel: 'Tablero de prueba',
    stability: () => stability,
    maxStability: 5,
    gold: () => 0,
    relics: () => [],
    place: (cell, ing) => {
      const out = place(board, cell, ing, mods);
      if (out.kind === 'error') stability = Math.max(0, stability - 1);
      return out;
    },
    note: (cell, ing) => toggleNote(board, cell, ing),
    onComplete: () => {
      const panel = fromHtml(`<div class="velo centro"><div class="hoja" role="dialog" aria-label="Tablero completado">
        <h2>Tablero completado</h2><p>Has destilado <b>${board.essence}</b> de esencia (objetivo 150).</p>
        <div class="acciones"><button class="boton" type="button">Otro tablero</button></div></div></div>`);
      panel.querySelector('button')!.addEventListener('click', () => { panel.remove(); view.destroy(); play(); });
      document.body.appendChild(panel);
    },
  });
}

play();
