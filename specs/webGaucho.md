# Spec: web de Gaucho (proyecto Astro en la raíz del repo)

Historia del diseño: nació como réplica del estilo de 108 Supply (26/11/2026, vivió en `webGaucho/index.html`), pasó a Astro en la raíz del repo el 28/11/2026 (`specs/migracionAstro.md`) y **desde el 01/12/2026 copia el template de EVASION** (https://v0-evasion-website.vercel.app/): su estructura, su tipografía y sus mecánicas de scroll, con la paleta, los textos y las fotos de Gaucho. Mavi eligió la propuesta 1, "Evasión crema" (`specs/estiloEvasionPropuestas.md`).

**El diseño de 108 Supply quedó archivado** en `docs/designKits/archivo/web108Supply/` (componentes, scripts, CSS, `index.astro` y `Layout.astro`). **Las figuritas están pausadas desde el 01/12/2026** (pedido de Mavi): la comunidad vuelve a mostrarse con imágenes. No se borró nada para usarlas después: siguen `src/data/figuritas.js`, `src/scripts/figuritas.js`, `public/figuritas/` y el componente y el CSS del mazo (archivados en `docs/designKits/archivo/web108Supply/`). Ver `specs/figuritasComunidad.md`.

Es el **portfolio laboral de Gaucho** (Omnibot 5402, DevRel en Paisanos): se nota quién es, qué laburos hizo, su comunidad y, al final, se lo puede entrevistar y contactar.

## Estructura de la página (la de EVASION)

Secciones, en orden, con su id y su entrada en la nav. Debajo de cada una, la sección de EVASION que copia:

| Sección | Id | Nav | Contenido | Sección de EVASION |
|---|---|---|---|---|
| Hero | `inicio` | logo "GAUCHO" | Escenario que se expande: retrato nítido de Gaucho con los ojos encendidos en el centro (desde 10/12/2026, encuadre `54% 35%`; ver `specs/recortesDeAssets.md`), GAUCHO gigante (22vw) que sube letra por letra y 2 columnas de 2 fotos por lado. La foto central se pide con `fetchpriority="high"`; mientras carga o si falla, queda fondo oscuro (`--gaucho-taller`) para que se lean la nav y el título, y el texto alternativo no se dibuja (el `alt` se mantiene) | `HeroSection` |
| Chusmeate quién soy | `chusmeate` | (no está en la nav) | Galería horizontal con fotos y videos de la historia de Gaucho (`src/data/historiaDeGaucho.js`). Los videos se reproducen al tocarlos, se pausan al salir de la vista y suena uno solo a la vez en la página (`specs/chusmeaQuienSoy.md`) | `GallerySection` |
| Perfil | `perfil` | Quién soy | Frase muted y centrada: Omnibot del 84, DevRel y contenido en Paisanos, "negocio cerrado" | tagline del hero |
| Mis laburos | `cinta` | Mis laburos | Dos tarjetas (Hackware y LABITCONF) que entran desde los costados sobre la palabra gigante "Mis laburos.", una línea de presentación y una grilla con los 4 laburos (Hackware 05/09/2026, React BA ~16/09/2026, LABITCONF 31/10/2026, Wallbit 19/11/2026; La Ofi es cultura, no laburo: `specs/cuatroLaburosDeGaucho.md`) con su relato desplegable: **problema, qué hice y cómo terminó**. **Gaucho Adventures no está acá**: es un juego, va en `#comunidad` | `PhilosophySection` y `FeaturedProductsSection` |
| Comunidad e historia | `comunidad` | Mi gente | Escenario oscuro que se expande (el título "Comunidad e historia." se desvanece palabra por palabra), párrafo que se prende, ("Mi historia, versión corta" se sacó el 10/12/2026; "Mis pelis y mis juegos" quedó guardada en `PelisYJuegos.astro` desde el 10/12/2026) y una galería horizontal con el arte de fans y Gaucho y la chinita, **en imágenes** | `TechnologySection` y `GallerySection` |
| Mi taller | `taller` | Mi taller | "Dónde me gustaría laburar": el tweet de Gaucho (@gauchopaisano, 22/11/2026) respondiendo la pregunta de @mavifloraa, con ambos textos exactos (sin corregir), avatar local, fecha y link al hilo original. HTML propio y estático: sin scripts, iframes ni recursos de X. Los datos viven en `src/data/taller.js`. Reemplazó las tres empresas inventadas (pedido de Mavi, 10/12/2026) | `CollectionSection` (accesorios) |
| Datos y Charlemos | `entrevista` | Charlemos y CTA "Contratame" | Fila de 4 datos (modelo 5402, año 1984, 4 laburos, despierto desde ago 2026), llamada simulada local ("Contratame para esto" ahora aparece al terminar la videollamada, ver abajo) | `EditorialSection` (specs y video ancho) |
| Contactame | `contacto` | (no está en la nav; sí en el footer) | Frase grande con X, LinkedIn y el mail `gaucho@paisanos.io` (enlace `mailto:` con etiqueta "Mail"; solo en esta sección, no en el footer) (`src/data/contacto.js`, test `tests/mailDeContacto.test.mjs`) y una foto que se desvanece contra el fondo | `TestimonialsSection` |
| Footer | (sin id) | — | 4 columnas (`.columna-pie`): la marca, Explorar, Dónde encontrarme (X, LinkedIn, Paisanos, La Ofi, LABITCONF, Gauchomentary, GauchoStudio) y Contacto; barra inferior con la firma y las redes | `FooterSection` |

- El orden es el de EVASION: **Comunidad va antes que Taller** (antes, por pedido de Mavi del 28/11/2026, era cinta, taller, comunidad, entrevista).
- Los laburos (`#cinta`) y la comunidad (`#comunidad`) están separados.
- Los textos del relato de cada laburo (problema, qué hice, cómo terminó) son **ficción de taller** construida sobre lo confirmado (el brief permite inventar proyectos); cada tarjeta trae la línea "Confirmado:" que separa lo real de lo inventado. Los datos viven en `src/data/laburos.js`.
- Entrevista (desde el 10/12/2026, [`agendaDeGaucho.md`](agendaDeGaucho.md)): a Gaucho lo entrevistan. Botones **Llamar ahora** (link a `/videollamada/`, deshabilitado si está en reunión), **Programar reunión** y **Contratar** (diálogos con su agenda).
- Contratar: el diálogo de la portada y el formulario "Contratame para esto" (en `/videollamada/`, pantalla de fin de llamada) reservan el día en la agenda (Postgres). Lo confirmado se recuerda en `localStorage` (clave `gaucho-contratacion`) y al volver se ve empresa, rol y día.
- No se inventan datos: lo no confirmado se rotula como tal en la página.

## Mecánicas de scroll (copiadas del template de EVASION)

Medidas sacadas del código del template (zip `evasion-e-commerce-template`, analizado el 01/12/2026) y verificadas contra la página original en escritorio y en celu. La lógica vive en `src/scripts/` y actualiza directo en el evento de scroll (pasivo). Los tests de `tests/webGaucho.test.mjs` verifican las constantes.

1. **Escenarios que se expanden** (hero y sección oscura de la comunidad, `src/scripts/escenarios.js`). Cada uno es un `<section class="expande">` con un escenario `position: sticky` de 100svh y un espaciador de 200svh. Recorrido: 2 pantallas, o sea `progreso = scrolleado / (alto de pantalla × 2)`.
   - El texto se va primero (progreso de 0 a 0.2: `opacidad = 1 − progreso / 0.2`); la imagen se transforma después (`progresoDeLaImagen = (progreso − 0.2) / 0.8`).
   - Foto central: ancho de 100 % a 42 % (`× 58`); en el **hero** también alto de 100 % a 70 % (`× 30`); en la sección oscura el alto queda en 100 %.
   - Dos columnas de 2 fotos por lado: ancho de 0 % a 22 %, opacidad igual al progreso, entran desde −100 % (izquierda) y +100 % (derecha) hasta 0 %; en el hero **suben 15 %** (`translateY(−progreso × 15 %)`).
   - Esquinas de 0 a 24 px; separación (`gap`) y relleno de 0 a 16 px; en el hero el relleno de abajo va de 60 a 100 px.
   - **Margen superior del hero** (propio de Gaucho, no es de EVASION): el relleno de arriba va de 0 a **96 px** (nav de 16 + 60 px más 20 px de aire). Como la subida del 15 % se mide sobre el alto de cada columna, la columna se apoya abajo (`align-self: flex-end`) y su alto es `100 % / 1,15` al final: así las fotos de arriba y la foto central quedan enteras debajo de la nav. Test: `tests/margenSuperiorDelCollage.test.mjs`.
   - El hero desvanece la palabra GAUCHO entera; la sección oscura desvanece las palabras de su título de a una (cada una empieza 0.07 después de la anterior) con desenfoque de 0 a 10 px.
2. **Tarjetas laterales** (`src/scripts/tarjetasLaterales.js`): la pista `.cartas-pista` mide 200svh y el escenario es sticky. `progreso = scrolleado / (alto de la pista − alto de pantalla)`. La tarjeta de la izquierda viene de −100 % y la de la derecha de +100 % (`translate3d`) hasta quedar en su lugar; la palabra gigante de fondo (12vw, 10vw desde 760 px, 8vw desde 1024 px) se desvanece (`1 − progreso`).
3. **Texto que se prende** (`src/scripts/textoQuePrende.js`): cada palabra es un `<span>`; `progreso` va de 0 a 1 mientras el párrafo sube del **90 % al 10 %** del alto de la pantalla, y una palabra se prende cuando `progreso > posición / cantidad de palabras`. Sin prender, el color es un gris claro derivado de la paleta (`--texto-apagado`). El `aria-label` del párrafo trae la frase entera.
4. **Galería horizontal** (`src/scripts/galeriaHorizontal.js`): la sección mide `alto de pantalla + (scrollWidth de la fila − ancho de pantalla)` (se recalcula al cambiar el tamaño y al cargar las fotos) y la fila se traslada **1 px por cada px de scroll**, hasta mostrar la última imagen (11 imágenes, ver «Fotos de la comunidad en la galería»).
5. **Nav** (`src/scripts/navegacion.js`): píldora flotante (90 % de ancho, máximo 768 px), **transparente con letras claras mientras `scrollY ≤ 50`** y sólida (fondo crema con desenfoque y sombra) después.
6. **Letras del hero**: GAUCHO son 6 `<span class="letra">` que suben una por una (`@keyframes slideUp`, 0.8 s, 0.08 s de retardo por letra).

### En celu (mobile first: solo `@media (min-width)`; cortes en 760 px y 1024 px, como `md` y `lg` de EVASION)

- Hero: las mismas fórmulas; en el celu la foto central queda en ~38 % del ancho y las columnas en ~20 % cada una (medido: lados de 74 px y centro de 141×407 contra 75 px y 143×407 de EVASION en un celu de 390 px).
- Las dos tarjetas laterales van **en 1 columna** (una abajo de la otra, cada una 4/3); desde 760 px, lado a lado.
- Galería: cada imagen mide **85vw** (60vw desde 760 px, 45vw desde 1024 px) y 70svh de alto.
- Taller: **una sola tarjeta** (el tweet), centrada, con ancho máximo de 640 px; desde 760 px agranda la letra de la respuesta. La pregunta citada es el único texto de la página que lleva emojis, porque va textual.
- Laburos: grilla de 1 columna (2 desde 760 px).
- Nav: en celu se ve el logo y un botón de **menú hamburguesa** (`aria-expanded`, `aria-controls="nav-menu"`) que abre un desplegable con los links y "Contratame"; los links de escritorio y el botón "Contratame" de la píldora aparecen desde 760 px.
- Footer: 2 columnas (la marca ocupa las 2); 4 desde 760 px y 5 desde 1024 px.
- Sin scroll horizontal en la página.

## Reglas técnicas (verificables)

- Proyecto Astro en la raíz (`src/pages/index.astro` + un componente por sección en `src/components/` + datos en `src/data/` + CSS en `src/styles/global.css` + JS del navegador en `src/scripts/`), mobile first. Lista de componentes y scripts en `specs/migracionAstro.md`.
- Ids de sección y orden: `inicio`, `perfil`, `cinta`, `comunidad`, `taller`, `entrevista`, `contacto`, y el footer al final.
- Tipografía: **Inter** desde Google Fonts (la de EVASION). Etiquetas en mayúsculas con tracking, títulos medium con tracking apretado, esquinas de 16 px en tarjetas.
- Paleta y modo: la página es **clara** (`color-scheme: light`): fondo crema TOMY (`--fondo`), texto negro taller (`--texto`), texto tenue marrón sombrero, superficies crema plástico, secciones oscuras en negro taller con texto crema. Todos los colores salen de `docs/designKits/paletas.md`: sin hex ni `rgb()` fuera de `:root`, sin lima y sin rojo como texto sobre crema (el rojo ojos solo subraya los links). Los neutros y las transparencias se derivan con `color-mix()`.
- **Fondo texturado de la home (10/12/2026, pedido de Mavi):** en lugar del crema liso, la home es tostada (`--gaucho-crema-sucio`) con una grilla de puntitos cada 24 px (marrón sombrero al 14 % con `color-mix()`), en CSS puro (`radial-gradient` repetido, sin imágenes). La pide `Layout.astro` con la prop `fondoTexturado`, que pone la clase `fondo-texturado` en el body; `/videollamada/` no la usa y el modo Omnibot sigue oscuro y liso. Las secciones claras (`.expande`, `.texto-prende`, `.galeria`) no pintan fondo propio y la foto de contacto se desvanece con `mask-image`, para que no haya costuras. Secciones oscuras, tarjetas y nav no cambian (siguen usando `--fondo`, crema TOMY). Texto tenue sobre el fondo: 6,6:1 (AA). Test: `tests/fondoTexturado.test.mjs`.
- **Guarda pampa como separador (10/12/2026, pedido de Mavi, estilo 2 de la maqueta "Puntos + guarda pampa"):** franja de 39 px con líneas de 1 px (`--borde`, marrón al 30 %) y rombos escalonados en SVG (módulo 3 px, repetición 51x27 px, marrón sombrero al 34 %). El SVG va como `mask` en un pseudo-elemento para que el color salga de la variable. Es un `<div class="guarda-pampa" aria-hidden="true">` en 4 lugares: Perfil / Mis laburos, video del CV / "Cuatro laburos", El taller / datos (ahí reemplaza la línea superior de los datos) y Entrevista / Contacto. No va pegada a secciones oscuras ni a fotos a sangre, ni en el pie, `/videollamada/` o el modo Omnibot.
- **Voz (26/11/2026, pedido de Mavi):** la página entera suena a Gaucho hablando, según `docs/investigacionGaucho.md` sección 3.5. Primera persona, voseo, vocabulario de taller (fierros, Raspberry, soldadura, protección térmica), chiste en la última cláusula, cargadas con cariño, sin emojis. Todo el microcopy va en su voz (nav: Quién soy / Mis laburos / Mi gente / Mi taller / Charlemos; botones: Contratame, Llamame, Ver mi CV, Cortar). Frases reales suyas: "con menos dramatismo y más soldadura", "negocio cerrado", "ruedas y opiniones". Solo el `<title>` y la meta description quedan en tercera persona, por SEO (sección 18). No se copian textos, marca ni imágenes de EVASION (ni de 108 Supply).
- **Links:** solo con URLs de la investigación (nada inventado): X y LinkedIn de Gaucho, Paisanos, La Ofi, LABITCONF, post de Wallbit, reel de Instagram de Hackware, El Origen, Gauchomentary, GauchoStudio. SLA Live, Gaucho Adventures y Misión Despertar enlazan a búsquedas en X que la investigación cita como fuente (no hay link directo). Todos abren en pestaña nueva con `rel="noopener noreferrer"`. Siguen prohibidos los recursos externos (scripts, estilos, imágenes) salvo Google Fonts.
- **Favicon (26/11/2026):** logo elegido por Mavi, opción 1 "Frente" (`docs/logo/guiaDelLogo.md`). Archivos en `public/`: `favicon-16.png` (16x16), `favicon-32.png` (32x32), `favicon.ico` (los dos PNG incrustados tal cual) y `apple-touch-icon.png` (180x180, sprite ampliado 5x sobre crema TOMY). Declarados en el `<head>` (`src/layouts/Layout.astro`) con rutas absolutas desde la raíz (`/favicon-32.png`). Es pixel art: **nunca se reescala con suavizado**, solo por vecino más cercano y en escala entera. Se regeneran con `python tools/generarFaviconGaucho.py`.
- **Comunidad sin figuritas (01/12/2026):** `#comunidad` no tiene `.mazo` ni `.figurita` ni CSS del mazo; muestra imágenes. La foto de la chinita se llama siempre **"Gaucho y la chinita"** (la chinita es el Omnibot 2000 que está al lado de Gaucho; nunca "Mavi y la chinita") y usa la foto real. Un test verifica que la página no use las figuritas y que sus archivos no se hayan borrado.
- **Accesibilidad:** `lang="es"`, targets de 44 px, texto alternativo en todas las imágenes, botones con nombre, menú con `aria-expanded`. Con `prefers-reduced-motion: reduce` no hay escenarios sticky (todo se apila), las letras no suben, la galería se scrollea a mano con snap y el texto queda prendido.
- Sin recursos externos salvo Google Fonts. Fotos por rutas absolutas `/assets/Gaucho/...` (los originales viven en `assets/Gaucho/...` y `scripts/sincronizarAssets.mjs` los copia a `public/assets/` antes de `dev` y `build`) que existan.

## Fotos de la comunidad en la galería (10/12/2026, pedido de Mavi)

La galería de `#comunidad` suma tres fotos al final (11 imágenes en total; se quitó el tope de 8). Datos en `src/data/fotosDeComunidad.js` (aparte de `piezasDeArte.js` para que no entren al mazo de figuritas ni a las propuestas de diseño), con el mismo formato y `url` opcional. Copias WebP (lado largo hasta 1600 px, menos de 300 KB) en `assets/Gaucho/fotitos/comunidad/`; los originales están en `assets/Gaucho/archivoDeEventos/`. Para no cortar caras ni a Gaucho, las verticales llevan `encuadre` (`object-position`) y la apaisada del fogón va `entera` (`object-fit: contain` sobre bandas oscuras). Los pies están pendientes de aprobación de Mavi. Test: `tests/fotosDeComunidad.test.mjs`.

## Pendientes conocidos

- Las fotos originales pesan unos 17 MB en total (la del neón, 3,1 MB): conviene optimizarlas a WebP como se hizo con las figuritas.
- Verificar la página publicada en Vercel.
- Ver el resto de la lista de `docs/notasDeMavi.md` (el guardado real de la contratación ya está: [`agendaDeGaucho.md`](agendaDeGaucho.md)).

## Verificación

- Todo: `npm test` (construye la web y corre los tests)
- Web: `node --test tests/webGaucho.test.mjs` (necesita `dist/`, o sea `npm run build` antes)
- Despliegue en Vercel: `node --test tests/despliegueVercel.test.mjs` (ver `specs/despliegueVercel.md`)

## Videollamada con Gaucho: interfaz (01/12/2026)

La sección `#entrevista` ahora es una sala de videollamada propia (sin marcas de terceros): lobby con formulario y aviso de que se guarda la transcripción, "Gaucho se está uniendo…", tile con la foto de la campera de cuero a pantalla completa, anillo que pulsa al hablar, barra inferior (reloj | `omnibot-5402`, micrófono, cámara, CC, Ver mi CV, Cortar, info, personas, chat) y panel "Mensajes en la llamada" que sirve de chat y de transcripción en vivo. Tope de 5 minutos con aviso a los 30 s, modo respaldo y pantalla de cierre. Vive en la misma página (no hay ruta aparte). Lógica pura en `src/scripts/estadoLlamada.js`, backend en `gauchoBrain.js`, voz en `voz.js`, orquestación en `entrevista.js` y estilos en `src/styles/videollamada.css`. Los tests de la web siguen pasando: "Llamame", "Ver mi CV" y "Cortar" se mantienen. Detalle, estados y decisiones: [`specs/videollamadaGaucho.md`](videollamadaGaucho.md) (tests: `tests/entrevistaVideollamada.test.mjs`).
