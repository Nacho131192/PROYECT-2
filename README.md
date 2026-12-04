# Transmuta

Sudoku alquímico con reactivos, pensado para el móvil.

Coloca ingredientes (Fuego, Agua, Aire, Tierra, Sal y Azufre) sin repetirlos en fila, columna ni región. Cerrar varios grupos con una sola colocación provoca reacciones, y encadenar cierres sube la racha. Entre tableros compras reactivos que doblan las reglas. Supera los tres círculos y sus jefes: La Niebla, La Balanza Corrupta y El Homúnculo.

**Jugar:** https://nacho131192.github.io/PROYECT-2/

En el móvil, «Añadir a pantalla de inicio» lo instala como aplicación y funciona sin conexión.

## Desarrollo

Requiere Node 22.

- Servidor de desarrollo: `npm run dev`
- Pruebas: `npm test`
- Compilación: `npm run build`
- Simulador de equilibrio: `npm run simular` (con `N=100` para menos tableros)
- Iconos (solo si cambia `public/iconos/icono.svg`): `node tools/iconos.cjs` (usa Playwright)

Cada subida a `main` pasa las pruebas, compila y publica en GitHub Pages.

## Estructura

- `src/core/`: lógica pura y probada (generador, tablero, puntuación, reactivos, jefes y partida).
- `src/config/balance.ts`: todos los números ajustables.
- `src/ui/`: pantallas, arte SVG y estilos.
- `docs/guia-de-construccion.md`: qué se hizo en cada fase, qué cambió y qué falta.
- `docs/superpowers/specs/`: documento de diseño.
- `docs/superpowers/plans/`: plan de construcción.
- `public/maquetas/estilos/`: maquetas de estilo originales.

Añadiendo `?depurar` a la dirección, la partida queda accesible desde la consola del navegador como `transmuta`.
