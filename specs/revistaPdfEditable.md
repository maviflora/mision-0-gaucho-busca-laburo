# Spec: revista "Gaucho busca laburo!" en PDF editable (base de estilos + maquetas)

Fecha: 07/12/2026. Pedido de Mavi: un PDF de la revista, editable, que se pueda exportar a Canva y retocar sin drama, más una base con tipografías, estilos y colores sacados de las páginas de referencia de la revista BYTE. Todo lo hace Claude (nada se manda a Codex). Brief de tapa y personajes: `docs/revista/briefPortada.md`.

## Decisiones

- **Formato de página:** 8,25 x 11 in (594 x 792 pt, proporción 3:4: la misma de las tapas `docs/revista/portadas/`, así la tapa entra sin recortes). Cada página del PDF es una hoja suelta, no un par: así Canva las importa de a una.
- **20 páginas, siempre de a pares.** La 1 es la tapa (hoja derecha sola) y de la 2 en adelante cada par (2-3, 4-5, ... 18-19) es un "spread" de enfrente. La 20 es la contratapa (la hoja izquierda que cierra). Mavi escribió "p16b": se tomó como p16 (par 16-17).
- **Editable de verdad:** nada de páginas rasterizadas. Cada elemento es un objeto propio: texto real (fuentes incrustadas), formas vectoriales (rectángulos, líneas, cajas) y fotos como imágenes sueltas. En Canva, cada objeto pasa a ser una capa que se mueve y edita sola. Los PDF no traen capas que Canva respete: lo que Canva importa son esos objetos sueltos. Si el PDF trae capas de Acrobat (grupos de contenido opcional) es un extra, no un requisito.
- **Fuentes:** solo Google Fonts con licencia OFL (Canva las tiene), bajadas del repo oficial `github.com/google/fonts` (carpeta `ofl/`) a `docs/revista/base/fuentes/`, con un equivalente por cada tipografía de BYTE: serif de texto (tipo Century/Times), serif de títulos en cursiva (tipo Garamond), didona apretada para titulares, sans negra y condensada para titulares de aviso, serif gorda tipo Bookman. Máximo 8 familias.
- **Contenido:** lorem ipsum y rótulos de ejemplo. No se copia ningún texto, logo, marca ni imagen de BYTE ni de los avisos de referencia (las referencias son solo para estructura, proporciones, tipografías y colores). Los espacios de foto son cajas con rótulo "FOTO" para reemplazar en Canva.
- **Colores:** solo la paleta de la marca Gaucho (`src/styles/global.css`, `--gaucho-*`) más 3 derivados calculados (`solSuave`, `fotoPlaceholder`, `filete`). Todo queda en un JSON de tokens. Antes se muestreaban de las referencias de BYTE; ese historial y el mapeo viejo -> nuevo están en `docs/revista/base/guiaDeEstilo.md`.

## Entregables

| Qué | Dónde |
|---|---|
| Fuentes (OFL) | `docs/revista/base/fuentes/` (una carpeta por familia, con su licencia) |
| Tokens (colores, tipografías, estilos de texto, grilla, márgenes) | `docs/revista/base/tokens.json` |
| Guía de estilo legible | `docs/revista/base/guiaDeEstilo.md` |
| Herramientas comunes (cajas de texto, reglas, foto-placeholder, grilla de columnas) | `tools/revista/herramientasDeRevista.py` |
| Una maqueta por par de páginas | `tools/revista/paginas/` (un módulo por par) |
| Armador del PDF | `tools/revista/armarRevista.py` |
| PDF final | `docs/revista/pdf/revistaGauchoEditable.pdf` |
| Tests | `tests/test_revista_pdf.py` (unittest) |

Entorno: `python -m venv .venv-revista` (carpeta ignorada por git) con `reportlab` y `pymupdf` (este último solo para verificar el PDF en los tests y renderizar páginas a PNG al revisar).

## Páginas y referencias

Las referencias están en `docs/revista/referencias/maquetas/` (capturas de pares de BYTE). La tapa es `docs/revista/portadas/portadaEquipoV1.png` (1536 x 2048).

| Páginas | Referencia | Estructura a reproducir (con lorem ipsum) |
|---|---|---|
| 1 | `portadas/portadaEquipoV1.png` | Tapa a sangre completa: la imagen como una sola foto suelta; sobre ella, el título "Gaucho busca laburo!" y la etiqueta como texto aparte si la tapa lo permite (si el título ya está pintado en la imagen, no se duplica: se deja la imagen sola) |
| 2-3 | `paginas02-03_indice.png` | Índice: título "Contents" gigante en cursiva, regla roja, columnas de entradas con número rojo + título + autor en cursiva, dos fotos arriba a la derecha, pie con número de página y fecha |
| 4-5 | `paginas04-05_foto_y_aviso_grande.png` | Izquierda: foto a sangre completa con titular blanco. Derecha: titular enorme, caja con subtítulo, foto de producto, 2 columnas de texto, tabla y sello circular azul |
| 6-7 | `paginas06-07_titular_doble_y_columnas.png` | Titular serif enorme que cruza las dos páginas, 4 columnas de texto, foto central grande, subtítulos en versalitas, recuadro de cupón |
| 8-9 | `paginas08-09_aviso_verde_y_microbytes.png` | Izquierda: aviso con fondo verde y marco, titular rojo, precios en lista. Derecha: sección "MICROBYTES" con regla roja, bajada en cursiva, texto en 3 columnas con capitular y foto con epígrafe en recuadro amarillo |
| 10-11 | `paginas10-11_titular_negro_y_grilla.png` | Titular sans negra condensada en dos líneas cruzando el par, grilla de 8 imágenes con epígrafe, pie con texto en 3 columnas |
| 12-13 | `paginas12-13_novedades_y_foto_aviso.png` | Izquierda: sección "WHAT'S NEW" con cintillo rojo, columnas con capitular, foto con epígrafe y recuadro amarillo. Derecha: foto superior, titular sans negra, texto en columnas, 2 logos al pie |
| 14-15 | `paginas14-15_citas_en_cajas_negras.png` | Titular didona apretada en dos líneas, 8 cajas negras (2 filas de 4) con cita en blanco y nombre del autor arriba, pie con texto y logo |
| 16-17 | `paginas16-17_novedades_y_titular_serif.png` | Izquierda: "WHAT'S NEW" con cintillo rojo, columnas y recuadro amarillo. Derecha: ilustración, titular serif gorda, 3 columnas, gráfico de barras |
| 18-19 | `paginas18-19_columna_y_aviso_robot.png` | Izquierda: columna de texto en 3 columnas, aviso de fichas en la esquina inferior izquierda con título. Derecha: aviso con marco, logo grande, ilustración de robot, listas con estrellas y columna de viñetas |
| 20 | (sin referencia) | Contratapa: fondo de color de la paleta, logo/sello chico y un rótulo; mismo mastil que la tapa |

Cada maqueta es una **plantilla**: los textos de ejemplo van en lorem ipsum y los títulos son rótulos neutros ("TITULAR", "Subtítulo de ejemplo"). Las fotos son cajas con la proporción de la referencia.

## Reglas de edición (para que Canva no se rompa)

1. Un párrafo es un cuadro de texto; las columnas son cuadros separados (no un solo cuadro cortado a mano).
2. Cada línea de regla, caja, sello y placeholder es una forma propia.
3. No hay textos convertidos a curvas ni páginas enteras como imagen (solo la tapa es una imagen, a propósito).
4. Los nombres de fuente son los de Google Fonts (familia + peso) y están incrustadas en el PDF.
5. Los colores son los de `tokens.json` (valores RGB planos, sin transparencias complicadas).

## Tests (TDD, `tests/test_revista_pdf.py`)

El PDF tiene 20 páginas de 594 x 792 pt; todas las fuentes usadas son de la lista del spec y están incrustadas; el texto se puede extraer de las páginas 2 a 20 (no son una imagen: cada página tiene bloques de texto y más de N formas vectoriales); solo la página 1 tiene una imagen que cubre más del 90 % de la hoja; ningún texto de BYTE ni de los avisos de referencia aparece en el PDF (se chequea una lista de frases prohibidas); los colores usados existen en `tokens.json`; los pares (2-3, ..., 18-19) comparten los mismos márgenes exteriores de forma espejada.

## Estado

**Colores pasados a la paleta Gaucho (07/12/2026).** `tokens.json` tiene 11 colores `gaucho*` + 3 derivados (14 en total); desaparecieron los nombres de BYTE. Se agregó `tests/test_revista_paleta_gaucho.py` (ningún color del PDF fuera de la paleta, contraste WCAG de cada texto >= 4.5 o 3 si es grande, derivados bien calculados, código sin nombres viejos). Mapeo viejo -> nuevo y contrastes en `docs/revista/base/guiaDeEstilo.md`.

**Fase 1 hecha (07/12/2026): base de estilos, herramientas y guía visual.** Pendientes: fase 2 (las maquetas de las páginas, `tools/revista/paginas/`) y fase 3 (armador `armarRevista.py`, PDF final y tests del PDF de 20 páginas).

Entregado en la fase 1:

| Qué | Dónde |
|---|---|
| Fuentes OFL (6 familias, 3,2 MB) | `docs/revista/base/fuentes/` |
| Tokens (14 colores, 11 tipografías, 23 estilos de texto, página y grilla) | `docs/revista/base/tokens.json` |
| Guía de estilo legible | `docs/revista/base/guiaDeEstilo.md` |
| Herramientas de dibujo (API en el docstring del módulo) | `tools/revista/herramientasDeRevista.py` |
| Guía de estilo visual y editable (3 páginas, 594 x 792 pt) | `docs/revista/pdf/guiaDeEstiloRevista.pdf`, armada por `tools/revista/armarGuiaDeEstilo.py` |
| Tests de la fase 1 (22) | `tests/test_revista_pdf.py` (clases `TestTokens`, `TestHerramientasDeRevista`, `TestGuiaDeEstiloPdf`; la fase 2 agrega clases nuevas al final) |

Familias elegidas (todas OFL, en Google Fonts y en Canva): **PT Serif** (texto de cuerpo, negrita y cursivas; 4 archivos estáticos), **EB Garamond Italic** (cursiva tipo Garamond; archivo variable, se usa la instancia 400), **Playfair Display** (didona apretada; variable, instancia 400), **Anton** (sans negra condensada), **Bevan** (serif gorda; sustituye a Bookman, que no existe en Google Fonts) e **IBM Plex Mono** 400/500/700 (rótulos, pie y números de página). Motivo de cada una y referencia que la inspira: `docs/revista/base/guiaDeEstilo.md`.

Notas y decisiones:

- Los colores ya no se miden de las capturas: pasaron a la paleta Gaucho (ver Estado). Contraste WCAG de cada texto contra su fondo verificado por `tests/test_revista_paleta_gaucho.py`.
- Las funciones de dibujo usan coordenadas desde la esquina superior izquierda (como Canva), no el origen inferior de reportlab.
- El texto con tracking grande (etiquetas) lo extrae PyMuPDF con espacios entre letras ("F O T O"); es normal, el texto sigue siendo real y editable.
- Cada elemento sale como objeto propio, pero **no se pudo comprobar cómo los agrupa Canva al importar** (por ejemplo si une las líneas de un párrafo): hay que probarlo importando `guiaDeEstiloRevista.pdf`.
- Las fuentes variables (EB Garamond, Playfair Display) se incrustan con su instancia por defecto; en Canva se elige la familia con el peso normal.
- Entorno: `.venv-revista` (ignorado por git) con `reportlab`, `pymupdf`, `pillow` y `fonttools` (este último quedó instalado de más y no se usa).

Cómo correr todo (desde la raíz del repo):

```
python -m venv .venv-revista
.venv-revista\Scripts\python -m pip install reportlab pymupdf pillow
.venv-revista\Scripts\python tools/revista/armarGuiaDeEstilo.py                      # regenera la guía visual en PDF
.venv-revista\Scripts\python -m unittest tests/test_revista_pdf.py                   # tests de la revista
.venv-revista\Scripts\python -m unittest discover -s tests -p "test_revista*.py"     # igual, por patrón
```

**Fase 2, tanda 1 (07/12/2026):** portada y pares 2-3, 4-5 y 6-7 hechos en `tools/revista/paginas/` (`portada.py`, `par02_03.py`, `par04_05.py`, `par06_07.py`, estilos y piezas propias en `auxiliares_tanda1.py`); tests en `tests/test_revista_tanda1.py` (10, verdes). La tapa va sola porque el título y las etiquetas ya están pintados en la imagen; el titular del par 6-7 es un texto real recortado por cada hoja.

**Fase 2, tanda 2 (07/12/2026):** pares 8-9, 10-11 y 12-13 hechos en `tools/revista/paginas/` (`par08_09.py`, `par10_11.py`, `par12_13.py`; estilos y piezas propias en `auxiliares_tanda2.py`: titular que cruza el par con clip de la hoja, triángulo, párrafos que llenan un hueco). Tests: `tests/test_revista_tanda2.py` (27). Nombres neutros: "MICROBYTES" -> "MICROLABURO" y "WHAT'S NEW" -> "NOVEDADES" (los originales son marcas de BYTE y están en la lista prohibida).

**Fase 2, tanda 3 (07/12/2026):** pares 14-15, 16-17, 18-19 y contratapa (p. 20) hechos en `tools/revista/paginas/` (`par14_15.py`, `par16_17.py`, `par18_19.py`, `contratapa.py`; estilos, titular que cruza el par, estrellas/viñetas y notas en columna en `auxiliares_tanda3.py`). Tests: `tests/test_revista_tanda3.py` (16, verdes). Pie con "AGOSTO 1984"; la contratapa usa fondo `gauchoAzulOmnibot`, sello solar y el mástil en serif gorda crema.

**Fase 3 hecha (07/12/2026).** `tools/revista/armarRevista.py` arma las 20 hojas en orden y escribe `docs/revista/pdf/revistaGauchoEditable.pdf` (~10 MB; casi todo es la imagen de la tapa). Se corre con `.venv-revista\Scripts\python -m tools.revista.armarRevista`. Tests del conjunto en `tests/test_revista_completa.py` (20 páginas de 594 x 792, solo la tapa tiene imagen, texto real y formas de la 2 a la 20, fuentes incrustadas, ninguna palabra de las referencias). Toda la suite de la revista: `.venv-revista\Scripts\python -m unittest discover -s tests -p "test_revista*.py"`. Revisión visual: las 20 hojas renderizadas par por par se compararon contra las capturas de referencia. Limitación conocida: la tapa es una sola imagen, así que su título y etiquetas (pintados en la ilustración) no son texto editable; para cambiarlos hay que regenerar la ilustración. Sin comprobar todavía: cómo agrupa Canva los objetos al importar.

**Textos de la tapa (08/12/2026, pedido de Mavi).** `tools/cambiarTextosDeLaPortada.py` parte de `portadaEquipoV1.png` (no se modifica) y cambia solo tres textos: fecha "DICIEMBRE 2026", bajada "Un Omnibot 5402 desempleado" y etiqueta "Discovery y Cultura". Genera `portadaEquipoV5.png` (3:4, la que usa el PDF) y `portadaEquipoV5_A4.png` (2480 x 3508, imagen completa estirada un 6 % en vertical). Tests: `python -m unittest tests/test_portada_textos.py`.
