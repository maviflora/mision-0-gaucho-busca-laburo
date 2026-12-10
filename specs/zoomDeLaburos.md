# Zoom a cada laburo con el scroll

Pedido de Mavi (10/12/2026): en la sección de los 4 laburos, primero se ven los cuatro y después, al scrollear,
se hace zoom a cada uno desplegando los detalles.

## Cómo funciona
- La cuadrícula 2 × 2 queda fija en pantalla (pista de 600svh, escenario sticky).
- Tramos: vista general, y por cada laburo en orden: acercarse, leer a pantalla completa, volver a la cuadrícula.
- A pantalla completa se despliega "Cómo fue" (problema, qué hice, cómo terminó, lo confirmado) y el link.
  En pantallas de 1024 px o más el relato va al costado de la foto; en celular, abajo.
- El laburo que deja de estar enfocado se silencia.
- El párrafo bajo el título dice "Scrolleá y te cuento el problema, qué hice y cómo terminó."
  (aprobado por Mavi el 10/12/2026; antes invitaba a tocar "Cómo fue").
- Sin JavaScript, con movimiento reducido o con menos de 560 px de alto queda la grilla de antes.

Código: `src/scripts/zoomDeLaburos.js`, `calcularZoomDeLaburos` en `src/scripts/logicaDeAnimaciones.js`,
reglas `.con-zoom` en `src/styles/global.css`.

## Criterios de aceptación (`tests/zoomDeLaburos.test.mjs`)
1. Empieza con los 4 sin zoom y termina igual.
2. Hace zoom a cada laburo en orden y se queda un tramo a pantalla completa.
3. El zoom es continuo y solo se cambia de laburo con los cuatro a la vista.
4. El HTML trae la pista, el escenario y las 4 tarjetas.
5. El párrafo bajo el título invita a scrollear.

## Ajustes tras la revisión
- Con teclado, al llegar a un link o botón de una tarjeta la pista scrollea hasta leer ese laburo (`tests/zoomDeLaburosTeclado.test.mjs`).
- El sonido se apaga solo en la tarjeta que pierde el foco, el relato vuelve arriba al salir y el zoom se prende o apaga al girar el celular.
