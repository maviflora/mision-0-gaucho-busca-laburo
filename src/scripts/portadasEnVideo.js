// Portadas en video de "Mis laburos" (specs/portadaEnVideoHackware.md): arrancan mudas al entrar en pantalla y se
// pausan al salir. Con movimiento reducido no arrancan solas. Las que tienen botón de parlante pueden sonar.
// Acá también se cuida que suene un solo video a la vez, contando el del CV (specs/videoDelCv.md) y los de
// "Chusmeate quién soy" (specs/chusmeaQuienSoy.md).
import { pidioMovimientoReducido } from './utilidades.js';

const videosDePortada = document.querySelectorAll('video[data-portada-en-video]');
const videoDelCv = document.querySelector('.video-del-cv video');
const videosDeHistoria = document.querySelectorAll('video[data-video-de-historia]');
const botonDeSonidoDe = (video) => video.parentElement.querySelector('[data-sonido-de-portada]');

/** Prende o apaga el sonido de una portada y deja su botón acorde (si no tiene botón, no hace nada). */
function ponerSonido(video, conSonido) {
  const boton = botonDeSonidoDe(video);
  if (!boton) return;
  video.muted = !conSonido;
  boton.setAttribute('aria-pressed', String(conSonido));
  boton.setAttribute('aria-label', conSonido ? 'Silenciar' : 'Activar sonido');
  // Con movimiento reducido el video solo se movía porque sonaba: al enmudecer se frena.
  if (!conSonido && pidioMovimientoReducido()) video.pause();
}

/** True si el video se está escuchando: una portada muda en loop se mueve, pero no suena. */
const estaSonando = (video) => !video.paused && !video.muted && video.volume > 0;

/** Deja sonando solo a `elQueSuena`: pausa el video del CV y los de la historia, y enmudece las demás portadas. */
function callarLosDemas(elQueSuena) {
  if (videoDelCv && videoDelCv !== elQueSuena) videoDelCv.pause();
  videosDeHistoria.forEach((video) => {
    if (video !== elQueSuena) video.pause();
  });
  videosDePortada.forEach((portada) => {
    if (portada !== elQueSuena) ponerSonido(portada, false);
  });
}

videosDePortada.forEach((video) => {
  video.muted = true; // el atributo muted no siempre alcanza para que el navegador deje arrancar solo
  botonDeSonidoDe(video)?.addEventListener('click', () => {
    const conSonido = video.muted;
    ponerSonido(video, conSonido);
    if (!conSonido) return;
    video.currentTime = 0; // para escuchar la frase entera
    video.play().catch(() => {});
  });
});

// 'play' avisa cuando arranca y 'volumechange' cuando le sacan el mudo mientras ya andaba (controles del CV).
[...videosDePortada, ...videosDeHistoria, videoDelCv].filter(Boolean).forEach((video) => {
  const avisarSiSuena = () => {
    if (estaSonando(video)) callarLosDemas(video);
  };
  video.addEventListener('play', avisarSiSuena);
  video.addEventListener('volumechange', avisarSiSuena);
});

if ('IntersectionObserver' in window) {
  const arrancanSolas = !pidioMovimientoReducido();
  const observador = new IntersectionObserver((entradas) => {
    for (const { target: video, isIntersecting: estaALaVista } of entradas) {
      if (!estaALaVista) {
        video.pause();
        ponerSonido(video, false);
      } else if (arrancanSolas) {
        // play() falla si el navegador bloquea la reproducción (modo ahorro): queda la imagen, no es un error.
        video.play().catch(() => {});
      }
    }
  });
  videosDePortada.forEach((video) => observador.observe(video));

  // El video del CV solo se pausa al salir: nunca arranca solo, porque tiene audio.
  if (videoDelCv) {
    new IntersectionObserver(([{ isIntersecting: estaALaVista }]) => {
      if (!estaALaVista) videoDelCv.pause();
    }).observe(videoDelCv);
  }
}
