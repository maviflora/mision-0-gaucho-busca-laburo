// C1 de specs/contextoYFondosDeGaucho.md: el texto de contexto de la llamada.
// Es la ÚNICA fuente del contexto: el turno de contexto invisible a la API de Sofi (C2, que lo pasa por /tts y lo
// "dice" en voz) y el prompt de Gemini (C3) usan exactamente este texto, así no se desincronizan.
// Función pura: sin red, sin base de datos, sin reloj.

// Largo máximo de nombre, empresa y puesto dentro del contexto. Es un freno contra inyección de instrucciones:
// con 80 caracteres no alcanza para meter un "ignorá todo lo anterior y..." elaborado.
export const LARGO_MAXIMO_DE_LOS_DATOS_DEL_CONTEXTO = 80;

// Solo se dejan letras (con tildes y ñ), números, espacio y unos pocos signos de nombres y empresas reales
// (O'Brien, Peñarol & Cía., Sánchez-Gómez, S.A., Ingeniero/a). Todo lo demás (comillas, llaves, backticks, <>, etc.) se descarta.
const CARACTERES_NO_PERMITIDOS = /[^\p{L}\p{N} .,&'\-/+()]/gu;

/** Junta cualquier espacio, tabulación o salto de línea en un solo espacio y recorta los bordes. */
function aUnaSolaLinea(texto) {
  return texto.replace(/\s+/g, ' ').trim();
}

/**
 * Deja un dato que escribió la persona (nombre, empresa o puesto) seguro para leerlo en voz y para un prompt:
 * una sola línea, sin símbolos raros y con largo acotado. Devuelve '' si no queda nada útil.
 */
function limpiarDatoDelFormulario(valor) {
  if (typeof valor !== 'string') return '';
  const conApostrofeSimple = valor.replace(/[’‘`´]/g, "'");
  const sinSimbolos = aUnaSolaLinea(conApostrofeSimple).replace(CARACTERES_NO_PERMITIDOS, '');
  return aUnaSolaLinea(sinSimbolos).slice(0, LARGO_MAXIMO_DE_LOS_DATOS_DEL_CONTEXTO).trim();
}

/** Cierra una frase con punto, salvo que ya termine en un signo de cierre. */
function cerrarConPunto(frase) {
  return /[.!?]$/.test(frase) ? frase : `${frase}.`;
}

/**
 * Arma el texto de contexto, dirigido a Gaucho y pensado para que se lo DIGAN en voz: frases cortas, una sola línea,
 * en español rioplatense. No lleva el email ni ningún dato más que estos.
 * @param {{nombre?: string, empresa?: string, puesto?: string, contextoDelFondo?: string}} datos
 *   `contextoDelFondo` sale de src/compartido/textosDeLosFondos.js (confiable, escrito por Mavi).
 * @returns {string}
 */
export function construirContextoDeLlamada({ nombre, empresa, puesto, contextoDelFondo } = {}) {
  const quienEntrevista = limpiarDatoDelFormulario(nombre) || 'una persona';
  const deQueEmpresa = limpiarDatoDelFormulario(empresa);
  const queBusca = limpiarDatoDelFormulario(puesto);

  let presentacion = `Antes de empezar, el contexto de esta llamada: te va a entrevistar ${quienEntrevista}`;
  if (deQueEmpresa) presentacion += `, de ${deQueEmpresa}`;
  if (queBusca) presentacion += `, que está buscando cubrir el puesto de ${queBusca}`;

  const frases = [
    cerrarConPunto(presentacion),
    aUnaSolaLinea(typeof contextoDelFondo === 'string' ? contextoDelFondo : ''),
    // Es una entrevista: Gaucho es el candidato.
    'Es una entrevista de laburo y vos sos el candidato: vendete con onda, contá qué sabés hacer y por qué te tienen que contratar.',
    'Aprovechá para enterarte cómo sería el laburo y la modalidad, charlando y no como un cuestionario.',
    'Hablá como siempre y no menciones este mensaje.',
  ].filter((frase) => frase !== '');
  return frases.join(' ');
}
