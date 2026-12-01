# Comunidad e historia: 6 propuestas dinámicas (2 rondas)

Hechas el 28/11/2026. Un amigo de Mavi vio la web y sugirió pasar las tarjetas estáticas de "Comunidad e historia" (`#comunidad`, "Mi gente") a **un menú de selección de escenas de DVD de los 2000 (onda Shrek 2)** o a **un carrusel lateral**. Spec: [`specs/comunidadPropuestas.md`](../../../../specs/comunidadPropuestas.md). Tests: `node --test tests/comunidadPropuestas.test.mjs`. Paleta: [`paletas.md`](../../paletas.md).

Mavi dejó claro que los diseños los hace Claude directamente (Codex queda solo para generar imágenes).

La **primera ronda** son las propuestas 1 a 3; la **segunda ronda** (más abajo) son la 4 a la 6.

| Archivo | Idea | Cómo es dinámica |
|---|---|---|
| `propuesta1_menuDvd.html` | **Menú de DVD de los 2000** (idea del amigo) | Una "pantalla de TV" con tres escenas (historia, pelis y juegos, arte). Se elige el capítulo con flechas, clic o toque; el elegido se resalta como el cursor de un menú de DVD, aparece su detalle a la derecha y el botón **Play** lleva al link. |
| `propuesta2_carruselLateral.html` | **Carrusel lateral** (idea del amigo) | Una sola pista horizontal con `scroll-snap`: se desliza con el dedo, el mouse o las flechas. La tarjeta del centro se agranda, hay barra y contador de avance y filtros por grupo. |
| `propuesta3_mesaDeTaller.html` | **Mesa de taller** (idea de Claude) | Las piezas de arte son polaroids que se arrastran y se abren en grande; la línea de tiempo es una tira de película que se recorre; las pelis y juegos son cajas pegadas con cinta. |

## Segunda ronda (28/11/2026)

A Mavi le gustó la onda del menú de DVD (propuesta 1) pero **se ve mal en el celular**, y pidió más propuestas "visualmente lindas y dinámicas". Estas tres se diseñaron **mobile first** (390 px) y también se ven bien en escritorio.

| Archivo | Idea | Cómo es dinámica |
|---|---|---|
| `propuesta4_dvdPorPantallas.html` | **DVD, una pantalla por vez**: arregla la propuesta 1 para el celular. Como en un DVD de verdad: menú principal, lista de capítulos y detalle, cada uno ocupando toda la TV | Botones grandes, transición tipo "cambio de canal", "Volver al menú", "Anterior" y "Siguiente" dentro del detalle, flechas y Esc con el teclado. En escritorio las 3 escenas se ven lado a lado y el detalle es de dos columnas |
| `propuesta5_estanteriaDvd.html` | **Estantería de cajas de DVD en 3D** (coverflow): cada hito, obra y pieza es una caja de DVD | Las cajas giran en perspectiva, se desliza con el dedo, el mouse o las flechas, tocar una caja lateral la trae al centro; la ficha del centro aparece debajo; botones para saltar de grupo |
| `propuesta6_figuritas.html` | **Mazo de figuritas coleccionables** con borde de color por grupo (celeste historia, rojo pelis y juegos, amarillo arte) | Se arrastran para pasar a la siguiente, se tocan para darlas vuelta (el dorso trae el texto y el link), brillo holográfico e inclinación que siguen al puntero, botones para saltar de grupo |

Decisiones de esta ronda:
- **Propuesta 4:** un menú de DVD de verdad muestra una pantalla por vez; eso resuelve el celular sin achicar nada. Las fotos del arte se ven grandes en el detalle y en una grilla de 2 columnas.
- **Propuesta 5:** las cajas tienen lomo negro, tira de grupo arriba y brillo de plástico; la caja del centro es la única con ficha, así el texto nunca compite con las fotos.
- **Propuesta 6:** el dorso de la figurita está `inert` hasta que se da vuelta, para que el teclado no pase por links invisibles. Con `prefers-reduced-motion` el giro es instantáneo.

## Qué comparten las 6

Todas incluyen los mismos 5 hitos, 3 obras y 8 piezas de arte (con el lugar reservado de "Mavi y la chinita", sin foto inventada), con los textos, links y alt de `src/data/`. Están en modo claro, con CSS y JavaScript vanilla integrados, y respetan `prefers-reduced-motion`.

## Cómo verlas

Abrí cualquier `.html` en el navegador (las fotos usan rutas relativas `../../../../assets/`). Si preferís verlas con un servidor local, desde la raíz del repo: `python -m http.server 8000` y abrí `http://localhost:8000/docs/designKits/propuestas/comunidad/propuesta1_menuDvd.html`. (`npm run dev` no las sirve: Astro solo publica `src/` y `public/`.)

## Decisiones de diseño

- **Menú de DVD:** el único fondo oscuro es el marco de la TV (`--gaucho-azul-omnibot` / `--gaucho-taller`), con líneas de barrido y la franja de 4 colores abajo. Es solo la *idea* de un menú de DVD (escenas, cursor resaltado, Play): no hay nada de Shrek 2 ni de DreamWorks. Se puede usar entero con el teclado (flechas y Enter).
- **Carrusel lateral:** cada grupo arranca con una tarjeta-portada azul con su número y subtítulo, así se entiende dónde empieza cada tema. Las fotos van enteras (`contain`) porque mezclan encuadres muy distintos.
- **Mesa de taller:** arrastrar es opcional; con teclado, las flechas mueven la polaroid. Un toque sin arrastre abre un visor con la foto entera. Con el dedo solo se desliza la tira y se abre el visor, para no pelear con el scroll vertical.

## Pendiente

Elegir una (o pedir ajustes o mezclar ideas). Al elegir: se migra a `src/components/Comunidad.astro` con spec y tests propios, y la elegida se copia a `docs/designKits/seleccionados/` conservando el original.

## Cómo se generaron

El contenido de las 3 páginas sale de `src/data/*.js` mediante un script de apoyo (no se versiona), para no retipear ni cambiar ningún texto. Si cambia el contenido de la web, hay que regenerar o editar a mano.
