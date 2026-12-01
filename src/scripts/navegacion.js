// Nav en píldora (el "Header" de EVASION): transparente con letras claras sobre la foto del hero y sólida
// después de 50 px de scroll. En celu, el botón de menú abre y cierra un desplegable con los links.
import { alScrollear } from './utilidades.js';

const nav = document.querySelector('.nav-pildora');
const botonDelMenu = document.querySelector('.nav-menu-boton');
const menu = document.querySelector('#nav-menu');

alScrollear(() => nav.classList.toggle('sobre-foto', !(scrollY > 50)));

/** Abre o cierra el menú de celu y deja el botón y el aria-expanded en sintonía. */
function mostrarMenu(abierto) {
  menu.hidden = !abierto;
  botonDelMenu.setAttribute('aria-expanded', String(abierto));
  botonDelMenu.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
  botonDelMenu.textContent = abierto ? '×' : '☰';
}

botonDelMenu.addEventListener('click', () => mostrarMenu(menu.hidden));
menu.querySelectorAll('a').forEach((enlace) => enlace.addEventListener('click', () => mostrarMenu(false)));
