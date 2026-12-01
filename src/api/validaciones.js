// Validación y normalización del input de la API de la entrevista.
// Cada función devuelve el dato limpio o lanza un ErrorDeApi 400 (definido en errorDeApi.js).
import { ErrorDeApi } from './errorDeApi.js';

export const LARGO_MAXIMO = {
  nombre: 80,
  email: 254,
  empresa: 120,
  puesto: 120,
  mensaje: 1000,
};

const FORMATO_DE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Texto obligatorio, sin espacios sobrantes y con largo máximo. */
function leerTextoObligatorio(valor, nombreDelCampo, largoMaximo) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new ErrorDeApi(400, `Falta el campo "${nombreDelCampo}".`);
  }
  const limpio = valor.trim();
  if (limpio.length > largoMaximo) {
    throw new ErrorDeApi(400, `El campo "${nombreDelCampo}" no puede pasar de ${largoMaximo} caracteres.`);
  }
  return limpio;
}

/** Valida los datos del formulario inicial y los devuelve normalizados (email en minúsculas). */
export function validarDatosDeContratante(datos) {
  if (datos === null || typeof datos !== 'object') {
    throw new ErrorDeApi(400, 'El cuerpo del pedido no es válido.');
  }
  if (datos.consentimiento !== true) {
    throw new ErrorDeApi(400, 'Hace falta tu consentimiento para guardar la conversación.');
  }
  const email = leerTextoObligatorio(datos.email, 'email', LARGO_MAXIMO.email).toLowerCase();
  if (!FORMATO_DE_EMAIL.test(email)) {
    throw new ErrorDeApi(400, 'El email no parece válido.');
  }
  return {
    nombre: leerTextoObligatorio(datos.nombre, 'nombre', LARGO_MAXIMO.nombre),
    email,
    empresa: leerTextoObligatorio(datos.empresa, 'empresa', LARGO_MAXIMO.empresa),
    puesto: leerTextoObligatorio(datos.puesto, 'puesto', LARGO_MAXIMO.puesto),
    consentimiento: true,
  };
}

/** Valida el id de una entrevista (texto no vacío y de largo razonable). */
export function validarIdDeEntrevista(entrevistaId) {
  return leerTextoObligatorio(entrevistaId, 'entrevistaId', 64);
}

/** Valida el texto de un mensaje de la persona. */
export function validarTextoDeMensaje(texto) {
  return leerTextoObligatorio(texto, 'texto', LARGO_MAXIMO.mensaje);
}
