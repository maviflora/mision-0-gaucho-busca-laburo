// Galerías horizontales con zoom (la "GallerySection" de EVASION): "Chusmeate quién soy" y "Lo que me dibujaron,
// renderizaron y estamparon". Cada .galeria se mide y se mueve por su cuenta.
// Al llegar a la sección el escenario queda fijo (sticky) y, mientras se baja, pasan tres tramos:
//   1) zoom in: la fila se agranda hasta que una foto ocupa toda la pantalla,
//   2) carrusel: con el zoom puesto, la fila avanza de foto en foto hasta la última,
//   3) zoom out: la fila vuelve a su tamaño y se sigue de largo.
// Las cuentas (cuánto zoom, cuánto se corre la fila) están en logicaDeAnimaciones.js, donde se prueban en Node.
import { alScrollear, pidioMovimientoReducido } from './utilidades.js';
import {
  calcularEstadoDeLaGaleria,
  calcularLargoDeScrollDeLaGaleria,
  calcularZoomMaximoDeLaGaleria,
  galeriaEstaEnPantallaCompleta,
} from './logicaDeAnimaciones.js';

// Cada zoom dura 70 % de la altura de la pantalla de scroll: lo bastante largo para verse, lo bastante corto para no cansar.
const FRACCION_DE_PANTALLA_POR_ZOOM = 0.7;

// El header flotante se esconde mientras alguna galería está en pantalla completa (la regla CSS hace el fade).
const headerFlotante = document.querySelector('.nav-pildora');
const galeriasEnPantallaCompleta = new Set();

/** Anota cómo está una galería y actualiza el header: una que está lejos no puede mostrarlo si otra lo tapa. */
function avisarAlHeader(seccion, estaEnPantallaCompleta) {
  if (estaEnPantallaCompleta) galeriasEnPantallaCompleta.add(seccion);
  else galeriasEnPantallaCompleta.delete(seccion);
  headerFlotante?.classList.toggle('oculto-por-pantalla-completa', galeriasEnPantallaCompleta.size > 0);
}

/** Mide una galería y la anima con el scroll. */
function prepararGaleria(seccion) {
  const escenario = seccion.querySelector('.galeria-escenario');
  const titulo = seccion.querySelector('.galeria-titulo');
  const capaDelZoom = seccion.querySelector('.galeria-zoom');
  const fila = seccion.querySelector('.galeria-fila');
  const fotos = [...fila.querySelectorAll('.galeria-item')];

  /** Medidas de la galería sin zoom (se vuelven a tomar si cambia el tamaño de la ventana). */
  let medidas = null;

  const medirGaleria = () => {
    const primeraFoto = fotos[0];
    const ultimaFoto = fotos[fotos.length - 1];
    medidas = {
      zoomMaximo: calcularZoomMaximoDeLaGaleria({
        anchoDeLaFoto: primeraFoto.offsetWidth,
        altoDeLaFoto: primeraFoto.offsetHeight,
        anchoDeVentana: innerWidth,
        altoDeVentana: innerHeight,
      }),
      tramoDeZoom: innerHeight * FRACCION_DE_PANTALLA_POR_ZOOM,
      desplazamientoSinZoomAlFinal: Math.max(0, fila.scrollWidth - innerWidth),
      centroDeLaPrimeraFoto: primeraFoto.offsetLeft + primeraFoto.offsetWidth / 2,
      centroDeLaUltimaFoto: ultimaFoto.offsetLeft + ultimaFoto.offsetWidth / 2,
      anchoDeVentana: innerWidth,
      // Para que la foto agrandada quede en el medio de la pantalla, la fila también sube o baja hasta el centro vertical.
      centroVerticalDeLaFila: capaDelZoom.offsetTop + capaDelZoom.offsetHeight / 2,
    };
    // La sección mide una pantalla (el escenario fijo) más todo el scroll que dura la animación.
    seccion.style.height = `${innerHeight + calcularLargoDeScrollDeLaGaleria(medidas)}px`;
  };

  const mover = () => {
    const scrolleado = -seccion.getBoundingClientRect().top;
    const { zoom, desplazamiento, progresoDelZoom } = calcularEstadoDeLaGaleria({ ...medidas, scrolleado });
    const subidaParaCentrar = (innerHeight / 2 - medidas.centroVerticalDeLaFila) * progresoDelZoom;
    capaDelZoom.style.transform = `translate3d(0, ${subidaParaCentrar}px, 0) scale(${zoom})`;
    fila.style.transform = `translate3d(${-desplazamiento}px, 0, 0)`;
    titulo.style.opacity = String(1 - progresoDelZoom); // el título se va mientras la foto llena la pantalla
    avisarAlHeader(seccion, galeriaEstaEnPantallaCompleta(progresoDelZoom));
  };

  const remedirYMover = () => { medirGaleria(); mover(); };

  medirGaleria();
  addEventListener('resize', medirGaleria);
  addEventListener('load', remedirYMover); // con las fotos cargadas el ancho real de la fila ya es el definitivo
  alScrollear(mover);
  escenario.dataset.conZoom = 'true';
}

if (!pidioMovimientoReducido()) document.querySelectorAll('.galeria').forEach(prepararGaleria);
