# Spec: 3 maquetas de "Mis laburos" como casos (10/12/2026)

Pedido de Mavi: la web está floja en "Verlo en acción" (`docs/requirementsPaisa.md`): explorar proyectos y ver en cada uno qué problema encontró, qué hizo y cómo terminó. Son maquetas; la web real no se toca.

## Criterios
1. 3 maquetas en `docs/designKits/propuestas/laburosCasos/`, con los 4 laburos de `src/data/laburos.js` (nombre, fecha, link, foto, `confirmado`).
2. El problema se ve como título sin tocar nada.
3. Cada caso: Problema, Qué hice, Cómo terminó (incluye lo que salió mal), una repregunta "¿y si…?" con respuesta y una segunda repregunta.
4. El relato es ficción de taller y se aclara en pantalla.
5. Mobile first (solo `min-width`), targets de 44 px, paleta de `docs/designKits/paletas.md`, sin recursos externos salvo Google Fonts, sin emojis.

## Maquetas
- `casoA_titulares.html`: los casos uno debajo del otro, con el titular grande y los 3 pasos a la vista.
- `casoB_elegiElQuilombo.html`: índice de 4 problemas; elegís uno y se abre el caso.
- `casoC_antesDurante.html`: carrusel lateral de fichas de taller con sello de estado.

Generar: `node docs/designKits/propuestas/laburosCasos/generarCasos.mjs`. Test: `tests/maquetasCasosDeLaburo.test.mjs`.
