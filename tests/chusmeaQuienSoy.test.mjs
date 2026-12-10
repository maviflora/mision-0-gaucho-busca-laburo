// Carrusel "Chusmeate quién soy". Spec: specs/chusmeaQuienSoy.md (parte "Componente").
// Lee las fuentes (no dist/) y corre los scripts de verdad contra una página de mentira, sin navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...ruta) => readFileSync(join(RAIZ_DEL_REPO, ...ruta), 'utf8');
/** Los tests de scripts importan el mismo archivo varias veces: el número fuerza a que se vuelva a ejecutar. */
let cargas = 0;
const correrScript = (nombre) => import(`../src/scripts/${nombre}?carga=${(cargas += 1)}`);

// ---------- Componente y página ----------

test('la sección va entre el hero y el perfil', () => {
  const pagina = leer('src', 'pages', 'index.astro');
  assert.match(pagina, /import ChusmeaQuienSoy from '\.\.\/components\/ChusmeaQuienSoy\.astro';/);
  assert.match(pagina, /<Hero \/>\s*<ChusmeaQuienSoy \/>\s*<Perfil \/>/);
});

test('es una galería horizontal con su título y los datos de la historia', () => {
  const componente = leer('src', 'components', 'ChusmeaQuienSoy.astro');
  assert.match(componente, /<section class="galeria" id="chusmeate" data-galeria-horizontal/);
  assert.match(componente, /<h2 class="galeria-titulo"[^>]*>Chusmeate quién soy\.<\/h2>/);
  assert.match(componente, /import \{ historiaDeGaucho \} from '\.\.\/data\/historiaDeGaucho\.js';/);
  for (const clase of ['galeria-escenario', 'galeria-zoom', 'galeria-fila', 'galeria-item', 'pildora-foto']) {
    assert.ok(componente.includes(clase), `falta la clase ${clase}`);
  }
  for (const campo of ['textoAlternativo', 'pie', 'fecha', 'url', 'encuadre', 'entera', 'poster']) {
    assert.match(componente, new RegExp(`\\.${campo}\\b`), `no usa el campo ${campo}`);
  }
});

test('los videos no cargan ni arrancan solos y tienen un botón de reproducir con nombre', () => {
  const componente = leer('src', 'components', 'ChusmeaQuienSoy.astro');
  const etiqueta = componente.match(/<video[\s\S]*?><\/video>/)?.[0] ?? '';
  for (const atributo of ['data-video-de-historia', 'preload="none"', 'playsinline', 'poster=', 'aria-label=']) {
    assert.ok(etiqueta.includes(atributo), `falta ${atributo}`);
  }
  assert.doesNotMatch(etiqueta, /autoplay|\bmuted\b|\bloop\b/);
  assert.match(componente, /<button[^>]*type="button"[^>]*data-reproducir[^>]*aria-label=\{`Reproducir video: /);
  assert.match(componente, /import '\.\.\/scripts\/videosDeLaHistoria\.js';/);
  assert.match(componente, /import '\.\.\/scripts\/galeriaHorizontal\.js';/);
});

test('el CSS deja el video como una foto, esconde el botón usado y no tapa los controles con el pie', () => {
  const css = leer('src', 'styles', 'global.css');
  assert.match(css, /\.galeria-item video\s*{[^}]*object-fit:\s*cover/);
  assert.match(css, /\.galeria-item--entera video\s*{[^}]*object-fit:\s*contain/);
  assert.match(css, /\.boton-de-reproducir\[hidden\]\s*{[^}]*display:\s*none/);
  assert.match(css, /\.galeria-item--video \.pildora-foto\s*{[^}]*top:[^}]*bottom:\s*auto/, 'abajo van los controles nativos');
  const reglasNuevas = css.match(/^\.(boton-de-reproducir|galeria-item--(historia|video))[^{]*{[^}]*}/gm) ?? [];
  assert.ok(reglasNuevas.length >= 3);
  for (const regla of reglasNuevas) assert.doesNotMatch(regla, /#[0-9a-f]{3,8}\b/i, 'solo colores de la paleta');
});

// ---------- Videos de la historia (videosDeLaHistoria.js) ----------

/** Un <video> de mentira con su botón: avisa 'play' y 'volumechange' como el de verdad. */
function crearVideo({ muted = false, playFalla = false } = {}) {
  const escuchas = {};
  let alHacerClick = () => {};
  const boton = {
    hidden: false,
    addEventListener: (_evento, escucha) => { alHacerClick = escucha; },
    setAttribute: () => {},
    click: () => alHacerClick(),
  };
  return {
    paused: true,
    controls: false,
    muted,
    volume: 1,
    boton,
    parentElement: { querySelector: () => boton },
    addEventListener: (evento, escucha) => (escuchas[evento] ??= []).push(escucha),
    focus() {},
    play() {
      if (playFalla) return Promise.reject(new Error('bloqueado'));
      if (this.paused) {
        this.paused = false;
        (escuchas.play ?? []).forEach((escucha) => escucha());
      }
      return Promise.resolve();
    },
    pause() { this.paused = true; },
  };
}

/** Prepara un IntersectionObserver de mentira y devuelve cómo avisarle cuánto se ve un video. */
function simularObservador() {
  const observadores = [];
  globalThis.window = globalThis;
  globalThis.IntersectionObserver = class {
    constructor(alCambiar) { this.alCambiar = alCambiar; this.observados = new Set(); observadores.push(this); }
    observe(elemento) { this.observados.add(elemento); }
  };
  return (video, parteVisible) => observadores
    .filter((observador) => observador.observados.has(video))
    .forEach((observador) => observador.alCambiar([{ target: video, intersectionRatio: parteVisible, isIntersecting: parteVisible > 0 }]));
}

async function cargarVideosDeLaHistoria(videos) {
  const mostrar = simularObservador();
  globalThis.document = { querySelectorAll: (selector) => (selector === 'video[data-video-de-historia]' ? videos : []) };
  await correrScript('videosDeLaHistoria.js');
  return mostrar;
}

test('al tocar reproducir arranca con sonido, aparecen los controles y se va el botón', async () => {
  const video = crearVideo();
  await cargarVideosDeLaHistoria([video]);
  assert.equal(video.paused, true, 'no arranca solo');
  video.boton.click();
  assert.equal(video.paused, false);
  assert.equal(video.muted, false);
  assert.equal(video.controls, true);
  assert.equal(video.boton.hidden, true);
});

test('si el navegador no deja reproducir, vuelve el botón', async () => {
  const video = crearVideo({ playFalla: true });
  await cargarVideosDeLaHistoria([video]);
  video.boton.click();
  await new Promise((listo) => setImmediate(listo));
  assert.equal(video.boton.hidden, false);
});

test('se pausa al salir de la vista', async () => {
  const video = crearVideo();
  const mostrar = await cargarVideosDeLaHistoria([video]);
  video.boton.click();
  mostrar(video, 0.9);
  assert.equal(video.paused, false);
  mostrar(video, 0.1);
  assert.equal(video.paused, true);
});

// ---------- Un solo video sonando en toda la página (portadasEnVideo.js) ----------

test('suena un solo video: historia, portadas y CV se cortan entre sí', async () => {
  const [videoDelCv, portada, historia, otraHistoria] = [crearVideo(), crearVideo({ muted: true }), crearVideo(), crearVideo()];
  simularObservador();
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.document = {
    querySelector: (selector) => (selector === '.video-del-cv video' ? videoDelCv : null),
    querySelectorAll: (selector) => (selector === 'video[data-video-de-historia]' ? [historia, otraHistoria] : [portada]),
  };
  await correrScript('portadasEnVideo.js');

  videoDelCv.play();
  historia.play();
  assert.equal(videoDelCv.paused, true, 'la historia corta el CV');
  otraHistoria.play();
  assert.equal(historia.paused, true, 'una historia corta a la otra');
  videoDelCv.play();
  assert.equal(otraHistoria.paused, true, 'el CV corta la historia');
  historia.play();
  portada.muted = false;
  portada.play();
  assert.equal(historia.paused, true, 'una portada con sonido corta la historia');
});

// ---------- Dos galerías (galeriaHorizontal.js) ----------

/** Una sección .galeria de mentira: `top` es dónde está respecto de la ventana. */
function crearGaleria() {
  const crearFoto = (offsetLeft) => ({ offsetLeft, offsetWidth: 450, offsetHeight: 560 });
  const partes = {
    '.galeria-escenario': { dataset: {} },
    '.galeria-titulo': { style: {} },
    '.galeria-zoom': { style: {}, offsetTop: 100, offsetHeight: 560 },
    '.galeria-fila': { style: {}, scrollWidth: 2000, querySelectorAll: () => [crearFoto(24), crearFoto(1500)] },
  };
  const galeria = {
    top: 5000,
    style: {},
    partes,
    querySelector: (selector) => partes[selector],
    getBoundingClientRect: () => ({ top: galeria.top }),
  };
  return galeria;
}

async function cargarGalerias({ movimientoReducido = false } = {}) {
  const galerias = [crearGaleria(), crearGaleria()];
  const clasesDelHeader = new Set();
  const alScroll = [];
  const header = { classList: { toggle: (clase, poner) => (poner ? clasesDelHeader.add(clase) : clasesDelHeader.delete(clase)) } };
  Object.assign(globalThis, {
    innerWidth: 1000,
    innerHeight: 800,
    matchMedia: () => ({ matches: movimientoReducido }),
    addEventListener: (evento, escucha) => { if (evento === 'scroll') alScroll.push(escucha); },
    document: {
      querySelectorAll: (selector) => (selector === '.galeria' ? galerias : []),
      querySelector: (selector) => (selector === '.nav-pildora' ? header : galerias[0]),
    },
  });
  await correrScript('galeriaHorizontal.js');
  const scrollear = () => alScroll.forEach((escucha) => escucha());
  const headerEscondido = () => clasesDelHeader.has('oculto-por-pantalla-completa');
  return { galerias, scrollear, headerEscondido };
}

test('las dos galerías se animan y el header se esconde si cualquiera está en pantalla completa', async () => {
  const { galerias, scrollear, headerEscondido } = await cargarGalerias();
  const EN_PANTALLA_COMPLETA = -600; // pasó todo el tramo de zoom in (70 % de 800 px)
  for (const galeria of galerias) assert.equal(galeria.partes['.galeria-escenario'].dataset.conZoom, 'true');
  assert.equal(headerEscondido(), false);

  for (const galeria of galerias) {
    galeria.top = EN_PANTALLA_COMPLETA;
    scrollear();
    assert.equal(headerEscondido(), true, 'la otra galería, que está lejos, no lo vuelve a mostrar');
    galeria.top = 5000;
    scrollear();
    assert.equal(headerEscondido(), false);
  }
});

test('con movimiento reducido ninguna galería se anima', async () => {
  const { galerias } = await cargarGalerias({ movimientoReducido: true });
  for (const galeria of galerias) {
    assert.equal(galeria.partes['.galeria-escenario'].dataset.conZoom, undefined);
    assert.equal(galeria.style.height, undefined);
  }
});

// ---------- Arreglos de la revisión ----------

test('con movimiento reducido la fila se puede deslizar con el dedo', () => {
  assert.match(leer('src', 'styles', 'global.css'), /\.galeria-fila \{ overflow-x: auto;[^}]*touch-action: auto;/);
});

test('si el video arranca desde los controles del navegador, el botón propio no queda encima', () => {
  assert.match(leer('src', 'scripts', 'videosDeLaHistoria.js'), /addEventListener\('play', \(\) => \{ boton\.hidden = true; \}\)/);
});

test('los videos de la historia se ven enteros, sin recortar', async () => {
  const { historiaDeGaucho } = await import('../src/data/historiaDeGaucho.js');
  for (const momento of historiaDeGaucho.filter(({ tipo }) => tipo === 'video')) {
    assert.equal(momento.entera, true, momento.src);
  }
});
