// Conversión de audio WAV (T2 de specs/contextoYFondosDeGaucho.md).
// El endpoint /audio/converse de la API de Sofi exige un WAV PCM mono de 16 kHz y 16 bits, pero el WAV que devuelve
// /tts puede venir en otro formato (por ejemplo estéreo a 24 o 44,1 kHz). Este módulo es puro: bytes entran, bytes salen.

const FRECUENCIA_DE_DESTINO = 16000;
const BITS_DE_DESTINO = 16;
const FORMATO_PCM = 1;
const FORMATO_PCM_EXTENSIBLE = 0xfffe; // WAVE_FORMAT_EXTENSIBLE: PCM con cabecera ampliada
const FORMATO_FLOAT = 3; // float IEEE de 32 bits (lo que algunos TTS entregan)
const TAMANIO_DE_STREAM_SIN_CERRAR = 0xffffffff; // un WAV que se emite en streaming no sabe su largo: declara 0 o 0xFFFFFFFF
const BYTES_DE_LA_CABECERA_DE_SALIDA = 44;
const MAXIMO_DE_16_BITS = 32767;
const MINIMO_DE_16_BITS = -32768;

/** Falla al interpretar o convertir un WAV. El mensaje dice qué está mal; nunca incluye contenido del audio. */
export class ErrorDeAudioWav extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.name = 'ErrorDeAudioWav';
  }
}

/** Lee un texto ASCII de `largo` bytes a partir de `posicion`. */
function leerTexto(bytes, posicion, largo) {
  return String.fromCharCode(...bytes.subarray(posicion, posicion + largo));
}

/**
 * Recorre los bloques del WAV (puede haber otros, como LIST, entre medio) y devuelve el formato y los bytes de datos.
 * Si el largo declarado de "data" se pasa del archivo (stream cortado o sin cerrar), se usa lo que realmente hay.
 */
function leerCabeceraYDatos(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new ErrorDeAudioWav('El audio tiene que ser un Uint8Array.');
  if (bytes.length < 12 || leerTexto(bytes, 0, 4) !== 'RIFF' || leerTexto(bytes, 8, 4) !== 'WAVE') {
    throw new ErrorDeAudioWav('El audio no es un WAV válido (falta la cabecera RIFF/WAVE).');
  }
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let formato = null;
  let posicion = 12;
  while (posicion + 8 <= bytes.length) {
    const nombreDelBloque = leerTexto(bytes, posicion, 4);
    const largoDelBloque = vista.getUint32(posicion + 4, true);
    const inicioDelContenido = posicion + 8;
    if (nombreDelBloque === 'fmt ') {
      if (inicioDelContenido + 16 > bytes.length) throw new ErrorDeAudioWav('El bloque "fmt " del WAV está cortado.');
      formato = {
        codigo: vista.getUint16(inicioDelContenido, true),
        canales: vista.getUint16(inicioDelContenido + 2, true),
        frecuencia: vista.getUint32(inicioDelContenido + 4, true),
        bitsPorMuestra: vista.getUint16(inicioDelContenido + 14, true),
      };
      // En la cabecera ampliada el formato real (PCM o float) va en los 2 primeros bytes del subformato.
      if (formato.codigo === FORMATO_PCM_EXTENSIBLE && largoDelBloque >= 26 && inicioDelContenido + 26 <= bytes.length) {
        formato.codigo = vista.getUint16(inicioDelContenido + 24, true);
      }
    } else if (nombreDelBloque === 'data') {
      if (!formato) throw new ErrorDeAudioWav('El WAV trae el bloque "data" antes que el bloque "fmt ".');
      const restante = bytes.length - inicioDelContenido;
      // Largo 0 o 0xFFFFFFFF con audio detrás = stream sin cerrar: los datos son todo lo que queda.
      const largoEsDeStream = largoDelBloque === TAMANIO_DE_STREAM_SIN_CERRAR || (largoDelBloque === 0 && restante > 0);
      const largoReal = largoEsDeStream ? restante : Math.min(largoDelBloque, restante);
      return {
        formato,
        datos: bytes.subarray(inicioDelContenido, inicioDelContenido + largoReal),
        largoDeclaradoCoincide: !largoEsDeStream && largoReal === largoDelBloque,
      };
    }
    posicion = inicioDelContenido + largoDelBloque + (largoDelBloque % 2); // los bloques se alinean a 2 bytes
  }
  throw new ErrorDeAudioWav(formato ? 'El WAV no tiene bloque "data".' : 'El WAV no tiene bloque "fmt " ni "data".');
}

/** Valida que sea PCM de 8 o 16 bits con canales y frecuencia razonables. */
function exigirFormatoSoportado({ codigo, canales, frecuencia, bitsPorMuestra }) {
  if (codigo !== FORMATO_PCM && codigo !== FORMATO_PCM_EXTENSIBLE) {
    throw new ErrorDeAudioWav('El WAV no es PCM (solo se soporta PCM sin comprimir).');
  }
  if (bitsPorMuestra !== 8 && bitsPorMuestra !== 16) {
    throw new ErrorDeAudioWav(`El WAV tiene ${bitsPorMuestra} bits por muestra: solo se soportan 8 y 16.`);
  }
  if (canales < 1) throw new ErrorDeAudioWav('El WAV declara 0 canales.');
  if (frecuencia < 1) throw new ErrorDeAudioWav('El WAV declara una frecuencia inválida.');
}

/** Pasa los datos a una lista de muestras mono de 16 bits promediando los canales (8 bits sin signo -> 16 bits con signo). */
function mezclarAMonoDe16Bits(datos, { canales, bitsPorMuestra }) {
  const bytesPorMuestra = bitsPorMuestra / 8;
  const vista = new DataView(datos.buffer, datos.byteOffset, datos.byteLength);
  const cantidadDeFrames = Math.floor(datos.length / (bytesPorMuestra * canales));
  const muestrasMono = new Float64Array(cantidadDeFrames);
  for (let frame = 0; frame < cantidadDeFrames; frame += 1) {
    let suma = 0;
    for (let canal = 0; canal < canales; canal += 1) {
      const posicion = (frame * canales + canal) * bytesPorMuestra;
      suma += bitsPorMuestra === 16 ? vista.getInt16(posicion, true) : (vista.getUint8(posicion) - 128) * 256;
    }
    muestrasMono[frame] = suma / canales;
  }
  return muestrasMono;
}

/** Cambia la frecuencia con interpolación lineal entre las dos muestras vecinas. */
function remuestrear(muestras, frecuenciaDeOrigen) {
  if (frecuenciaDeOrigen === FRECUENCIA_DE_DESTINO || muestras.length === 0) return muestras;
  const cantidadDeSalida = Math.floor((muestras.length * FRECUENCIA_DE_DESTINO) / frecuenciaDeOrigen);
  const resultado = new Float64Array(cantidadDeSalida);
  const pasoEnElOrigen = frecuenciaDeOrigen / FRECUENCIA_DE_DESTINO;
  for (let indice = 0; indice < cantidadDeSalida; indice += 1) {
    const posicionEnElOrigen = indice * pasoEnElOrigen;
    const anterior = Math.floor(posicionEnElOrigen);
    const siguiente = Math.min(anterior + 1, muestras.length - 1);
    const fraccion = posicionEnElOrigen - anterior;
    resultado[indice] = muestras[anterior] * (1 - fraccion) + muestras[siguiente] * fraccion;
  }
  return resultado;
}

/** Arma un WAV PCM mono 16 kHz 16 bits con las muestras dadas. */
function armarWavMono16k(muestras) {
  const bytesDeDatos = muestras.length * 2;
  const salida = Buffer.alloc(BYTES_DE_LA_CABECERA_DE_SALIDA + bytesDeDatos);
  salida.write('RIFF', 0);
  salida.writeUInt32LE(36 + bytesDeDatos, 4);
  salida.write('WAVE', 8);
  salida.write('fmt ', 12);
  salida.writeUInt32LE(16, 16);
  salida.writeUInt16LE(FORMATO_PCM, 20);
  salida.writeUInt16LE(1, 22); // mono
  salida.writeUInt32LE(FRECUENCIA_DE_DESTINO, 24);
  salida.writeUInt32LE(FRECUENCIA_DE_DESTINO * 2, 28); // bytes por segundo
  salida.writeUInt16LE(2, 32); // bytes por frame
  salida.writeUInt16LE(BITS_DE_DESTINO, 34);
  salida.write('data', 36);
  salida.writeUInt32LE(bytesDeDatos, 40);
  muestras.forEach((muestra, indice) => {
    const acotada = Math.max(MINIMO_DE_16_BITS, Math.min(MAXIMO_DE_16_BITS, Math.round(muestra)));
    salida.writeInt16LE(acotada, BYTES_DE_LA_CABECERA_DE_SALIDA + indice * 2);
  });
  return salida;
}

/**
 * Convierte un WAV PCM (8 o 16 bits, cualquier cantidad de canales y de frecuencia) a PCM mono 16 kHz 16 bits.
 * Si ya viene en ese formato (y su cabecera es coherente) lo devuelve igual (los mismos bytes). Lanza ErrorDeAudioWav si no se puede interpretar.
 * @param {Uint8Array} bytesDelWav
 * @returns {Uint8Array}
 */
export function convertirWavAMono16k(bytesDelWav) {
  const { formato, datos, largoDeclaradoCoincide } = leerCabeceraYDatos(bytesDelWav);
  exigirFormatoSoportado(formato);
  const yaEstaEnElFormatoDeDestino =
    formato.canales === 1 && formato.frecuencia === FRECUENCIA_DE_DESTINO && formato.bitsPorMuestra === BITS_DE_DESTINO;
  // Si el largo declarado no coincide (archivo cortado) se rearma la cabecera aunque el formato ya sea el de destino.
  if (yaEstaEnElFormatoDeDestino && largoDeclaradoCoincide) return bytesDelWav;
  const muestrasMono = mezclarAMonoDe16Bits(datos, formato);
  return armarWavMono16k(remuestrear(muestrasMono, formato.frecuencia));
}

/** Lee una muestra (8/16/24/32 bits enteros o float de 32) y la devuelve como entero de 16 bits con signo, recortando lo que se pase. */
function leerMuestraComoInt16(vista, posicion, { bitsPorMuestra, codigo }) {
  let valor;
  if (codigo === FORMATO_FLOAT) valor = vista.getFloat32(posicion, true) * 32768;
  else if (bitsPorMuestra === 8) valor = (vista.getUint8(posicion) - 128) * 256;
  else if (bitsPorMuestra === 16) valor = vista.getInt16(posicion, true);
  else if (bitsPorMuestra === 24) valor = (vista.getInt8(posicion + 2) * 65536 + vista.getUint16(posicion, true)) / 256;
  else valor = vista.getInt32(posicion, true) / 65536;
  return Math.max(MINIMO_DE_16_BITS, Math.min(MAXIMO_DE_16_BITS, Math.round(valor)));
}

/**
 * Deja el WAV que devuelve /tts en PCM de 16 bits con cabecera coherente (mismos canales y frecuencia), que es lo que
 * Safari/iOS reproduce siempre: no entiende bien un WAV float de 32 bits ni uno con el largo de datos en 0 o 0xFFFFFFFF (stream).
 * Si ya está bien formado devuelve los mismos bytes; si no se puede interpretar, también (mejor intentar que cortar la voz).
 * @param {Uint8Array} bytesDelWav
 * @returns {Uint8Array}
 */
export function normalizarWavParaNavegador(bytesDelWav) {
  try {
    const { formato, datos, largoDeclaradoCoincide } = leerCabeceraYDatos(bytesDelWav);
    const esEnteroSoportado = formato.codigo === FORMATO_PCM && [8, 16, 24, 32].includes(formato.bitsPorMuestra);
    const esFloatSoportado = formato.codigo === FORMATO_FLOAT && formato.bitsPorMuestra === 32;
    if (!esEnteroSoportado && !esFloatSoportado) return bytesDelWav;
    if (formato.canales < 1 || formato.frecuencia < 1) return bytesDelWav;
    if (formato.codigo === FORMATO_PCM && formato.bitsPorMuestra === 16 && largoDeclaradoCoincide) return bytesDelWav;

    const bytesPorMuestra = formato.bitsPorMuestra / 8;
    const cantidadDeMuestras = Math.floor(datos.length / (bytesPorMuestra * formato.canales)) * formato.canales;
    const salida = Buffer.alloc(BYTES_DE_LA_CABECERA_DE_SALIDA + cantidadDeMuestras * 2);
    salida.write('RIFF', 0);
    salida.writeUInt32LE(36 + cantidadDeMuestras * 2, 4);
    salida.write('WAVE', 8);
    salida.write('fmt ', 12);
    salida.writeUInt32LE(16, 16);
    salida.writeUInt16LE(FORMATO_PCM, 20);
    salida.writeUInt16LE(formato.canales, 22);
    salida.writeUInt32LE(formato.frecuencia, 24);
    salida.writeUInt32LE(formato.frecuencia * formato.canales * 2, 28); // bytes por segundo
    salida.writeUInt16LE(formato.canales * 2, 32); // bytes por frame
    salida.writeUInt16LE(BITS_DE_DESTINO, 34);
    salida.write('data', 36);
    salida.writeUInt32LE(cantidadDeMuestras * 2, 40);
    const vista = new DataView(datos.buffer, datos.byteOffset, datos.byteLength);
    for (let indice = 0; indice < cantidadDeMuestras; indice += 1) {
      salida.writeInt16LE(leerMuestraComoInt16(vista, indice * bytesPorMuestra, formato), BYTES_DE_LA_CABECERA_DE_SALIDA + indice * 2);
    }
    return new Uint8Array(salida);
  } catch {
    return bytesDelWav;
  }
}
