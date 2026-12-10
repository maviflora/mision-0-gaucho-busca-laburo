// Cuántas veces puede llamar una misma persona. Función pura. Spec: specs/cierreYLimitesDeLlamada.md
import { MENSAJE_DE_LLAMADA_RECIENTE, MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY } from '../compartido/constantesDeLlamada.js';

export const MAXIMO_DE_LLAMADAS_POR_DIA = 3;
export const ESPERA_ENTRE_LLAMADAS_EN_MS = 5 * 60 * 1000;
/** Hasta dónde hay que buscar llamadas anteriores: un día entero alcanza para las dos reglas. */
export const VENTANA_DE_BUSQUEDA_EN_MS = 24 * 60 * 60 * 1000;

const diaEnArgentina = (instante) => new Date(instante).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

/**
 * @param {{inicio: Date|string, fin: Date|string|null}[]} llamadas las anteriores de esa persona
 * @param {number} ahora en milisegundos
 * @returns {string|null} el cartel a mostrar, o null si puede llamar
 */
export function motivoParaNoLlamar(llamadas, ahora) {
  const deHoy = llamadas.filter((llamada) => diaEnArgentina(llamada.inicio) === diaEnArgentina(ahora));
  if (deHoy.length >= MAXIMO_DE_LLAMADAS_POR_DIA) return MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY;
  // Si cerraron la pestaña la llamada queda sin fin: se cuenta desde el inicio.
  const hayUnaReciente = llamadas.some((llamada) => ahora - new Date(llamada.fin ?? llamada.inicio).getTime() < ESPERA_ENTRE_LLAMADAS_EN_MS);
  return hayUnaReciente ? MENSAJE_DE_LLAMADA_RECIENTE : null;
}
