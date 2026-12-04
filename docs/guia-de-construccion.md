# Transmuta: guía de construcción, fase por fase

Primera versión terminada el 4 de diciembre de 2026.

**Para jugar:** https://nacho131192.github.io/PROYECT-2/

**Resumen:** 94 pruebas automáticas, todas en verde (82 en la primera versión). Una partida completa de 9 tableros jugada de principio a fin en el navegador del móvil terminó sin errores ni desbordes de pantalla, a 60 fotogramas por segundo.

Cada fase se subió a `main` y se publicó en GitHub Pages al terminar. Al final, un revisor independiente leyó todo el código y corregí lo importante que encontró.

---

## Fase 1: base del proyecto y generador de tableros

**Hecho**
- Proyecto con TypeScript, Vite (empaquetador) y Vitest (pruebas). Las versiones están fijadas.
- Publicación automática: cada subida a `main` pasa las pruebas, compila y publica en GitHub Pages.
- Generador de sudokus de 4×4 y 6×6 con **solución única**, reproducible a partir de una semilla. Está probado con 200 semillas por tamaño.

**Cambios respecto al plan**
- La primera publicación falló porque Pages estaba configurado para publicar con GitHub Actions y no había ningún flujo. Lo añadí.
- El generador elige él mismo qué pistas cubrirá La Niebla, en lugar de recibirlas desde fuera. Quien llama no puede saber de antemano cuáles sirven.
- Las maquetas de estilo pasaron a `public/maquetas/estilos/` y siguen accesibles en la web.

## Fase 2: motor del tablero y puntuación

**Hecho**
- Colocar, errores, notas, cierres de fila, columna y región, reacciones dobles y triples, racha y esencia. Todo exactamente con la fórmula del diseño.
- Las pistas cuentan en las sumas pero no dan puntos de colocación. Cada grupo puntúa una sola vez por tablero.

**Cambios respecto al plan**
- Añadí piezas que el plan no tenía y que los reactivos, los jefes y la pantalla necesitan:
  - Revelar una casilla (Sal de Piedra y Ojo de Saturno).
  - Colocar la Quintaesencia (Piedra Filosofal).
  - Saber qué grupos cerraría una casilla, para el aviso de reacción.
- Colocar un ingrediente borra ese ingrediente de las notas de las casillas vecinas. Es lo que espera cualquiera que juegue a sudoku.

## Fase 3: un tablero jugable en el móvil

**Hecho**
- Estilo «Taller a la luz de las velas»: madera, cobre y gemas dibujadas a mano en SVG, con las fuentes Alegreya.
- Pantalla del tablero:
  - Cabecera con frascos de estabilidad y oro.
  - Esencia frente al objetivo y racha.
  - Cinco ranuras de reactivos.
  - Tablero con marco de cobre.
  - Bandeja de ingredientes con cuántos faltan de cada uno, y modo notas.
- Ayudas visuales: se resaltan la fila, columna y región de la casilla elegida y los ingredientes iguales, y un aviso anuncia «Triple reacción» antes de colocar.
- Animaciones: la gema cae en su casilla, los grupos cerrados se iluminan, aparecen los puntos flotando, un estandarte marca las reacciones, la casilla tiembla al fallar y el frasco se rompe al perder estabilidad. Todas se desactivan si el móvil tiene pedido «reducir movimiento».
- En escritorio también se juega con teclado: flechas, del 1 al 6 y la tecla N para notas.

**Cambios respecto al plan**
- La pantalla recibe las acciones de colocar y anotar desde fuera, para que la partida controle la estabilidad.
- Corregí que, en pantallas bajas, el tablero se aplastaba y cortaba la última fila.

## Fase 4: partida completa, tienda y reactivos

**Hecho**
- **Los 15 reactivos**, cada uno con su prueba. Los dos que se activan (Ojo de Saturno y Piedra Filosofal) se usan tocando su ranura.
- **Partida de 9 tableros** en tres círculos: Nigredo (4×4), Albedo (6×6) y Rubedo (6×6 con menos pistas).
- **Economía**: oro por tablero, tienda con 3 cartas, comprar, vender, renovar el escaparate y reparar el caldero. Si la mesa está llena, eliges qué reactivo sustituir.
- **Pantallas**: resultado del tablero con el desglose del oro, tienda, aviso de jefe y final de partida (victoria o caldero estallado) con estadísticas.

**Cambios respecto al plan**
- **Pacto Volátil** duplica la esencia en cada colocación, no al final, para que la barra del objetivo sea fiel mientras juegas.
- **Balanza de Plata** paga según la estabilidad que queda después de la penalización por no llegar al objetivo.
- Tras el noveno tablero se pasa directamente a la pantalla final, sin pantalla de resultado intermedia.

## Fase 5: jefes

**Hecho**
- **La Niebla**: dos pistas cubiertas por vapor animado; el tablero se resuelve sin ellas. Se disipan al cerrar un grupo que las contenga.
- **La Balanza Corrupta**: un ingrediente maldito, oscurecido en el tablero y marcado en la bandeja. Vale 0 y no mueve la racha.
- **El Homúnculo**: cada 8 colocaciones, y tras cada error, borra uno de tus ingredientes con un destello violeta. Nunca toca pistas ni grupos ya cerrados.
- Pantalla de aviso de jefe con su emblema y su regla.

**Cambios respecto al plan**
- Bajo el tablero del jefe no va la regla fija, sino una línea de estado que se actualiza: pistas que siguen bajo la niebla, nombre del ingrediente maldito, colocaciones que faltan para el Homúnculo.
- La niebla no revela nada por ningún lado: ni la bandeja, ni el resaltado de ingredientes iguales, ni el aviso de la casilla.

## Fase 6: aplicación, tutorial y equilibrio

**Hecho**
- **Pantalla de inicio** con un caldero de cobre ilustrado y gemas flotando, botón «Continuar partida» y mejor puntuación.
- **«Cómo se juega»**: ficha de reglas.
- **Tutorial**: tres avisos en el primer tablero de la primera partida, que se cierran al hacer lo que piden.
- **Menú de pausa**: ver las reglas, volver al inicio o abandonar la partida.
- **Guardado automático** tras cada acción. Al recargar vuelve exactamente al mismo punto, con la tienda incluida.
- **Instalable y sin conexión**: se puede añadir a la pantalla de inicio del móvil y, tras la primera visita, funciona sin conexión. Tiene icono propio.
- **Simulador de equilibrio** (`npm run simular`) y objetivos de esencia ajustados con 300 tableros por posición.
- Cifras con formato español (111.801).

**Cambios respecto al plan**
- **Objetivos de esencia**:
  - Los iniciales del plan (150 a 1.050) eran muy bajos: un tablero da entre 1.300 y 5.600.
  - Además, la fórmula del plan exigía en el Círculo I una puntuación casi perfecta.
  - Ahora el Círculo I lo supera 3 de cada 4 jugadores sin estrategia, y los círculos II y III exigen ordenar bien.
  - La tabla está en la sección 11 del documento de diseño.
- Para medir mejor añadí una estrategia «al azar», que se parece a cómo juega una persona.
- Los iconos PNG se generan una vez con `node tools/iconos.cjs` y se guardan en el repositorio, porque la publicación automática no tiene navegador.
- La caché sin conexión fallaba por una cabecera del servidor. Lo detecté probando en el navegador y lo corregí.

## Revisión final y correcciones

Un revisor independiente leyó todo el código. No encontró nada crítico y confirmó los cinco puntos de atención del plan. Corregí estos cinco hallazgos, cada uno con una prueba que primero fallaba:

1. **Recarga en mal momento**: si recargabas justo al completar un tablero, quedaba bloqueado. Ahora termina igualmente.
2. **Temporizadores colgados**: salir al inicio justo al terminar un tablero te devolvía al resultado, o afectaba a una partida nueva. Ahora se cancelan.
3. **Ouroboros** casi nunca hacía nada: se gastaba en la primera jugada, cuando aún no hay racha. Ahora solo se gasta cuando de verdad salva una racha. *Esta es una decisión mía: confírmala.*
4. **Alambique Doble**: con él, el aviso decía «×2» aunque puntúa ×3. Ahora muestra el multiplicador real.
5. **La Niebla** a veces cubría una pista en un grupo formado solo por pistas, y se disipaba con el primer movimiento. Ya no pasa.

## Fase 7: dirección de arte «taller vivo»

Se diseñó primero como maqueta jugable (`public/maquetas/taller-vivo/`, publicada en https://nacho131192.github.io/PROYECT-2/maquetas/taller-vivo/) y, con el visto bueno de Nacho, se llevó al juego en cuatro entregas.

**Hecho**
1. **Gemas talladas** (`src/ui/art.ts`), una por ingrediente, con su símbolo alquímico grabado:
   - Fuego: rubí en talla trillón, con facetas en estrella y una ascua dentro.
   - Agua: zafiro en lágrima.
   - Aire: citrino hexagonal.
   - Tierra: esmeralda escalonada, en verde bosque.
   - Sal: perla.
   - Azufre: ámbar en rombo, naranja encendido, con luz atrapada.
   
   Se distinguen por la forma aunque no se vea el color. El cuerpo de cada gema se calcula una vez y los degradados son compartidos.
2. **Mesa tallada** (`boardView.ts` y `styles.css`):
   - Marco de cobre con remaches y esquinas labradas.
   - Madera con veta y huecos con relieve.
   - Franjas de madera entre regiones.
   - Engaste de cobre en las pistas fijas.
3. **Efectos** (`chispas.ts` y `sonido.ts`):
   - Chispas del color de la gema y vibración en Android.
   - Sonido sintetizado con Web Audio, sin archivos: nota por gema, burbujeo al cerrar, arpegio de racha, golpe de reacción, error, tablero completo, monedas en la tienda y estallido del caldero.
   - Opción «Sonido y vibración» en el menú de pausa, guardada en los ajustes.
4. **Ambiente** (`ambiente.ts`):
   - Ascuas en todas las pantallas: 25, a unos 30 fotogramas por segundo, en pausa con la pestaña oculta y sin animación si el sistema pide reducir movimiento.
   - Velas y estantes a partir de 1000 píxeles de ancho.
   - La luz y el marco del tablero se calientan con la racha.

**Cambios respecto al plan**
- El símbolo grabado se reforzó (más grande, surco oscuro y filo de luz) porque apenas se veía en el móvil.
- Se probaron gemas generadas con Pollinations como referencia. Se descartaron: no respetaban las formas, no traían símbolos, llevaban marca de agua y fondo, y no eran coherentes entre sí. De ellas salieron dos mejoras para las gemas SVG: más facetas y ascua en Fuego, y colores más separados entre Tierra y Azufre.

## Correcciones posteriores

Los cuatro fallos menores que dejó la revisión, cada uno con una prueba que primero fallaba (salvo la caché, comprobada compilando):
1. Las teclas ya no colocan ingredientes con una ventana abierta.
2. Con la mesa llena, lo que se obtiene al vender el reactivo sustituido cuenta para pagar. Los reactivos cuya venta no alcanza aparecen desactivados.
3. Las partidas guardadas dañadas se descartan al cargar. Si aun así fallan al mostrarse, se vuelve al inicio con una partida nueva.
4. La versión de la caché sin conexión depende del contenido de los archivos, no solo de sus nombres, y la instalación los pide sin pasar por la caché del navegador. Así un icono nuevo llega a las instalaciones antiguas.

### Más ayuda para aprender

- **Aviso en la primera tienda**: qué son los reactivos, las ranuras, la sustitución, «Renovar» y «Reparar caldero».
- **Aviso en el primer jefe**: qué es un jefe y dónde se recuerda su regla durante el tablero.
- **«Repetir el tutorial»** en el menú de pausa: vuelve a mostrar los tres avisos del tablero en ese momento, y los de la tienda y el jefe la próxima vez que se llegue a ellos.
- Los avisos vistos se guardan en los ajustes del dispositivo.

## Fase 8: estilo «círculo de transmutación» y menú de inicio

Nacho eligió, entre tres maquetas (`public/maquetas/menu-inicio/` y `public/maquetas/tablero-circulo/`), el círculo de transmutación para el menú y la versión «círculo bajo el tablero» para el juego. Se aplicó a todo en tres entregas.

**Hecho**
1. **Paleta y tablero:**
   - Toda la hoja de estilos pasa de madera y cobre a noche índigo y oro, con rótulos en Cinzel.
   - El tablero flota sobre un círculo de transmutación que gira despacio y se ilumina con la racha. Las casillas son de cristal ahumado.
   - La bandeja y las ranuras llevan aro de oro.
   - Las ascuas pasan a motas doradas, y las velas y estantes, a círculos lejanos a los lados.
2. **Menú de inicio** (`homeView.ts`):
   - Carga: el círculo se traza y las gemas se encienden. Un toque la salta.
   - Portada con el círculo y las seis gemas. Continuar indica el punto de la partida.
   - Ajustes: sonido y vibración por separado, volumen, reducir animaciones, repetir el tutorial y borrar datos con confirmación. También se abren desde la pausa.
   - Estadísticas (`transmuta-estadisticas-v1`): partidas, victorias, mejor racha, reacciones triples, tableros, errores, tiempo jugado, jefes vencidos e ingredientes colocados. Solo cuentan desde esta versión.
   - Créditos con la versión (`src/config/version.ts`).
3. **Resto de pantallas:** resultado, jefe y final llevan el círculo tenue detrás del emblema. Tienda, cartas, pausa y reglas usan la paleta nueva.

**Cambios respecto al plan**
- El círculo es el mismo dibujo en carga, portada, tablero, créditos, emblemas y fondos laterales (`transmutationCircleSvg` en `art.ts`).
- Los ajustes antiguos se respetan: quien había silenciado «Sonido y vibración» conserva también la vibración silenciada.

## Lo que no está hecho

- **Fuera del alcance de esta versión**, según el diseño aprobado: desbloqueos permanentes, reto diario, clasificaciones, anuncios, compras, tiendas de aplicaciones y música. Los efectos de sonido ya están hechos (fase 7).
- **Sin comprobar a oído**: el volumen y el carácter de los sonidos solo se pueden juzgar en un móvil real.
- **Fuentes sin conexión**: se guardan a partir de la segunda visita con conexión. En la primera visita sin red se ve la tipografía del sistema.
- **Equilibrio real**: objetivos, precios y fuerza de los reactivos salen de simulaciones sin reactivos. Hay que ajustarlos jugando. Con buenos reactivos de puntuación (Alambique Doble con Mortero de Bronce) la esencia se dispara: en la partida de prueba se llegó a 111.801.
- **La mano de 3 ingredientes** queda como alternativa preparada en el diseño, pero no está programada.

## Cómo seguir

1. **Juega varias partidas en el móvil** y anota qué se hace aburrido, fácil o injusto. La hipótesis principal es que decidir el orden de colocación divierte.
2. Los números se cambian todos en `src/config/balance.ts`. Tras tocar la puntuación, `npm run simular` propone objetivos nuevos.
3. Cuando el juego divierta, el siguiente paso es validar el mercado en CrazyGames.
