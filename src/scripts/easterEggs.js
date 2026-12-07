// Los 5 easter eggs de la web (spec: specs/animacionesYEasterEggs.md). La lógica de cada uno está en
// logicaDeEasterEggs.js (se prueba en Node); acá solo se conectan con la página.
import { pidioMovimientoReducido } from './utilidades.js';
import {
  CANTIDAD_DE_TOQUES_PARA_MODO_OMNIBOT,
  COMBINACION_DE_FLECHAS,
  COMBINACION_DE_PALABRA,
  crearCheckDeRobot,
  crearDetectorDeClicsRapidos,
  crearDetectorDeCombinacion,
  crearDetectorDeInactividad,
  elegirGagDeCafe,
  calcularEscenaDelSaludo,
  dibujarPixelArt,
  SPRITES_DEL_ENCUENTRO,
  TAMANO_DEL_PIXEL_DEL_SPRITE,
} from './logicaDeEasterEggs.js';

const MILISEGUNDOS_SIN_ACTIVIDAD_PARA_DORMIRSE = 20 * 1000;
const MILISEGUNDOS_QUE_DURA_EL_AVISO = 5 * 1000;
const MILISEGUNDOS_QUE_DURA_EL_SACUDON = 600;
const MILISEGUNDOS_QUE_SE_VE_EL_TILDE_FALLIDO = 900;
// Mientras haya una videollamada con Gaucho, la persona habla sin mover el mouse: ahí no se duerme.
const FASES_DE_LLAMADA_EN_CURSO = ['conectando', 'enLlamada', 'modoRespaldo'];

const aviso = document.getElementById('aviso-de-modo');
let temporizadorDelAviso = null;

/** Muestra un aviso arriba a la derecha un rato y lo saca solo. */
function mostrarAviso(texto) {
  aviso.textContent = texto;
  aviso.classList.add('visible');
  clearTimeout(temporizadorDelAviso);
  temporizadorDelAviso = setTimeout(() => aviso.classList.remove('visible'), MILISEGUNDOS_QUE_DURA_EL_AVISO);
}

/** Sacude toda la página un instante (si la persona no pidió menos movimiento). */
function sacudirLaPagina() {
  if (pidioMovimientoReducido()) return;
  document.body.classList.add('sacudiendo');
  setTimeout(() => document.body.classList.remove('sacudiendo'), MILISEGUNDOS_QUE_DURA_EL_SACUDON);
}

// --- 1. Check "no soy un robot": triple clic en el logo de la nav ---
const dialogoDelCheck = document.getElementById('check-de-robot');
const casillaDelCheck = document.getElementById('check-de-robot-casilla');
const mensajeDelCheck = document.getElementById('check-de-robot-mensaje');
const checkDeRobot = crearCheckDeRobot();

/** Deja el check como nuevo y lo abre. */
function abrirElCheckDeRobot() {
  checkDeRobot.reiniciar();
  casillaDelCheck.checked = false;
  casillaDelCheck.disabled = false;
  mensajeDelCheck.textContent = 'Marcá la casilla para continuar.';
  if (typeof dialogoDelCheck.showModal === 'function' && !dialogoDelCheck.open) dialogoDelCheck.showModal();
}

const detectorDeClicsEnElLogo = crearDetectorDeClicsRapidos({ cantidad: 3, ventanaEnMs: 1500, alCompletar: abrirElCheckDeRobot });
document.querySelector('[data-logo]')?.addEventListener('click', () => detectorDeClicsEnElLogo.hizoClic());
casillaDelCheck.addEventListener('change', () => {
  if (!casillaDelCheck.checked) return;
  const { exito, mensaje } = checkDeRobot.intentar();
  mensajeDelCheck.textContent = mensaje;
  if (exito) {
    casillaDelCheck.disabled = true;
  } else {
    // El tilde se ve un instante y se desmarca: Gaucho "no pasó" la verificación.
    setTimeout(() => { casillaDelCheck.checked = false; }, MILISEGUNDOS_QUE_SE_VE_EL_TILDE_FALLIDO);
  }
});
document.getElementById('check-de-robot-cerrar').addEventListener('click', () => dialogoDelCheck.close());

// --- 2. Sin batería: 20 segundos sin tocar nada ---
const pantallaSinBateria = document.getElementById('pantalla-sin-bateria');
const sala = document.getElementById('sala-videollamada');
const hayLlamadaEnCurso = () => FASES_DE_LLAMADA_EN_CURSO.includes(sala?.dataset.fase);

const detectorDeInactividad = crearDetectorDeInactividad({
  milisegundos: MILISEGUNDOS_SIN_ACTIVIDAD_PARA_DORMIRSE,
  alDormir: () => {
    if (hayLlamadaEnCurso()) {
      detectorDeInactividad.huboActividad(); // en plena llamada no se duerme: vuelve a contar
      return;
    }
    pantallaSinBateria.hidden = false;
  },
  alDespertar: () => {
    pantallaSinBateria.hidden = true;
    sacudirLaPagina();
    mostrarAviso('¡Presente! Me quedé sin batería un ratito.');
  },
});
for (const tipoDeEvento of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart']) {
  addEventListener(tipoDeEvento, () => detectorDeInactividad.huboActividad(), { passive: true });
}
detectorDeInactividad.huboActividad();

// --- 3. La chinita y Gaucho se cruzan al llegar a "Mi historia, versión corta": caminan, paran, se saludan y siguen ---
const pasoDelOmnibot = document.getElementById('paso-del-omnibot');
const tituloDeLaHistoria = document.getElementById('mi-historia'); // "Mi historia, versión corta": acá se encuentran

/** Los elementos de un personaje del encuentro y la última pose que se dibujó (para no redibujar el SVG en cada cuadro). */
function buscarPersonajeDelEncuentro(nombre) {
  const elemento = pasoDelOmnibot.querySelector(`[data-personaje="${nombre}"]`);
  return {
    nombre,
    elemento,
    contenedorDelSprite: elemento.querySelector('.sprite-del-encuentro'),
    globo: elemento.querySelector('[data-globo]'),
    poseDibujada: 'frente',
  };
}

/** Dibuja en pantalla lo que dice la escena para un personaje: dónde está, hacia dónde mira y qué pose tiene. */
function dibujarPersonajeDelEncuentro(personaje, estado, hayGlobo) {
  personaje.elemento.style.left = `${estado.posicionX}%`;
  personaje.elemento.dataset.mirandoA = estado.mirandoA; // el CSS da vuelta el sprite cuando camina hacia la izquierda
  personaje.elemento.dataset.pose = estado.pose; // el CSS hace saltitos cuando camina
  if (estado.pose !== personaje.poseDibujada) {
    const sprite = SPRITES_DEL_ENCUENTRO[personaje.nombre];
    personaje.contenedorDelSprite.innerHTML = dibujarPixelArt(sprite.poses[estado.pose], sprite.paleta, TAMANO_DEL_PIXEL_DEL_SPRITE[personaje.nombre]);
    personaje.poseDibujada = estado.pose;
  }
  personaje.globo.dataset.visible = String(hayGlobo);
}

/** Corre el encuentro cuadro a cuadro con requestAnimationFrame hasta que los dos salen de pantalla. */
function correrElEncuentro() {
  const chinita = buscarPersonajeDelEncuentro('chinita');
  const gaucho = buscarPersonajeDelEncuentro('gaucho');
  const instanteDeInicio = performance.now();
  pasoDelOmnibot.classList.add('en-escena');

  function dibujarCuadro(instanteActual) {
    const escena = calcularEscenaDelSaludo(instanteActual - instanteDeInicio);
    dibujarPersonajeDelEncuentro(chinita, escena.chinita, escena.dialogo === 'chinita');
    dibujarPersonajeDelEncuentro(gaucho, escena.gaucho, escena.dialogo === 'gaucho');
    if (escena.terminada) {
      pasoDelOmnibot.classList.remove('en-escena');
      return;
    }
    requestAnimationFrame(dibujarCuadro);
  }
  requestAnimationFrame(dibujarCuadro);
}

if (tituloDeLaHistoria && 'IntersectionObserver' in window && !pidioMovimientoReducido()) {
  const observador = new IntersectionObserver((entradas) => {
    if (!entradas.some((entrada) => entrada.isIntersecting)) return;
    observador.disconnect(); // una sola vez por visita
    correrElEncuentro();
  }, { threshold: 1 });
  observador.observe(tituloDeLaHistoria);
}

// --- 4. Máquina de café: cada clic, un gag distinto ---
const cafetera = document.querySelector('[data-cafetera]');
let clicsEnLaCafetera = 0;
cafetera?.addEventListener('click', () => {
  const { onomatopeya, texto } = elegirGagDeCafe(clicsEnLaCafetera);
  clicsEnLaCafetera += 1;
  cafetera.classList.remove('explota');
  void cafetera.offsetWidth; // reinicia la animación si se hace clic de nuevo enseguida
  cafetera.classList.add('explota');
  sacudirLaPagina();
  mostrarAviso(`${onomatopeya} ${texto}`);
});

// --- 5. Código secreto: modo Omnibot (↑↑↓↓ o escribir "gaucho" en compu; 5 toques a la foto del Hero en celular) ---
function alternarModoOmnibot() {
  const activado = document.body.classList.toggle('modo-omnibot');
  mostrarAviso(activado ? 'Modo Omnibot 5402 activado. Ojos en rojo.' : 'Modo Omnibot desactivado. Volvemos a la normalidad.');
}
const detectoresDeTeclas = [COMBINACION_DE_FLECHAS, COMBINACION_DE_PALABRA].map((combinacion) => crearDetectorDeCombinacion(combinacion, alternarModoOmnibot));
addEventListener('keydown', (evento) => {
  // Si la persona está escribiendo en un formulario, la palabra "gaucho" no debe activar nada
  if (evento.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
  detectoresDeTeclas.forEach((detector) => detector.apretoTecla(evento.key));
});
const detectorDeToquesEnLaFoto = crearDetectorDeClicsRapidos({ cantidad: CANTIDAD_DE_TOQUES_PARA_MODO_OMNIBOT, ventanaEnMs: 2000, alCompletar: alternarModoOmnibot });
document.querySelector('[data-reacciona-al-mouse]')?.addEventListener('click', () => detectorDeToquesEnLaFoto.hizoClic());
