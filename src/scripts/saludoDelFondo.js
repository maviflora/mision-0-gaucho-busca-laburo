// Saludo propio de cada fondo de la videollamada (lado navegador). Funciones puras, probadas en Node.
// Los textos NO se duplican acá: viven en src/compartido/textosDeLosFondos.js (los comparte el servidor).
// Spec: specs/contextoYFondosDeGaucho.md
import { TEXTOS_DE_LOS_FONDOS, ID_DEL_FONDO_POR_DEFECTO } from '../compartido/textosDeLosFondos.js';

/** Devuelve el id si es un fondo conocido; si no (desconocido, vacío, raro), el fondo por defecto. */
export function resolverIdDelFondo(fondoId) {
  const esConocido = typeof fondoId === 'string' && Object.hasOwn(TEXTOS_DE_LOS_FONDOS, fondoId);
  return esConocido ? fondoId : ID_DEL_FONDO_POR_DEFECTO;
}

/**
 * Arma el saludo reemplazando {nombre} y {empresa} (todas las apariciones).
 * Si falta el nombre se saca junto con la coma que lo precede ("¡Hola, {nombre}!" -> "¡Hola!").
 * Si falta la empresa se saca la oración que la nombra. Nunca quedan llaves ni dobles espacios.
 */
export function armarSaludoDelFondo({ saludo, nombre, empresa }) {
  const nombreLimpio = String(nombre ?? '').trim();
  const empresaLimpia = String(empresa ?? '').trim();
  let armado = saludo;

  if (nombreLimpio) armado = armado.replaceAll('{nombre}', () => nombreLimpio); // función: así "$&" en el nombre no es un patrón
  else armado = armado.replace(/,?\s*\{nombre\}/g, '');

  if (empresaLimpia) armado = armado.replaceAll('{empresa}', () => empresaLimpia);
  else armado = armado.replace(/\s*[^.!?]*\{empresa\}[^.!?]*[.!?]?/g, ''); // la oración completa que menciona la empresa

  return armado.replace(/\s{2,}/g, ' ').trim();
}

/** Saludo del fondo indicado (con fallback al fondo por defecto si el id no existe). */
export function armarSaludoParaElFondo({ fondoId, nombre, empresa }) {
  return armarSaludoDelFondo({ saludo: TEXTOS_DE_LOS_FONDOS[resolverIdDelFondo(fondoId)].saludo, nombre, empresa });
}
