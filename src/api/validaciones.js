// Validación y normalización del input de la API de la entrevista.
// Cada función devuelve el dato limpio o lanza un ErrorDeApi 400 (definido en errorDeApi.js).
import { ErrorDeApi } from './errorDeApi.js';
import { ID_DEL_FONDO_POR_DEFECTO, TEXTOS_DE_LOS_FONDOS } from '../compartido/textosDeLosFondos.js';
import { TIPOS_DE_RESERVA } from '../compartido/calendarioDeGaucho.js';

export const LARGO_MAXIMO = {
  nombre: 80,
  email: 254,
  empresa: 120,
  puesto: 120,
  mensaje: 1000,
  rol: 120,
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

/** Valida el tipo de reserva de la agenda ('reunion' o 'contratacion'). */
export function validarTipoDeReserva(tipo) {
  if (!TIPOS_DE_RESERVA.includes(tipo)) throw new ErrorDeApi(400, 'El tipo de reserva no es válido.');
  return tipo;
}

/** Valida un pedido de reserva (specs/agendaDeGaucho.md). El rol solo existe en las contrataciones. */
export function validarDatosDeReserva(datos) {
  if (datos === null || typeof datos !== 'object') {
    throw new ErrorDeApi(400, 'El cuerpo del pedido no es válido.');
  }
  const tipo = validarTipoDeReserva(datos.tipo);
  if (datos.consentimiento !== true) {
    throw new ErrorDeApi(400, 'Hace falta tu consentimiento para guardar la reserva.');
  }
  const inicioEnMs = Date.parse(leerTextoObligatorio(datos.inicio, 'inicio', 40));
  if (Number.isNaN(inicioEnMs)) throw new ErrorDeApi(400, 'El horario no es válido.');
  const email = leerTextoObligatorio(datos.email, 'email', LARGO_MAXIMO.email).toLowerCase();
  if (!FORMATO_DE_EMAIL.test(email)) {
    throw new ErrorDeApi(400, 'El email no parece válido.');
  }
  return {
    tipo,
    inicioEnMs,
    nombre: leerTextoObligatorio(datos.nombre, 'nombre', LARGO_MAXIMO.nombre),
    email,
    empresa: leerTextoObligatorio(datos.empresa, 'empresa', LARGO_MAXIMO.empresa),
    rol: tipo === 'contratacion' ? leerTextoObligatorio(datos.rol, 'rol', LARGO_MAXIMO.rol) : null,
  };
}

/**
 * Normaliza el fondo de videollamada que mandó el navegador (F2). Es opcional y NUNCA es error: si falta, no es texto
 * o no está en el catálogo (src/compartido/textosDeLosFondos.js), se usa el fondo por defecto.
 */
export function validarFondoId(fondoId) {
  if (typeof fondoId !== 'string') return ID_DEL_FONDO_POR_DEFECTO;
  const idNormalizado = fondoId.trim().toLowerCase();
  // hasOwn evita que "__proto__" o "constructor" pasen por ser propiedades heredadas del objeto.
  return Object.hasOwn(TEXTOS_DE_LOS_FONDOS, idNormalizado) ? idNormalizado : ID_DEL_FONDO_POR_DEFECTO;
}

/** Valida el id de una entrevista (texto no vacío y de largo razonable). */
export function validarIdDeEntrevista(entrevistaId) {
  return leerTextoObligatorio(entrevistaId, 'entrevistaId', 64);
}

/** Valida el texto de un mensaje de la persona. */
export function validarTextoDeMensaje(texto) {
  return leerTextoObligatorio(texto, 'texto', LARGO_MAXIMO.mensaje);
}

// --- Audio de los turnos de voz (specs/entrevistaApiGaucho.md, B3) ---

// 15 s de WAV mono 16 kHz de 16 bits son ~480 KB; el margen cubre cabeceras y algo de holgura.
export const TAMANO_MAXIMO_DE_AUDIO_POR_DEFECTO_EN_BYTES = 600_000;
const LARGO_MAXIMO_DE_TEXTO_DE_VOZ = 500;

const SEGUNDOS_MINIMOS_DE_AUDIO = 0.3; // menos que esto no es una frase: no se gasta un turno
const BYTES_MINIMOS_DE_DATOS_DE_AUDIO = SEGUNDOS_MINIMOS_DE_AUDIO * 16000 * 2; // 16 kHz, 16 bits, mono

/**
 * Valida que el audio sea un WAV PCM mono de 16 kHz y 16 bits, con bloque `data` de al menos ~0,3 s, y que no pase
 * el tamaño máximo. Se llama ANTES de gastar un turno de la API. Devuelve el audio tal cual o lanza ErrorDeApi 400.
 * @param {Uint8Array | undefined} audio
 */
export function validarAudioDeTurno(audio, tamanoMaximoEnBytes = TAMANO_MAXIMO_DE_AUDIO_POR_DEFECTO_EN_BYTES) {
  if (!(audio instanceof Uint8Array) || audio.length === 0) {
    throw new ErrorDeApi(400, 'Falta el audio del turno.');
  }
  if (audio.length > tamanoMaximoEnBytes) {
    throw new ErrorDeApi(400, 'El audio es demasiado largo.');
  }
  const vista = new DataView(audio.buffer, audio.byteOffset, audio.byteLength);
  const leerTexto = (posicion, largo) => String.fromCharCode(...audio.subarray(posicion, posicion + largo));
  const audioNoValido = new ErrorDeApi(400, 'El audio tiene que ser un WAV mono de 16 kHz y 16 bits.');

  if (audio.length < 44 || leerTexto(0, 4) !== 'RIFF' || leerTexto(8, 4) !== 'WAVE') throw audioNoValido;
  // Se recorren los bloques del archivo (puede haber otros entre medio) hasta ver "fmt " y "data".
  let formatoValido = false;
  let bytesDeDatos = 0;
  let posicion = 12;
  while (posicion + 8 <= audio.length) {
    const nombreDelBloque = leerTexto(posicion, 4);
    const largoDelBloque = vista.getUint32(posicion + 4, true);
    if (nombreDelBloque === 'fmt ' && posicion + 8 + 16 <= audio.length) {
      const formato = vista.getUint16(posicion + 8, true); // 1 = PCM
      const canales = vista.getUint16(posicion + 10, true);
      const frecuencia = vista.getUint32(posicion + 12, true);
      const bitsPorMuestra = vista.getUint16(posicion + 22, true);
      if (formato !== 1 || canales !== 1 || frecuencia !== 16000 || bitsPorMuestra !== 16) throw audioNoValido;
      formatoValido = true;
    } else if (nombreDelBloque === 'data') {
      // El largo declarado puede pasarse si el archivo quedó cortado: se cuenta lo que realmente hay.
      bytesDeDatos = Math.min(largoDelBloque, audio.length - (posicion + 8));
      break;
    }
    posicion += 8 + largoDelBloque + (largoDelBloque % 2);
  }
  if (!formatoValido || bytesDeDatos < BYTES_MINIMOS_DE_DATOS_DE_AUDIO) throw audioNoValido;
  return audio;
}

/** Valida el texto que Gaucho tiene que decir (máximo 500 caracteres por oración). */
export function validarTextoDeVoz(texto) {
  return leerTextoObligatorio(texto, 'texto', LARGO_MAXIMO_DE_TEXTO_DE_VOZ);
}
