# Transmuta: plan de construcción

> **Para agentes:** sub-skill obligatoria: usar superpowers:subagent-driven-development (recomendado) o superpowers:executing-plans para implementar este plan tarea a tarea. Los pasos usan casillas (`- [ ]`) para el seguimiento.

**Objetivo:** construir la primera versión jugable de Transmuta (sudoku alquímico con reactivos) para el navegador del móvil, publicada en GitHub Pages.

**Arquitectura:**
- **Núcleo**: lógica pura en TypeScript (`src/core/`), sin dependencias del navegador y probada con Vitest. Incluye generador, motor del tablero, puntuación, reactivos, jefes y partida.
- **Interfaz**: HTML, CSS y SVG dibujado a mano (`src/ui/`). Lee el estado del núcleo y le envía acciones; nunca contiene reglas.
- **Equilibrio**: todos los números ajustables viven en `src/config/balance.ts`.

**Tecnología:** TypeScript, Vite y Vitest, sin marco de interfaz. Publicación con GitHub Actions en GitHub Pages.

**Diseño de referencia:** `docs/superpowers/specs/2026-12-04-alquimista-design.md`, aprobado. Quien ejecute el plan debe leer los dos documentos.

## Restricciones globales

- Todo el texto visible está en español, sin anglicismos. Los nombres de reactivos, jefes, círculos e ingredientes son exactamente los del diseño.
- Estilo «Taller a la luz de las velas»: la paleta, las fuentes (Alegreya SC y Alegreya Sans) y las gemas salen de `public/maquetas/estilos/index.html` (clases `.s-b` y `.k-b`, colores `COL.b`).
- Pensado primero para el móvil: tiene que funcionar a 360 px de ancho, con controles de al menos 44 px. También debe verse bien en escritorio.
- Vite con `base: '/PROYECT-2/'`.
- No se usan imágenes externas: el arte es SVG en el código.
- Valores del diseño:
  - Estabilidad inicial y máxima: 5.
  - Valor base de un ingrediente: 5.
  - Oro por tablero: 3, más 1 por cada 20% sobre el objetivo, con un máximo de +5.
  - Precios de reactivos: común 4, rara 7, legendaria 10.
  - Reparar caldero: 4. Renovar escaparate: 2, y sube 1 en cada uso dentro de la misma tienda.
  - Cinco ranuras de reactivos. Vender un reactivo devuelve la mitad de su precio, redondeando hacia abajo.
- Bandeja libre. La futura mano de ingredientes debe poder añadirse como una nueva fuente de ingredientes en la interfaz, sin tocar el motor del tablero.
- Cada fase termina con las pruebas pasando, `npm run build` sin errores, una subida a `main` y la web publicada.

## Puntos de atención

Casos que el diseño implica y que ninguna prueba obvia cubre; cada uno tiene su prueba en la tarea indicada:

1. **Tocar dos veces la misma casilla, o pulsar un ingrediente sin casilla seleccionada**: no pasa nada y no cuenta como error (tarea 3, prueba `colocar sin efecto`).
2. **Colocar un ingrediente cuyo cupo ya está completo** (los 4 Fuegos colocados): cuenta como error normal, porque el jugador puede intentarlo (tarea 3).
3. **Recargar la página a mitad de tablero o en la tienda**: se recupera exactamente el mismo estado, incluida la semilla, para que la tienda no cambie (tarea 9, prueba `guardar y cargar`).
4. **Un tablero generado con solución múltiple** rompería el principio de «solo lógica»: el generador se prueba con 200 semillas por tamaño (tarea 2).
5. **Pacto Volátil con 1 de estabilidad**: un error deja la estabilidad en −1. Se recorta a 0 y la partida termina sin estados negativos (tarea 6).

---

## Fase 1: base del proyecto y generador de tableros

Resultado: proyecto Vite en marcha, publicación automática del sitio compilado y generador de sudokus con solución única, todo probado. La web sigue mostrando la portada y las maquetas.

### Tarea 1: estructura del proyecto y publicación

**Archivos:**
- Crear: `package.json`, `tsconfig.json`, `vite.config.ts`, `src/main.ts`, `src/ui/styles.css`
- Mover: `index.html` de la raíz pasa a ser la entrada de Vite. `maquetas/estilos/index.html` pasa a `public/maquetas/estilos/index.html`.
- Modificar: `.github/workflows/pages.yml`, `README.md`, `.gitignore`
- Prueba: `tests/smoke.test.ts`

**Interfaces:**
- Produce los comandos `npm run dev`, `npm run build` (ejecuta `tsc --noEmit && vite build`) y `npm test` (`vitest run`).

- [ ] **Paso 1:** crear `package.json` con dependencias de desarrollo fijadas a versiones exactas y comprobadas con `npm view`: `vite`, `vitest`, `typescript`. Pedir permiso a Nacho antes de instalar está cubierto, porque aprobó el plan. Añadir `node_modules/` y `dist/` a `.gitignore`.
- [ ] **Paso 2:** escribir `tests/smoke.test.ts` con `expect(1 + 1).toBe(2)` y ejecutar `npm test`. Resultado esperado: PASA.
- [ ] **Paso 3:** cambiar el flujo de Pages para que ejecute `npm ci`, `npm test` y `npm run build`, y suba `dist/`. Hay que usar `actions/setup-node@v4` con `node-version: 22` y `cache: npm`.
- [ ] **Paso 4:** ejecutar `npm run build` y comprobar que `dist/index.html` y `dist/maquetas/estilos/index.html` existen.
- [ ] **Paso 5:** subir a `main`. Comprobar con `curl` que `https://nacho131192.github.io/PROYECT-2/` y `/maquetas/estilos/` devuelven 200.

### Tarea 2: semilla, geometría del tablero y generador

**Archivos:**
- Crear: `src/core/rng.ts`, `src/core/layout.ts`, `src/core/solver.ts`, `src/core/generator.ts`
- Prueba: `tests/core/generator.test.ts`

**Interfaces:**
- Produce:
  - `type Rng = () => number`, con valores en [0, 1).
  - `createRng(seed: number): Rng`, un generador determinista (mulberry32).
  - `type Ingredient = 0 | 1 | 2 | 3 | 4 | 5`, en el orden Fuego, Agua, Aire, Tierra, Sal y Azufre.
  - `interface Layout { size: 4 | 6; regionRows: number; regionCols: number }`
  - `LAYOUT_4: Layout = { size: 4, regionRows: 2, regionCols: 2 }`
  - `LAYOUT_6: Layout = { size: 6, regionRows: 2, regionCols: 3 }`
  - `type GroupKind = 'fila' | 'columna' | 'region' | 'diagonal'`
  - `interface Group { kind: GroupKind; cells: number[] }`. Una casilla es un índice `fila * size + columna`.
  - `groupsOf(layout: Layout, includeDiagonals = false): Group[]`, en el orden: filas, columnas, regiones y, si se piden, diagonales.
  - `countSolutions(layout: Layout, grid: (Ingredient | null)[], limit: number): number`
  - `interface Puzzle { layout: Layout; solution: Ingredient[]; givens: boolean[]; seed: number }`
  - `generatePuzzle(layout: Layout, seed: number, clues: number, mustBeUniqueWithout?: number[]): Puzzle`

- [ ] **Paso 1: pruebas que deben fallar**
  - `groupsOf(LAYOUT_4)` devuelve 12 grupos, y `groupsOf(LAYOUT_6, true)` devuelve 20.
  - Para 200 semillas en `LAYOUT_4` con 6 pistas y 200 semillas en `LAYOUT_6` con 14 pistas:
    - La solución cumple las reglas: cada ingrediente una vez por fila, columna y región.
    - `countSolutions` de las pistas es exactamente 1.
    - El número de pistas es el pedido.
  - La misma semilla produce el mismo tablero.
  - Con `mustBeUniqueWithout`, el tablero sigue teniendo solución única aunque se quiten esas pistas.
- [ ] **Paso 2:** ejecutar `npx vitest run tests/core/generator.test.ts`. Resultado esperado: FALLA, porque los módulos no existen.
- [ ] **Paso 3:** implementar.
  - **Solucionador**: vuelta atrás con elección de la casilla con menos candidatos. Se corta al llegar a `limit`.
  - **Generador**:
    1. Crear una solución completa barajando con la semilla.
    2. Quitar pistas en orden aleatorio mientras la solución siga siendo única.
    3. Si sobran pistas, quitar más.
    4. Si no se puede llegar al número pedido, reintentar con `seed + 1`, hasta 20 veces, y quedarse con el resultado más cercano por encima.
- [ ] **Paso 4:** ejecutar las pruebas. Resultado esperado: PASAN, en menos de 5 segundos en total.
- [ ] **Paso 5:** guardar el cambio con el mensaje «Generador de tableros con solución única».

## Fase 2: motor del tablero y puntuación

Resultado: un tablero se puede jugar entero desde las pruebas (colocar, fallar, anotar, cerrar grupos, reacciones, racha y esencia).

### Tarea 3: motor del tablero

**Archivos:**
- Crear: `src/core/board.ts`, `src/config/balance.ts`
- Prueba: `tests/core/board.test.ts`

**Interfaces:**
- Consume: `Puzzle`, `groupsOf` y `Ingredient` (tarea 2).
- Produce:
  - `interface BoardMods`, con funciones gancho que rellenan reactivos y jefes:
    - `cellValue(cell: number, ing: Ingredient, base: number): number`
    - `groupPoints(group: Group, sum: number, closedTogether: number): number`
    - `onStreak(next: number, closedKinds: GroupKind[], ing: Ingredient): number`
    - `onNoClose(state: BoardState): boolean`: devuelve `true` si la racha se conserva.
    - `includeDiagonals: boolean`
  - `defaultMods(): BoardMods`
  - `interface BoardState { puzzle: Puzzle; cells: (Ingredient | null)[]; notes: number[]; scoredGroups: boolean[]; streak: number; essence: number; errorsThisBoard: number; placements: number; groups: Group[] }`. `notes` es una máscara de bits por casilla.
  - `createBoard(puzzle: Puzzle, mods: BoardMods): BoardState`
  - `type PlaceOutcome = { kind: 'ignorada' } | { kind: 'error' } | { kind: 'colocada'; points: number; closed: Group[]; streakBefore: number }`
  - `place(state: BoardState, cell: number, ing: Ingredient, mods: BoardMods): PlaceOutcome`. Modifica el estado.
  - `toggleNote(state: BoardState, cell: number, ing: Ingredient): void`
  - `reveal(state: BoardState, cell: number): void`: rellena la casilla con su solución como si fuera una pista. No da puntos ni cierra grupos con puntuación; si completa un grupo, ese grupo queda marcado como puntuado. La usan Sal de Piedra y Ojo de Saturno.
  - `placeQuintessence(state: BoardState, cell: number, mods: BoardMods): PlaceOutcome`: coloca la solución de la casilla, siempre correcta. Los grupos que cierra puntúan el doble. La usa Piedra Filosofal.
  - `isComplete(state: BoardState): boolean`
  - En `balance.ts`: `BASE_VALUE = 5`, `START_STABILITY = 5`, `MAX_STABILITY = 5`.

- [ ] **Paso 1: pruebas que deben fallar.** Usan un tablero de 4×4 fijo: la solución de la maqueta, `[0,1,2,3, 2,3,0,1, 1,0,3,2, 3,2,1,0]`, con las pistas de la maqueta.
  - **Colocar sin efecto**: colocar en una pista o en una casilla ya llena devuelve `ignorada` y no cambia `errorsThisBoard`.
  - **Colocar mal**: devuelve `error`, suma 1 a `errorsThisBoard`, no coloca y devuelve la racha a 1.
  - **Colocar bien sin cerrar nada**: da `points = 5` y deja la racha en 1.
  - **Triple reacción**: rellenar todo salvo la casilla 5 y fijar `streak = 2`. Colocar el ingrediente 3 en la casilla 5 cierra fila, columna y región. Da `points = 5 + (20 + 20 + 20) × 3 × 2 = 365` y la racha pasa a 3.
  - **Las pistas cuentan en la suma**: una fila con 2 pistas, al cerrarse, suma 20.
  - **Cada grupo puntúa una vez**: si se vacía una casilla de un grupo ya puntuado (lo hace el Homúnculo, aquí directamente en el estado) y se vuelve a cerrar, ese grupo no suma.
  - **Notas**: `toggleNote` activa y desactiva un bit. Colocar un ingrediente borra las notas de esa casilla.
  - `isComplete` es verdadero solo con todas las casillas llenas.
  - **Revelar**: `reveal` rellena sin sumar esencia.
  - **Quintaesencia**: `placeQuintessence` sobre la casilla 5 del caso de la triple reacción da `5 + 60 × 3 × 2 × 2 = 725`.
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar `src/core/board.ts`.
  - **Fórmula de un cierre**: puntos de colocación (`cellValue`), más, por cada grupo cerrado y aún no puntuado, `groupPoints(g, suma de cellValue de sus casillas, número de grupos cerrados juntos)`, todo multiplicado por la racha actual. Por defecto, `groupPoints` es `suma × cerrados juntos`.
  - **Racha**: después de puntuar, `streak = onStreak(streak + 1, …)`.
  - **Sin cierre**: si `onNoClose` es falso, la racha vuelve a 1.
- [ ] **Paso 4:** ejecutar las pruebas. Resultado esperado: PASAN.
- [ ] **Paso 5:** guardar el cambio con el mensaje «Motor del tablero y puntuación».

## Fase 3: un tablero jugable en el móvil

Resultado: la web muestra un tablero de 4×4 real, con el estilo del taller y todos los controles. Se puede jugar entero en el teléfono y al terminar se ve la esencia. No hay tienda todavía.

### Tarea 4: arte y pantalla del tablero

**Archivos:**
- Crear:
  - `src/ui/art.ts`: gemas de los 6 ingredientes, glifos de reactivos y jefes, frascos de estabilidad y moneda. Todo portado de la maqueta.
  - `src/ui/boardView.ts`: pantalla del tablero.
  - `src/ui/dom.ts`: utilidades mínimas, `h()` para crear elementos y `escapeText()`.
- Modificar: `src/main.ts`, `src/ui/styles.css`
- Prueba: `tests/ui/boardView.test.ts`, con el entorno `happy-dom` de Vitest. Instalar `happy-dom` como dependencia de desarrollo.

**Interfaces:**
- Consume: `createBoard`, `place`, `toggleNote` y `isComplete` (tarea 3); `generatePuzzle` (tarea 2).
- Produce:
  - `ingredientSvg(ing: Ingredient, size?: number): string`
  - `glyphSvg(name: GlyphName): string`
  - `mountBoardView(root: HTMLElement, ctx: BoardViewContext): { update(): void; destroy(): void }`
  - `BoardViewContext` contiene el estado del tablero, los mods, el objetivo de esencia, la estabilidad, el oro, los reactivos que se muestran y los callbacks `onError()` y `onComplete()`.

- [ ] **Paso 1: pruebas que deben fallar** (DOM simulado)
  - Pintar un tablero de 4×4 crea 16 casillas con `role="gridcell"`.
  - Tocar una casilla y luego un ingrediente correcto la rellena y actualiza el número de esencia.
  - Un ingrediente erróneo añade la clase `sacudida` a la casilla y llama a `onError` una vez.
  - Con el modo notas activo, tocar un ingrediente añade una nota y no coloca.
  - Un botón de ingrediente con su cupo completo muestra «listo» y sigue siendo pulsable (ver «Puntos de atención», punto 2).
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar la pantalla siguiendo la maqueta del taller:
  - Barra superior con círculo y tablero, frascos de estabilidad y oro.
  - Esencia sobre el objetivo, barra de progreso y racha.
  - Cinco ranuras de reactivos.
  - Tablero con marco de cobre.
  - Aviso de reacción posible: al seleccionar una casilla, si colocarla cerraría 2 o 3 grupos, se muestra «Doble reacción» o «Triple reacción».
  - Bandeja con los ingredientes del tamaño del tablero, más Notas.

  **Animaciones**, con la API de animaciones del navegador y desactivadas con `prefers-reduced-motion`:
  - La gema cae en su casilla al colocarla.
  - Las casillas de un grupo cerrado se iluminan.
  - Aparece una cifra flotante con los puntos.
  - La casilla se sacude al fallar.
- [ ] **Paso 4:** en `main.ts`, arrancar un tablero de 4×4 con semilla aleatoria y objetivo 150. Al completarlo, mostrar un panel «Tablero completado» con la esencia y un botón «Otro tablero».
- [ ] **Paso 5:** ejecutar las pruebas y `npm run build`. Hacer una captura con Playwright a 390×844 y a 1280×800 para comprobar que no hay desbordes.
- [ ] **Paso 6:** guardar el cambio, subir a `main` y comprobar la web. Avisar a Nacho para que lo pruebe en su móvil.

## Fase 4: partida completa, tienda y reactivos

Resultado: una partida de 9 tableros con oro, tienda, estabilidad, los 15 reactivos y las pantallas de resultado y fin. Los jefes se juegan, de momento, como tableros normales.

### Tarea 5: reactivos

**Archivos:**
- Crear: `src/core/relics.ts`
- Prueba: `tests/core/relics.test.ts`

**Interfaces:**
- Consume: `BoardMods` y `BoardState` (tarea 3).
- Produce:
  - `type RelicId`: los 15 identificadores en minúsculas y con guiones: `sal-de-piedra`, `frasco-de-temple`, `brasa-viva`, `rocio-del-alba`, `cuarzo-angular`, `mortero-de-bronce`, `bolsa-del-gremio`, `destilacion-pura`, `alambique-doble`, `ouroboros`, `vapor-diagonal`, `balanza-de-plata`, `ojo-de-saturno`, `piedra-filosofal`, `pacto-volatil`.
  - `interface RelicDef { id: RelicId; name: string; rarity: 'comun' | 'rara' | 'legendaria'; type: 'Ayuda' | 'Puntuación' | 'Economía' | 'Regla' | 'Riesgo'; text: string; glyph: GlyphName }`. Los textos son los del diseño.
  - `RELICS: Record<RelicId, RelicDef>`
  - `buildMods(owned: RelicId[], boss?: BossId): BoardMods`
  - `relicBoardStart(owned: RelicId[]): { extraReveals: number; freeErrors: number; quintessence: number; saturnEye: number }`
  - `relicBoardEnd(owned, ctx: { errors: number; stability: number; essence: number }): { essenceMultiplier: number; extraGold: number }`
  - `errorCost(owned: RelicId[]): number`: devuelve 2 con Pacto Volátil y 1 sin él.
- [ ] **Paso 1: pruebas que deben fallar.** Una prueba por reactivo, con el valor exacto del diseño:
  - Brasa Viva: un Fuego vale 10.
  - Cuarzo Angular: una esquina vale 15.
  - Mortero de Bronce: cerrar una región con racha 1 deja la racha en 3.
  - Alambique Doble: con 2 grupos cerrados juntos se multiplica por 3.
  - Ouroboros: solo la primera colocación sin cierre de cada tablero conserva la racha.
  - Vapor Diagonal: cerrar una diagonal puntúa.
  - Destilación Pura: ×1,5 sin errores.
  - Bolsa del Gremio: +2 de oro.
  - Balanza de Plata: oro igual a la estabilidad.
  - Pacto Volátil: ×2 a toda la esencia y coste de error 2.
  - Piedra Filosofal: los grupos que cierra la Quintaesencia puntúan doble.
  - Sal de Piedra, Frasco de Temple y Ojo de Saturno: se comprueba lo que devuelve `relicBoardStart`.
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar componiendo los ganchos de cada reactivo sobre `defaultMods()`. Los efectos «una vez por tablero» se llevan como contadores en el estado de la partida, no dentro de `BoardMods`.
- [ ] **Paso 4:** ejecutar las pruebas. Resultado esperado: PASAN.
- [ ] **Paso 5:** guardar el cambio.

### Tarea 6: partida, economía y tienda

**Archivos:**
- Crear: `src/core/run.ts`
- Modificar: `src/config/balance.ts`, para añadir objetivos por tablero, pistas por tablero, oro, precios y probabilidades de rareza.
- Prueba: `tests/core/run.test.ts`

**Interfaces:**
- Consume: las tareas 2, 3 y 5.
- Produce:
  - `interface RunState { seed: number; circle: 0 | 1 | 2; boardIndex: 0 | 1 | 2; stability: number; gold: number; relics: RelicId[]; totalEssence: number; phase: 'tablero' | 'resultado' | 'tienda' | 'aviso-jefe' | 'victoria' | 'derrota'; board: BoardState | null; shop: ShopState | null; perBoard: { freeErrorsLeft: number; quintessenceLeft: number; saturnEyeLeft: number; ouroborosUsed: boolean } }`
  - `newRun(seed: number): RunState`
  - `startBoard(run: RunState): void`
  - `applyPlace(run: RunState, cell: number, ing: Ingredient): PlaceOutcome`, que aplica la estabilidad y la derrota.
  - `finishBoard(run: RunState): BoardResult`, con `{ essence, target, reached, goldEarned, stabilityLost }`.
  - `interface ShopState { offers: RelicId[]; rerollCost: number; sold: boolean[] }`
  - `openShop(run: RunState): void`
  - `buyRelic(run: RunState, offerIndex: number, replaceIndex?: number): boolean`
  - `sellRelic(run: RunState, index: number): void`
  - `repair(run: RunState): boolean`
  - `reroll(run: RunState): boolean`
  - `leaveShop(run: RunState): void`, que pasa a `aviso-jefe` o a `tablero`.
- [ ] **Paso 1: pruebas que deben fallar**
  - Una partida nueva tiene estabilidad 5, oro 0 y fase `tablero`, con un tablero de 4×4.
  - Un error resta 1 de estabilidad, y con Pacto Volátil resta 2.
  - Con estabilidad 0, la fase pasa a `derrota`. La estabilidad nunca baja de 0 (ver «Puntos de atención», punto 5).
  - `finishBoard` por debajo del objetivo resta 1 de estabilidad.
  - Oro: con objetivo 100 y esencia 150, se ganan 3 + 2 = 5.
  - El máximo de oro extra es +5.
  - Reparar cuesta 4 y no pasa de 5 de estabilidad.
  - Renovar cuesta 2 y luego 3.
  - Comprar con las 5 ranuras llenas exige `replaceIndex`, y vender devuelve la mitad del precio.
  - El tercer tablero de cada círculo pasa por `aviso-jefe`.
  - Completar el noveno tablero con estabilidad mayor que 0 da `victoria`.
  - El tamaño es 4×4 en el Círculo I y 6×6 en los II y III, y el Círculo III tiene menos pistas.
  - La tienda es determinista a partir de la semilla y del número de tablero.
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar. Valores iniciales de equilibrio, que se ajustan en la fase 6:
  - Objetivos: `[150, 190, 230, 600, 720, 860, 760, 900, 1050]`.
  - Pistas: 4×4 con 6; 6×6 con 14 en el Círculo II y 11 en el III.
  - Probabilidades de rareza en la tienda: común 65%, rara 28%, legendaria 7%.
  - Sin repetir reactivos que ya se tienen.
- [ ] **Paso 4:** ejecutar las pruebas. Resultado esperado: PASAN.
- [ ] **Paso 5:** guardar el cambio.

### Tarea 7: pantallas de la partida

**Archivos:**
- Crear:
  - `src/ui/app.ts`: enrutador de pantallas según `run.phase`.
  - `src/ui/resultView.ts`, `src/ui/shopView.ts`, `src/ui/endView.ts`, `src/ui/relicCard.ts`
- Modificar: `src/main.ts`, `src/ui/boardView.ts`, para conectar los reactivos activos: tocar la Quintaesencia o el Ojo de Saturno en la ranura los usa.
- Prueba: `tests/ui/flow.test.ts`

**Interfaces:**
- Consume: `RunState` y sus funciones (tarea 6), y `RELICS` (tarea 5).
- Produce: `startApp(root: HTMLElement): void`

- [ ] **Paso 1: pruebas que deben fallar** (DOM simulado)
  - Completar un tablero muestra la pantalla de resultado con la esencia, el objetivo y el oro ganado.
  - El botón «Continuar» abre la tienda con 3 cartas.
  - Comprar una carta la pone en una ranura y resta el oro.
  - Con oro insuficiente, el botón de compra está desactivado.
  - Con la estabilidad a 0 aparece la pantalla de derrota con el botón «Nueva partida».
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar las pantallas con el estilo del taller:
  - Las cartas usan el diseño `.k-b` de la maqueta, con el marco dorado en las legendarias.
  - Tocar una carta en las ranuras muestra su descripción en una hoja inferior.
- [ ] **Paso 4:** ejecutar las pruebas y `npm run build`. Hacer capturas a 390 px de la tienda y del resultado.
- [ ] **Paso 5:** guardar el cambio, subir y comprobar la web. Avisar a Nacho.

## Fase 5: jefes

Resultado: los tres jefes funcionan con su regla y tienen pantalla de aviso.

### Tarea 8: los tres jefes

**Archivos:**
- Crear: `src/core/bosses.ts`, `src/ui/bossView.ts`
- Modificar:
  - `src/core/run.ts`: aplicar el jefe en `startBoard` y el Homúnculo en `applyPlace`.
  - `src/core/generator.ts`: usar `mustBeUniqueWithout` para la Niebla.
  - `src/ui/boardView.ts`: dibujar la niebla y el ingrediente maldito.
- Prueba: `tests/core/bosses.test.ts`

**Interfaces:**
- Produce:
  - `type BossId = 'niebla' | 'balanza-corrupta' | 'homunculo'`
  - `BOSSES: Record<BossId, { name: string; circle: string; text: string; glyph: GlyphName }>`
  - `bossBoardSetup(id: BossId, puzzle: Puzzle, rng: Rng): BossSetup`, con `{ fogged: number[]; cursed: Ingredient | null }`
  - `homunculusErase(state: BoardState, rng: Rng): number | null`, que devuelve la casilla borrada.
- [ ] **Paso 1: pruebas que deben fallar**
  - **Niebla**: hay exactamente 2 pistas con niebla, y el tablero tiene solución única sin ellas. La niebla de una pista desaparece al cerrarse un grupo que la contiene.
  - **Balanza Corrupta**: el ingrediente maldito vale 0 en la colocación y en la suma. Si su colocación cierra un grupo, la racha no cambia.
  - **Homúnculo**: tras 8 colocaciones correctas y tras cada error, borra una casilla. Nunca borra pistas ni casillas de grupos ya cerrados, y deja la racha en 1. Si no hay ninguna casilla elegible, no hace nada.
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar. La niebla se dibuja como vapor animado sobre la casilla. El maldito lleva un velo violeta oscuro y el icono del jefe en su botón de la bandeja. El borrado del Homúnculo muestra la gema desvaneciéndose.
- [ ] **Paso 4:** ejecutar las pruebas y `npm run build`.
- [ ] **Paso 5:** guardar el cambio, subir y comprobar la web.

## Fase 6: aplicación, tutorial y equilibrio

Resultado: la primera versión completa. Tiene pantalla de inicio, tutorial, guardado, es instalable y funciona sin conexión, con los objetivos ajustados por simulación.

### Tarea 9: inicio, tutorial, guardado e instalación

**Archivos:**
- Crear:
  - `src/ui/homeView.ts`: título Transmuta, «Nueva partida», «Continuar» y «Cómo se juega» como ficha de consulta.
  - `src/ui/tutorial.ts`
  - `src/storage.ts`
  - `public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg` e iconos PNG de 192 y 512 generados desde el SVG en la compilación con un script de Node con Playwright.
- Prueba: `tests/storage.test.ts`

**Interfaces:**
- Produce:
  - `saveRun(run: RunState): void`, en `localStorage` bajo la clave `transmuta-partida-v1`, envuelto en try/catch.
  - `loadRun(): RunState | null`, que descarta datos corruptos o de otra versión.
  - `clearRun(): void`
- [ ] **Paso 1: pruebas que deben fallar.** La prueba `guardar y cargar`: tras colocar 3 ingredientes y abrir la tienda, `loadRun()` devuelve un estado igual, con las mismas ofertas. Un JSON corrupto devuelve `null`.
- [ ] **Paso 2:** ejecutar las pruebas. Resultado esperado: FALLAN.
- [ ] **Paso 3:** implementar el guardado tras cada acción.
  - **Tutorial**: solo en la primera partida, en el primer tablero, con tres avisos que se cierran al hacer lo que piden: colocar un ingrediente, cerrar un grupo y conseguir una reacción.
  - **Caché sin conexión**: guarda los archivos compilados, con una versión de caché por compilación.
- [ ] **Paso 4:** ejecutar las pruebas y `npm run build`. Comprobar con Playwright que la página carga sin conexión tras la primera visita.
- [ ] **Paso 5:** guardar el cambio y subir.

### Tarea 10: simulador de equilibrio y repaso final

**Archivos:**
- Crear: `tools/simulate.ts`, ejecutable con `npx vite-node tools/simulate.ts` o similar.
- Modificar: `src/config/balance.ts`

- [ ] **Paso 1:** el simulador juega 300 tableros por posición, sin reactivos, con dos estrategias:
  - **Ingenua**: rellena en orden de lectura.
  - **Codiciosa**: entre las casillas que se pueden deducir, prefiere la que cierra más grupos, guarda los cierres y encadena.

  Para cada una informa de la mediana y de los percentiles 25 y 75 de esencia. Las casillas deducibles son las que tienen un único candidato.
- [ ] **Paso 2:** fijar cada objetivo entre la mediana ingenua y la codiciosa. Como punto de partida, el 60% del camino hacia la codiciosa, para que jugar bien importe y jugar normal no sea castigado siempre. Anotar la tabla en el documento de diseño.
- [ ] **Paso 3:** repaso con Playwright de una partida completa a 390×844, siguiendo el camino codicioso del simulador. Comprobar:
  - Que no hay errores en la consola.
  - Que nada se desborda.
  - Que la velocidad es fluida: menos de 16 ms por fotograma en las animaciones, medido con el panel de rendimiento.
- [ ] **Paso 4:** actualizar el README con cómo jugar, cómo desarrollar y la dirección de la web. Guardar el cambio, subir y comprobar la web.
- [ ] **Paso 5:** revisión final de todo el código con un revisor independiente antes de dar la primera versión por terminada.
