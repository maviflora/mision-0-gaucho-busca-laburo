# Página de Gaucho con el estilo de EVASION: 3 propuestas

Pedido de Mavi (30/11/2026): que la página se vea **estrictamente** como https://v0-evasion-website.vercel.app/, conservando la paleta `--gaucho-*` y los textos que ya existen, y que se note que es el portfolio laboral de Gaucho (sobre él, laburos, comunidad, entrevistarlo y contactarlo). Spec: [`specs/estiloEvasionPropuestas.md`](../../../../specs/estiloEvasionPropuestas.md). Tests: `tests/estiloEvasionPropuestas.test.mjs`. Hechas por Claude directamente (sin Codex: no hay imágenes nuevas).

**Elegida: la propuesta 1, "Evasión crema" (Mavi, 01/12/2026), ya implementada en la web real** (`src/`, ver [`specs/webGaucho.md`](../../../../specs/webGaucho.md)). Ojo: estas propuestas HTML usan una **aproximación** de las mecánicas de scroll (medidas con la página original). La web real usa la **lógica exacta** del código del template de EVASION (zip `evasion-e-commerce-template`, analizado el 01/12/2026): por ejemplo el hero con recorrido de 2 pantallas, la foto central de 100 % a 42 % de ancho y de 100 % a 70 % de alto, y columnas de 0 a 22 %. Si se regeneran las propuestas, no reflejan esos valores exactos.

**Sin figuritas por ahora**: siguen en `public/figuritas/` y `src/data/figuritas.js` para usarlas después; la comunidad se muestra con las imágenes de siempre.

Las 3 copian la estructura **y las mecánicas de scroll** de EVASION (hero que se expande con columnas de fotos, dos tarjetas que entran desde los costados, sección oscura que se expande, galería que avanza hacia el costado, texto que se prende palabra por palabra, nav que cambia al salir del hero). El detalle de las medidas está en la spec. Cambian la paleta, las fotos y cómo se ven los laburos:

| Archivo | Idea |
|---|---|
| `propuesta1_evasionCrema.html` | Calcada en claro: fondo crema TOMY, secciones oscuras en negro taller, laburos en grilla de 3 columnas |
| `propuesta2_evasionAzul.html` | Secciones oscuras en azul Omnibot, nav azul después del hero y laburos en carrusel con snap en el celu |
| `propuesta3_evasionNocturno.html` | Fondo negro taller, secciones oscuras en azul y comunidad en un panel crema invertido |

Todas tienen: nav en píldora con "Contratame", relato de cada laburo (problema / qué hice / cómo terminó, ficción de taller sobre lo confirmado), entrevista simulada, contratación guardada en `localStorage` (clave `gaucho-contratacion`; el guardado real irá con PostgreSQL en Neon, todavía no), "Contactame" (X y LinkedIn) y footer de 4 columnas.

## Cómo se generan y se ven

```
node docs/designKits/propuestas/estiloEvasion/tools/generarPropuestasEvasion.mjs
node --test tests/estiloEvasionPropuestas.test.mjs
```

Para verlas hace falta un servidor desde la raíz del repo (`python -m http.server 8000`) y abrir `http://localhost:8000/docs/designKits/propuestas/estiloEvasion/` (las fotos se leen con rutas relativas a `assets/`).
