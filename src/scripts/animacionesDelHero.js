// Animaciones de la navegación y del Hero (spec: specs/animacionesYEasterEggs.md). La lógica de cálculo está en
// logicaDeAnimaciones.js (se prueba en Node); acá solo se leen y se escriben cosas de la página.
import { alScrollear, pidioMovimientoReducido } from './utilidades.js';
import { calcularProgresoDeScroll, elegirSeccionActiva, calcularInclinacionPorMouse } from './logicaDeAnimaciones.js';

// Cuánto se mueve la foto de Gaucho (en px) cuando el mouse llega al borde de la pantalla.
const MAXIMO_DE_PARALLAX_EN_PX = 18;
// La sección "actual" es la que cruza esta fracción de la altura de la pantalla (35 % desde arriba).
const FRACCION_DE_LA_LINEA_DE_LECTURA = 0.35;

const barraDeProgreso = document.querySelector('.nav-progreso');
const enlacesConSeccion = [...document.querySelectorAll('.nav-links a[data-seccion]')];
const seccionesDeLaNav = enlacesConSeccion
  .map((enlace) => document.getElementById(enlace.dataset.seccion))
  .filter(Boolean);

/** Llena la barra fina de la nav según cuánto se scrolleó (se muestra como escala horizontal: barato para el navegador). */
function actualizarBarraDeProgreso() {
  const progreso = calcularProgresoDeScroll({
    scrollY,
    alturaTotal: document.documentElement.scrollHeight,
    alturaDeVentana: innerHeight,
  });
  barraDeProgreso?.style.setProperty('--progreso', String(progreso));
}

/** Marca en la nav (con aria-current) el link de la sección que se está mirando. */
function actualizarLinkActivo() {
  const posiciones = seccionesDeLaNav.map((seccion) => {
    const { top, bottom } = seccion.getBoundingClientRect();
    return { id: seccion.id, arriba: top + scrollY, abajo: bottom + scrollY };
  });
  const idActivo = elegirSeccionActiva(posiciones, scrollY + innerHeight * FRACCION_DE_LA_LINEA_DE_LECTURA);
  for (const enlace of enlacesConSeccion) {
    if (enlace.dataset.seccion === idActivo) enlace.setAttribute('aria-current', 'true');
    else enlace.removeAttribute('aria-current');
  }
}

alScrollear(() => {
  actualizarBarraDeProgreso();
  actualizarLinkActivo();
});

// Parallax: la foto de Gaucho sigue al mouse. Solo con mouse de verdad (no en celu) y sin movimiento reducido.
const fotoQueReaccionaAlMouse = document.querySelector('[data-reacciona-al-mouse]');
if (fotoQueReaccionaAlMouse && !pidioMovimientoReducido() && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', (evento) => {
    if (scrollY > innerHeight * 1.5) return; // el Hero ya quedó lejos: no gasta cuentas en vano
    const { x, y } = calcularInclinacionPorMouse({ x: evento.clientX, y: evento.clientY, ancho: innerWidth, alto: innerHeight, maximoEnPx: MAXIMO_DE_PARALLAX_EN_PX });
    fotoQueReaccionaAlMouse.style.setProperty('--mouse-x', `${-x}px`);
    fotoQueReaccionaAlMouse.style.setProperty('--mouse-y', `${-y}px`);
  }, { passive: true });
}
