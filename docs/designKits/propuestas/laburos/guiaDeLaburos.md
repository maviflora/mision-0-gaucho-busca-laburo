# Sección "Mis laburos": 6 propuestas de diseño

Hechas el 29/11/2026 por Claude directamente (sin Codex: no hay imágenes nuevas). Spec: [`specs/laburosPropuestas.md`](../../../../specs/laburosPropuestas.md). Tests: `tests/laburosPropuestas.test.mjs`. Paleta: [`paletas.md`](../../paletas.md). A Mavi le gustó la **propuesta 4, "Chat primero"**; se probó en la web real el 30/11/2026 y no le gustó cómo quedó, así que se revirtió: la web sigue con el carrusel de tarjetas. Ninguna está seleccionada.

Las 6 muestran lo que el brief pide para esta sección (`docs/requirementsPaisa.md`, "Verlo en acción"), conectado con "Entrevistarlo" y "Contratarlo": en cada laburo, **problema, lo que hice y cómo terminó**; una **pregunta trampa con repregunta**; una línea de **lo confirmado vs. la ficción de taller**; y el cierre **"Contratame para esto"** con empresa y rol que queda guardado. Son mobile first: el CSS base es el del celu y solo hay `@media (min-width)`.

| Archivo | Idea | Cómo se recorre en el celu |
|---|---|---|
| `propuesta1_carruselDeCasos.html` | Carrusel lateral | Swipe entre laburos (con snap y flechas); dentro de cada uno, pestañas Problema / Qué hice / Final |
| `propuesta2_tiraDeHistorieta.html` | Tira de historieta | Un laburo debajo del otro, y cada uno es una tira de 3 viñetas que se desliza hacia el costado; la última trae la onomatopeya |
| `propuesta3_legajoDeTaller.html` | Legajo de taller | Acordeón de legajos con solapa y sello; adentro, los 3 pasos numerados |
| `propuesta4_chatPrimero.html` | Chat primero | Elegís un laburo y tocás "Seguí contando": Gaucho suelta un mensaje por vez y al final aparecen las preguntas |
| `propuesta5_menuDvd2000s.html` | Menú de DVD 2000s | Grilla de escenas (idea de Dieguito, onda Shrek 2); cada escena tiene 3 capítulos |
| `propuesta6_reciboTermico.html` | Recibo térmico | Carrusel lateral de recibos de papel térmico (Trofeo Manija); "Cómo terminó" es el total |

## Qué es real y qué es inventado

Fotos, fechas, links y la línea "Confirmado" salen de `docs/investigacionGaucho.md`. El relato (problema, qué hice, final) y las preguntas son **ficción de taller**: el brief permite inventar proyectos. Está todo en `tools/datosLaburos.mjs`; cada laburo lo aclara en pantalla.

## Cómo se generan

Las 6 salen de los mismos datos, así el texto es idéntico y solo cambia el diseño. Si cambiás un texto o un estilo, regenerá desde la raíz del repo:

```
node docs/designKits/propuestas/laburos/tools/generarPropuestasLaburos.mjs
node --test tests/laburosPropuestas.test.mjs
```

| Archivo de `tools/` | Qué tiene |
|---|---|
| `datosLaburos.mjs` | Los 4 laburos: textos, fotos, preguntas y repreguntas, roles sugeridos |
| `estilosCompartidos.css` | Paleta, tipografías, botones de 44 px, bloques, preguntas y cierre de contratación |
| `scriptCompartido.js` | Selectores (pestañas, escenas), preguntas, carrusel y contratación |
| `generarPropuestasLaburos.mjs` | Las 6 plantillas y la escritura de los `.html` |

## Cómo verlas

Con un servidor local desde la raíz del repo (`python -m http.server`) y abriendo `http://localhost:8000/docs/designKits/propuestas/laburos/propuesta1_carruselDeCasos.html`, o abriendo el `.html` directo. Las fotos usan rutas relativas `../../../../assets/`. Para ver el celu, achicá la ventana a 390 px o usá el modo dispositivo del navegador.

## Contratación de la demo

El formulario guarda `{ empresa, rol }` en `localStorage` (clave `gaucho-contratacion`) y, al reabrir, el cierre dice para qué empresa y en qué rol arranca Gaucho. Es solo para mostrar el diseño: el guardado real va con PostgreSQL en Neon (todavía no se implementa).

## Pendiente

Elegir una (o mezclar ideas, por ejemplo carrusel + recibo) y pasarla a `src/components/MisLaburos.astro`. La 4 ya se probó en la web y se revirtió; si se vuelve a intentar, conviene ajustar primero lo que no gustó (foto de la cabecera, tamaño, escala).
