// Texto que se prende palabra por palabra mientras se scrollea (el "ScrollRevealText" de EVASION).
// El progreso va de 0 a 1 mientras el párrafo sube del 90 % al 10 % de la altura de la pantalla;
// una palabra se prende cuando el progreso supera su posición dentro del texto.
import { limitar, alScrollear, pidioMovimientoReducido } from './utilidades.js';

const frases = [...document.querySelectorAll('.frase-prende')].map((frase) => {
  const textoOriginal = frase.textContent.trim();
  const palabras = textoOriginal.split(' ');
  frase.setAttribute('aria-label', textoOriginal); // los lectores de pantalla leen la frase entera, no palabra por palabra
  frase.innerHTML = palabras
    .map((palabra, indice) => `<span class="palabra" aria-hidden="true">${palabra}${indice < palabras.length - 1 ? ' ' : ''}</span>`)
    .join('');
  return { frase, palabras: [...frase.querySelectorAll('.palabra')] };
});

if (!pidioMovimientoReducido()) {
  alScrollear(() => {
    for (const { frase, palabras } of frases) {
      const inicio = innerHeight * 0.9;
      const fin = innerHeight * 0.1;
      const progreso = limitar((inicio - frase.getBoundingClientRect().top) / (inicio - fin));
      palabras.forEach((palabra, indice) => palabra.classList.toggle('prendida', progreso > indice / palabras.length));
    }
  });
}
