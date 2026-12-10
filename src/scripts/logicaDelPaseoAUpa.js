// Lógica pura (sin DOM) de la segunda aparición de Gaucho y la chinita: el paseo "a upa" del pie de la página
// (spec: specs/animacionesYEasterEggs.md, E6). Se prueba en Node: tests/paseoAUpa.test.mjs.
//
// La escena: pasan de derecha a izquierda con Gaucho sentado arriba de la chinita; ella frena de golpe, él sale volando
// con una vuelta en el aire, cae parado, saluda como si nada, ella lo pasa a buscar, él vuelve a subirse y se van.

// Momentos del paseo, en milisegundos desde que arranca.
const INSTANTE_DEL_FRENAZO = 2600;
const FIN_DEL_VUELO = 3700; // Gaucho toca el piso
const INSTANTE_EN_QUE_ELLA_ARRANCA_A_BUSCARLO = 5400;
const INSTANTE_DEL_SALTO_PARA_SUBIRSE = 6100;
const INSTANTE_EN_QUE_ELLA_LLEGA = 6800;
const FIN_DEL_SALTO_PARA_SUBIRSE = 6900;
const INSTANTE_EN_QUE_SE_VAN = 7400;
export const DURACION_DEL_PASEO_EN_MS = 9800;

// Posiciones horizontales como porcentaje del ancho de la pista (menos de 0 o más de 100 = fuera de pantalla).
const POSICION_FUERA_A_LA_DERECHA = 118;
const POSICION_DEL_FRENAZO = 62;
const POSICION_FUERA_A_LA_IZQUIERDA = -20;
/** Píxeles que Gaucho sale despedido hacia adelante (negativo = hacia la izquierda). Fijo en px para que entre en un celu. */
const DISTANCIA_DEL_VUELO_EN_PX = -110;

/** Altura (px sobre el piso) a la que va Gaucho sentado en la cabeza de la chinita, que mide 96 px. */
export const ALTURA_A_UPA_EN_PX = 90;
const ALTURA_EXTRA_DEL_VUELO_EN_PX = 55;
const ALTURA_EXTRA_DEL_SALTO_PARA_SUBIRSE_EN_PX = 30;
const INCLINACION_AL_FRENAR_EN_GRADOS = -14;

const MILISEGUNDOS_POR_PASO = 200;
const MILISEGUNDOS_POR_CUADRO_DE_SALUDO = 260;

/** Cuánto del tramo entre `inicio` y `fin` ya pasó, de 0 a 1. */
const progresoEntre = (milisegundos, inicio, fin) => Math.min(1, Math.max(0, (milisegundos - inicio) / (fin - inicio)));
const interpolar = (desde, hasta, progreso) => desde + (hasta - desde) * progreso;
/** Parábola de un salto: 0 al empezar, 1 en la mitad, 0 al caer. */
const arco = (progreso) => 4 * progreso * (1 - progreso);
const alternar = (milisegundos, duracion, poses) => poses[Math.floor(milisegundos / duracion) % 2];

/** La chinita: llega, frena (se va de trompa), espera, va a buscar a Gaucho y se va. */
function calcularChinita(ms) {
  let posicionX = interpolar(POSICION_FUERA_A_LA_DERECHA, POSICION_DEL_FRENAZO, progresoEntre(ms, 0, INSTANTE_DEL_FRENAZO));
  if (ms >= INSTANTE_EN_QUE_SE_VAN) {
    posicionX = interpolar(POSICION_DEL_FRENAZO, POSICION_FUERA_A_LA_IZQUIERDA, progresoEntre(ms, INSTANTE_EN_QUE_SE_VAN, DURACION_DEL_PASEO_EN_MS));
  }
  const estaRodando = ms < INSTANTE_DEL_FRENAZO
    || (ms >= INSTANTE_EN_QUE_ELLA_ARRANCA_A_BUSCARLO && ms < INSTANTE_EN_QUE_ELLA_LLEGA)
    || ms >= INSTANTE_EN_QUE_SE_VAN;
  return {
    posicionX,
    desplazamientoX: DISTANCIA_DEL_VUELO_EN_PX * progresoEntre(ms, INSTANTE_EN_QUE_ELLA_ARRANCA_A_BUSCARLO, INSTANTE_EN_QUE_ELLA_LLEGA),
    altura: 0,
    // Se va de trompa al frenar y se vuelve a enderezar (solo durante el primer medio segundo)
    inclinacion: INCLINACION_AL_FRENAR_EN_GRADOS * arco(progresoEntre(ms, INSTANTE_DEL_FRENAZO, INSTANTE_DEL_FRENAZO + 500)),
    pose: estaRodando ? alternar(ms, MILISEGUNDOS_POR_PASO, ['camina1', 'camina2']) : 'frente',
    mirandoA: estaRodando ? 'izquierda' : 'frente',
  };
}

/** Gaucho: sentado arriba, volando, parado en el piso saludando, saltando de vuelta y otra vez sentado. */
function calcularGaucho(ms, chinita) {
  const saludando = alternar(ms, MILISEGUNDOS_POR_CUADRO_DE_SALUDO, ['saluda1', 'saluda2']);
  const base = { posicionX: chinita.posicionX, inclinacion: 0, mirandoA: 'frente', pose: saludando };
  const aUpa = { ...base, desplazamientoX: chinita.desplazamientoX, altura: ALTURA_A_UPA_EN_PX };

  if (ms < INSTANTE_DEL_FRENAZO || ms >= FIN_DEL_SALTO_PARA_SUBIRSE) return aUpa;

  if (ms < FIN_DEL_VUELO) {
    const vuelo = progresoEntre(ms, INSTANTE_DEL_FRENAZO, FIN_DEL_VUELO);
    return {
      ...base,
      pose: 'frente',
      desplazamientoX: DISTANCIA_DEL_VUELO_EN_PX * vuelo,
      altura: interpolar(ALTURA_A_UPA_EN_PX, 0, vuelo) + ALTURA_EXTRA_DEL_VUELO_EN_PX * arco(vuelo),
      inclinacion: vuelo < 1 ? -360 * vuelo : 0,
    };
  }

  const salto = progresoEntre(ms, INSTANTE_DEL_SALTO_PARA_SUBIRSE, FIN_DEL_SALTO_PARA_SUBIRSE);
  return {
    ...base,
    desplazamientoX: DISTANCIA_DEL_VUELO_EN_PX,
    altura: ALTURA_A_UPA_EN_PX * salto + ALTURA_EXTRA_DEL_SALTO_PARA_SUBIRSE_EN_PX * arco(salto),
  };
}

/**
 * Dónde está cada uno y qué hace a los `milisegundos` de empezado el paseo.
 * `posicionX` es % del ancho de la pista, `desplazamientoX` y `altura` son px, `inclinacion` son grados.
 */
export function calcularEscenaDelPaseoAUpa(milisegundos) {
  const chinita = calcularChinita(milisegundos);
  return { chinita, gaucho: calcularGaucho(milisegundos, chinita), terminada: milisegundos >= DURACION_DEL_PASEO_EN_MS };
}
