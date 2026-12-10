# Animaciones del Hero y la navegación + 5 easter eggs (06/12/2026)

Pedido de Mavi: más animaciones y reacciones para que la web se vea más dinámica, nivel **fuerte**, empezando por Hero y navegación. Los 5 easter eggs salen de `docs/experienciasCreativasGaucho.md` (sección 7) más uno nuevo (código secreto).

## Requisitos

| Id | Requisito | Dónde |
|---|---|---|
| N1 | Barra fina en la nav que se llena según el scroll (`--progreso`, de 0 a 1) | `BarraDeNavegacion.astro`, `animacionesDelHero.js`, `calcularProgresoDeScroll` |
| N2 | El link de la sección que se mira queda marcado (`aria-current="true"`) y su subrayado se desliza | `elegirSeccionActiva` |
| N3 | El botón "Contratame" late; el logo se sacude al pasar el mouse | `global.css` (`latido`, `sacudon`) |
| H1 | La foto de Gaucho del Hero sigue al mouse (parallax de 18 px como máximo), solo con mouse de verdad | `calcularInclinacionPorMouse`, `data-reacciona-al-mouse` |
| H2 | Las letras de "Gaucho" saltan y se pintan de sol al pasar el cursor | `global.css` (propiedad `translate`, para no pisar la entrada `slideUp`) |
| E1 | **Check "no soy un robot":** triple clic (en 1,5 s) sobre el logo abre un diálogo; Gaucho falla dos veces y a la tercera lo logra | `crearDetectorDeClicsRapidos`, `crearCheckDeRobot`, `<dialog id="check-de-robot">` |
| E2 | **Sin batería:** 20 s sin actividad muestra una pantalla de batería baja; cualquier movimiento lo despierta con un sacudón. **Nunca durante una videollamada** (`#sala-videollamada[data-fase]` en `conectando`, `enLlamada` o `modoRespaldo`) | `crearDetectorDeInactividad` |
| E3 | **Encuentro de la chinita y Gaucho:** al llegar al título "Mi historia, versión corta" (en Comunidad, `#mi-historia`) la chinita entra caminando por la izquierda y Gaucho por la derecha (pixel art de los logos oficiales, con sus poses de caminar). Paran de caminar y quedan de frente; la chinita saluda con un globo "¡Hola, Gaucho!", después Gaucho le contesta con otro globo "¡Hola, chinita!". Siguen cada uno su camino hasta salir de pantalla (14,4 s en total); una sola vez por visita | `calcularEscenaDelSaludo` (línea de tiempo pura), `SPRITES_DEL_ENCUENTRO`, `TEXTO_DE_LOS_SALUDOS`, `correrElEncuentro` en `easterEggs.js` |
| E4 | **Café explosivo:** la cafetera del pie explota al tocarla y muestra un gag distinto en cada clic (los de "primeros días de laburo": 7.2 del documento creativo) | `elegirGagDeCafe`, botón `data-cafetera` en `Pie.astro` |
| E5 | **Modo Omnibot:** ↑↑↓↓ o escribir "gaucho" (en celular, 5 toques rápidos a la foto del Hero) invierte la paleta a oscuro con las letras brillando en rojo; repetirlo lo apaga | `crearDetectorDeCombinacion`, `body.modo-omnibot` |
| E6 | **Segunda aparición, el paseo "a upa"** (pie de la página): al verse la franja del pie, entran por la derecha con Gaucho sentado arriba de la chinita saludando; ella frena de golpe, él sale volando con una vuelta en el aire, cae parado y saluda; ella lo pasa a buscar, él vuelve a subirse y se van por la izquierda (9,8 s, sin textos, una vez por visita) | `calcularEscenaDelPaseoAUpa` (`logicaDelPaseoAUpa.js`), `paseoAUpa.js`, `PaseoAUpa.astro`, `.paseo-a-upa` |
| M1 | **Los easter eggs de Gaucho y la chinita (E3 y E6) no tienen sonido:** ni audio, ni voz, ni vibración | test en `tests/paseoAUpa.test.mjs` |
| G1 | **Zoom de la galería** ("Lo que me dibujaron, renderizaron y estamparon."): al scrollear la fila hace zoom in hasta que una foto llena el alto de la pantalla, avanza foto por foto con el zoom puesto y hace zoom out al centrarse la última | `calcularZoomMaximoDeLaGaleria`, `calcularLargoDeScrollDeLaGaleria`, `calcularEstadoDeLaGaleria`, `galeriaHorizontal.js`, `.galeria-zoom` |
| A1 | Con `prefers-reduced-motion: reduce` toda animación nueva se apaga (`animation: none !important`) y el JS no corre el paso del Omnibot ni el parallax ni el sacudón | `global.css`, `easterEggs.js` |
| A2 | Los avisos usan `role="status"`, el diálogo tiene `aria-labelledby`, los Omnibots son decorativos (`aria-hidden`) y la cafetera tiene `aria-label` | `EasterEggs.astro`, `Pie.astro` |

## Decisiones

- Toda la lógica de cálculo va en módulos sin DOM (`logicaDeAnimaciones.js`, `logicaDeEasterEggs.js`) para probarla en Node; `animacionesDelHero.js` y `easterEggs.js` solo la conectan con la página.
- Pixel art como mapas de letras convertidos a SVG (`dibujarPixelArt`), con colores de la paleta de Gaucho solamente. El `set:html` solo recibe datos fijos del repo.
- **Encuentro (E3):** cada personaje tiene 5 poses de 32 × 32 píxeles (`camina1`, `camina2`, `frente`, `saluda1`, `saluda2`) que salen de los logos oficiales: Gaucho de `docs/logo/opcion2_sombrero_32.png` (sombrero marrón, ojos rojos, pinzas grises) y la chinita Omnibot 2000 de `docs/logo/chinita/opcion1_frente_32.png` (ojos ámbar, cuello y base grande). El saludo levanta la pinza (la del logo "saludo"), y al caminar se balancean los brazos, el cuerpo rebota y se alternan las ruedas; el CSS da vuelta el sprite de Gaucho (`data-mirando-a="izquierda"`). La chinita se dibuja más alta que Gaucho, como en la foto (píxel de 4 → 128 px contra píxel de 3 → 96 px; `TAMANO_DEL_PIXEL_DEL_SPRITE`). Los mapas están en `src/scripts/spritesDelEncuentro.js`, un archivo generado con `python tools/generarSpritesDelEncuentro.py` (no se edita a mano); los colores son la paleta de Gaucho más los tonos que ya usan los logos (grises de las pinzas, sombras y verde de la pantalla). La escena se calcula con una función pura de "milisegundos transcurridos" (se prueba en Node) y `easterEggs.js` la dibuja con `requestAnimationFrame`, cambiando el SVG solo cuando cambia la pose. Gaucho camina un escalón más arriba (`bottom`) para no pisarse con la chinita cuando se cruzan al final. Con movimiento reducido el encuentro no corre.
- **Paseo "a upa" (E6):** reusa los sprites del encuentro (sin imágenes nuevas), con otro movimiento: apilados, frenazo, vuelo con giro. No es un overlay fijo como E3: tiene su propia franja de 176 px en el footer (entre las columnas y el cierre), así nunca tapa botones ni texto; `pointer-events: none` y `overflow-x: clip` (sin scroll horizontal). Con movimiento reducido la franja no existe (`display: none`) y el JS no arranca. La chinita mide 96 px y Gaucho 64 px.
- **Zoom de la galería (G1):** tres tramos con smoothstep (zoom in, carrusel con zoom, zoom out), calculados con funciones puras sin saltos entre píxeles. El zoom es "contain": la foto llena el alto de la pantalla sin recortarse (en el escritorio ≈ 1,43×), porque con "cover" se perdían los pies de foto. El `.galeria-zoom` escala alrededor del centro de la ventana y el título se desvanece durante el zoom. Con la galería en pantalla completa (`galeriaEstaEnPantallaCompleta`, progreso del zoom >= 0,6) el header flotante `.nav-pildora` se desvanece y sube (clase `oculto-por-pantalla-completa`), y vuelve al salir del zoom. La sección dura unas 11 pantallas de scroll. Con movimiento reducido no hay zoom: la fila queda con scroll a mano.
- El modo Omnibot no repinta nada a mano: da vuelta las variables de color (`--fondo`, `--texto`, ...).
- El sacudón mueve `main` y `footer` con la propiedad `translate`, no el `body`, para no romper los elementos `position: fixed` (nav, avisos).

## Estado

Hecho y probado: `tests/animacionesYEasterEggs.test.mjs` (31 tests) y a mano en el navegador (triple clic, tres intentos del check, modo Omnibot, café, batería y parallax). Suite completa: 402 tests, 393 pasan, 0 fallan, 9 salteados.

**Encuentro de la chinita y Gaucho (06/12/2026):** la coreografía, las poses y los textos están probados en Node; el HTML construido tiene los dos personajes y sus globos. **Todavía no lo miré en el navegador**: faltan ver a ojo los tiempos, el tamaño de los sprites en celu y que los globos no se corten en pantallas angostas.

**Paseo "a upa" (E6, 10/12/2026):** `tests/paseoAUpa.test.mjs` (9 tests) y mirado en Chrome a 1280x800 y 390x780: se ven todos los momentos, sin scroll horizontal. No se probó en celu real. Se revisó el código de los easter eggs y no había ningún sonido que sacar; queda un test que lo fija.

Pendiente de Mavi: ver cómo se sienten a ojo (tiempos, textos de los gags y de la batería). No se probó en celu real. Las secciones de más abajo (laburos, figuritas, contacto) todavía no tienen animaciones nuevas, salvo el zoom de la galería de comunidad (G1, verificado en el navegador de escritorio, no en celu): sería la segunda tanda.
