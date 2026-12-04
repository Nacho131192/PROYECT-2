# Diseño: Transmuta, juego de sudoku alquímico con reactivos

Fecha: 4 de diciembre de 2026
Estado: aprobado

## 1. Intención

Un juego de puzle para el móvil que mezcla el **sudoku de símbolos** (tipo Meowdoku) con una **partida de roguelite** (tipo Balatro, Gambonanza o Dicero). Un alquimista coloca ingredientes en su mesa de trabajo sin repetirlos en fila, columna ni región. Entre tablero y tablero elige **reactivos**: cartas que doblan las reglas y se combinan entre sí.

**Por qué este juego.** Sale del análisis de tendencias de 2026:
- El puzle es el género con mejor retención: un 34% vuelve al día siguiente y un 14% a los siete días.
- Los roguelites que parten de un clásico funcionan, también hechos por una sola persona (Gambonanza).
- Todo es por turnos y en 2D, que es donde Claude rinde mejor construyendo.

**Para quién.** Jugadores de puzle casual que buscan algo más de profundidad, y jugadores de roguelite que quieren partidas cortas en el móvil.

**Qué es el éxito en esta fase.** Una primera versión jugable en el navegador del móvil, publicada en GitHub Pages, que demuestre si la partida divierte. Que divierta se mide jugando Nacho y un grupo pequeño de personas de confianza. El mercado se valida después (CrazyGames, tiendas).

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos de la primera versión**
- Una partida completa de 9 tableros con 3 jefes, jugable de principio a fin en el móvil.
- 15 reactivos que generen combinaciones interesantes.
- Acabado visual premium y coherente con el estilo que elija Nacho.
- Instalable en la pantalla de inicio y jugable sin conexión.

**No objetivos de la primera versión**
- Desbloqueos permanentes entre partidas, reto diario, clasificaciones.
- Anuncios, compras dentro del juego, cuentas de usuario, servidor.
- Publicación en tiendas o portales.
- Sonido completo: como mucho unos pocos efectos básicos.

**Antiobjetivos.** Lo que haría fracasar el proyecto aunque técnicamente funcione:
- Que un jugador de sudoku casual se pierda en los primeros dos minutos.
- Que la suerte decida más que la lógica: un tablero siempre se resuelve razonando, sin adivinar.
- Que parezca un clon de Meowdoku o de cualquier otro juego concreto.

## 3. Competencia

Hay intentos de mezclar sudoku y roguelite, todos pequeños y casi todos en PC:
- **SudoCrawler** (Steam, sin publicar del todo): sudoku con combates y mapa de mazmorra.
- **Sudoku Defense** (Steam, noviembre de 2026): resuelves sudokus para hacer crecer torres.
- **Arcane Board** (Steam): sudoku de bloques con constructor de mazos.
- **CIPHER//BREACH** (itch.io): combate de cartas sobre casillas de sudoku, estética ciberpunk.
- **Sudecku** (itch.io): sudoku con construcción de mazo.
- **Dungeon-Doku** y **Sudoku Dungeon**: sudoku con mazmorra.
- **Elemental** (Google Play, antiguo): sudoku de elementos alquímicos, sin capa de roguelite.

**Conclusión.** La idea no es virgen, pero nadie la ha hecho grande ni pensada para el móvil. Casi todos la plantean como **combate**. Nuestra diferencia es triple:
1. Sin combate: la tensión viene de la puntuación y de las reacciones en cadena.
2. Partidas cortas, pensadas para el móvil.
3. Tema alquímico tranquilo y cuidado, en vez de mazmorra o ciberpunk.

## 4. Reglas del juego

### 4.1 El tablero

- Cuadrícula tipo sudoku: cada ingrediente aparece una sola vez por fila, columna y región.
- **4×4** con regiones de 2×2, o **6×6** con regiones de 2×3.
- Cada tablero tiene **una única solución**, alcanzable solo con lógica.
- Algunas casillas vienen ya colocadas (pistas). El jugador rellena el resto.

### 4.2 Ingredientes

Seis ingredientes, cada uno con **color y forma propios**, para que se distingan también sin ver el color:

| Ingrediente | Color | Forma base |
|---|---|---|
| Fuego | Rojo | Triángulo hacia arriba |
| Agua | Azul | Triángulo hacia abajo |
| Aire | Amarillo pálido | Triángulo hacia arriba con barra |
| Tierra | Verde | Triángulo hacia abajo con barra |
| Sal | Blanco | Círculo con barra horizontal |
| Azufre | Ámbar | Triángulo sobre cruz |

Son los símbolos alquímicos clásicos, de dominio público. En 4×4 se usan los cuatro elementos y en 6×6 los seis.

### 4.3 Colocar y equivocarse

- Tocas una casilla vacía y eliges un ingrediente en la bandeja inferior.
- Si es correcto, se queda. Si es incorrecto, el caldero pierde **1 de estabilidad** y el ingrediente no se coloca. La validación es inmediata contra la solución, como en Meowdoku.
- **Modo notas**: puedes apuntar candidatos en pequeño en una casilla. Es gratis.

### 4.4 Puntuación: esencia

Cada tablero tiene un **objetivo de esencia**:
- **Colocar un ingrediente correcto** da su valor (5 puntos de base, modificable con reactivos). Las pistas no dan puntos de colocación.
- **Cerrar un grupo** (fila, columna o región) da la suma de los valores de todas sus casillas, pistas incluidas.
- **Cada grupo puntúa una sola vez por tablero**, aunque se reabra y se vuelva a cerrar.
- Los reactivos que cambian el valor de un ingrediente o de una casilla (Brasa Viva, Rocío del Alba, Cuarzo Angular) afectan a todas las casillas, pistas incluidas, tanto en la colocación como en la suma del grupo.
- **Reacción**: si una sola colocación cierra varios grupos a la vez, los puntos de esos grupos se multiplican por el número de grupos cerrados.
  - Doble reacción: ×2.
  - Triple reacción (fila, columna y región a la vez): ×3.
- **Racha**: cada colocación que cierra al menos un grupo sube el multiplicador de racha en +1 (×1, ×2, ×3…). Una colocación que no cierra nada lo devuelve a ×1.
- **Fórmula de un cierre**: suma de los grupos cerrados × número de grupos cerrados × multiplicador de racha.

**Gracia estratégica.** La lógica te dice *qué* va en cada casilla, pero tú decides el *orden*. Dejar para el final la casilla que cierra fila, columna y región a la vez, y encadenar cierres seguidos, es lo que separa una puntuación normal de una enorme. Es la misma sensación que limpiar varias líneas a la vez en Block Blast.

**Hipótesis principal que hay que validar jugando:** que decidir el orden resulta divertido y no un engorro.

**Riesgo detectado en la revisión.** Como la validación es inmediata, la jugada óptima puede volverse mecánica: colocar primero todo lo que no cierra nada y encadenar los cierres al final. Además, la última casilla de cada tablero siempre es una triple reacción. Para controlarlo:
- El archivo de equilibrio irá acompañado de un **simulador de puntuación**. Este compara un orden ingenuo con el mejor orden posible, y los objetivos se fijan entre ambos.
- Si al jugar resulta mecánico, la alternativa preparada es la **mano de ingredientes** (ver la sección 9).

### 4.5 Estabilidad del caldero (vidas)

- Empiezas la partida con **5 de estabilidad**, que también es el máximo.
- Pierdes 1 por cada error y 1 si terminas un tablero **sin alcanzar el objetivo de esencia**.
- Con 0, el caldero estalla y la partida termina.
- En la tienda se puede reparar el caldero.

### 4.6 Oro y tienda

- Al terminar un tablero ganas **3 de oro**, más 1 por cada 20% que superes el objetivo (como máximo +5).
- La **tienda** aparece después de cada tablero y ofrece:
  - 3 reactivos al azar, con su precio.
  - Reparar caldero (+1 de estabilidad, sin pasar de 5): 4 de oro.
  - Renovar el escaparate: 2 de oro (sube +1 cada vez en la misma tienda).
- Tienes **5 ranuras** de reactivos. Para meter uno nuevo con todas llenas, tienes que vender uno (devuelve la mitad de su precio).

### 4.7 Estructura de la partida

| Círculo | Tablero 1 | Tablero 2 | Jefe |
|---|---|---|---|
| I · Nigredo | 4×4 | 4×4 | La Niebla (4×4) |
| II · Albedo | 6×6 | 6×6 | La Balanza Corrupta (6×6) |
| III · Rubedo | 6×6, menos pistas | 6×6, menos pistas | El Homúnculo (6×6) |

- Los nombres de los círculos son las fases clásicas de la gran obra alquímica.
- Los objetivos de esencia suben en cada tablero. Los valores exactos se ajustarán jugando: en el código irán en un único archivo de equilibrio.
- **Superar un tablero**, jefes incluidos, es completarlo. No llegar al objetivo cuesta 1 de estabilidad, pero no repite el tablero.
- **Derrota**: la estabilidad llega a 0 en cualquier momento, aunque sea por el objetivo del último tablero.
- **Victoria**: completar el Homúnculo con estabilidad mayor que 0. La pantalla final muestra la esencia total y los reactivos usados.

## 5. Los 15 reactivos de la primera versión

Hay tres rarezas, que afectan al precio y a la frecuencia en la tienda: **común** (4 de oro), **rara** (7) y **legendaria** (10).

| # | Nombre | Rareza | Tipo | Efecto |
|---|---|---|---|---|
| 1 | Sal de Piedra | Común | Ayuda | Al empezar cada tablero, se revela una casilla más. |
| 2 | Frasco de Temple | Común | Ayuda | El primer error de cada tablero no resta estabilidad. |
| 3 | Brasa Viva | Común | Puntuación | Cada Fuego colocado vale +5. |
| 4 | Rocío del Alba | Común | Puntuación | Cada Agua colocada vale +5. |
| 5 | Cuarzo Angular | Común | Puntuación | Las cuatro esquinas del tablero valen ×3. |
| 6 | Mortero de Bronce | Común | Puntuación | Cerrar una región suma +1 extra a la racha. |
| 7 | Bolsa del Gremio | Común | Economía | +2 de oro al terminar cada tablero. |
| 8 | Destilación Pura | Común | Puntuación | Terminar un tablero sin errores da +50% de esencia en ese tablero. |
| 9 | Alambique Doble | Rara | Puntuación | Las dobles reacciones cuentan como triples. |
| 10 | Ouroboros | Rara | Puntuación | Una vez por tablero, una colocación que no cierra nada no rompe la racha (solo se gasta si hay racha que salvar). |
| 11 | Vapor Diagonal | Rara | Regla | Las dos diagonales también puntúan al completarse. No son restricción del sudoku. |
| 12 | Balanza de Plata | Rara | Economía | Al terminar un tablero, ganas 1 de oro por cada punto de estabilidad que te quede. |
| 13 | Ojo de Saturno | Rara | Ayuda | Una vez por tablero, revela todas las posiciones de un ingrediente a tu elección. |
| 14 | Piedra Filosofal | Legendaria | Regla | Una vez por tablero, colocas una Quintaesencia en cualquier casilla vacía: siempre es correcta y los grupos que cierra puntúan el doble. |
| 15 | Pacto Volátil | Legendaria | Riesgo | Toda la esencia vale ×2, pero cada error resta 2 de estabilidad. |

**Combinaciones previstas.** Ejemplos de las que deberían aparecer:
- **Alambique Doble con Mortero de Bronce**: las regiones disparan cadenas largas de triples.
- **Pacto Volátil con Frasco de Temple**: el riesgo se compensa con protección.
- **Balanza de Plata con Destilación Pura**: premian jugar limpio.

## 6. Los 3 jefes

Cada jefe es un tablero con una regla en contra que se anuncia antes de empezar.

1. **La Niebla** (Círculo I, 4×4). Dos pistas están cubiertas de niebla: se ve que hay una pista, pero no cuál es. La niebla solo cubre pistas, nunca casillas vacías. El generador garantiza que el tablero tiene solución única **sin** esas pistas. La niebla de una pista se disipa cuando se cierra cualquier grupo que la contenga; las pistas cubiertas cuentan como casillas llenas para cerrar grupos. Enseña a jugar con información incompleta.
2. **La Balanza Corrupta** (Círculo II, 6×6). Un ingrediente al azar queda maldito: vale 0, también dentro de las sumas de grupo. Cuando una colocación suya cierra grupos, esos grupos puntúan, pero la racha se queda como estaba: ni sube ni se rompe. Obliga a replantear el orden.
3. **El Homúnculo** (Círculo III, 6×6). Cada 8 colocaciones, y además tras cada error, el Homúnculo borra al azar uno de tus ingredientes correctos. Nunca borra una pista ni una casilla de un grupo ya cerrado, así que nunca reabre grupos. Cada borrado rompe la racha. Obliga a cerrar grupos pronto en vez de guardar los cierres para el final, y castiga adivinar.

## 7. Pantallas de la primera versión

1. **Inicio**: título, botón «Nueva partida», continuar partida si hay una a medias, y un acceso a «Cómo se juega».
2. **Tutorial integrado** en el primer tablero de la primera partida: tres avisos cortos (colocar, cerrar grupos, reacciones). «Cómo se juega» es solo una ficha de consulta con las reglas resumidas, no un tutorial.
3. **Tablero**: barra superior con círculo y tablero, esencia frente al objetivo, estabilidad y oro. Debajo, ranuras de reactivos, tablero y bandeja de ingredientes con botón de notas.
4. **Resultado del tablero**: esencia conseguida, oro ganado y mejores reacciones.
5. **Tienda**: tres reactivos, reparar, renovar y tus ranuras.
6. **Aviso de jefe**: ilustración del jefe y su regla.
7. **Fin de partida**: victoria o caldero estallado, con resumen.

La partida en curso se guarda en el dispositivo, así que se puede cerrar la aplicación y seguir después.

## 8. Cómo se construye

### 8.1 Enfoques considerados

| Enfoque | Ventajas | Inconvenientes |
|---|---|---|
| **A. TypeScript con HTML y SVG, empaquetado con Vite** (elegido) | Tablero e interfaz nítidos en cualquier pantalla. Carga mínima. Accesible. Claude lo maneja muy bien. Fácil de convertir en aplicación instalable. | Las animaciones vistosas se hacen a mano con CSS y la API de animaciones del navegador. |
| B. Phaser (motor de juegos en lienzo) | Partículas y efectos más fáciles. | Más peso. Peor para texto e interfaz. Un sudoku no necesita motor. |
| C. Godot exportado a web | Buen editor visual. | Exportación web pesada y lenta de cargar en el móvil. Peor para validar rápido. |

**Elección:** A. Es una decisión técnica mía, porque Nacho delegó el cómo.

### 8.2 Decisiones técnicas

- **Lenguaje**: TypeScript. Sin marco de interfaz grande; como mucho una librería mínima si hace falta.
- **Arte**: SVG hecho a mano en código, en el estilo que elija Nacho entre las tres maquetas. Nada de imágenes genéricas.
- **Lógica separada de la interfaz**: generador de tableros, reglas, puntuación, reactivos y jefes en módulos puros y probados.
- **Generador**: tableros con solución única y semilla reproducible, para poder repetir una partida y, en el futuro, hacer el reto diario.
- **Pruebas** con Vitest:
  - El generador da siempre solución única.
  - La puntuación y las reacciones se calculan bien.
  - Cada reactivo y cada jefe hace lo que dice.
- **Aplicación instalable**: manifiesto y caché sin conexión.
- **Guardado**: la partida en curso en el almacenamiento local del navegador.
- **Publicación**: GitHub Pages desde `main` mediante GitHub Actions, que compila y publica en cada subida. Repositorio público `nacho131192/proyect-2`.
- **Equilibrio**: todos los números (objetivos, precios, valores) en un único archivo de configuración.

### 8.3 Lo que se deja al constructor

- La estructura de carpetas y los nombres internos del código.
- El algoritmo concreto del generador, siempre que garantice solución única y una dificultad acorde al círculo.
- Los valores iniciales de equilibrio, que se ajustarán jugando.
- La forma exacta de las animaciones, siempre dentro del estilo elegido.

## 9. Decisiones pendientes de Nacho

- **Decidido**: estilo visual **Taller a la luz de las velas** (madera, cobre y gemas que brillan; ver `maquetas/estilos/`).
- **Decidido**: evolución **taller vivo** (gemas talladas con símbolo grabado, mesa tallada, chispas, sonido y ambiente; ver `public/maquetas/taller-vivo/` y la fase 7 de la guía de construcción). Incluye efectos de sonido sintetizados, sin música.
- **Decidido**: estilo **círculo de transmutación** (noche índigo y oro, tablero sobre un círculo que gira; ver `public/maquetas/menu-inicio/` y `public/maquetas/tablero-circulo/`, fase 8 de la guía). Sustituye a la madera y el cobre del taller.
- **Decidido**: nombre **Transmuta**.

- **Decidido**: **bandeja libre** en la primera versión. La mano de 3 ingredientes queda como alternativa por si, al jugar, la estrategia resulta mecánica. El código debe permitir añadirla sin rehacer el motor.
- **Aprobado** por Nacho el 4 de diciembre de 2026.

## 10. Decisiones tomadas por mí tras la revisión

Las tomé para cerrar huecos que encontró una revisión independiente del documento. Nacho puede cambiarlas:
- **Estabilidad**: 5 por partida en vez de 3, porque 3 errores en 9 tableros era demasiado duro para el público casual.
- **Puntuación de las pistas**: cuentan en las sumas de grupo, pero no dan puntos de colocación. Cada grupo puntúa una sola vez por tablero.
- **Superar y perder**: superar es completar el tablero; la derrota llega con 0 de estabilidad en cualquier momento.
- **La Niebla**: cubre solo dos pistas, y el tablero es resoluble sin ellas.
- **La Balanza Corrupta**: la racha se mantiene, no sube ni se rompe.
- **El Homúnculo**: también actúa cada 8 colocaciones, para que no sea trivial sin errores. Nunca reabre grupos.
- **Balanza de Plata**: baja a 1 de oro por punto de estabilidad, porque con 2 rompía la economía.
- **Piedra Filosofal**: mejorada, porque era más débil que dos cartas comunes juntas.
- **«Cómo se juega»**: es una ficha de consulta, no un tutorial.

## 11. Objetivos de esencia (equilibrio por simulación)

Calculados con `npm run simular`: 300 tableros por posición, sin reactivos, con tres formas de jugar:
- **Ingenua**: rellena en orden de lectura.
- **Al azar**: elige al azar entre las casillas deducibles, como un jugador que no piensa en el orden.
- **Codiciosa**: guarda los cierres y los encadena.

Criterio:
- **Círculo I** enseña: el objetivo es el percentil 25 de «al azar», así que lo supera 3 de cada 4 partidas jugadas sin pensar en el orden.
- **Círculos II y III**: la mediana «al azar» más el 40% del margen hasta la codiciosa.
- **Jefes de los Círculos II y III**: el 20% del margen.

Los reactivos de puntuación facilitan los objetivos de los círculos II y III.

| Tablero | Ingenua (p25 · mediana · p75) | Al azar | Codiciosa | Objetivo propuesto |
|---|---|---|---|---|
| 1 | 1270 · 1430 · 1690 | 1410 · 1770 · 2270 | 1850 · 1850 · 1850 | 1410 |
| 2 | 1270 · 1430 · 1770 | 1450 · 1750 · 2210 | 1850 · 1850 · 1850 | 1450 |
| 3 | 1305 · 1505 · 2045 | 1325 · 1845 · 2285 | 1845 · 1845 · 1845 | 1330 |
| 4 | 2630 · 2990 · 3350 | 3110 · 3920 · 5060 | 5570 · 5600 · 5780 | 4590 |
| 5 | 2630 · 2960 · 3410 | 2960 · 3920 · 4970 | 5450 · 5600 · 5780 | 4590 |
| 6 | 1890 · 2215 · 2615 | 2270 · 2865 · 3660 | 3660 · 4215 · 4645 | 3140 |
| 7 | 2795 · 3155 · 3575 | 2945 · 3515 · 4475 | 5585 · 5585 · 5795 | 4340 |
| 8 | 2795 · 3125 · 3515 | 2765 · 3545 · 4745 | 5435 · 5585 · 5795 | 4360 |
| 9 | 2680 · 3035 · 3465 | 2300 · 2630 · 3195 | 3380 · 3410 · 3560 | 2790 |

La estrategia codiciosa es una heurística sencilla, no el óptimo: en 4×4 a veces el azar la supera. Los valores se ajustarán con partidas reales.
