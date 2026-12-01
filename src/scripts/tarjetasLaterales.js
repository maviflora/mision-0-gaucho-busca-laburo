// Dos tarjetas que entran desde los costados sobre una palabra gigante (la sección "Meet Alpine & Forest" de EVASION).
// La pista mide 200 % de alto y el escenario es sticky: el progreso va de 0 a 1 en el 100 % de scroll sobrante.
// Una tarjeta viene de -100 % (izquierda) y la otra de +100 % (derecha) hasta quedar en su lugar; la palabra se desvanece.
import { limitar, alScrollear, pidioMovimientoReducido } from './utilidades.js';

const pista = document.querySelector('.cartas-pista');

if (pista && !pidioMovimientoReducido()) {
  const tarjetaIzquierda = pista.querySelector('[data-lado="izq"]');
  const tarjetaDerecha = pista.querySelector('[data-lado="der"]');
  const palabraDeFondo = pista.querySelector('.palabra-detras-caja');

  alScrollear(() => {
    const recorridoDisponible = pista.offsetHeight - innerHeight;
    const progreso = limitar(-pista.getBoundingClientRect().top / recorridoDisponible);
    const traslacionIzquierda = (1 - progreso) * -100; // la tarjeta de la izquierda viene de -100 %
    const traslacionDerecha = (1 - progreso) * 100; // la de la derecha, de +100 %
    tarjetaIzquierda.style.transform = `translate3d(${traslacionIzquierda}%, 0, 0)`;
    tarjetaDerecha.style.transform = `translate3d(${traslacionDerecha}%, 0, 0)`;
    palabraDeFondo.style.opacity = 1 - progreso; // la palabra se va a medida que las tarjetas se juntan
  });
}
