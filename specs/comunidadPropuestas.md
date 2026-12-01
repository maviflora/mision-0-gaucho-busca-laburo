# Spec: propuestas de diseño para "Comunidad e historia" (6 en total, en 2 rondas)

Fecha: 28/11/2026. Un amigo de Mavi vio la web y sugirió pasar la sección "Comunidad e historia" (`#comunidad`, "Mi gente") de tarjetas estáticas a algo más dinámico. Sus ideas: **un menú de selección de escenas de DVD de los 2000 (onda Shrek 2)** o **un carrusel lateral**. Mavi pidió 3 propuestas de diseño para elegir.

Según `CLAUDE.md`, los diseños creativos los hace **Codex orquestado desde Orca**; Claude escribe esta spec y el test, y revisa el resultado.

## Alcance

- **Solo propuestas**: archivos HTML sueltos en `docs/designKits/propuestas/comunidad/`, para abrir en el navegador. **No se toca `src/`** (la web real) hasta que Mavi elija una; después se migra a un componente de Astro con su propia spec.
- Cada propuesta rediseña **solo la sección "Comunidad e historia"** (con el encabezado de panel y el título de la web actual) sobre el mismo fondo, tipografías y paleta de la web, para poder compararla en contexto.

## Contenido (no se inventa ni se reescribe nada)

El contenido sale de `src/data/lineaDeTiempo.js`, `src/data/pelisYJuegos.js` y `src/data/piezasDeArte.js` y de `src/components/Comunidad.astro`. Textos, links, fechas y alt, **tal cual**. Las tres propuestas muestran los mismos tres grupos:

| Grupo | Subtítulo | Piezas |
|---|---|---|
| Línea de tiempo | Mi historia, versión corta | 5 hitos (SLA Live, El Origen, Gaucho Adventures, Misión Despertar, Gauchomentary) |
| Pelis y juegos | Mis pelis y mis juegos | 3 obras (Gaucho: El Origen, Gauchomentary, Gaucho Adventures) |
| Arte de fans | Lo que me dibujaron, renderizaron y estamparon | 8 piezas con foto + el **lugar reservado** de "Mavi y la chinita" (sin foto inventada) |

## Las 3 propuestas

| Archivo | Idea | Cómo es dinámica |
|---|---|---|
| `propuesta1_menuDvd.html` | **Menú de DVD de los 2000** (idea del amigo): pantalla tipo TV con selección de escenas como en Shrek 2 | Los grupos son las "escenas"; se navega con flechas del teclado/clic/toque, el elemento enfocado se resalta como en un menú de DVD, un panel muestra el detalle de lo seleccionado y hay un botón "Play". |
| `propuesta2_carruselLateral.html` | **Carrusel lateral** (idea del amigo) | Una sola pista horizontal con `scroll-snap`, deslizable con el dedo o el mouse, flechas, indicador de avance y filtros por grupo (Historia / Pelis y juegos / Arte). |
| `propuesta3_mesaDeTaller.html` | **Mesa de taller** (idea de Claude): polaroids y estampitas desparramadas sobre la mesa | Las piezas de arte se pueden arrastrar y se agrandan al tocarlas; la línea de tiempo es una tira de película que se recorre; las pelis y juegos son cajas sobre la mesa. |

## Segunda ronda (28/11/2026)

A Mavi le gustó la onda del menú de DVD (propuesta 1) pero **se ve mal en el celular**, y pidió más propuestas "visualmente lindas y dinámicas". Esta ronda se diseña **mobile first** (390 px) y también se ve bien en escritorio. Las hizo Claude directamente (los diseños los hace Claude; Codex solo genera imágenes).

| Archivo | Idea | Cómo es dinámica |
|---|---|---|
| `propuesta4_dvdPorPantallas.html` | **DVD, una pantalla por vez**: arregla la propuesta 1 para el celular. Como en un DVD de verdad: menú principal, lista de capítulos y detalle, cada uno a pantalla completa de la TV | Botones grandes, transición tipo "cambio de canal" entre pantallas, botones "Volver", "Anterior" y "Siguiente" dentro del detalle, flechas y Esc con el teclado |
| `propuesta5_estanteriaDvd.html` | **Estantería de cajas de DVD en 3D** (coverflow): cada hito, obra y pieza es una caja de DVD | Las cajas giran en perspectiva 3D, se desliza con el dedo, el mouse, las flechas o tocando una caja lateral; la del centro muestra su ficha debajo; filtros por grupo |
| `propuesta6_figuritas.html` | **Mazo de figuritas coleccionables**: cada pieza es una figurita con brillo holográfico | Se arrastran para pasar a la siguiente, se tocan para darlas vuelta (el dorso trae el texto y el link), brillan siguiendo el puntero, filtros por grupo |

Valen las mismas reglas técnicas de abajo para las 6. En el celular, ninguna puede tener scroll horizontal de la página ni dejar el contenido importante fuera de la pantalla sin forma de llegar.

## Reglas técnicas (verificables)

1. Los 6 `.html` existen en `docs/designKits/propuestas/comunidad/`, más una `guiaDeComunidad.md` que los describe.
2. Cada archivo es **autocontenido**: CSS y JavaScript vanilla integrados, mobile first, sin librerías ni recursos externos salvo Google Fonts (Anton, Geist, Geist Mono).
3. `lang="es"`, `viewport`, `prefers-reduced-motion` respetado (sin animaciones cuando el usuario las desactiva) y todo lo interactivo **usable con teclado** y con nombre accesible.
4. Todas las imágenes con `alt` (el de `src/data/piezasDeArte.js`) y rutas relativas `../../../../assets/Gaucho/...` que existan. Las 8 fotos de arte aparecen.
5. Los links externos conservan `target="_blank"` y `rel="noopener noreferrer"` y las URLs de `src/data/`.
6. El lugar reservado "Mavi y la chinita" aparece **como lugar reservado**, no como imagen.
7. **Paleta**: solo colores de `docs/designKits/paletas.md` (sin lima ni hex sueltos). La web es clara; un "marco de TV" oscuro con `--gaucho-taller` o `--gaucho-azul-omnibot` es válido dentro de la propuesta del DVD.
8. **Voz**: no se agrega texto nuevo salvo microcopy de interfaz mínimo (botones, etiquetas), que tiene que sonar a Gaucho en primera persona y voseo (guía 3.5 de `docs/investigacionGaucho.md`), sin emojis.
9. **No se copia** logo, textos ni imágenes de Shrek 2 ni de DreamWorks: es solo la idea de un menú de DVD (botones, resaltado de selección, escenas), con la estética de Gaucho.

## Verificación

`node --test tests/comunidadPropuestas.test.mjs`

## Después

Mavi elige una (o pide ajustes o mezclar ideas). Al elegir: se migra a `src/components/Comunidad.astro` con spec y tests propios, y la propuesta elegida se copia a `docs/designKits/seleccionados/` conservando el original (como se hizo con las otras propuestas).
