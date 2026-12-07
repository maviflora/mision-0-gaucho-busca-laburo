# Omnibot 5402 "pelado" en STL (paso 1 de la matrioshka de Gaucho)

## Objetivo
Modelo 3D realista del Tomy Omnibot 5402 (sin poncho, sombrero ni escopeta), a tamaño real, hecho a mano
con las fotos de `docs/referencias3d/omnibot5402/` (no hay modelo descargable con licencia: ver más abajo).
Es la base sobre la que después se arma Gaucho y se parte en muñecas.

## Fuentes de las medidas
Escala sacada de las fotos de frente y lateral (≈0,45 mm por píxel) y verificada con las medidas del V&A
(390 alto × 340 ancho × 330 fondo).

| Parte | Medidas (mm) |
|---|---|
| Alto total | ≈ 360 (sin cúpula; con cúpula serían 390) |
| Ancho con las manos | ≈ 330 |
| Base | 276 ancho × 306 fondo, 79 de alto (zócalo + franja negra + cubierta en pendiente) |
| Torso | cilindro de ⌀200 atrás + bloque frontal de 158 de ancho, de z=79 a z=283 |
| Collar | ⌀208 con franja, donde apoyaba la cúpula |
| Ojos | 2 esferas ⌀50 separadas 72 mm en una caja de 118 de ancho |
| Placas de brazo | cápsulas de 81 × 172 × 33, a cada lado |
| Manos (pinzas) | cajas de 48 × 135 × 80 con hueco circular hacia afuera |

## Qué incluye el modelo (iteración 2: detalle fino)
- **Base:** zócalo, franja negra, cubierta en pendiente y **6 ruedas** (3 por lado) con tapa de eje; todo el robot va elevado 12 mm para que apoye en ellas.
- **Panel de programación:** marco, ventana del LCD, rótulos, botones T1/AL/T2/M, SET, dial TC, interruptor con corredera, 3 botones de programa y perilla de volumen con raya.
- **Casetera:** panel oscuro, ranura de la tapa con su botón, jack de micrófono, 6 teclas con símbolo grabado, fila de bloques inferior, botón naranja y **logo TOMY en relieve** (se lee bien de frente).
- **Frente y costados:** rejilla del parlante, tiras de agarre con ranuras a los lados del panel, ventanitas y ventilas en los costados del bloque.
- **Espalda:** tapa trasera con ranuras, 4 tornillos con su ranura, medallón y dos juntas que rodean el torso.
- **Collar:** anillos negro y rojo con ranura en el medio, y asiento de la cabeza.
- **Cabeza (iteración 3, según las fotos y la impresión de Mavi):** bloque en **cuña** de 112 × 110 mm, más alto adelante (361 mm) que atrás (334 mm); tope con costura central y 3 costuras transversales; lengüeta trasera; botón redondo con 2 anillos grabados en cada costado; al frente, marco claro del visor, placa oscura en estadio que une los dos ojos, **dos tubos de lente** con aro, cristal convexo liso (sin pelotitas de brillo, a pedido de Mavi) y la raya roja vertical en el medio. Sobre el asiento del collar hay anillos concéntricos.
- **Brazos:** articulación con collares, placa en píldora con la cara exterior hundida y la banda diagonal oscura, codo con costillas, mano con surcos, hueco circular con centro elevado y 4 tornillos, y **cordón de perlitas** (15 por lado).
No incluye: **la cúpula transparente (sacada a pedido de Mavi, queda la cabeza a la vista)**, antena, las texturas finas de la tapa trasera ni el V grabado de la base.

> Nota de medidas: las coordenadas del frente se midieron sobre las fotos (derecha de la foto = +x), pero el eje x del modelo tiene su +x a la izquierda de quien mira al robot de frente. Por eso los detalles asimétricos (LCD, botones, letras) se reflejan con `reflejar_x` y los tests de logo y LCD lo verifican.

## Salidas
`exports/omnibot5402/`: `omnibot5402_completo.stl` (todo unido en un sólido) y una STL por parte
(`base`, `torso`, `cabeza`, `brazoIzquierdo`, `brazoDerecho`), más vistas previas PNG comparadas con las fotos.

## Criterios de aceptación (`tests/test_omnibot_5402.py`)
1. El modelo completo es hermético (watertight) y con volumen positivo.
2. Alto 350–380 mm, ancho 320–345 mm, fondo 300–350 mm.
3. Es simétrico izquierda-derecha (centro de masa en x ≈ 0, ±2 mm).
4. Existen las 5 partes (sin cúpula), cada una hermética.
5. Los ojos están al frente (y positivo) y la cabeza es lo más alto del robot (nada la tapa).
6. El STL binario se escribe y se vuelve a leer con la misma cantidad de triángulos.
7. Seis ruedas bajo la base (contenidas en el sólido) y aire entre ellas.
8. Cordón de perlitas en cada brazo, todas dentro del sólido.
9. Logo TOMY en relieve: la T a la izquierda y la Y a la derecha vistas de frente, con aire entre letras.
10. LCD a la izquierda y botones a la derecha vistos de frente.
11. Tapa trasera con ranura vertical vacía y material macizo al lado, y 4 tornillos.
12. Detalle fino: más de 40 mil triángulos (antes eran ~20 mil).
13. Cabeza en cuña: tope más alto adelante que atrás, con costura central y lengüeta trasera.
14. Visor: cristal y aro de cada lente, raya roja entre los ojos y aire a su lado, placa oscura que une los ojos.
15. Botones laterales redondos con ranura circular entre anillos.
16. Cristales de las lentes lisos, sin pelotitas de brillo.

## Convenciones
Eje z arriba, frente del robot hacia +y, x a lo ancho, origen en el centro de la base sobre el piso.
