# Colección de figuritas de edición limitada

El brief de la colección define los textos y los primeros 17 acabados. La edición original agregó Wallbit con marco de titanio negro cepillado. Sus 18 PNG se conservan en `coleccionLimitada/archivo18/`. La edición anterior de 12 PNG, que incluye Misión Despertar, se conserva en `coleccionLimitada/archivo12/`. La colección vigente tiene 11 PNG de 1000 × 1400 píxeles con esquinas redondeadas y numeración NN/11.

| Archivo vigente en `coleccionLimitada/` | Número original |
| --- | --- |
| `figurita01_slaLive.png` | 01 |
| `figurita02_gauchomentaryHito.png` | 05 |
| `figurita03_elOrigenPeli.png` | 06 |
| `figurita04_gauchoAdventuresJuego.png` | 08 |
| `figurita05_sanGaucho.png` | 11 |
| `figurita06_creacionDelGaucho.png` | 12 |
| `figurita07_gauchoStudio.png` | 13 |
| `figurita08_merchOficial.png` | 14 |
| `figurita09_pixelArt.png` | 15 |
| `figurita10_laChinita.png` | 17 |
| `figurita11_wallbit.png` | 18 |

Los marcos generados con ImageGen se guardan como insumos separados y mantienen el número original en sus nombres. La composición aplica las imágenes fuente sin filtros y dibuja los rótulos con fuentes tipográficas. La figurita 10 usa una silueta y el aviso del brief. En la 08, el póster ampliado ocupa la abertura, el título se omite y el sello «Edición especial» se centra en su placa. Las otras 10 imprimen también «Edición limitada».

Las figuritas 01, 02, 04 y 05 usan los archivos oficiales de `fuentes/`. La 04 y la 09 usan vecino más cercano para preservar el píxel. La 05 usa `san_gaucho_estampita_nueva.png` completa, ajustada proporcionalmente dentro del marco de vitral.

La 01 conserva la mesa y los participantes del stream y recorta la franja de patrocinadores. La 02 prioriza el título y corta el logotipo inferior. La 03 llena la tarjeta recortando los lados del fotograma. La 07 recorta un rótulo de interfaz y parte de los márgenes grises de la captura. Su marco chaqueño combina cuero repujado, tiento trenzado, tejido de poncho y remaches envejecidos. La abertura crema mantiene las coordenadas `(103, 334, 897, 1078)`. El título y el sello usan Georgia negrita, con rótulos crema y acentos sol sobre el cuero. El marco anterior se conserva en `marcosLimitados/archivo/marco13_cromo.png`.

ImageGen generó un marco sin rótulos ni imágenes interiores para cada acabado indicado en el brief. La referencia de material para la 11 fue titanio negro cepillado con filo biselado, bandas finas y un chip dorado. La ilustración separada de la 11 muestra a Gaucho con sombrero de paja, poncho marrón y ojos rojos sosteniendo la tarjeta metálica. El script coloca el nombre de la tarjeta sobre su superficie.

Para regenerar, ejecutar `python tools/generarFiguritasLimitadas.py` desde el repositorio con Pillow, FFmpeg y las fuentes de Windows. Para probar, ejecutar `python -m unittest discover -s tests -p test_figuritas_limitadas.py`.
