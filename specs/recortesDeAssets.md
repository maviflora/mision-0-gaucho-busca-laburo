# Spec: recorte y upscale de las fotos de Gaucho

## Objetivo
Las fotos de `assets/Gaucho/fotitos` estaban guardadas como capturas de pantalla de celular
(1179x2556, con barras de Instagram). Mavi mandó imágenes de "cómo tienen que quedar". Hay que
recortar cada captura a ese encuadre, reemplazar el archivo, y darle upscale a dos fotos:
San Gaucho (recortar márgenes y ampliar) y el cartel de neón de Paisanos (solo ampliar).

## Resultado final
| Archivo (en `assets/Gaucho/fotitos/`) | Medidas finales | Proporción (ancho/alto) | Tratamiento |
|---|---|---|---|
| `arte/do_it_for_him_thecualcaexperience.png` | 1147x1435 | 0,799 | recorte |
| `arte/gaucho_pixel_art_sombrero_y_saco.png` | 809x1106 | 0,731 | recorte |
| `arte/la_creacion_del_gaucho_dibujo_facundo_burgos.png` | 1158x1522 | 0,761 | recorte |
| `arte/merch_oficial_gaucho_omnibot_tomy_1984.png` | 1176x1421 | 0,828 | recorte |
| `arte/san_gaucho_estampita_patrono_del_codigo.jpeg` | 1242x1786 | 0,695 | recorte pegado a la estampita, enderezado por perspectiva y upscale x2 |
| `eventos/charla_fijacion_labitconf_gaucho_en_escenario.png` | 1043x1327 | 0,786 | recorte |
| `eventos/hackware_jurados_gaucho_devrel.png` | 925x984 | 0,940 | recorte |
| `fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png` | 895x889 | 1,007 | recorte |
| `fotos/gaucho_robot_cartel_neon_paisanos_bandera.png` | 7424x6552 | 1,133 | upscale x8 (de 928x819), intencional (Mavi, 06/12/2026); antes x2 (1856x1638) |
| `juego/gaucho_adventures_juego_sega_gonzalo_martinese.png` | 1164x1415 | 0,823 | recorte |

Nota sobre San Gaucho: la referencia de Mavi tiene proporción 0,717 y la estampita real, sin 8 px de
margen por lado, da 0,695. Se aceptó esa diferencia (tolerancia propia de 4 % en el test) porque
igualarla obligaría a cortar contenido o a dejar mantel a la vista.

## Método
1. **Recortes de capturas**: `tools/ubicarRecortes.py` ubica cada imagen de referencia de Mavi dentro
   de la captura original por template matching; las coordenadas resultantes quedan fijas en
   `CAJAS_DE_CAPTURAS` de `tools/recortarAssets.py`.
2. **Estampita**: se detecta la hoja clara contra el mantel oscuro (con apertura morfológica para
   ignorar las líneas del mantel), se enderezan las cuatro esquinas por transformación de
   perspectiva, se sacan 8 px de margen por lado y se amplía x2.
3. **Upscale**: modelo EDSR x2 (OpenCV `dnn_superres`, requiere `opencv-contrib-python-headless` 4.11;
   el 5.x no lee el `.pb`). El modelo completo no entra en memoria, así que se procesa por mosaicos de
   160 px con 12 px de superposición descartada para evitar costuras.

## Cómo reproducirlo
```
pip install opencv-contrib-python-headless==4.11.* numpy pillow
# modelo: https://github.com/Saafke/EDSR_Tensorflow/raw/master/models/EDSR_x2.pb
python tools/recortarAssets.py ruta/al/EDSR_x2.pb
node --test tests/recortesDeAssets.test.mjs
```
El script es idempotente: se saltea lo que ya tiene las medidas finales. San Gaucho tarda unos minutos
y el neón unos 15 minutos.

## Recuperar los originales
Los originales (capturas de 1179x2556, estampita de 1512x2016, neón de 928x819) están en el historial
de git: `git checkout HEAD -- <ruta>` (o `git checkout <commit> -- <ruta>`) y se vuelve a correr el script.

## Tests
`tests/recortesDeAssets.test.mjs` verifica proporción contra la referencia, que no siga siendo captura
de celular, ancho mínimo (sin pérdida de resolución) y que el neón mida exactamente el doble.

## Foto del hero para la web
El master del cartel de neón (PNG de 7424x6552, ~62 MB, hecho con un AI enhancer externo) se queda en `assets/` y es el que valida `tests/recortesDeAssets.test.mjs`. El hero no lo carga: usa `gaucho_robot_cartel_neon_paisanos_bandera_web.webp` (3712x3276, calidad 90), generada con `python tools/optimizarFotoDelHero.py` y referenciada en `src/data/fotosDelEscenario.js`. Test: `tests/fotoDelHeroWeb.test.mjs`. El respaldo de la foto anterior (1856x1638) está en `assets/Gaucho/fotitos/fotos/_upscale/`.

El original queda solo en el repo: `scripts/sincronizarAssets.mjs` no lo copia a `public/assets/` (ni `_upscale/`), y la web (hero y CV real) sirve la copia WebP.

## Foto de la camiseta en el collage (10/12/2026, pedido de Mavi)
En el collage de la portada, columna derecha arriba, la foto de la charla "Fijación" de LABITCONF se cambia por la de Gaucho con la camiseta rosa del Inter Miami. Solo cambia el collage: la foto de LABITCONF sigue en `assets/`.
- Copia web: `fotos/gaucho_camiseta_rosa_inter_miami_meetup_opencode_web.webp` (1067x1600, 0,12 MB), generada por `tools/optimizarFotoDelHero.py` desde `archivoDeEventos/meetup-opencode/2026-09-28_meetup-opencode_42.jpg` (idéntica a la que pasó Mavi).
- Encuadre: la foto es vertical y el marco no, así que `fotosDelEscenario.js` le da `encuadre: '62% 64%'` (object-position) y `Hero.astro` lo aplica en el `style` de las fotos de los costados que lo tengan. Revisado en 1890x875, 1280x800 y 390x780.
- Test: `tests/fotoCamisetaDelCollage.test.mjs`.

## Cambio del 10/12/2026: la portada usa un retrato nítido (pedido de Mavi)
La portada deja el cartel de neón y muestra `archivoDeEventos/taller-y-sesiones/2026-09-03_taller-y-sesiones_23.jpg` (2048x1366, foto real, sin tocar ni agrandar). La web sirve `fotos/gaucho_retrato_ojos_encendidos_taller_web.webp` (2048x1366, calidad 90), generada con `python tools/optimizarFotoDelHero.py`. El encuadre propio de la portada está en `src/styles/global.css` (`[data-escenario="hero"]`). El cartel de neón sigue en la llamada de la entrevista y en el CV, así que lo que dicen abajo las secciones anteriores sobre "el hero" y el neón es historia. Test: `tests/fotoDelHeroWeb.test.mjs`.

## Cambio del 07/12/2026: la web vuelve a la foto original (pedido de Mavi)
La web sirve la foto ORIGINAL del cartel de neón (1856x1638, `fotos/_upscale/..._original_respaldo.png`, idéntica a la de git antes del upscale x8), no el master mejorado con IA. Las dos copias salen de ella sin agrandarla: el WebP del hero queda en 1856x1638 (`tools/optimizarFotoDelHero.py`, 0,13 MB) y el JPEG de la oficina en 1600x1412 (`scripts/generarCopiasLivianas.py`). El master de 62 MB queda intacto. Para volver a la versión mejorada: cambiar `FOTO_DE_ORIGEN` por `FOTO_MASTER_MEJORADO` en `tools/optimizarFotoDelHero.py`, la ruta en `scripts/generarCopiasLivianas.py`, y volver a correr los dos scripts y `node scripts/sincronizarAssets.mjs`.

## Collage de la portada: 4 fotos de Gaucho con la comunidad (10/12/2026, pedido de Mavi)
Las 4 fotos de los costados del collage pasan a ser fotos reales de Gaucho con gente. Reemplazan a la campera, el afiche de jurados, la camiseta sola y el render 3D (esas fotos siguen en `assets/` y en las otras secciones). La foto central no cambia.

| Lugar | Copia web (`fotitos/comunidad/`) | Original (`archivoDeEventos/`) |
|---|---|---|
| izquierda arriba | `gaucho_con_equipo_de_hackware_web.webp` | `hackware/2026-09-06_hackware_27.jpg` |
| izquierda abajo | `gaucho_en_la_charla_de_react_ba_web.webp` | `react-ba/2026-09-18_react-ba_35.jpg` |
| derecha arriba | `gaucho_con_la_meetup_de_opencode_web.webp` | `meetup-opencode/2026-09-28_meetup-opencode_43.jpg` |
| derecha abajo | `gaucho_en_brazos_en_hackware_web.webp` | `hackware/2026-09-06_hackware_28.jpg` |

- Copias de 1600 px de ancho como máximo y menos de 350 KB, generadas con `python tools/optimizarFotoDelHero.py`, sin agrandar ni retocar.
- Encuadre (`object-position`) en las fotos donde Gaucho no está en el medio: en celu el marco es 4:5 y el recorte centrado lo dejaría al borde.
- Test: `tests/fotosDeComunidadDelCollage.test.mjs` (reemplaza a `fotoCamisetaDelCollage.test.mjs`).
