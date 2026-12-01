# Spec: 3 propuestas de diseño con el estilo de EVASION

Fecha: 30/11/2026. Pedido de Mavi: cambiar el estilo de la web de Gaucho para que se vea **estrictamente** como https://v0-evasion-website.vercel.app/, conservando la paleta `--gaucho-*` y los textos que ya existen. Tiene que seguir notándose que es el **portfolio laboral** de Gaucho: sobre él, sus laburos, su comunidad, y al final poder **entrevistarlo y contactarlo**. Por ahora **no se usan las figuritas** (siguen en `public/figuritas/` y `src/data/figuritas.js` para usarlas después): la comunidad vuelve a mostrarse con las imágenes.

## Qué tiene EVASION (lo que se replica, medido el 01/12/2026)

Mavi pidió copiarla "tal cual", incluidas las interacciones. No es solo un estilo: casi cada sección tiene una mecánica de scroll.

1. **Hero que se expande**: escenario `sticky` de 100svh con 200svh de recorrido. La foto empieza a pantalla completa con la palabra gigante abajo; desde el 37 % hasta el 188 % de una pantalla scrolleada se achica (100 % a 41 % del ancho), se redondea (0 a 24 px) y entran 2 columnas de 2 fotos por lado (0 a 21,6 % del ancho) que se deslizan en curva y suben. La palabra gigante se va antes de que se achique.
2. **Dos tarjetas laterales**: sobre una palabra gigante de 12vw, 2 tarjetas 4/3 entran desde los costados (de -100 % y +100 % de su ancho a su lugar) mientras la sección queda fija.
3. **Features**: título centrado y grilla de 3 columnas con foto 4/3, etiqueta chiquita en mayúsculas y título en negrita.
4. **Sección oscura**: el mismo escenario que se expande, y abajo un párrafo grande que se prende palabra por palabra.
5. **Galería horizontal**: escenario sticky donde una fila de 8 imágenes (45vw x 70vh) avanza hacia el costado 1 a 1 con el scroll.
6. **Accesorios**: grilla de 3 tarjetas grises (en celu, carrusel con snap al 75vw), fila de datos, foto final que se desvanece y footer de 4 columnas.
7. **Nav en píldora**: transparente con letras claras sobre la foto del hero y blanca después. Tipografía Inter, esquinas de 16 px.

### Cómo se traduce a Gaucho

| EVASION | Gaucho |
|---|---|
| Hero con EVASION gigante | Hero con GAUCHO gigante (`inicio`) |
| Frase "Lightweight, durable..." | Quién soy (`perfil`), texto que se prende |
| Dos tarjetas Alpine y Forest | Dos tarjetas con Hackware y LABITCONF sobre la palabra "Laburos" (`cinta`) |
| 6 features | Los 4 laburos con su relato (problema, qué hice, cómo terminó) |
| Sección oscura + párrafo | Comunidad e historia (`comunidad`): escenario oscuro, párrafo, historia y pelis |
| Galería horizontal | Arte de fans y la chinita, en imágenes (sin figuritas) |
| Accesorios | Dónde me gustaría laburar (`taller`), con el número grande en lugar del precio |
| Datos y foto final | Datos de Gaucho y la entrevista con la foto desvanecida (`entrevista`) |
| Footer | Contactame (`contacto`) y footer de 4 columnas |

## Las 3 propuestas (`docs/designKits/propuestas/estiloEvasion/`)

Las 3 tienen la misma estructura y mecánicas; cambian la paleta, las fotos y cómo se ven los laburos.

| Archivo | Idea |
|---|---|
| `propuesta1_evasionCrema.html` | EVASION calcado en claro: fondo crema TOMY, secciones oscuras en negro taller, laburos en grilla de 3 columnas |
| `propuesta2_evasionAzul.html` | Secciones oscuras en azul Omnibot, nav azul después del hero y laburos en carrusel con snap en el celu |
| `propuesta3_evasionNocturno.html` | Fondo negro taller, secciones oscuras en azul y comunidad en panel crema invertido |

## Requisitos de cada propuesta

1. Mobile first: CSS base de celu y solo `@media (min-width)`. Botones y links de 44 px mínimo.
2. Paleta `--gaucho-*` en `:root`; ningún color hex fuera de `:root`; sin lima; el rojo no se usa como texto sobre crema.
3. Inter desde Google Fonts; ningún otro recurso externo.
4. Secciones con id y en este orden (el de EVASION): `perfil`, `cinta` (laburos), `comunidad`, `taller`, `entrevista`, `contacto`. Ojo: en la web actual el taller va antes que la comunidad.
5. Hero con la palabra "GAUCHO" gigante y nav en píldora con el botón "Contratame".
6. Los 4 laburos (Hackware, LABITCONF, Wallbit, La Ofi) con rol, fecha, link y el relato problema / qué hice / cómo terminó (ficción de taller sobre lo confirmado, como en `docs/designKits/propuestas/laburos/`).
7. La comunidad se muestra con **imágenes**, sin figuritas.
8. Entrevista simulada (Llamame / Ver mi CV / Cortar) y contratación que se guarda en `localStorage` (clave `gaucho-contratacion`; el guardado real irá con PostgreSQL en Neon, todavía no).
9. "Contactame" con X y LinkedIn (links reales) y footer de 4 columnas.
10. Accesible: `lang="es"`, viewport, `prefers-reduced-motion` (sin escenarios sticky ni tarjetas que viajan, la galería se scrollea a mano y el texto que se prende queda completo), alt en todas las imágenes, sin emojis.
11. Voz de Gaucho: primera persona, voseo, textos tomados de la web actual y de `docs/investigacionGaucho.md`.

## Cómo se generan

`node docs/designKits/propuestas/estiloEvasion/tools/generarPropuestasEvasion.mjs` (lee los datos de `src/data/` y de `docs/designKits/propuestas/laburos/tools/datosLaburos.mjs`). Tests: `node --test tests/estiloEvasionPropuestas.test.mjs`.

## Resultado

Mavi eligió la **propuesta 1, "Evasión crema"** (01/12/2026) y pidió construirla en la web real. Se implementó en `src/` con la lógica exacta del template de EVASION (zip `evasion-e-commerce-template`, analizado el 01/12/2026), que reemplaza la aproximación de las propuestas HTML. La spec vigente de la web es [`specs/webGaucho.md`](webGaucho.md). Las propuestas 2 y 3 y los HTML quedan como referencia en `docs/designKits/propuestas/estiloEvasion/`.
