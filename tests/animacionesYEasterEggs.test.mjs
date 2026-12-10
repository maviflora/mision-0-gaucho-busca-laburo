// Tests de las animaciones del Hero y la navegación, y de los 5 easter eggs (spec: specs/animacionesYEasterEggs.md).
// La lógica pura (sin DOM) se prueba importándola directo; el HTML se prueba ya construido (dist/index.html, lo genera
// `npm run build`) y el CSS desde su fuente. Correr con: node --test tests/animacionesYEasterEggs.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  calcularProgresoDeScroll,
  elegirSeccionActiva,
  calcularInclinacionPorMouse,
  calcularZoomMaximoDeLaGaleria,
  calcularLargoDeScrollDeLaGaleria,
  calcularEstadoDeLaGaleria,
  galeriaEstaEnPantallaCompleta,
} from '../src/scripts/logicaDeAnimaciones.js';
import {
  crearDetectorDeInactividad,
  crearDetectorDeCombinacion,
  crearDetectorDeClicsRapidos,
  crearCheckDeRobot,
  elegirGagDeCafe,
  dibujarPixelArt,
  PIXEL_ART_DE_OMNIBOT,
  PIXEL_ART_DE_CAFETERA,
  SPRITES_DEL_ENCUENTRO,
  TAMANO_DEL_PIXEL_DEL_SPRITE,
  TEXTO_DE_LOS_SALUDOS,
  DURACION_DEL_ENCUENTRO_EN_MS,
  calcularEscenaDelSaludo,
  COMBINACION_DE_FLECHAS,
  COMBINACION_DE_PALABRA,
  CANTIDAD_DE_TOQUES_PARA_MODO_OMNIBOT,
} from '../src/scripts/logicaDeEasterEggs.js';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const html = existsSync(join(RAIZ_DEL_REPO, 'dist', 'index.html')) ? readFileSync(join(RAIZ_DEL_REPO, 'dist', 'index.html'), 'utf8') : '';
const css = readFileSync(join(RAIZ_DEL_REPO, 'src', 'styles', 'global.css'), 'utf8');

// ---------------------------------------------------------------------------
// Animaciones del Hero y la navegación: lógica pura
// ---------------------------------------------------------------------------

test('progreso de scroll: 0 arriba, 1 abajo del todo, y nunca se sale de ese rango', () => {
  assert.equal(calcularProgresoDeScroll({ scrollY: 0, alturaTotal: 3000, alturaDeVentana: 1000 }), 0);
  assert.equal(calcularProgresoDeScroll({ scrollY: 1000, alturaTotal: 3000, alturaDeVentana: 1000 }), 0.5);
  assert.equal(calcularProgresoDeScroll({ scrollY: 2000, alturaTotal: 3000, alturaDeVentana: 1000 }), 1);
  assert.equal(calcularProgresoDeScroll({ scrollY: 9999, alturaTotal: 3000, alturaDeVentana: 1000 }), 1);
  assert.equal(calcularProgresoDeScroll({ scrollY: -50, alturaTotal: 3000, alturaDeVentana: 1000 }), 0);
});

test('progreso de scroll: una página que entra entera en la pantalla da 0 (sin dividir por cero)', () => {
  assert.equal(calcularProgresoDeScroll({ scrollY: 0, alturaTotal: 800, alturaDeVentana: 800 }), 0);
});

test('sección activa: la que cruza la línea de lectura; null si ninguna', () => {
  const secciones = [
    { id: 'perfil', arriba: 0, abajo: 500 },
    { id: 'cinta', arriba: 500, abajo: 1200 },
  ];
  assert.equal(elegirSeccionActiva(secciones, 100), 'perfil');
  assert.equal(elegirSeccionActiva(secciones, 700), 'cinta');
  assert.equal(elegirSeccionActiva(secciones, 5000), null);
  assert.equal(elegirSeccionActiva([], 100), null);
});

test('inclinación por mouse: el centro no se mueve, las esquinas llegan al máximo, el signo sigue al mouse', () => {
  const centro = calcularInclinacionPorMouse({ x: 500, y: 300, ancho: 1000, alto: 600, maximoEnPx: 20 });
  assert.deepEqual(centro, { x: 0, y: 0 });
  const esquinaSuperiorIzquierda = calcularInclinacionPorMouse({ x: 0, y: 0, ancho: 1000, alto: 600, maximoEnPx: 20 });
  assert.deepEqual(esquinaSuperiorIzquierda, { x: -20, y: -20 });
  const esquinaInferiorDerecha = calcularInclinacionPorMouse({ x: 1000, y: 600, ancho: 1000, alto: 600, maximoEnPx: 20 });
  assert.deepEqual(esquinaInferiorDerecha, { x: 20, y: 20 });
  const afuera = calcularInclinacionPorMouse({ x: 5000, y: -5000, ancho: 1000, alto: 600, maximoEnPx: 20 });
  assert.deepEqual(afuera, { x: 20, y: -20 }, 'no pasa del máximo');
});

// ---------------------------------------------------------------------------
// Galería "Lo que me dibujaron, renderizaron y estamparon": zoom in a pantalla completa, carrusel y zoom out
// ---------------------------------------------------------------------------

// Una galería de ejemplo: ventana de 1000 x 800, fotos de 450 x 560 (45vw x 70svh); el centro de la primera foto está a
// 250 px y el de la última a 2250 px, y sin zoom la fila se corre como máximo 1600 px.
const galeriaDeEjemplo = {
  zoomMaximo: calcularZoomMaximoDeLaGaleria({ anchoDeLaFoto: 450, altoDeLaFoto: 560, anchoDeVentana: 1000, altoDeVentana: 800 }),
  tramoDeZoom: 400,
  desplazamientoSinZoomAlFinal: 1600,
  centroDeLaPrimeraFoto: 250,
  centroDeLaUltimaFoto: 2250,
  anchoDeVentana: 1000,
};
const estadoEnScroll = (scrolleado) => calcularEstadoDeLaGaleria({ ...galeriaDeEjemplo, scrolleado });

test('galería: el zoom máximo hace que la foto ocupe todo el alto de la pantalla (sin recortarla) y nunca achica', () => {
  assert.equal(galeriaDeEjemplo.zoomMaximo, 800 / 560);
  assert.equal(calcularZoomMaximoDeLaGaleria({ anchoDeLaFoto: 900, altoDeLaFoto: 300, anchoDeVentana: 1000, altoDeVentana: 800 }), 1000 / 900, 'si es más ancha que alta manda el ancho');
  assert.equal(calcularZoomMaximoDeLaGaleria({ anchoDeLaFoto: 2000, altoDeLaFoto: 2000, anchoDeVentana: 1000, altoDeVentana: 800 }), 1, 'una foto que ya es más grande que la pantalla no se achica');
});

test('galería: al empezar se ve normal; después hace zoom in hasta pantalla completa, con la primera foto centrada', () => {
  const alPrincipio = estadoEnScroll(0);
  assert.equal(alPrincipio.zoom, 1);
  assert.equal(alPrincipio.desplazamiento, 0);
  assert.equal(alPrincipio.progresoDelZoom, 0);
  const mitad = estadoEnScroll(200);
  assert.ok(mitad.zoom > 1 && mitad.zoom < galeriaDeEjemplo.zoomMaximo);
  const alLlegarAlZoom = estadoEnScroll(400);
  assert.equal(alLlegarAlZoom.zoom, galeriaDeEjemplo.zoomMaximo);
  assert.equal(alLlegarAlZoom.progresoDelZoom, 1);
  assert.equal(alLlegarAlZoom.desplazamiento, 250 - 500, 'la primera foto queda en el centro de la ventana');
});

test('galería: con el zoom puesto avanza el carrusel hasta centrar la última foto, y el zoom no cambia', () => {
  const mitad = estadoEnScroll(400 + 600);
  assert.equal(mitad.zoom, galeriaDeEjemplo.zoomMaximo);
  assert.ok(mitad.desplazamiento > -250 && mitad.desplazamiento < 1750);
  const alFinalDelCarrusel = estadoEnScroll(calcularLargoDeScrollDeLaGaleria(galeriaDeEjemplo) - 400);
  assert.equal(alFinalDelCarrusel.zoom, galeriaDeEjemplo.zoomMaximo);
  assert.equal(alFinalDelCarrusel.desplazamiento, 2250 - 500, 'la última foto queda en el centro de la ventana');
});

test('galería: al llegar a la última foto hace zoom out y vuelve a la vista normal con la fila al final', () => {
  const largo = calcularLargoDeScrollDeLaGaleria(galeriaDeEjemplo);
  const mitad = estadoEnScroll(largo - 200);
  assert.ok(mitad.zoom > 1 && mitad.zoom < galeriaDeEjemplo.zoomMaximo);
  const alFinal = estadoEnScroll(largo);
  assert.equal(alFinal.zoom, 1);
  assert.equal(alFinal.desplazamiento, 1600);
  assert.deepEqual(estadoEnScroll(largo + 5000), alFinal, 'después del final no se mueve más');
  assert.deepEqual(estadoEnScroll(-50), estadoEnScroll(0), 'antes del principio tampoco');
});

test('galería: el scroll que dura la animación es los dos zooms más el recorrido de la fila a escala (1 px de fila = zoom px de scroll)', () => {
  const recorridoEntreCentros = 2250 - 250;
  assert.equal(calcularLargoDeScrollDeLaGaleria(galeriaDeEjemplo), 400 + recorridoEntreCentros * galeriaDeEjemplo.zoomMaximo + 400);
});

test('galería: el zoom avanza de a poco (es continuo: nunca salta entre dos píxeles de scroll seguidos)', () => {
  const largo = calcularLargoDeScrollDeLaGaleria(galeriaDeEjemplo);
  let anterior = estadoEnScroll(0);
  for (let scroll = 1; scroll <= largo; scroll += 1) {
    const actual = estadoEnScroll(scroll);
    assert.ok(Math.abs(actual.zoom - anterior.zoom) < 0.02, `salto de zoom en ${scroll}`);
    assert.ok(Math.abs(actual.desplazamiento - anterior.desplazamiento) < 3, `salto de desplazamiento en ${scroll}`);
    anterior = actual;
  }
});

test('galería: la pantalla completa (donde el header se esconde) empieza en 60 % del zoom', () => {
  assert.equal(galeriaEstaEnPantallaCompleta(0), false);
  assert.equal(galeriaEstaEnPantallaCompleta(0.3), false);
  assert.equal(galeriaEstaEnPantallaCompleta(0.6), true);
  assert.equal(galeriaEstaEnPantallaCompleta(1), true);
});

// ---------------------------------------------------------------------------
// Easter egg 2: se queda sin batería (inactividad)
// ---------------------------------------------------------------------------

/** Reloj de mentira: guarda el temporizador pendiente y permite "dispararlo" a mano. */
function crearRelojFalso() {
  let pendiente = null;
  let siguienteId = 1;
  return {
    programar: (funcion, milisegundos) => { pendiente = { id: siguienteId, funcion, milisegundos }; return siguienteId++; },
    cancelar: (id) => { if (pendiente?.id === id) pendiente = null; },
    disparar: () => { const { funcion } = pendiente; pendiente = null; funcion(); },
    get hayPendiente() { return pendiente !== null; },
    get milisegundosPendientes() { return pendiente?.milisegundos; },
  };
}

test('batería: tras el tiempo sin actividad Gaucho se duerme, y la próxima actividad lo despierta', () => {
  const reloj = crearRelojFalso();
  const eventos = [];
  const detector = crearDetectorDeInactividad({
    milisegundos: 20_000,
    alDormir: () => eventos.push('dormir'),
    alDespertar: () => eventos.push('despertar'),
    programar: reloj.programar,
    cancelar: reloj.cancelar,
  });
  detector.huboActividad();
  assert.equal(reloj.milisegundosPendientes, 20_000);
  reloj.disparar();
  assert.deepEqual(eventos, ['dormir']);
  detector.huboActividad();
  assert.deepEqual(eventos, ['dormir', 'despertar']);
  assert.equal(reloj.hayPendiente, true, 'vuelve a contar para dormirse otra vez');
});

test('batería: la actividad reinicia la cuenta y no despierta a quien no estaba dormido', () => {
  const reloj = crearRelojFalso();
  const eventos = [];
  const detector = crearDetectorDeInactividad({
    milisegundos: 20_000, alDormir: () => eventos.push('dormir'), alDespertar: () => eventos.push('despertar'),
    programar: reloj.programar, cancelar: reloj.cancelar,
  });
  detector.huboActividad();
  detector.huboActividad();
  detector.huboActividad();
  assert.deepEqual(eventos, []);
  assert.equal(reloj.hayPendiente, true);
});

test('batería: detener() cancela la cuenta pendiente', () => {
  const reloj = crearRelojFalso();
  const detector = crearDetectorDeInactividad({
    milisegundos: 20_000, alDormir() {}, alDespertar() {}, programar: reloj.programar, cancelar: reloj.cancelar,
  });
  detector.huboActividad();
  detector.detener();
  assert.equal(reloj.hayPendiente, false);
});

// ---------------------------------------------------------------------------
// Easter egg 5: código secreto
// ---------------------------------------------------------------------------

test('modo Omnibot: hay dos códigos fáciles, ↑↑↓↓ y la palabra "gaucho"', () => {
  assert.deepEqual(COMBINACION_DE_FLECHAS, ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']);
  assert.deepEqual(COMBINACION_DE_PALABRA, ['g', 'a', 'u', 'c', 'h', 'o']);
  for (const combinacion of [COMBINACION_DE_FLECHAS, COMBINACION_DE_PALABRA]) {
    let activaciones = 0;
    const detector = crearDetectorDeCombinacion(combinacion, () => { activaciones += 1; });
    combinacion.forEach((tecla) => detector.apretoTecla(tecla));
    assert.equal(activaciones, 1);
  }
});

test('modo Omnibot: una tecla equivocada reinicia la cuenta, y las mayúsculas también valen', () => {
  let activaciones = 0;
  const detector = crearDetectorDeCombinacion(COMBINACION_DE_PALABRA, () => { activaciones += 1; });
  ['g', 'a', 'u', 'x', 'c', 'h', 'o'].forEach((tecla) => detector.apretoTecla(tecla));
  assert.equal(activaciones, 0);
  ['G', 'A', 'U', 'C', 'H', 'O'].forEach((tecla) => detector.apretoTecla(tecla));
  assert.equal(activaciones, 1);
});

test('modo Omnibot: una tecla de más al principio no rompe la combinación', () => {
  let activaciones = 0;
  const detector = crearDetectorDeCombinacion(COMBINACION_DE_FLECHAS, () => { activaciones += 1; });
  detector.apretoTecla('ArrowUp');
  COMBINACION_DE_FLECHAS.forEach((tecla) => detector.apretoTecla(tecla));
  assert.equal(activaciones, 1);
});

test('modo Omnibot en celular: 5 toques rápidos activan, 4 no', () => {
  let ahora = 0;
  let activaciones = 0;
  const detector = crearDetectorDeClicsRapidos({ cantidad: CANTIDAD_DE_TOQUES_PARA_MODO_OMNIBOT, ventanaEnMs: 2000, ahora: () => ahora, alCompletar: () => { activaciones += 1; } });
  assert.equal(CANTIDAD_DE_TOQUES_PARA_MODO_OMNIBOT, 5);
  for (let i = 0; i < 4; i += 1) { detector.hizoClic(); ahora += 300; }
  assert.equal(activaciones, 0);
  detector.hizoClic();
  assert.equal(activaciones, 1);
});

// ---------------------------------------------------------------------------
// Easter egg 1: check "no soy un robot" (triple clic en el logo)
// ---------------------------------------------------------------------------

test('clics rápidos: 3 clics dentro de la ventana lo activan; si se pasan de tiempo, no', () => {
  let ahora = 0;
  let activaciones = 0;
  const detector = crearDetectorDeClicsRapidos({ cantidad: 3, ventanaEnMs: 1500, ahora: () => ahora, alCompletar: () => { activaciones += 1; } });
  detector.hizoClic(); ahora = 400; detector.hizoClic(); ahora = 800; detector.hizoClic();
  assert.equal(activaciones, 1);
  ahora = 10_000; detector.hizoClic(); ahora = 12_000; detector.hizoClic(); ahora = 14_000; detector.hizoClic();
  assert.equal(activaciones, 1, 'clics demasiado separados no cuentan');
});

test('check de robot: Gaucho falla dos veces y a la tercera lo logra; cada intento trae su mensaje', () => {
  const check = crearCheckDeRobot();
  const primero = check.intentar();
  const segundo = check.intentar();
  const tercero = check.intentar();
  assert.equal(primero.exito, false);
  assert.equal(segundo.exito, false);
  assert.equal(tercero.exito, true);
  for (const intento of [primero, segundo, tercero]) assert.ok(intento.mensaje.length > 10);
  assert.notEqual(primero.mensaje, segundo.mensaje);
});

test('check de robot: después del éxito se puede reiniciar para volver a jugarlo', () => {
  const check = crearCheckDeRobot();
  check.intentar(); check.intentar(); check.intentar();
  check.reiniciar();
  assert.equal(check.intentar().exito, false);
});

// ---------------------------------------------------------------------------
// Easter egg 4: café explosivo
// ---------------------------------------------------------------------------

test('café: los gags salen en orden y vuelven a empezar al terminar la lista', () => {
  const primero = elegirGagDeCafe(0);
  assert.ok(primero.onomatopeya.length > 0 && primero.texto.length > 0);
  assert.deepEqual(elegirGagDeCafe(0), primero);
  assert.notDeepEqual(elegirGagDeCafe(1), primero);
  const cantidadDeGags = [...Array(20).keys()].findIndex((numero) => numero > 0 && JSON.stringify(elegirGagDeCafe(numero)) === JSON.stringify(primero));
  assert.ok(cantidadDeGags >= 3, 'hay al menos 3 gags distintos antes de repetir');
});

// ---------------------------------------------------------------------------
// Easter egg 3: Omnibot (y la cafetera) en pixel art
// ---------------------------------------------------------------------------

test('pixel art: dibuja un SVG con un rectángulo por píxel pintado y sin scripts', () => {
  const svg = dibujarPixelArt(['ab', '.a'], { a: '#F4E2C4', b: '#0B0F14' }, 4);
  assert.match(svg, /^<svg[^>]*viewBox="0 0 8 8"/);
  assert.equal((svg.match(/<rect/g) ?? []).length, 3, 'el "." es transparente');
  assert.match(svg, /fill="#0B0F14"/);
  assert.doesNotMatch(svg, /<script|onload|onerror/i);
});

test('pixel art: el Omnibot y la cafetera existen, son rectangulares y usan solo colores de la paleta de Gaucho', () => {
  for (const mapa of [PIXEL_ART_DE_OMNIBOT, PIXEL_ART_DE_CAFETERA]) {
    assert.ok(mapa.mapa.length >= 6);
    assert.ok(mapa.mapa.every((fila) => fila.length === mapa.mapa[0].length), 'todas las filas miden lo mismo');
    const letrasUsadas = new Set(mapa.mapa.join('').replaceAll('.', ''));
    for (const letra of letrasUsadas) assert.ok(mapa.paleta[letra], `falta el color de "${letra}"`);
    for (const color of Object.values(mapa.paleta)) {
      assert.match(color, /^#(0B0F14|0A2B46|133A51|F4E2C4|E8C69D|F3462E|FF6A55|EAA540|74ACDF|F28409|523823)$/i);
    }
  }
});

// ---------------------------------------------------------------------------
// Easter egg 3: el encuentro de la chinita y Gaucho (camina, para, se saludan, siguen)
// ---------------------------------------------------------------------------

const NOMBRES_DE_POSES = ['camina1', 'camina2', 'frente', 'saluda1', 'saluda2'];

test('encuentro: al empezar, la chinita entra por la izquierda y Gaucho por la derecha, caminando y sin diálogos', () => {
  const escena = calcularEscenaDelSaludo(0);
  assert.ok(escena.chinita.posicionX < 0, 'la chinita arranca fuera de pantalla, a la izquierda');
  assert.ok(escena.gaucho.posicionX > 100, 'Gaucho arranca fuera de pantalla, a la derecha');
  assert.equal(escena.chinita.mirandoA, 'derecha');
  assert.equal(escena.gaucho.mirandoA, 'izquierda');
  assert.equal(escena.dialogo, null);
  assert.equal(escena.terminada, false);
});

test('encuentro: mientras caminan se van acercando y la pose alterna entre dos pasos', () => {
  const antes = calcularEscenaDelSaludo(1000);
  const despues = calcularEscenaDelSaludo(2000);
  assert.ok(despues.chinita.posicionX > antes.chinita.posicionX, 'la chinita avanza hacia la derecha');
  assert.ok(despues.gaucho.posicionX < antes.gaucho.posicionX, 'Gaucho avanza hacia la izquierda');
  const posesVistas = new Set([0, 250, 500, 750].map((ms) => calcularEscenaDelSaludo(ms).chinita.pose));
  assert.deepEqual([...posesVistas].sort(), ['camina1', 'camina2']);
});

test('encuentro: paran de caminar, quedan de frente y la chinita saluda primero con su globo de diálogo', () => {
  const escena = calcularEscenaDelSaludo(5500);
  const unPocoMasTarde = calcularEscenaDelSaludo(6000);
  assert.equal(escena.chinita.posicionX, unPocoMasTarde.chinita.posicionX, 'la chinita está quieta');
  assert.equal(escena.gaucho.posicionX, unPocoMasTarde.gaucho.posicionX, 'Gaucho está quieto');
  assert.equal(escena.chinita.mirandoA, 'frente');
  assert.equal(escena.gaucho.mirandoA, 'frente');
  assert.match(escena.chinita.pose, /^saluda[12]$/);
  assert.equal(escena.gaucho.pose, 'frente');
  assert.equal(escena.dialogo, 'chinita');
});

test('encuentro: después Gaucho le devuelve el saludo con su propio globo y la chinita lo mira', () => {
  const escena = calcularEscenaDelSaludo(8000);
  assert.equal(escena.dialogo, 'gaucho');
  assert.match(escena.gaucho.pose, /^saluda[12]$/);
  assert.equal(escena.chinita.pose, 'frente');
  assert.equal(escena.chinita.mirandoA, 'frente');
});

test('encuentro: los textos de los globos son los que pidió Mavi', () => {
  assert.equal(TEXTO_DE_LOS_SALUDOS.chinita, '¡Hola, Gaucho!');
  assert.equal(TEXTO_DE_LOS_SALUDOS.gaucho, '¡Hola, chinita!');
});

test('encuentro: después de saludarse siguen cada uno su camino, sin globos, y terminan fuera de pantalla', () => {
  const siguen = calcularEscenaDelSaludo(DURACION_DEL_ENCUENTRO_EN_MS - 1000);
  assert.equal(siguen.dialogo, null);
  assert.match(siguen.chinita.pose, /^camina[12]$/);
  assert.equal(siguen.chinita.mirandoA, 'derecha');
  assert.equal(siguen.gaucho.mirandoA, 'izquierda');
  const alFinal = calcularEscenaDelSaludo(DURACION_DEL_ENCUENTRO_EN_MS);
  assert.equal(alFinal.terminada, true);
  assert.ok(alFinal.chinita.posicionX > 100, 'la chinita salió por la derecha');
  assert.ok(alFinal.gaucho.posicionX < 0, 'Gaucho salió por la izquierda');
});

test('encuentro: nadie camina para atrás y nunca hay dos globos a la vez', () => {
  let chinitaAnterior = -Infinity;
  let gauchoAnterior = Infinity;
  for (let ms = 0; ms <= DURACION_DEL_ENCUENTRO_EN_MS; ms += 100) {
    const escena = calcularEscenaDelSaludo(ms);
    assert.ok(escena.chinita.posicionX >= chinitaAnterior, `la chinita retrocedió a los ${ms} ms`);
    assert.ok(escena.gaucho.posicionX <= gauchoAnterior, `Gaucho retrocedió a los ${ms} ms`);
    assert.ok([null, 'chinita', 'gaucho'].includes(escena.dialogo));
    chinitaAnterior = escena.chinita.posicionX;
    gauchoAnterior = escena.gaucho.posicionX;
  }
});

test('sprites del encuentro: la chinita y Gaucho tienen las 5 poses, del mismo tamaño y solo con colores de la paleta', () => {
  // Paleta de Gaucho + los tonos que ya usan los logos oficiales (grises de las pinzas, sombras, verde de la pantalla, sombrero)
  const coloresPermitidos = /^#(0B0F14|0A2B46|133A51|F4E2C4|E8C69D|F3462E|FF6A55|EAA540|74ACDF|F28409|523823|B89572|9C2B24|9C6D3C|696B6F|A3A29A|678D78)$/i;
  for (const personaje of ['chinita', 'gaucho']) {
    const { paleta, poses } = SPRITES_DEL_ENCUENTRO[personaje];
    assert.deepEqual(Object.keys(poses).sort(), [...NOMBRES_DE_POSES].sort(), `${personaje}: faltan poses`);
    const ancho = poses.frente[0].length;
    const alto = poses.frente.length;
    for (const [nombreDePose, mapa] of Object.entries(poses)) {
      assert.equal(mapa.length, alto, `${personaje}.${nombreDePose}: alto distinto`);
      assert.ok(mapa.every((fila) => fila.length === ancho), `${personaje}.${nombreDePose}: filas de largo distinto`);
      for (const letra of new Set(mapa.join('').replaceAll('.', ''))) assert.ok(paleta[letra], `${personaje}.${nombreDePose}: falta el color de "${letra}"`);
    }
    for (const color of Object.values(paleta)) assert.match(color, coloresPermitidos);
  }
});

test('sprites del encuentro: son de 32 x 32 como los logos oficiales (no dibujos genéricos)', () => {
  for (const personaje of ['chinita', 'gaucho']) {
    for (const [nombreDePose, mapa] of Object.entries(SPRITES_DEL_ENCUENTRO[personaje].poses)) {
      assert.equal(mapa.length, 32, `${personaje}.${nombreDePose}: alto`);
      assert.ok(mapa.every((fila) => fila.length === 32), `${personaje}.${nombreDePose}: ancho`);
    }
  }
});

test('sprites del encuentro: la pose de frente de cada uno es la de su logo oficial (Gaucho con sombrero y ojos rojos; la chinita con ojos ámbar)', () => {
  const coloresDe = (personaje, pose) => {
    const { paleta, poses } = SPRITES_DEL_ENCUENTRO[personaje];
    return new Set([...poses[pose].join('').replaceAll('.', '')].map((letra) => paleta[letra].toUpperCase()));
  };
  const gaucho = coloresDe('gaucho', 'frente');
  assert.ok(gaucho.has('#523823') && gaucho.has('#9C6D3C'), 'Gaucho lleva el sombrero marrón');
  assert.ok(gaucho.has('#F3462E') && gaucho.has('#FF6A55'), 'Gaucho tiene los ojos rojos');
  const chinita = coloresDe('chinita', 'frente');
  assert.ok(chinita.has('#EAA540') && chinita.has('#F28409'), 'la chinita tiene los ojos ámbar');
  assert.ok(!chinita.has('#523823'), 'la chinita no lleva sombrero');
});

test('sprites del encuentro: la chinita (Omnibot 2000) se dibuja más alta que Gaucho (Omnibot 5402)', () => {
  const altoEnPantalla = (personaje) => {
    const { paleta, poses } = SPRITES_DEL_ENCUENTRO[personaje];
    const svg = dibujarPixelArt(poses.frente, paleta, TAMANO_DEL_PIXEL_DEL_SPRITE[personaje]);
    return Number(svg.match(/viewBox="0 0 (\d+) (\d+)"/)[2]);
  };
  assert.ok(altoEnPantalla('chinita') >= altoEnPantalla('gaucho') * 1.25, 'la chinita tiene que ser por lo menos 25 % más alta');
});

test('sprites del encuentro: saludar levanta una pinza (cambia el dibujo) y Gaucho se distingue de la chinita', () => {
  for (const personaje of ['chinita', 'gaucho']) {
    const { poses } = SPRITES_DEL_ENCUENTRO[personaje];
    assert.notDeepEqual(poses.saluda1, poses.frente, `${personaje}: saludar tiene que verse distinto a estar parado`);
    assert.notDeepEqual(poses.saluda1, poses.saluda2, `${personaje}: el saludo tiene dos cuadros`);
    assert.notDeepEqual(poses.camina1, poses.camina2, `${personaje}: caminar tiene dos pasos`);
  }
  assert.notDeepEqual(SPRITES_DEL_ENCUENTRO.gaucho.poses.frente, SPRITES_DEL_ENCUENTRO.chinita.poses.frente);
});

// ---------------------------------------------------------------------------
// CSS: animaciones nuevas y movimiento reducido
// ---------------------------------------------------------------------------

test('CSS: están las animaciones nuevas del Hero, la navegación y los easter eggs', () => {
  for (const nombre of ['latido', 'sacudon', 'explosion', 'parpadeoDeBateria', 'flotar']) {
    assert.match(css, new RegExp(`@keyframes ${nombre}\\b`), `falta @keyframes ${nombre}`);
  }
});

test('CSS: con movimiento reducido las animaciones nuevas se apagan', () => {
  const bloqueReducido = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(bloqueReducido, /animation:\s*none\s*!important/);
});

// ---------------------------------------------------------------------------
// HTML construido: los elementos que usa el JS existen
// ---------------------------------------------------------------------------

test('HTML: barra de progreso de scroll en la nav y links de la nav con data-seccion', () => {
  assert.match(html, /class="nav-progreso"/);
  assert.match(html, /data-seccion="perfil"/);
});

test('HTML: el hero tiene la capa que reacciona al mouse', () => {
  assert.match(html, /data-reacciona-al-mouse/);
});

test('encuentro de la chinita y Gaucho: arranca en la comunidad (no en Contacto) y "Mi historia, versión corta" ya no está', () => {
  assert.doesNotMatch(html, /Mi historia, versión corta<\/h3>/);
  assert.match(html, /id="punto-de-encuentro"/);
  const scriptDeEasterEggs = readFileSync(join(RAIZ_DEL_REPO, 'src', 'scripts', 'easterEggs.js'), 'utf8');
  assert.match(scriptDeEasterEggs, /getElementById\('punto-de-encuentro'\)/);
  assert.doesNotMatch(scriptDeEasterEggs, /getElementById\('contacto'\)/);
});

test('HTML: la galería de arte tiene la capa que hace zoom envolviendo la fila de fotos', () => {
  assert.match(html, /<div class="galeria-zoom">\s*<div class="galeria-fila">/);
});

test('HTML: están los contenedores de los 5 easter eggs, accesibles y ocultos al arrancar', () => {
  assert.match(html, /<dialog[^>]*id="check-de-robot"[^>]*aria-labelledby=/);
  assert.match(html, /id="pantalla-sin-bateria"[^>]*hidden/);
  assert.match(html, /id="paso-del-omnibot"[^>]*aria-hidden="true"/);
  assert.match(html, /data-personaje="chinita"/);
  assert.match(html, /data-personaje="gaucho"/);
  assert.match(html, /data-globo="chinita"/);
  assert.match(html, /data-globo="gaucho"/);
  assert.match(html, /<button[^>]*data-cafetera[^>]*aria-label=/);
  assert.match(html, /id="aviso-de-modo"[^>]*role="status"/);
});
