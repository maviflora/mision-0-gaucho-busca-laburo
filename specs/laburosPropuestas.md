# Spec: 6 propuestas de diseño para la sección "Mis laburos"

Fecha: 29/11/2026. Pedido de Mavi: 6 propuestas de diseño para la sección de laburos, que muestren **todos los requisitos que pide el brief** (`docs/requirementsPaisa.md`) y que sean **mobile first**. Hechas por Claude directamente (sin Codex: no hay imágenes nuevas que generar, se reusan las fotos de `assets/Gaucho/`).

## Por qué hacen falta

Hoy "Mis laburos" (`src/components/MisLaburos.astro`) son 4 tarjetas con foto, nombre, una frase y una fecha. El brief pide algo más en el punto 2 de Craft ("Verlo en acción") y lo conecta con los otros dos:

| Requisito del brief | Qué tiene que mostrar cada propuesta |
|---|---|
| **Verlo en acción**: "en cada proyecto, qué problema encontró, qué hizo él y cómo terminó la historia" | Cada laburo con tres bloques rotulados: **Problema**, **Lo que hice**, **Cómo terminó** |
| "Preparate para que alguien le pregunte qué pasó el día que se cortó la luz" | Cada laburo con una **pregunta trampa** que se toca y Gaucho responde (entra en la entrevista) |
| **Entrevistarlo**: "repreguntar sobre algo que nos contó" | Cada respuesta ofrece una **repregunta** que cambia lo que Gaucho cuenta |
| **Conocerlo**: "dale una voz que después podamos reconocer" | Todo el texto en la voz de Gaucho (`docs/investigacionGaucho.md`, sección 3.5) |
| **Contratarlo**: puesto a nombre de la empresa, queda guardado | Un cierre **"Contratame para esto"** con empresa y rol, que muestra el estado contratado al reabrir |
| Mobile | Mobile first, pulgar primero, targets de 44 px |
| Ficha real | Los 4 laburos reales (Hackware, LABITCONF, Wallbit, La Ofi) con su foto, fecha y link |

## Contenido (compartido por las 6)

Vive en `docs/designKits/propuestas/laburos/tools/datosLaburos.mjs`. Los hechos salen de `docs/investigacionGaucho.md` (secciones 1.4, 3.4 y 7.1). El brief permite inventar proyectos, así que **el relato de problema / qué hice / final es ficción de taller construida sobre hechos confirmados**, y cada laburo muestra en una línea lo confirmado para que no se mezclen:

- Hackware: jurado de la primera hackatón de hardware (12 h), 05/09/2026.
- LABITCONF: speaker y embajador, ~200 personas, "no esperaba 200 personas... me comieron los nervios" y "diagnóstico en vivo", 31/10/2026.
- Wallbit: presentador y embajador de la tarjeta metálica, entregó la tarjeta y charló con la gente, 19/11/2026.
- La Ofi: "seguridad informática con olor a café", personaje del onboarding, 2026. La falla de la Raspberry sin aire sale del post del 13/11.

## Las 6 propuestas

Salida: `docs/designKits/propuestas/laburos/propuesta1_*.html` a `propuesta6_*.html`. Cada una cambia **la forma de recorrer** los mismos 4 laburos.

| # | Archivo | Idea |
|---|---|---|
| 1 | `propuesta1_carruselDeCasos.html` | Carrusel lateral (swipe con snap). Cada tarjeta tiene pestañas Problema / Lo que hice / Cómo terminó. |
| 2 | `propuesta2_tiraDeHistorieta.html` | Cada laburo es una tira de 3 viñetas (problema, qué hice, final con onomatopeya). Se pasa de tira en tira con swipe. |
| 3 | `propuesta3_legajoDeTaller.html` | Legajos apilados tipo acordeón, con solapa, sello de estado y los tres bloques adentro. |
| 4 | `propuesta4_chatPrimero.html` | El laburo se cuenta como un chat: tocás "seguí" y Gaucho va soltando problema, qué hizo y final, y después ofrece las preguntas. |
| 5 | `propuesta5_menuDvd2000s.html` | Menú de escenas de DVD de los 2000 (idea de Dieguito, onda Shrek 2): grilla de escenas, al elegir una se abre con sus 3 capítulos. |
| 6 | `propuesta6_reciboTermico.html` | Cada laburo es un recibo de papel térmico (Trofeo Manija): renglones de problema, tarea y resultado, y el total es "Cómo terminó". |

## Reglas técnicas

- HTML único por propuesta con CSS y JS vanilla integrados. Se generan con `docs/designKits/propuestas/laburos/tools/generarPropuestasLaburos.mjs` (`node` sobre ese archivo) a partir de los datos compartidos, así el texto es idéntico en las 6 y solo cambia el diseño. Los `.html` generados se commitean.
- **Mobile first**: el CSS base es el del celu y solo hay `@media (min-width: ...)`. Nunca `max-width`.
- Targets táctiles de al menos 44 px (`min-height: 44px`).
- Modo claro (`color-scheme: light`), solo tokens `--gaucho-*` de `docs/designKits/paletas.md`, sin hex fuera de `:root`, sin lima. Rojo `#F3462E` nunca como texto sobre crema.
- `lang="es"`, `prefers-reduced-motion`, viewport, imágenes con `alt`, botones con nombre.
- Sin recursos externos salvo Google Fonts. Fotos por rutas relativas `../../../../assets/Gaucho/...` que existan en disco.
- La contratación de la demo se guarda en `localStorage` (clave `gaucho-contratacion`) y se lee al abrir. Es solo para mostrar el diseño: el guardado real va con PostgreSQL en Neon, en la etapa del back (todavía no se implementa).
- Sin emojis en el texto de Gaucho.

## Verificación

`node --test tests/laburosPropuestas.test.mjs`
