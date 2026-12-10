// Lógica pura (sin DOM) de las animaciones del Hero y la navegación. Se prueba en Node:
// tests/animacionesYEasterEggs.test.mjs. El código que toca la página está en animacionesDelHero.js.
import { limitar } from './utilidades.js';

/**
 * Cuánto de la página se scrolleó, de 0 (arriba) a 1 (abajo del todo). Alimenta la barra de progreso de la nav.
 * Una página que entra entera en la pantalla no tiene recorrido: da 0 (así no se divide por cero).
 */
export function calcularProgresoDeScroll({ scrollY, alturaTotal, alturaDeVentana }) {
  const recorridoTotal = alturaTotal - alturaDeVentana;
  if (recorridoTotal <= 0) return 0;
  return limitar(scrollY / recorridoTotal);
}

/**
 * Id de la sección que cruza la línea de lectura (una altura en píxeles medida desde el tope de la página), o null.
 * @param {{id: string, arriba: number, abajo: number}[]} secciones posiciones absolutas de cada sección
 */
export function elegirSeccionActiva(secciones, lineaDeLectura) {
  const activa = secciones.find(({ arriba, abajo }) => arriba <= lineaDeLectura && lineaDeLectura < abajo);
  return activa ? activa.id : null;
}

/**
 * Cuánto se corre una capa según dónde está el mouse: 0 en el centro de la pantalla y `maximoEnPx` en los bordes
 * (con el signo del lado donde esté el mouse). Se usa para el parallax del Hero.
 */
export function calcularInclinacionPorMouse({ x, y, ancho, alto, maximoEnPx }) {
  const aLoLargo = (valor, tamano) => Math.max(-1, Math.min(1, (valor / tamano - 0.5) * 2)) * maximoEnPx;
  return { x: aLoLargo(x, ancho), y: aLoLargo(y, alto) };
}

// ---------------------------------------------------------------------------
// Galería "Lo que me dibujaron, renderizaron y estamparon": zoom in a pantalla completa, carrusel y zoom out
// ---------------------------------------------------------------------------
// Mientras se scrollea la sección, la galería pasa por tres tramos:
//   1) zoom in: la fila se agranda hasta que una foto ocupa toda la pantalla y la primera queda centrada;
//   2) carrusel: con el zoom puesto, la fila avanza hasta que la última foto queda centrada;
//   3) zoom out: la fila vuelve a su tamaño normal, mostrando el final de la fila.

/** Suaviza un avance de 0 a 1 para que el zoom arranque y frene despacio (curva "smoothstep"). */
const suavizar = (progreso) => progreso * progreso * (3 - 2 * progreso);

/** Valor entre `desde` y `hasta` según el avance (0 a 1). */
const mezclar = (desde, hasta, avance) => desde + (hasta - desde) * avance;

/**
 * Cuánto hay que agrandar la fila para que una foto ocupe todo el alto (o todo el ancho) de la pantalla sin recortarse.
 * Nunca achica: una foto que ya es más grande que la pantalla queda en 1.
 */
export function calcularZoomMaximoDeLaGaleria({ anchoDeLaFoto, altoDeLaFoto, anchoDeVentana, altoDeVentana }) {
  return Math.max(1, Math.min(anchoDeVentana / anchoDeLaFoto, altoDeVentana / altoDeLaFoto));
}

/** Dónde queda la fila (desplazamiento en píxeles) cuando la foto con centro en `centroDeLaFoto` está en el medio de la ventana. */
const desplazamientoParaCentrar = (centroDeLaFoto, anchoDeVentana) => centroDeLaFoto - anchoDeVentana / 2;

/**
 * Cuántos píxeles de scroll dura toda la animación: los dos zooms, más el recorrido de la fila con zoom puesto.
 * Con zoom, 1 píxel de fila se ve como `zoomMaximo` píxeles en pantalla, así que el carrusel necesita más scroll
 * para que la fila avance al mismo ritmo que el dedo o la rueda.
 */
export function calcularLargoDeScrollDeLaGaleria({ zoomMaximo, tramoDeZoom, centroDeLaPrimeraFoto, centroDeLaUltimaFoto }) {
  const recorridoEntreCentros = Math.max(0, centroDeLaUltimaFoto - centroDeLaPrimeraFoto);
  return tramoDeZoom + recorridoEntreCentros * zoomMaximo + tramoDeZoom;
}

/**
 * Cómo se ve la galería cuando ya se scrolleó `scrolleado` píxeles de la sección (se recorta al principio y al final).
 * @returns {{zoom: number, desplazamiento: number, progresoDelZoom: number}} `desplazamiento` es lo que se corre la fila
 *   hacia la izquierda; `progresoDelZoom` va de 0 (vista normal) a 1 (pantalla completa) y sirve para esconder el título.
 */
export function calcularEstadoDeLaGaleria({
  scrolleado, zoomMaximo, tramoDeZoom, desplazamientoSinZoomAlFinal, centroDeLaPrimeraFoto, centroDeLaUltimaFoto, anchoDeVentana,
}) {
  const desplazamientoConLaPrimeraCentrada = desplazamientoParaCentrar(centroDeLaPrimeraFoto, anchoDeVentana);
  const desplazamientoConLaUltimaCentrada = Math.max(
    desplazamientoConLaPrimeraCentrada,
    desplazamientoParaCentrar(centroDeLaUltimaFoto, anchoDeVentana),
  );
  const largoDelCarrusel = (desplazamientoConLaUltimaCentrada - desplazamientoConLaPrimeraCentrada) * zoomMaximo;
  const scrollLimitado = Math.max(0, scrolleado);

  let progresoDelZoom;
  let desplazamiento;
  if (scrollLimitado < tramoDeZoom) {
    progresoDelZoom = suavizar(scrollLimitado / tramoDeZoom);
    desplazamiento = mezclar(0, desplazamientoConLaPrimeraCentrada, progresoDelZoom);
  } else if (scrollLimitado < tramoDeZoom + largoDelCarrusel) {
    progresoDelZoom = 1;
    desplazamiento = mezclar(desplazamientoConLaPrimeraCentrada, desplazamientoConLaUltimaCentrada, (scrollLimitado - tramoDeZoom) / largoDelCarrusel);
  } else {
    const avanceDelZoomOut = Math.min(1, (scrollLimitado - tramoDeZoom - largoDelCarrusel) / tramoDeZoom);
    progresoDelZoom = 1 - suavizar(avanceDelZoomOut);
    desplazamiento = mezclar(desplazamientoSinZoomAlFinal, desplazamientoConLaUltimaCentrada, progresoDelZoom);
  }
  return { zoom: mezclar(1, zoomMaximo, progresoDelZoom), desplazamiento, progresoDelZoom };
}

/** Desde este progreso del zoom (0 a 1) se considera que la foto ya ocupa casi toda la pantalla. */
const PROGRESO_DEL_ZOOM_EN_PANTALLA_COMPLETA = 0.6;

/** ¿La galería está en pantalla completa? Sirve para esconder el header flotante mientras dura el zoom. */
export function galeriaEstaEnPantallaCompleta(progresoDelZoom) {
  return progresoDelZoom >= PROGRESO_DEL_ZOOM_EN_PANTALLA_COMPLETA;
}

// ---------------------------------------------------------------------------
// "Mis laburos": los 4 a la vista y después zoom a cada uno (specs/zoomDeLaburos.md)
// ---------------------------------------------------------------------------
// Largo de cada tramo, en unidades relativas de scroll.
const TRAMO_DE_VISTA_GENERAL = 0.6;   // al principio: los cuatro quietos
const TRAMO_DE_ACERCARSE = 0.5;
const TRAMO_DE_LECTURA = 0.9;         // a pantalla completa, con el relato
const TRAMO_DE_ALEJARSE = 0.4;

/** En qué punto de la pista (0 a 1) se está leyendo el laburo `indice`: la mitad de su tramo a pantalla completa. */
export function calcularProgresoDeLectura(indice, cantidad) {
  const porLaburo = TRAMO_DE_ACERCARSE + TRAMO_DE_LECTURA + TRAMO_DE_ALEJARSE;
  const hastaLaLectura = TRAMO_DE_VISTA_GENERAL + porLaburo * indice + TRAMO_DE_ACERCARSE + TRAMO_DE_LECTURA / 2;
  return hastaLaLectura / (TRAMO_DE_VISTA_GENERAL + porLaburo * cantidad);
}

/**
 * Qué laburo está enfocado y cuánto zoom tiene (0 = en la cuadrícula, 1 = a pantalla completa)
 * según el avance del scroll (0 a 1) por la pista.
 */
export function calcularZoomDeLaburos(progreso, cantidad) {
  const porLaburo = TRAMO_DE_ACERCARSE + TRAMO_DE_LECTURA + TRAMO_DE_ALEJARSE;
  const recorrido = limitar(progreso) * (TRAMO_DE_VISTA_GENERAL + porLaburo * cantidad) - TRAMO_DE_VISTA_GENERAL;
  if (recorrido <= 0) return { indice: 0, zoom: 0 };
  const indice = Math.min(cantidad - 1, Math.floor(recorrido / porLaburo));
  const dentro = recorrido - indice * porLaburo;
  const acercandose = dentro / TRAMO_DE_ACERCARSE;
  const alejandose = (porLaburo - dentro) / TRAMO_DE_ALEJARSE;
  return { indice, zoom: suavizar(limitar(Math.min(acercandose, alejandose))) };
}
