// La portada festeja si en la última llamada contrataron a Gaucho (specs/felicidadDeContratacion.md).
import { leerFelicidad, olvidarFelicidad } from './felicidadDeContratacion.js';

const festejo = document.querySelector('[data-festejo]');

function mostrarSiEstaFeliz() {
  const felicidad = leerFelicidad();
  festejo.hidden = !felicidad;
  document.body.classList.toggle('gaucho-feliz', Boolean(felicidad));
  if (felicidad) {
    festejo.querySelector('[data-quien-contrato]').textContent = felicidad.empresa || 'Alguien';
  }
}

if (festejo) {
  festejo.querySelector('[data-cerrar-festejo]').addEventListener('click', () => {
    olvidarFelicidad();
    mostrarSiEstaFeliz();
  });
  addEventListener('storage', mostrarSiEstaFeliz);  // la llamada terminó en otra pestaña
  addEventListener('pageshow', mostrarSiEstaFeliz); // volvió con "atrás" desde la llamada
  mostrarSiEstaFeliz();
}
