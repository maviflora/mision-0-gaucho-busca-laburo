// Página mínima de mentira para probar src/scripts/portadasEnVideo.js en Node, sin navegador.
// Tiene el video del CV y las portadas: se les puede dar play, tocar el parlante y sacarlos de pantalla.

/** Un <video> de mentira: avisa 'play' y 'volumechange' como el de verdad. */
function crearVideo({ muted = false, conBotonDeSonido = false } = {}) {
  const escuchas = {};
  const avisar = (evento) => (escuchas[evento] ?? []).forEach((escucha) => escucha());
  const boton = conBotonDeSonido ? crearBoton() : null;
  let estaMudo = muted;

  return {
    paused: true,
    volume: 1,
    currentTime: 0,
    boton,
    parentElement: { querySelector: () => boton },
    get muted() { return estaMudo; },
    set muted(valor) {
      if (valor === estaMudo) return;
      estaMudo = valor;
      avisar('volumechange');
    },
    addEventListener: (evento, escucha) => (escuchas[evento] ??= []).push(escucha),
    play() {
      if (this.paused) {
        this.paused = false;
        avisar('play');
      }
      return Promise.resolve();
    },
    pause() { this.paused = true; },
  };
}

function crearBoton() {
  let alHacerClick = () => {};
  return {
    addEventListener: (_evento, escucha) => { alHacerClick = escucha; },
    setAttribute: () => {},
    click: () => alHacerClick(),
  };
}

let cargas = 0;

/** Arma la página, corre el script de nuevo sobre ella y devuelve sus videos. */
export async function cargarPaginaDeVideos({ movimientoReducido = false } = {}) {
  const videoDelCv = crearVideo();
  // Como en la web: las dos tarjetas de LABITCONF tienen parlante y la de Hackware no.
  const labitconf = crearVideo({ conBotonDeSonido: true });
  const otroLabitconf = crearVideo({ conBotonDeSonido: true });
  const hackware = crearVideo();
  const observadores = [];

  globalThis.matchMedia = () => ({ matches: movimientoReducido });
  globalThis.document = {
    querySelector: (selector) => (selector === '.video-del-cv video' ? videoDelCv : null),
    querySelectorAll: () => [labitconf, otroLabitconf, hackware],
  };
  globalThis.window = globalThis;
  globalThis.IntersectionObserver = class {
    constructor(alCambiar) {
      this.alCambiar = alCambiar;
      this.observados = new Set();
      observadores.push(this);
    }
    observe(video) { this.observados.add(video); }
  };

  cargas += 1;
  await import(`../src/scripts/portadasEnVideo.js?carga=${cargas}`);

  /** Simula que un video entra (true) o sale (false) de la pantalla. */
  const ponerALaVista = (video, estaALaVista) => {
    observadores
      .filter((observador) => observador.observados.has(video))
      .forEach((observador) => observador.alCambiar([{ target: video, isIntersecting: estaALaVista }]));
  };

  return { videoDelCv, labitconf, otroLabitconf, hackware, ponerALaVista };
}
