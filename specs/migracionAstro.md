# Spec: migración de la web de Gaucho a Astro

Fecha: 28/11/2026. Pedido de Mavi: dejar de usar HTML, CSS y JS pelados y pasar a un framework; la web deja de vivir en `webGaucho/` y pasa a la raíz del repo; todo en una rama aparte (`migracion-astro`).

## Por qué Astro

La web es contenido y presentación (hero, tarjetas, cinta, fichas). Astro permite partirla en componentes reutilizables sin mandar JavaScript de más al navegador, deploya en Vercel sin configuración y, más adelante, tiene rutas de API para hablar con una base de datos relacional (Postgres). Si hace falta algo interactivo, se pueden sumar islas de React.

## Qué cambia y qué NO cambia

- **No cambió con la migración (28/11/2026)**: el contenido, los textos, la voz de Gaucho, los links, el diseño ni el comportamiento. `specs/webGaucho.md` sigue siendo la fuente de verdad del diseño y el contenido.
- **Cambia**: dónde vive el código y cómo se arma.
- **Actualización del 01/12/2026**: el diseño pasó al estilo de EVASION (ver `specs/webGaucho.md`). La estructura de Astro (carpetas, datos, build, despliegue) no cambió; cambiaron los componentes, los scripts y el CSS que se listan abajo. El diseño anterior (108 Supply) quedó archivado en `docs/designKits/archivo/web108Supply/`.

## Estructura nueva (raíz del repo)

```
package.json              scripts: dev, build, preview, test
astro.config.mjs          sitio estático, CSS sin minificar (para que los tests lo lean)
src/
  pages/index.astro       arma la página con los componentes
  layouts/Layout.astro    <html>, <head> (title, fuentes, favicon) y <body>
  components/             un componente por sección (ver la lista de abajo)
  data/                   los datos de las tarjetas (laburos, comunidad, taller, links, fotos de los escenarios)
  scripts/                JS del navegador (mecánicas de scroll, entrevista, contratación; ver abajo)
  styles/global.css       el CSS de la página
public/                   favicons (favicon-16/32.png, favicon.ico, apple-touch-icon.png)
scripts/sincronizarAssets.mjs   copia a public/assets lo que usa la web
assets/                   las fotos originales (NO se mueven: las usan docs y tools)
```

- `webGaucho/` **desaparece** (su `README.md` pasa al `README.md` de la raíz).
- Las fotos se siguen guardando en `assets/Gaucho/` (los docs, specs y `tools/*.py` las referencian ahí). Antes de `dev` y de `build`, `scripts/sincronizarAssets.mjs` copia a `public/assets/` **solo** `assets/Gaucho/fotitos/` y `assets/Gaucho/cvFalso/gaucho_bikini_cv_falso.png`. Los videos (97 MB) nunca se copian. `public/assets/` está en `.gitignore`: es un derivado.
- Las rutas de las fotos en la página pasan de `../assets/...` a `/assets/...`; las de los favicon, de `favicon-32.png` a `/favicon-32.png`.

## Componentes y scripts vigentes (desde el 01/12/2026)

Un componente por sección en `src/components/`, armados en este orden por `src/pages/index.astro`:

| Componente | Qué es |
|---|---|
| `BarraDeNavegacion` | Nav en píldora flotante con menú hamburguesa en celu (carga `navegacion.js`) |
| `Hero` | Escenario que se expande con GAUCHO gigante (carga `escenarios.js`) |
| `Perfil` | Frase de presentación debajo del hero |
| `MisLaburos` | Dos tarjetas laterales sobre la palabra gigante y la grilla de los 4 laburos con su relato (carga `tarjetasLaterales.js`) |
| `Comunidad` | Escenario oscuro, texto que se prende, historia, pelis y juegos, y galería horizontal; sin figuritas (carga `textoQuePrende.js` y `galeriaHorizontal.js`) |
| `Taller` | Las 3 empresas como carrusel con snap en celu y grilla de 3 columnas |
| `Entrevista` | Fila de datos e invitación a la videollamada. "Contratame para esto" es `FormularioDeContratacion` (carga `contratacion.js`) y se usa en la sala de `/videollamada/` (10/12/2026). Los diálogos de programar y contratar son `DialogoDeAgenda` (ver `agendaDeGaucho.md`) |
| `Contacto` | "Contactame" con X y LinkedIn y una foto que se desvanece |
| `Pie` | Footer de 4 columnas |

`EnlaceExterno` es el único componente que no es una sección: lo usan los links externos. **`VistoEn` y `AvisoFlotante` quedaron archivados** en `docs/designKits/archivo/web108Supply/` (junto con el CSS y el `index.astro` anteriores); `src/data/vistoEn.js` sigue en `src/data/`.

Scripts de `src/scripts/`: `utilidades.js` (funciones compartidas), `escenarios.js` (hero y sección oscura), `tarjetasLaterales.js`, `textoQuePrende.js`, `galeriaHorizontal.js`, `navegacion.js`, `entrevista.js`, `contratacion.js` y `figuritas.js` (**sin usar**: las figuritas están pausadas, ver `specs/figuritasComunidad.md`). `src/data/fotosDelEscenario.js` tiene las fotos del hero y de la sección oscura.

## Reglas técnicas (verificables)

1. Existe un proyecto Astro en la raíz (`package.json` con `astro`, `astro.config.mjs`, `src/pages/index.astro`) y **no** existe la carpeta `webGaucho/`.
2. La página tiene un componente por sección en `src/components/` (los de la tabla de arriba) y los datos repetidos (laburos, línea de tiempo, piezas, taller, links del pie, contacto, fotos de los escenarios) salen de `src/data/`, no de HTML copiado.
3. `npm run build` genera `dist/index.html`; los tests de `tests/webGaucho.test.mjs` leen `dist/index.html` (HTML), `src/styles/global.css` (CSS) y `src/scripts/` (lógica de scroll). Con la migración tenía el mismo contenido que `webGaucho/index.html`; desde el 01/12/2026 los tests son los del diseño EVASION.
4. `astro.config.mjs` usa `compressHTML: false` y `vite.build.cssMinify: false`: el HTML y el CSS construidos quedan legibles y los tests pueden inspeccionarlos.
5. Se elimina `vercel.json` (solo servía para redirigir `/` a `/webGaucho/`): la página sale en `/` y Vercel detecta Astro solo. Si vuelve a existir, no puede redirigir `/`.
6. `.vercelignore` sigue dejando afuera docs, specs, tests, tools, videos y capturas, **pero no** ignora nada de lo que necesita el build (`src/`, `public/`, `scripts/`, `package.json`, `astro.config.mjs`, `assets/Gaucho/fotitos`, `assets/Gaucho/cvFalso/gaucho_bikini_cv_falso.png`).
7. Cada imagen que usa la página existe en disco (con las mayúsculas exactas, porque Vercel corre en Linux): `/assets/X` → `assets/X` en la raíz, y `/favicon-*.png` → `public/`.
8. `sincronizarAssets` copia las fotos que usa la web y no copia los videos.
9. Los videos (`assets/Gaucho/videitos/`) están en el repo pero no se sirven: ni en el build (no se copian a `public/`) ni en `npm run dev` (`astro.config.mjs` los bloquea con `vite.server.fs.deny`, responden 403).
10. Las páginas HTML de `docs/` (propuestas de diseño, CV real) **no** se tocan: siguen siendo archivos sueltos que se ven con un servidor estático.

## Configuración en Vercel

Framework preset: **Astro** (lo detecta solo). Build command: `npm run build`. Output directory: `dist`. Root Directory: la raíz del repo. Cada push a `main` redespliega solo.

## Cómo se trabaja

```
npm install
npm run dev        # http://localhost:4321 con recarga en vivo
npm run build      # genera dist/
npm test           # construye y corre todos los tests
```

## Verificación

- `npm test` (corre `astro build` y después `node --test tests/*.test.mjs`).
- Tests nuevos: `tests/migracionAstro.test.mjs` (estructura, config y assets; la lista de componentes esperados es la de la tabla de arriba).
- Tests adaptados: `tests/webGaucho.test.mjs` (reescrito el 01/12/2026 para el diseño EVASION) y `tests/despliegueVercel.test.mjs`.

## Fuera de alcance (a propósito)

- Base de datos relacional (Postgres): va en una etapa siguiente, con su propia spec. Astro deja la puerta abierta (rutas de API + adaptador de Vercel).
- Optimizar las imágenes con `astro:assets`: se puede hacer después; hoy se sirven tal cual para no cambiar cómo se ven.

Actualización del 01/12/2026: la base de datos y la entrevista por videollamada tienen su propia spec en [`specs/entrevistaVideollamada.md`](entrevistaVideollamada.md).
