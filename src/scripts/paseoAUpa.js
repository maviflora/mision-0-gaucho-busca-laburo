// Segunda aparición de Gaucho y la chinita, en el pie de la página (spec: specs/animacionesYEasterEggs.md, E6).
// La coreografía está en logicaDelPaseoAUpa.js; acá solo se dibuja lo que ella dice, cuadro a cuadro.
import { pidioMovimientoReducido } from './utilidades.js';
import { dibujarPixelArt, SPRITES_DEL_ENCUENTRO } from './logicaDeEasterEggs.js';
import { calcularEscenaDelPaseoAUpa } from './logicaDelPaseoAUpa.js';

const pista = document.getElementById('paseo-a-upa');

/** El elemento de un integrante del dúo y la última pose dibujada (para no rehacer el SVG en cada cuadro). */
function buscarIntegrante(nombre) {
  return { nombre, elemento: pista.querySelector(`[data-integrante="${nombre}"]`), poseDibujada: 'frente' };
}

/** Pone a un integrante donde dice la escena. El CSS lee estas variables y data-mirando-a. */
function dibujarIntegrante(integrante, estado) {
  const { style, dataset } = integrante.elemento;
  style.left = `${estado.posicionX}%`;
  style.setProperty('--desplazamiento', `${estado.desplazamientoX}px`);
  style.setProperty('--altura', `${estado.altura}px`);
  style.setProperty('--inclinacion', `${estado.inclinacion}deg`);
  dataset.mirandoA = estado.mirandoA;
  if (estado.pose !== integrante.poseDibujada) {
    const sprite = SPRITES_DEL_ENCUENTRO[integrante.nombre];
    // Datos fijos del repo (nada de la persona que visita): seguro con innerHTML. El tamaño en pantalla lo pone el CSS.
    integrante.elemento.innerHTML = dibujarPixelArt(sprite.poses[estado.pose], sprite.paleta, 1);
    integrante.poseDibujada = estado.pose;
  }
}

/** Corre el paseo con requestAnimationFrame hasta que los dos salen de pantalla. */
function correrElPaseo() {
  const chinita = buscarIntegrante('chinita');
  const gaucho = buscarIntegrante('gaucho');
  const instanteDeInicio = performance.now();

  function dibujarCuadro(instanteActual) {
    const escena = calcularEscenaDelPaseoAUpa(Math.max(0, instanteActual - instanteDeInicio));
    dibujarIntegrante(chinita, escena.chinita);
    dibujarIntegrante(gaucho, escena.gaucho);
    pista.classList.toggle('en-escena', !escena.terminada);
    if (!escena.terminada) requestAnimationFrame(dibujarCuadro);
  }
  requestAnimationFrame(dibujarCuadro);
}

// Arranca cuando la pista del pie se ve entera, una sola vez por visita.
if (pista && 'IntersectionObserver' in window && !pidioMovimientoReducido()) {
  const observador = new IntersectionObserver((entradas) => {
    if (!entradas.some((entrada) => entrada.isIntersecting)) return;
    observador.disconnect();
    correrElPaseo();
  }, { threshold: 0.9 });
  observador.observe(pista);
}
