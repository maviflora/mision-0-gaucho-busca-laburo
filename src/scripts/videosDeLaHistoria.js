// Videos de "Chusmeate quién soy" (specs/chusmeaQuienSoy.md): no arrancan solos. El botón los reproduce con sonido
// y deja los controles del navegador; al salir de la vista se pausan.
// Que suene un solo video a la vez en toda la página lo cuida portadasEnVideo.js.

// Con menos de un cuarto del video a la vista (se fue para un costado o para arriba) ya no se está mirando.
const PARTE_VISIBLE_MINIMA = 0.25;

const videosDeHistoria = document.querySelectorAll('video[data-video-de-historia]');

videosDeHistoria.forEach((video) => {
  const boton = video.parentElement.querySelector('[data-reproducir]');
  // También se puede arrancar desde los controles del navegador: ahí el botón sobra.
  video.addEventListener('play', () => { boton.hidden = true; });
  boton.addEventListener('click', () => {
    boton.hidden = true;
    video.controls = true;
    // El foco pasa al video para seguir con el teclado, sin que el navegador corra la galería para mostrarlo.
    video.focus({ preventScroll: true });
    // play() falla si el navegador bloquea la reproducción: vuelve el botón para intentar de nuevo.
    video.play().catch(() => { boton.hidden = false; });
  });
});

if ('IntersectionObserver' in window) {
  const observador = new IntersectionObserver((entradas) => {
    for (const { target: video, intersectionRatio: parteVisible } of entradas) {
      if (parteVisible < PARTE_VISIBLE_MINIMA) video.pause();
    }
  }, { threshold: PARTE_VISIBLE_MINIMA });
  videosDeHistoria.forEach((video) => observador.observe(video));
}
