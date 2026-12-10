// "Mis laburos": primero se ven los 4 en cuadrícula y, al scrollear, cada uno se agranda y despliega su relato
// (specs/zoomDeLaburos.md). La pista es alta y el escenario sticky; este script mueve la tarjeta enfocada y le pasa
// al CSS cuánto zoom tiene (--zoom, de 0 a 1). Sin JS, con movimiento reducido o en pantallas muy bajas queda la
// grilla de siempre, con "Cómo fue" para tocar.
import { limitar, alScrollear, pidioMovimientoReducido } from './utilidades.js';
import { calcularZoomDeLaburos, calcularProgresoDeLectura } from './logicaDeAnimaciones.js';

const ALTO_MINIMO_DE_PANTALLA = 560;  // más bajo que esto (celu apaisado) el relato no entra
const SEPARACION_ENTRE_TARJETAS = 16;
const ZOOM_DONDE_APARECE_EL_RELATO = 0.85; // debe coincidir con la opacidad de .en-foco en global.css

const pista = document.querySelector('[data-zoom-de-laburos]');

if (pista && !pidioMovimientoReducido()) {
  const cuadricula = pista.querySelector('.features');
  const tarjetas = [...pista.querySelectorAll('.feature')];
  const pantallaAlta = matchMedia(`(min-height: ${ALTO_MINIMO_DE_PANTALLA}px)`);
  let indiceAnterior = null; // la tarjeta que estaba enfocada, para silenciarla cuando deja de estarlo

  /** El lugar de la tarjeta `indice` en la cuadrícula de 2 × 2. */
  const lugarEnLaCuadricula = (indice, ancho, alto) => {
    const anchoDeTarjeta = (ancho - SEPARACION_ENTRE_TARJETAS) / 2;
    const altoDeTarjeta = (alto - SEPARACION_ENTRE_TARJETAS) / 2;
    return {
      left: (indice % 2) * (anchoDeTarjeta + SEPARACION_ENTRE_TARJETAS),
      top: Math.floor(indice / 2) * (altoDeTarjeta + SEPARACION_ENTRE_TARJETAS),
      width: anchoDeTarjeta,
      height: altoDeTarjeta,
    };
  };

  /** Apaga el sonido de una portada que dejó de estar enfocada. */
  const silenciar = (tarjeta) => tarjeta.querySelector('[data-sonido-de-portada][aria-pressed="true"]')?.click();

  const actualizar = () => {
    if (!pista.classList.contains('con-zoom')) return;
    const recorrido = pista.offsetHeight - innerHeight;
    const progreso = limitar(-pista.getBoundingClientRect().top / recorrido);
    const { indice, zoom } = calcularZoomDeLaburos(progreso, tarjetas.length);
    const ancho = cuadricula.clientWidth;
    const alto = cuadricula.clientHeight;
    const indiceEnfocado = zoom > 0 ? indice : null;

    tarjetas.forEach((tarjeta, posicion) => {
      const estaEnfocada = posicion === indiceEnfocado;
      const avance = estaEnfocada ? zoom : 0;
      const lugar = lugarEnLaCuadricula(posicion, ancho, alto);
      const entero = { left: 0, top: 0, width: ancho, height: alto };
      for (const medida of ['left', 'top', 'width', 'height']) {
        tarjeta.style[medida] = `${lugar[medida] + (entero[medida] - lugar[medida]) * avance}px`;
      }
      tarjeta.style.setProperty('--zoom', avance);
      tarjeta.style.zIndex = estaEnfocada ? 2 : 1;
      // Las demás se apagan mientras la enfocada crece. No usan `inert`: el teclado tiene que poder llegar a ellas
      tarjeta.style.opacity = estaEnfocada ? 1 : 1 - zoom;
      tarjeta.style.pointerEvents = !estaEnfocada && zoom > 0.5 ? 'none' : '';

      const muestraElRelato = avance > ZOOM_DONDE_APARECE_EL_RELATO;
      tarjeta.classList.toggle('en-foco', muestraElRelato);
      tarjeta.querySelector('.relato').open = muestraElRelato;
      // El relato que se scrolleó por dentro vuelve arriba, así el título no queda corrido
      if (!muestraElRelato) tarjeta.querySelector('.feature-texto').scrollTop = 0;
    });

    if (indiceAnterior !== null && indiceAnterior !== indiceEnfocado) silenciar(tarjetas[indiceAnterior]);
    indiceAnterior = indiceEnfocado;
  };

  /** Prende o apaga el zoom según el alto de la pantalla (cambia al girar el celular). */
  const acomodarAlAlto = () => {
    pista.classList.toggle('con-zoom', pantallaAlta.matches);
    if (!pantallaAlta.matches) {
      tarjetas.forEach((tarjeta) => {
        tarjeta.removeAttribute('style');
        tarjeta.classList.remove('en-foco');
        tarjeta.querySelector('.relato').open = false;
      });
    }
    actualizar();
  };

  // Con teclado: al llegar a algo de una tarjeta, scrollea hasta donde ese laburo se lee a pantalla completa
  tarjetas.forEach((tarjeta, posicion) => {
    tarjeta.addEventListener('focusin', ({ target }) => {
      if (!pista.classList.contains('con-zoom') || !target.matches(':focus-visible')) return;
      if (tarjeta.classList.contains('en-foco')) return;
      const arribaDeLaPista = pista.getBoundingClientRect().top + scrollY;
      const recorrido = pista.offsetHeight - innerHeight;
      const destino = arribaDeLaPista + calcularProgresoDeLectura(posicion, tarjetas.length) * recorrido;
      scrollTo({ top: destino, behavior: 'instant' });
    });
  });

  pantallaAlta.addEventListener('change', acomodarAlAlto);
  acomodarAlAlto();
  alScrollear(actualizar);
}
