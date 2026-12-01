# Design kit de Gaucho

El design kit **arranca de cero**. Mavi rechazó todo lo anterior y se conservó solo la paleta de colores: [`paletas.md`](paletas.md).

## Carpetas

- `paletas.md`: paleta de marca y tokens CSS. Es lo único vigente.
- `archivo/`: todo lo que se descartó, para tener trazabilidad del proceso. No es referencia de diseño vigente.
  - `archivo/webPortfolio/` y `archivo/webPortfolioSeleccionado/`: las tres direcciones del portfolio y la copia que se había elegido (Catálogo TOMY 1984).
  - `archivo/paginaGaucho/`: las seis interpretaciones de la maqueta (detalle en [`guiaDePaginaGaucho.md`](archivo/paginaGaucho/guiaDePaginaGaucho.md)).
  - `archivo/videos16bit/` y `archivo/videosRealista/`: los dos kits de video.
  - `archivo/web108Supply/`: la web de Gaucho con el estilo de 108 Supply (componentes, scripts, CSS, `index.astro` y `Layout.astro`), archivada el 01/12/2026 al pasar al estilo EVASION. Incluye el componente y el CSS del mazo de figuritas (pausado). Ver [`README.md`](archivo/web108Supply/README.md).
  - `archivo/cv/`: el CV falso "Gaucho por dentro", sus variantes, el generador y los tests viejos (ver [`guiaDelArchivoCv.md`](archivo/cv/guiaDelArchivoCv.md)).
- `propuestas/paginaGaucho/`: las 5 propuestas nuevas de la página (ronda 2), todavía sin elegir (ver [`guiaDePaginaGaucho.md`](propuestas/paginaGaucho/guiaDePaginaGaucho.md)).
- `propuestas/laburos/`: las 6 propuestas de la sección "Mis laburos" (29/11/2026), todavía sin elegir (ver [`guiaDeLaburos.md`](propuestas/laburos/guiaDeLaburos.md)).
- `propuestas/estiloEvasion/`: 3 propuestas de la página completa con el estilo de https://v0-evasion-website.vercel.app/ (30/11/2026). **Mavi eligió la 1, "Evasión crema", el 01/12/2026 y está implementada en la web real** (ver [`guiaDeEstiloEvasion.md`](propuestas/estiloEvasion/guiaDeEstiloEvasion.md)). Las propuestas HTML usan una aproximación de las mecánicas; la web real usa la lógica exacta del template de EVASION.
- `propuestas/cv/`: solo el CV real, que se mantiene (ver [`guiaDelCvDeGaucho.md`](propuestas/cv/guiaDelCvDeGaucho.md)). Sus estilos todavía usan la paleta y tipografías del kit archivado "Catálogo TOMY 1984".

Cada propuesta nueva va en `propuestas/<tema>/`. Cuando Mavi elija una, copiá el HTML a `seleccionados/<tema>/`, conservá el original y actualizá el índice con la insignia y su enlace. Revisá los links relativos al copiar. Lo que Mavi rechace se mueve a `archivo/`.
