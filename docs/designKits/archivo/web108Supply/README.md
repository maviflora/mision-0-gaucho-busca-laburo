# Web de Gaucho con el estilo de 108 Supply (archivada)

Copia del diseño anterior de la web, archivada el 01/12/2026 cuando la página pasó al estilo de EVASION (ver `specs/webGaucho.md`). Es referencia: no se usa en el build ni se sube a Vercel.

Qué hay:

- `componentes/`: los componentes Astro de ese diseño (Hero, Perfil, VistoEn, MisLaburos con carrusel, Comunidad con el mazo de figuritas, Taller, Entrevista, Contacto, Pie, AvisoFlotante y EnlaceExterno).
- `scripts/`: el JS del navegador (aviso flotante, carrusel, entrevista y mazo de figuritas).
- `global108Supply.css`: el CSS completo, con el mazo y las tarjetas con hover.
- `index.astro` y `Layout.astro`: la página y el layout de ese momento (tipografías Anton, Geist y Geist Mono).

Para reponer algo (por ejemplo el mazo de figuritas, pausado; ver `specs/figuritasComunidad.md`): los imports relativos (`../data/...`, `../scripts/...`, `../styles/...`) están pensados para vivir en `src/`, así que hay que ajustarlos al copiar, y los colores y el CSS hay que pasarlos a los tokens de `src/styles/global.css`.
