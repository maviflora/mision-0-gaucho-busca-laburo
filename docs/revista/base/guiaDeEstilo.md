# Guía de estilo de la revista "Gaucho busca laburo!"

Base visual de la revista, sacada de las páginas de referencia de BYTE (`docs/revista/referencias/maquetas/*.png`, solo para estructura y tipografías) y de la marca Gaucho, que da todos los colores (`src/styles/global.css`). La fuente de verdad es [`tokens.json`](tokens.json); esta guía es su versión legible. La versión visual y editable (la que se importa a Canva) es `docs/revista/pdf/guiaDeEstiloRevista.pdf`, que se regenera con `.venv-revista\Scripts\python tools/revista/armarGuiaDeEstilo.py`. Las funciones para dibujar con estos estilos están documentadas en `tools/revista/herramientasDeRevista.py`.

## Colores

La revista usa **solo la paleta de la marca Gaucho** (`src/styles/global.css`, `--gaucho-*`, los 11 primeros) más **3 derivados calculados** de ella (mezclas declaradas en `tokens.json`, campo `mezcla`; un test verifica el cálculo). Ya no hay colores muestreados de BYTE.

| Nombre | Hex | Qué es | Uso en la revista |
|---|---|---|---|
| `gauchoCremaTomy` | `#F4E2C4` | `--gaucho-crema-tomy` | Papel (fondo de todas las páginas), recuadros que antes eran blancos, texto sobre fondos oscuros |
| `gauchoTaller` | `#0B0F14` | `--gaucho-taller` | Texto de cuerpo y titulares, cajas oscuras de citas, bordes |
| `gauchoAzulOmnibot` | `#0A2B46` | `--gaucho-azul-omnibot` | Tapa/contratapa, fotos oscuras, sellos, subtítulos, viñetas, capitulares |
| `gauchoAzulTinta` | `#133A51` | `--gaucho-azul-tinta` | Reserva (texto y filetes sobre claro) |
| `gauchoCremaSucio` | `#E8C69D` | `--gaucho-crema-sucio` | Panel de aviso enmarcado, fondo de epígrafe |
| `gauchoRojoOjos` | `#F3462E` | `--gaucho-rojo-ojos` | Cintillos, reglas, triángulo de esquina, estrellas y sellos (nunca texto sobre crema) |
| `gauchoRojoGlow` | `#FF6A55` | `--gaucho-rojo-glow` | Reserva (acento claro sobre oscuro) |
| `gauchoSol` | `#EAA540` | `--gaucho-sol` | Sello de contratapa; base de `solSuave` |
| `gauchoCeleste` | `#74ACDF` | `--gaucho-celeste` | Fondo de aviso a página completa; diagonales sobre fotos oscuras |
| `gauchoNaranjaSunset` | `#F28409` | `--gaucho-naranja-sunset` | Reserva (acento cálido secundario) |
| `gauchoMarronSombrero` | `#523823` | `--gaucho-marron-sombrero` | Titulares y teléfonos bordó de aviso, números del índice, rótulos de foto |
| `solSuave` | `#F0CA8F` | Derivado: 60 % `gauchoCremaTomy` + 40 % `gauchoSol` | Recuadros destacados y cupones |
| `fotoPlaceholder` | `#CAAA85` | Derivado: 80 % `gauchoCremaSucio` + 20 % `gauchoMarronSombrero` | Relleno de los placeholders de foto |
| `filete` | `#937C63` | Derivado: 40 % `gauchoCremaTomy` + 60 % `gauchoMarronSombrero` | Filetes finos, cruz del placeholder, barras secundarias |

### Historial: color de BYTE -> color de Gaucho

Los nombres de BYTE se eliminaron del código y de `tokens.json`: sus valores ya no eran verdes ni azul rey.

| Color de BYTE (viejo) | Hex viejo | Color de Gaucho (nuevo) | Por qué |
|---|---|---|---|
| `papel` | `#F8F2EF` | `gauchoCremaTomy` | Papel cálido de la marca |
| `gauchoTaller` | `#0F0F12` | `gauchoTaller` | Negro de la marca; 15.1 sobre crema |
| `blanco` (texto) | `#FFFFFF` | `gauchoCremaTomy` | El "blanco" de la marca es la crema; 11.4 sobre azul Omnibot |
| `blanco` (recuadros) | `#FFFFFF` | `gauchoCremaTomy` | Quedan delimitados por su borde taller |
| `rojoIndice`, `rojoCintillo` | `#D9245C`, `#E5372A` | `gauchoRojoOjos` | Un solo rojo, el de los ojos de Gaucho. Solo en reglas, cintillos y formas; el texto sobre él va en `gauchoTaller` |
| `rojoTitular` | `#8B2E32` | `gauchoMarronSombrero` | El bordó pasa a marrón cálido; 8.5 sobre crema |
| `verdeAviso` | `#3E9475` | `gauchoCeleste` | Celeste de la bandera; con texto taller da 8.0. Con panel `gauchoCremaSucio` se ve bien; el rojo no se usa sobre celeste porque "vibra" (1.5) |
| `cremaAviso` | `#D2D3B8` | `gauchoCremaSucio` | Panel cálido |
| `azulRey` | `#1A397A` | `gauchoAzulOmnibot` | Azul de la marca |
| `amarilloRecuadro` | `#F6F1BB` | `solSuave` | Tinte de sol sobre crema (el sol puro cansa en un recuadro grande) |
| `amarilloEpigrafe` | `#F5F3CF` | `gauchoCremaSucio` | Más suave que el recuadro, sin sumar un color |
| `grisFoto` | `#DCD7D4` | `fotoPlaceholder` | Placeholder cálido, coherente con el papel |
| `grisRegla` | `#8F8C8C` | `filete` | Filete cálido |

### Contraste (WCAG 2.x, test `tests/test_revista_paleta_gaucho.py`)

El test recorre **cada texto del PDF** y calcula el contraste contra la forma rellena que tiene realmente detrás (mínimo 4.5; 3 para texto grande: desde 18 pt, o 14 pt en negrita). Peores casos reales de la revista: marrón sombrero sobre `fotoPlaceholder` 4.9 (rótulo FOTO), taller sobre rojo 5.2 (etiquetas de sección), marrón sobre crema sucio 6.7, taller sobre celeste 8.0, taller sobre sol 9.1.

Combinaciones que **no** llegan y por eso no se usan para texto: rojo sobre crema 2.9 (capitulares, números del índice, encabezados y teléfonos de aviso pasaron a azul Omnibot o marrón), crema sobre rojo 2.9 (las etiquetas sobre cintillo van en taller), marrón sobre celeste 4.5 y rojo sobre celeste 1.5. Las reglas rojas finas sobre crema (2.9) son solo decoración, no texto.

Márgenes espejados: en las hojas **impares** (derechas) el margen interior está a la izquierda; en las **pares** (izquierdas) está a la derecha. `columnas_de_la_grilla(n, numero_de_pagina)` da la posición de cada columna ya espejada. El pie vive dentro del margen inferior: número y texto pegados al margen exterior, a la izquierda en las pares y a la derecha en las impares (como en `paginas02-03`).

## Reglas de uso

- Titulares: una familia por titular; no mezclar didona, sans negra y serif gorda en la misma página (cada referencia usa una).
- Un solo rojo "protagonista" por par de páginas: `rojoIndice` en el índice, `rojoCintillo` en las secciones; el bordo `rojoTitular` solo en titulares sobre crema.
- Texto blanco solo sobre `gauchoTaller`, `azulRey`, `rojoCintillo`, `verdeAviso` o fotos oscuras.
- Las cajas negras, los recuadros amarillos y los sellos azules son rectángulos y círculos de colores planos, sin sombras ni degradados.
- Las fotos son siempre placeholders con rótulo "FOTO" hasta que se reemplazan en Canva.
- Contenido de ejemplo en lorem ipsum; no se copia texto, logos ni imágenes de BYTE ni de los avisos.

## Los 5 mandamientos de edición (para que Canva no se rompa)

1. Un párrafo es un cuadro de texto; las columnas son cuadros separados (no un solo cuadro cortado a mano).
2. Cada línea de regla, caja, sello y placeholder es una forma propia.
3. No hay textos convertidos a curvas ni páginas enteras como imagen (solo la tapa es una imagen, a propósito).
4. Los nombres de fuente son los de Google Fonts (familia + peso) y están incrustadas en el PDF.
5. Los colores son los de `tokens.json` (valores RGB planos, sin transparencias complicadas).
