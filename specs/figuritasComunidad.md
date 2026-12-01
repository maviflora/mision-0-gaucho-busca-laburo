# Spec: "Comunidad e historia" como mazo de figuritas (web real)

> **PAUSADO el 01/12/2026 (pedido de Mavi).** Al pasar la web al estilo de EVASION (`specs/webGaucho.md`), la comunidad vuelve a mostrarse con **imágenes** y por ahora no usa el mazo. No se borró nada para usarlo después: siguen `src/data/figuritas.js`, `src/scripts/figuritas.js`, `public/figuritas/` (las 11 imágenes WebP) y las herramientas de `tools/`; el componente (`Comunidad.astro` con el mazo) y su CSS están archivados en `docs/designKits/archivo/web108Supply/` (`componentes/Comunidad.astro` y `global108Supply.css`).
>
> **Tests:** `tests/figuritasComunidad.test.mjs` está en `skip` (constante `MOTIVO_DE_LA_PAUSA`). `tests/webGaucho.test.mjs` verifica que la página no use las figuritas y que sus archivos sigan en el repo.
>
> **Cómo reponerlo:** 1) copiar el componente y el CSS del mazo desde el archivo a `src/components/Comunidad.astro` y `src/styles/global.css` (ajustando los imports relativos y pasando los colores a los tokens `--fondo`, `--texto`, etc.); 2) sumar el `<script>` de `src/scripts/figuritas.js`; 3) sacar el `skip` de `tests/figuritasComunidad.test.mjs` y reemplazar en `tests/webGaucho.test.mjs` el test "por ahora la web no usa las figuritas"; 4) actualizar `specs/webGaucho.md`.

Lo que sigue es la spec original del 30/11/2026, que describe el mazo.

Fecha: 30/11/2026. Mavi eligió la propuesta 6 (mazo de figuritas, `docs/designKits/propuestas/comunidad/propuesta6_figuritas.html`) y pidió implementarla en la página. Las figuritas son imágenes de edición limitada hechas con Codex (`docs/designKits/propuestas/comunidad/figuritas/coleccionLimitada/`, 11 piezas, cada una con su propio acabado).

## Alcance

- Reemplaza el contenido de `src/components/Comunidad.astro` (línea de tiempo, tarjetas de pelis y juegos y grilla de arte) por **un mazo de 11 figuritas**. La sección conserva su `id="comunidad"`, el encabezado de panel, el título "Comunidad e historia." y su lugar en la página (después de "Mi taller" y antes de "Charlemos").
- No cambia el resto de la web. La imagen de cada figurita se optimiza para web (WebP) y vive en `public/figuritas/`.

## Contenido

El mazo sale de `src/data/figuritas.js`, que **reutiliza** `lineaDeTiempo.js`, `pelisYJuegos.js` y `piezasDeArte.js` (no se retipea ningún texto) y suma dos figuritas. El 30/11/2026 Mavi sacó 6 que "no sumaban": quedan **11**, numeradas 01 a 11 ("NN/11" dibujado en cada imagen). El mismo día se sumó la baja de Misión Despertar.

| Nº | Grupo | Figurita |
|---|---|---|
| 01 | Historia (celeste) | SLA Live, Ep. 10. |
| 02 | Historia | Gauchomentary, Ep. 1. |
| 03 | Pelis y juegos (rojo) | Gaucho: El Origen (peli) |
| 04 | Pelis y juegos | Gaucho Adventures (juego) |
| 05 a 09 | Arte de fans (amarillo) | San Gaucho, La creación del Gaucho, GauchoStudio, Merch oficial, Pixel art |
| 10 | Arte de fans | **Gaucho y la chinita**: la foto real de Gaucho con la chinita (el Omnibot 2000), línea "Omnibot 2000" |
| 11 | Historia | **Wallbit**: 24/11/2026, "Delivery de alto voltaje"; el link es el tweet de Wallbit |

**Fuera del mazo** (decisión de Mavi): Misión Despertar, el hito de El Origen, el hito de Gaucho Adventures, Gauchomentary como doc, la portada de Gaucho Adventures, Press start y Do it for him. "Do it for him" además se sacó de `piezasDeArte.js` (la foto no se va a usar en general; el archivo sigue en `assets/`).

- **Frente**: la imagen de la figurita (ya trae título, número "NN/11" y sello de rareza dibujados).
- **Dorso**: grupo, línea de datos, título, texto y link ("Play") con los textos de `src/data/`. En el dorso de la 11 (Wallbit) va la respuesta de Gaucho al tweet de Wallbit: "El cariño es mutuo. La tarjeta quedó en buenas manos y yo, como siempre, haciendo delivery de alto voltaje."

## Comportamiento

- Se ve **una figurita arriba** y dos asomando atrás. Se **arrastra** (mouse o dedo) para pasar a la siguiente; si no se la suelta lejos, vuelve.
- **Un toque la da vuelta** (frente y dorso). El dorso está `inert` hasta que se da vuelta, así el teclado no pasa por links invisibles.
- Botones Anterior y Siguiente, contador "N / 11" y botones **Historia, Pelis y juegos, Arte** que saltan a la primera figurita del grupo.
- Teclado: Enter o espacio da vuelta, flechas izquierda y derecha pasan. Con el mouse, brillo holográfico e inclinación que siguen al puntero.
- `prefers-reduced-motion` respetado (sin transiciones).

## Reglas técnicas (verificables)

1. `dist/index.html` tiene `id="comunidad"` con **11 figuritas** y sus 11 imágenes `.webp` existen en `public/figuritas/`.
2. Todas las imágenes tienen `alt` descriptivo, `width` y `height` (sin saltos de layout) y `loading="lazy"`, y pesan **menos de 300 KB** cada una.
3. Todos los links externos tienen `target="_blank"` y `rel="noopener noreferrer"` y conservan las URLs de `src/data/` y el tweet de Wallbit.
4. La figurita de la chinita se llama **"Gaucho y la chinita"** (nunca "Mavi y la chinita": la chinita es el Omnibot 2000 que está al lado de Gaucho) y usa la foto real `assets/Gaucho/fotitos/fotos/gaucho_y_la_chinita_omnibot_2000.png`; ya no hay lugar reservado.
5. Siguen existiendo "Gaucho: El Origen", "Gauchomentary", "Gaucho Adventures", "San Gaucho", "Facundo Burgos" y "GauchoStudio" en la sección.
6. El mazo tiene un nombre accesible, `inert` en cada dorso, botones con `aria-label` y el contador es `role="status"`.
7. El CSS respeta `prefers-reduced-motion` y no agrega colores fuera de la paleta de `docs/designKits/paletas.md`.
8. Voz de Gaucho: primera persona, sin emojis.
9. El CSS viejo de la comunidad (línea de tiempo, grilla de arte, `.pieza`) se elimina; los laburos y "Mi taller" no cambian.

## Cómo se generan las imágenes

`python tools/optimizarFiguritas.py` convierte las 11 PNG de `coleccionLimitada/` (1000 × 1400) a WebP de 700 × 980 en `public/figuritas/` (borra antes las de una colección anterior). Hay que volver a correrlo si cambia una figurita.

## Verificación

`npm test` (compila la web y corre `tests/figuritasComunidad.test.mjs` y `tests/webGaucho.test.mjs`).
