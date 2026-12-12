// Carrusel de laburos: las flechas desplazan una ficha hacia cada lado.
const SEPARACION_ENTRE_FICHAS_EN_PX = 12; // el mismo gap que tiene .carrusel en el CSS

const carruselDeLaburos = document.querySelector('#carrusel');
const respetaMovimientoReducido = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('[data-carrusel]').forEach((botonFlecha) => {
  botonFlecha.addEventListener('click', () => {
    const direccion = Number(botonFlecha.dataset.carrusel); // -1 = anterior, 1 = siguiente
    const anchoDeUnaFicha = carruselDeLaburos.querySelector('.ficha').getBoundingClientRect().width + SEPARACION_ENTRE_FICHAS_EN_PX;
    carruselDeLaburos.scrollBy({
      left: direccion * anchoDeUnaFicha,
      behavior: respetaMovimientoReducido.matches ? 'auto' : 'smooth',
    });
  });
});
