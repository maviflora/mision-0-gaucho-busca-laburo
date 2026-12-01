# Brief: colección completa de figuritas (estilo "Foil especial")

Decisión de Mavi (29/11/2026): se elige la **variante 4** (`variantes/variante4_foilEspecial.png`) como estilo de toda la colección. Hay que producir **las 17 figuritas** de "Comunidad e historia" con ese mismo marco, y que se vean como una colección homogénea.

## Estilo (idéntico a la variante 4)

Abrir y copiar `variantes/variante4_foilEspecial.png`: marco holográfico plateado con patrón de rombos y platillos/sombreros, borde con franja 80s, **ventana central** con la imagen, banda azul abajo con el título, línea de frase, crédito y grupo, número en caja amarilla abajo a la derecha, sello arriba a la derecha. Mismo tamaño (1000 × 1400 px), mismo sistema de composición.

- Para que sea homogénea, **reusar el mismo proceso de la variante 4** (marco generado una vez + composición directa de imagen y textos). Dejar el script de composición en `tools/generarFiguritasColeccion.py`, comentado y legible, para poder regenerar si cambia un texto o una foto.
- **Paleta**: solo la de `docs/designKits/paletas.md` (`#0B0F14`, `#0A2B46`, `#133A51`, `#F4E2C4`, `#E8C69D`, `#F3462E`, `#FF6A55`, `#EAA540`, `#74ACDF`, `#F28409`, `#523823`, `#000320`); plateado/holográfico solo como brillo. Sin lima.
- Texto en español, sin emojis, **exactamente** el de la tabla (no inventar ni reescribir). Revisar letra por letra.
- No copiar logos ni marcas de Pokémon, FIFA ni Panini.

## Las 17 figuritas

Sello arriba a la derecha según el grupo: Historia = **"Hito"**, Pelis y juegos = **"Estreno"**, Arte de fans = **"Edición especial"**, la 17 = **"Por descubrir"**.

Columnas: nº · grupo · título · línea 2 · línea 3 · imagen de la ventana.

| Nº | Grupo | Título | Línea 2 | Línea 3 | Imagen de la ventana |
|---|---|---|---|---|---|
| 01 | Historia | SLA Live, Ep. 10. | 12/08/2026 | Mi historia | Ilustración de Gaucho (ver abajo), con un micrófono de estudio |
| 02 | Historia | Gaucho: El Origen. | 18/08/2026 | Mi historia | Ilustración de Gaucho, con claqueta de cine |
| 03 | Historia | Gaucho Adventures | 26/08/2026 | Mi historia | Ilustración de Gaucho, con un cartucho y un joystick de Megadrive |
| 04 | Historia | Misión Despertar. | 10/09/2026 | Mi historia | Ilustración de Gaucho "despertando": ojos rojos encendiéndose, rodeado de pantallas y cables |
| 05 | Historia | Gauchomentary, Ep. 1. | 30/10/2026 | Mi historia | Ilustración de Gaucho con una cámara de documental |
| 06 | Pelis y juegos | Gaucho: El Origen | Mi peli · 18/08/2026 | Pelis y juegos | Fotograma real de `assets/Gaucho/videitos/gaucho_precuela_el_origen_x.mp4` (ffmpeg está en `C:\ProgramData\chocolatey\bin\ffmpeg`); elegir uno nítido en el que se vea a Gaucho |
| 07 | Pelis y juegos | Gauchomentary | Mi documental · 30/10/2026 | Pelis y juegos | Fotograma real de `assets/Gaucho/videitos/gaucho_youtube_el_robot_de_los_80s_que_cobro_vida.mp4`, nítido y con Gaucho |
| 08 | Pelis y juegos | Gaucho Adventures | Mi juego · Sega Megadrive | Pelis y juegos | Ilustración de Gaucho en pixel art 16 bits sobre una pantalla de juego (distinta de las fotos de la 09 y 10) |
| 09 | Arte de fans | Gaucho Adventures | Mi portada | Gonzalo Martinese | `assets/Gaucho/fotitos/juego/gaucho_adventures_juego_sega_gonzalo_martinese.png` |
| 10 | Arte de fans | Press start | Dale, jugá | En la ofi | `assets/Gaucho/fotitos/juego/gaucho_junto_a_tv_gaucho_adventures_press_start.png` |
| 11 | Arte de fans | San Gaucho | Mi estampita | Patrono del código | `assets/Gaucho/fotitos/arte/san_gaucho_estampita_patrono_del_codigo.jpeg` |
| 12 | Arte de fans | La creación del Gaucho | Me dibujó a birome | Facundo Burgos | `assets/Gaucho/fotitos/arte/la_creacion_del_gaucho_dibujo_facundo_burgos.png` (ya existe en la variante 4; reusarla tal cual salvo el número y el sello) |
| 13 | Arte de fans | GauchoStudio | Me renderizaron | Versión chaqueña | `assets/Gaucho/fotitos/render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png` |
| 14 | Arte de fans | Merch oficial | Mi póster | 11/09/2026 | `assets/Gaucho/fotitos/arte/merch_oficial_gaucho_omnibot_tomy_1984.png` |
| 15 | Arte de fans | Pixel art | Mi retrato 16-bit | Sombrero y saco | `assets/Gaucho/fotitos/arte/gaucho_pixel_art_sombrero_y_saco.png` |
| 16 | Arte de fans | Do it for him | Mi tarjeta | @thecualcaexperience | `assets/Gaucho/fotitos/arte/do_it_for_him_thecualcaexperience.png` |
| 17 | Arte de fans | Mavi y la chinita | Estampita | Falta la foto | **Sin foto**: la ventana muestra una silueta oscura de la estampita y un signo de pregunta grande, con el texto "Acá va la foto con la chinita (todavía no está)". No inventar ninguna foto de ninguna persona. |

En las filas 09 a 16 y 12 la imagen es una **foto real**: usarla tal cual (recortada o encuadrada sin deformar), nunca redibujada. Si una foto no es vertical, encuadrarla con `contain` o recorte sin perder lo importante, y avisar.

## Ilustraciones de Gaucho (01 a 05 y 08)

Gaucho = el Omnibot 5402 con sombrero de paja, poncho marrón y escopeta, como en `assets/Gaucho/fotitos/render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png`, `assets/Gaucho/fotitos/arte/merch_oficial_gaucho_omnibot_tomy_1984.png` y `opciones/estilo4_foilEspecial.png`. Mismo personaje en todas (mismos ojos rojos, mismo sombrero y poncho), estilo ilustración limpia sobre fondo de color de la paleta, sin texto dentro de la ilustración.

## Entrega

- 17 PNG en `docs/designKits/propuestas/comunidad/figuritas/coleccion/`, nombradas `figurita01_slaLive.png`, `figurita02_elOrigenHito.png`, `figurita03_gauchoAdventuresHito.png`, `figurita04_misionDespertar.png`, `figurita05_gauchomentaryHito.png`, `figurita06_elOrigenPeli.png`, `figurita07_gauchomentaryDoc.png`, `figurita08_gauchoAdventuresJuego.png`, `figurita09_portada.png`, `figurita10_pressStart.png`, `figurita11_sanGaucho.png`, `figurita12_creacionDelGaucho.png`, `figurita13_gauchoStudio.png`, `figurita14_merchOficial.png`, `figurita15_pixelArt.png`, `figurita16_doItForHim.png`, `figurita17_laChinita.png`.
- El script `tools/generarFiguritasColeccion.py`.
- No modificar ningún otro archivo del repo (ni `opciones/`, ni `variantes/`, ni `src/`).
- Al terminar, listar los archivos y marcar: texto deformado, fotogramas elegidos de los videos (cuál y en qué segundo) y cualquier foto que haya tenido que recortarse.
