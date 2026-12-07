import { SPRITES_GENERADOS } from './spritesDelEncuentro.js';

// Lógica pura (sin DOM) de los 5 easter eggs de la web (spec: specs/animacionesYEasterEggs.md). Se prueba en Node:
// tests/animacionesYEasterEggs.test.mjs. El código que toca la página está en easterEggs.js.

// ---------------------------------------------------------------------------
// Easter egg 2: Gaucho se queda sin batería si nadie toca nada
// ---------------------------------------------------------------------------

/** Fases de la sala de videollamada en las que Gaucho NO se duerme: la persona está en la previa, conectando o hablando con él. */
export const FASES_DONDE_GAUCHO_NO_SE_DUERME = ['lobby', 'conectando', 'enLlamada', 'modoRespaldo'];

/**
 * Dice si Gaucho puede quedarse sin batería según la fase de la sala (el `data-fase` de #sala-videollamada).
 * Sin sala (página principal, fase undefined) o con la llamada terminada puede dormirse; con la sala abierta, nunca.
 */
export const gauchoPuedeDormirse = (fase) => !FASES_DONDE_GAUCHO_NO_SE_DUERME.includes(fase);

/**
 * Avisa cuando pasó `milisegundos` sin actividad (`alDormir`) y cuando vuelve la actividad (`alDespertar`).
 * `puedeDormirse` (opcional) se consulta justo antes de dormir: si dice false, no se duerme y se vuelve a contar,
 * sin pasar por `alDespertar` (así no hay sacudón ni aviso de "¡Presente!" en plena videollamada).
 * `programar` y `cancelar` son setTimeout y clearTimeout; se inyectan para poder probarlo con un reloj de mentira.
 */
export function crearDetectorDeInactividad({ milisegundos, alDormir, alDespertar, puedeDormirse = () => true, programar = setTimeout, cancelar = clearTimeout }) {
  let estaDormido = false;
  let temporizador = null;
  function programarElSueno() {
    cancelar(temporizador);
    temporizador = programar(() => {
      if (!puedeDormirse()) {
        programarElSueno(); // hay videollamada abierta: no se duerme, vuelve a contar
        return;
      }
      estaDormido = true;
      alDormir();
    }, milisegundos);
  }
  return {
    /** Llamar con cada movimiento del mouse, tecla, toque o scroll. */
    huboActividad() {
      if (estaDormido) {
        estaDormido = false;
        alDespertar();
      }
      programarElSueno();
    },
    detener() {
      cancelar(temporizador);
      temporizador = null;
    },
  };
}

// ---------------------------------------------------------------------------
// Easter egg 5: código secreto (modo Omnibot)
// ---------------------------------------------------------------------------

/** Dos códigos fáciles en compu: cuatro flechas, o escribir la palabra "gaucho". */
export const COMBINACION_DE_FLECHAS = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown'];
export const COMBINACION_DE_PALABRA = ['g', 'a', 'u', 'c', 'h', 'o'];

/** En el celular no hay teclado: se activa tocando rápido la foto de Gaucho del Hero esta cantidad de veces. */
export const CANTIDAD_DE_TOQUES_PARA_MODO_OMNIBOT = 5;

/** Las letras se comparan sin importar mayúsculas (con Bloq Mayús la B y la A llegan en mayúscula). */
const normalizarTecla = (tecla) => (tecla.length === 1 ? tecla.toLowerCase() : tecla);

/**
 * Llama a `alCompletar` cuando las últimas teclas apretadas son exactamente `secuencia`.
 * Mira siempre las últimas N teclas, así una flecha de más al principio no rompe la combinación.
 */
export function crearDetectorDeCombinacion(secuencia, alCompletar) {
  let ultimasTeclas = [];
  return {
    apretoTecla(tecla) {
      ultimasTeclas = [...ultimasTeclas, normalizarTecla(tecla)].slice(-secuencia.length);
      if (ultimasTeclas.length === secuencia.length && ultimasTeclas.every((t, indice) => t === secuencia[indice])) {
        ultimasTeclas = [];
        alCompletar();
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Easter egg 1: el check "no soy un robot" (triple clic en el logo)
// ---------------------------------------------------------------------------

/** Llama a `alCompletar` cuando hubo `cantidad` clics dentro de `ventanaEnMs`. */
export function crearDetectorDeClicsRapidos({ cantidad, ventanaEnMs, ahora = Date.now, alCompletar }) {
  let instantesDeClics = [];
  return {
    hizoClic() {
      const instante = ahora();
      instantesDeClics = [...instantesDeClics, instante].filter((anterior) => instante - anterior <= ventanaEnMs);
      if (instantesDeClics.length >= cantidad) {
        instantesDeClics = [];
        alCompletar();
      }
    },
  };
}

const INTENTOS_DEL_CHECK_DE_ROBOT = [
  { exito: false, mensaje: 'Verificando... Error: detecté un humano. Pero acá el único humano que veo no soy yo. Probemos de nuevo.' },
  { exito: false, mensaje: 'Verificando... Error: "seleccioná todos los semáforos". Soy un Omnibot de 1984, no sé qué es un semáforo.' },
  { exito: true, mensaje: 'Verificado: no soy un robot. (Soy un Omnibot, que es otra cosa.) Ya puedo aplicar al laburo.' },
];

/** El check de Gaucho: falla dos veces y a la tercera lo logra. `reiniciar()` lo deja listo para jugarlo de nuevo. */
export function crearCheckDeRobot() {
  let intentosHechos = 0;
  return {
    intentar() {
      const intento = INTENTOS_DEL_CHECK_DE_ROBOT[Math.min(intentosHechos, INTENTOS_DEL_CHECK_DE_ROBOT.length - 1)];
      intentosHechos += 1;
      return intento;
    },
    reiniciar() {
      intentosHechos = 0;
    },
  };
}

// ---------------------------------------------------------------------------
// Easter egg 4: la máquina de café (los gags de "los primeros días de laburo", docs/experienciasCreativasGaucho.md 7.2)
// ---------------------------------------------------------------------------

const GAGS_DE_CAFE = [
  { onomatopeya: '¡PAF!', texto: 'Gaucho detonó la máquina de café. Primer día, primer incidente.' },
  { onomatopeya: '¡ZAP!', texto: 'Cortocircuito en el brazo: abrió la garrita mecánica y se le cayó el café que recién se había servido.' },
  { onomatopeya: '¡CRASH!', texto: 'Se llevó puesta la mesa. Y la mac, también.' },
  { onomatopeya: '¡BZZT!', texto: 'Sin batería a mitad del laburo. Todos piensan que se puso a dormir.' },
];

/** El gag que corresponde al clic número `numeroDeClic` (empieza en 0); al llegar al final vuelve a empezar. */
export function elegirGagDeCafe(numeroDeClic) {
  return GAGS_DE_CAFE[numeroDeClic % GAGS_DE_CAFE.length];
}

// ---------------------------------------------------------------------------
// Easter egg 3: el Omnibot (y la cafetera), dibujadas en pixel art
// ---------------------------------------------------------------------------

/**
 * Convierte un mapa de letras en un SVG: cada letra es un píxel del color que dice la paleta y "." es transparente.
 * Todo sale de datos fijos de este archivo (no de la persona que visita), así que es seguro ponerlo con innerHTML.
 * @param {string[]} mapa filas del dibujo, todas del mismo largo
 * @param {Record<string, string>} paleta letra -> color hexadecimal
 * @param {number} tamanoDelPixel lado de cada píxel en unidades del SVG
 */
export function dibujarPixelArt(mapa, paleta, tamanoDelPixel) {
  const ancho = mapa[0].length * tamanoDelPixel;
  const alto = mapa.length * tamanoDelPixel;
  const rectangulos = mapa
    .flatMap((fila, y) => [...fila].map((letra, x) => (letra === '.' ? '' : `<rect x="${x * tamanoDelPixel}" y="${y * tamanoDelPixel}" width="${tamanoDelPixel}" height="${tamanoDelPixel}" fill="${paleta[letra]}"/>`)))
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" shape-rendering="crispEdges" aria-hidden="true">${rectangulos}</svg>`;
}

// k = negro taller (contorno, ruedas), a = azul Omnibot (cuerpo), r = rojo ojos, c = crema (panel)
export const PIXEL_ART_DE_OMNIBOT = {
  mapa: [
    '.....kk.....',
    '.....kk.....',
    '..kkkkkkkk..',
    '.kaaaaaaaak.',
    '.kakrrkrrak.',
    '.kakrrkrrak.',
    '.kaaaaaaaak.',
    '.kaacccccak.',
    '.kaaaaaaaak.',
    '..kkkkkkkk..',
    '.kkk....kkk.',
    '.kkk....kkk.',
  ],
  paleta: { k: '#0B0F14', a: '#133A51', r: '#F3462E', c: '#F4E2C4' },
};

// k = negro taller (contorno), a = azul tinta (carcasa), r = rojo ojos (luz), c = crema (taza)
export const PIXEL_ART_DE_CAFETERA = {
  mapa: [
    'kkkkkkkkkk',
    'kaaaaaaaak',
    'kaakkkkaak',
    'kaakrrkaak',
    'kaakkkkaak',
    'kaaaaaaaak',
    'kaaaccaaak',
    'kaaaccaaak',
    'kaaaaaaaak',
    'kkkkkkkkkk',
  ],
  paleta: { k: '#0B0F14', a: '#133A51', r: '#F3462E', c: '#F4E2C4' },
};

// ---------------------------------------------------------------------------
// Easter egg 3 (versión con saludo): la chinita y Gaucho se cruzan, paran, se saludan y siguen
// ---------------------------------------------------------------------------

// Los sprites son de 32 × 32 píxeles y salen de los logos oficiales (Gaucho con su sombrero y ojos rojos; la chinita Omnibot 2000
// con ojos ámbar). Están en spritesDelEncuentro.js, un archivo generado con `python tools/generarSpritesDelEncuentro.py`.
// Las 5 poses de cada personaje: camina1 y camina2 (los dos pasos), frente (parado), saluda1 y saluda2 (pinza levantada).

/** Los dos personajes del encuentro: cada uno con su paleta y sus 5 poses (camina1, camina2, frente, saluda1, saluda2). */
export const SPRITES_DEL_ENCUENTRO = SPRITES_GENERADOS;

/**
 * Tamaño de cada píxel de los sprites. La chinita (Omnibot 2000) es más grande que Gaucho (Omnibot 5402),
 * como en la foto: con 4 de lado mide 128 px de alto y Gaucho, con 3, mide 96 px.
 */
export const TAMANO_DEL_PIXEL_DEL_SPRITE = { chinita: 4, gaucho: 3 };

/** Lo que dice cada uno en su globo de diálogo. */
export const TEXTO_DE_LOS_SALUDOS = {
  chinita: '¡Hola, Gaucho!',
  gaucho: '¡Hola, chinita!',
};

// Línea de tiempo del encuentro, en milisegundos desde que arranca.
const FIN_DE_LA_CAMINATA_HACIA_EL_ENCUENTRO = 4000; // se acercan caminando
const FIN_DEL_GIRO_DE_FRENTE = 4600; // paran y quedan de frente
const FIN_DEL_SALUDO_DE_LA_CHINITA = 7200; // la chinita saluda con su globo
const FIN_DEL_SALUDO_DE_GAUCHO = 9800; // Gaucho le contesta con el suyo
const FIN_DE_LA_PAUSA = 10400; // un respiro antes de seguir
export const DURACION_DEL_ENCUENTRO_EN_MS = 14400; // siguen caminando hasta salir de pantalla

// Posiciones horizontales como porcentaje del ancho de la ventana (menos de 0 o más de 100 = fuera de pantalla).
const POSICION_FUERA_A_LA_IZQUIERDA = -15;
const POSICION_FUERA_A_LA_DERECHA = 115;
const POSICION_DE_LA_CHINITA_AL_ENCONTRARSE = 38;
const POSICION_DE_GAUCHO_AL_ENCONTRARSE = 56;

const MILISEGUNDOS_POR_PASO = 250;
const MILISEGUNDOS_POR_CUADRO_DE_SALUDO = 300;

/** Valor entre `desde` y `hasta` según cuánto del recorrido pasó (progreso de 0 a 1, se recorta a ese rango). */
function interpolar(desde, hasta, progreso) {
  const progresoAcotado = Math.min(1, Math.max(0, progreso));
  return desde + (hasta - desde) * progresoAcotado;
}

/** Pose de caminata según el instante: alterna los dos pasos. */
function poseCaminando(milisegundos) {
  return Math.floor(milisegundos / MILISEGUNDOS_POR_PASO) % 2 === 0 ? 'camina1' : 'camina2';
}

/** Pose de saludo según el instante: alterna los dos cuadros de la pinza. */
function poseSaludando(milisegundos) {
  return Math.floor(milisegundos / MILISEGUNDOS_POR_CUADRO_DE_SALUDO) % 2 === 0 ? 'saluda1' : 'saluda2';
}

/**
 * Dónde está cada personaje y qué hace a los `milisegundos` de empezado el encuentro:
 * 1) caminan uno hacia el otro, 2) paran de frente, 3) la chinita saluda, 4) Gaucho le contesta, 5) siguen cada uno su camino.
 * Es una función pura (sin DOM): el navegador solo la consulta en cada cuadro y dibuja lo que devuelve.
 * @returns {{chinita: {posicionX: number, pose: string, mirandoA: string}, gaucho: {posicionX: number, pose: string, mirandoA: string}, dialogo: 'chinita'|'gaucho'|null, terminada: boolean}}
 */
export function calcularEscenaDelSaludo(milisegundos) {
  const terminada = milisegundos >= DURACION_DEL_ENCUENTRO_EN_MS;

  let posicionDeLaChinita;
  let posicionDeGaucho;
  if (milisegundos < FIN_DE_LA_CAMINATA_HACIA_EL_ENCUENTRO) {
    const progreso = milisegundos / FIN_DE_LA_CAMINATA_HACIA_EL_ENCUENTRO;
    posicionDeLaChinita = interpolar(POSICION_FUERA_A_LA_IZQUIERDA, POSICION_DE_LA_CHINITA_AL_ENCONTRARSE, progreso);
    posicionDeGaucho = interpolar(POSICION_FUERA_A_LA_DERECHA, POSICION_DE_GAUCHO_AL_ENCONTRARSE, progreso);
  } else if (milisegundos < FIN_DE_LA_PAUSA) {
    posicionDeLaChinita = POSICION_DE_LA_CHINITA_AL_ENCONTRARSE;
    posicionDeGaucho = POSICION_DE_GAUCHO_AL_ENCONTRARSE;
  } else {
    const progreso = (milisegundos - FIN_DE_LA_PAUSA) / (DURACION_DEL_ENCUENTRO_EN_MS - FIN_DE_LA_PAUSA);
    posicionDeLaChinita = interpolar(POSICION_DE_LA_CHINITA_AL_ENCONTRARSE, POSICION_FUERA_A_LA_DERECHA, progreso);
    posicionDeGaucho = interpolar(POSICION_DE_GAUCHO_AL_ENCONTRARSE, POSICION_FUERA_A_LA_IZQUIERDA, progreso);
  }

  const estanCaminando = milisegundos < FIN_DE_LA_CAMINATA_HACIA_EL_ENCUENTRO || milisegundos >= FIN_DE_LA_PAUSA;
  const chinita = { posicionX: posicionDeLaChinita, pose: 'frente', mirandoA: 'frente' };
  const gaucho = { posicionX: posicionDeGaucho, pose: 'frente', mirandoA: 'frente' };
  let dialogo = null;

  if (estanCaminando) {
    chinita.pose = gaucho.pose = poseCaminando(milisegundos);
    chinita.mirandoA = 'derecha';
    gaucho.mirandoA = 'izquierda';
  } else if (milisegundos >= FIN_DEL_GIRO_DE_FRENTE && milisegundos < FIN_DEL_SALUDO_DE_LA_CHINITA) {
    chinita.pose = poseSaludando(milisegundos);
    dialogo = 'chinita';
  } else if (milisegundos >= FIN_DEL_SALUDO_DE_LA_CHINITA && milisegundos < FIN_DEL_SALUDO_DE_GAUCHO) {
    gaucho.pose = poseSaludando(milisegundos);
    dialogo = 'gaucho';
  }

  return { chinita, gaucho, dialogo, terminada };
}
