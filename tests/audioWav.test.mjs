// Tests de src/api/audioWav.js (T2): convierte el WAV que devuelve /tts al formato que exige /audio/converse
// (PCM mono 16 kHz 16 bits). Los WAV se generan acá mismo, sin archivos ni red.
// Correr con: node --test tests/audioWav.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { convertirWavAMono16k, normalizarWavParaNavegador, ErrorDeAudioWav } from '../src/api/audioWav.js';

/**
 * Arma un WAV PCM con las muestras indicadas (ya intercaladas por canal).
 * `bloquesExtra` son bloques completos (cabecera + datos) que se meten entre "fmt " y "data".
 */
function armarWav({ canales = 1, frecuencia = 16000, bitsPorMuestra = 16, muestras = [], formato = 1, bloquesExtra = [] }) {
  const bytesPorMuestra = bitsPorMuestra / 8;
  const datos = Buffer.alloc(muestras.length * bytesPorMuestra);
  muestras.forEach((valor, indice) => {
    if (bitsPorMuestra === 16) datos.writeInt16LE(valor, indice * 2);
    else datos.writeUInt8(valor, indice);
  });
  const bloqueFmt = Buffer.alloc(24);
  bloqueFmt.write('fmt ', 0);
  bloqueFmt.writeUInt32LE(16, 4);
  bloqueFmt.writeUInt16LE(formato, 8);
  bloqueFmt.writeUInt16LE(canales, 10);
  bloqueFmt.writeUInt32LE(frecuencia, 12);
  bloqueFmt.writeUInt32LE(frecuencia * canales * bytesPorMuestra, 16);
  bloqueFmt.writeUInt16LE(canales * bytesPorMuestra, 20);
  bloqueFmt.writeUInt16LE(bitsPorMuestra, 22);
  const cabeceraDeDatos = Buffer.alloc(8);
  cabeceraDeDatos.write('data', 0);
  cabeceraDeDatos.writeUInt32LE(datos.length, 4);
  const cuerpo = Buffer.concat([Buffer.from('WAVE'), bloqueFmt, ...bloquesExtra, cabeceraDeDatos, datos]);
  const cabeceraRiff = Buffer.alloc(8);
  cabeceraRiff.write('RIFF', 0);
  cabeceraRiff.writeUInt32LE(cuerpo.length, 4);
  return new Uint8Array(Buffer.concat([cabeceraRiff, cuerpo]));
}

/** Lee un WAV de salida y devuelve su formato y sus muestras de 16 bits. */
function leerWavDeSalida(bytes) {
  const buffer = Buffer.from(bytes);
  assert.equal(buffer.toString('latin1', 0, 4), 'RIFF');
  assert.equal(buffer.toString('latin1', 8, 12), 'WAVE');
  assert.equal(buffer.toString('latin1', 12, 16), 'fmt ');
  const formato = {
    formato: buffer.readUInt16LE(20),
    canales: buffer.readUInt16LE(22),
    frecuencia: buffer.readUInt32LE(24),
    bits: buffer.readUInt16LE(34),
  };
  assert.equal(buffer.toString('latin1', 36, 40), 'data');
  const largoDeDatos = buffer.readUInt32LE(40);
  assert.equal(buffer.length, 44 + largoDeDatos, 'el largo declarado coincide con los datos');
  const muestras = [];
  for (let posicion = 44; posicion < buffer.length; posicion += 2) muestras.push(buffer.readInt16LE(posicion));
  return { ...formato, muestras };
}

test('un WAV que ya es mono 16 kHz 16 bits vuelve igual', () => {
  const entrada = armarWav({ muestras: [0, 100, -100, 2000] });
  const salida = convertirWavAMono16k(entrada);
  assert.deepEqual(Array.from(salida), Array.from(entrada));
});

test('estéreo 44,1 kHz: queda mono 16 kHz, con los canales promediados y el largo proporcional', () => {
  // 1 segundo de estéreo a 44,1 kHz: izquierdo 1000, derecho 3000 -> promedio 2000.
  const muestras = [];
  for (let i = 0; i < 44100; i += 1) muestras.push(1000, 3000);
  const salida = leerWavDeSalida(convertirWavAMono16k(armarWav({ canales: 2, frecuencia: 44100, muestras })));
  assert.deepEqual({ formato: salida.formato, canales: salida.canales, frecuencia: salida.frecuencia, bits: salida.bits },
    { formato: 1, canales: 1, frecuencia: 16000, bits: 16 });
  assert.equal(salida.muestras.length, 16000);
  assert.ok(salida.muestras.every((valor) => valor === 2000), 'el promedio de los dos canales es 2000');
});

test('mono a otra frecuencia (8 kHz): se remuestrea con interpolación lineal', () => {
  const salida = leerWavDeSalida(convertirWavAMono16k(armarWav({ frecuencia: 8000, muestras: [0, 1000, 2000, 3000] })));
  assert.equal(salida.frecuencia, 16000);
  assert.equal(salida.muestras.length, 8); // al doble de frecuencia, el doble de muestras
  assert.equal(salida.muestras[0], 0);
  assert.equal(salida.muestras[1], 500); // punto medio entre 0 y 1000
  assert.equal(salida.muestras[2], 1000);
});

test('un bloque LIST extra entre "fmt " y "data" no molesta (con byte de relleno si el largo es impar)', () => {
  const bloqueList = Buffer.concat([Buffer.from('LIST'), Buffer.from([3, 0, 0, 0]), Buffer.from('abc'), Buffer.from([0])]);
  const entrada = armarWav({ frecuencia: 8000, muestras: [0, 2000], bloquesExtra: [bloqueList] });
  const salida = leerWavDeSalida(convertirWavAMono16k(entrada));
  assert.equal(salida.frecuencia, 16000);
  assert.equal(salida.muestras.length, 4);
});

test('8 bits sin signo: se convierte a 16 bits (128 es silencio)', () => {
  const salida = leerWavDeSalida(convertirWavAMono16k(armarWav({ bitsPorMuestra: 8, muestras: [128, 255, 0, 128] })));
  assert.equal(salida.bits, 16);
  assert.equal(salida.muestras[0], 0);
  assert.ok(salida.muestras[1] > 30000, 'el máximo de 8 bits queda cerca del máximo de 16');
  assert.ok(salida.muestras[2] < -30000);
});

test('WAV de 24 bits o con formato no PCM: error claro', () => {
  const de24Bits = armarWav({ muestras: [0, 1] });
  de24Bits[34] = 24; // bitsPorMuestra
  assert.throws(() => convertirWavAMono16k(de24Bits), ErrorDeAudioWav);
  assert.throws(() => convertirWavAMono16k(armarWav({ formato: 3, muestras: [0, 1] })), /PCM/);
});

test('bytes inválidos: error claro (ErrorDeAudioWav), nunca un error genérico', () => {
  const casos = {
    'vacío': new Uint8Array(0),
    'texto cualquiera': new TextEncoder().encode('esto no es un wav, ni de casualidad, ni cerca...'),
    'no es Uint8Array': 'hola',
    'cabecera cortada': armarWav({ muestras: [0, 1] }).subarray(0, 20),
  };
  for (const [nombre, entrada] of Object.entries(casos)) {
    assert.throws(() => convertirWavAMono16k(entrada), ErrorDeAudioWav, nombre);
  }
});

test('WAV sin bloque "data": error claro', () => {
  const entrada = armarWav({ muestras: [0, 1, 2, 3] });
  entrada.set(new TextEncoder().encode('junk'), 36); // renombra "data"
  assert.throws(() => convertirWavAMono16k(entrada), /data/);
});

test('si el largo declarado de "data" se pasa del archivo (stream cortado), se usa lo que realmente hay', () => {
  const entrada = armarWav({ muestras: [10, 20, 30, 40] });
  new DataView(entrada.buffer).setUint32(40, 0xffffffff, true);
  const salida = leerWavDeSalida(convertirWavAMono16k(entrada));
  assert.deepEqual(salida.muestras, [10, 20, 30, 40]);
});

// ---------------------------------------------------------------------------
// normalizarWavParaNavegador: deja el WAV de /tts en PCM de 16 bits con cabecera coherente, que Safari/iOS reproduce siempre.
// ---------------------------------------------------------------------------

/** Arma un WAV de float 32 bits (formato 3) con las muestras dadas, con el tamaño de datos que se pida (por defecto el real). */
function armarWavFloat32({ canales = 1, frecuencia = 24000, muestras = [], tamanioDeDatosDeclarado = null }) {
  const datos = Buffer.alloc(muestras.length * 4);
  muestras.forEach((valor, indice) => datos.writeFloatLE(valor, indice * 4));
  const cabecera = Buffer.alloc(44);
  cabecera.write('RIFF', 0);
  cabecera.writeUInt32LE(36 + datos.length, 4);
  cabecera.write('WAVEfmt ', 8);
  cabecera.writeUInt32LE(16, 16);
  cabecera.writeUInt16LE(3, 20); // float IEEE
  cabecera.writeUInt16LE(canales, 22);
  cabecera.writeUInt32LE(frecuencia, 24);
  cabecera.writeUInt32LE(frecuencia * canales * 4, 28);
  cabecera.writeUInt16LE(canales * 4, 32);
  cabecera.writeUInt16LE(32, 34);
  cabecera.write('data', 36);
  cabecera.writeUInt32LE(tamanioDeDatosDeclarado ?? datos.length, 40);
  return new Uint8Array(Buffer.concat([cabecera, datos]));
}

test('normalizar: un WAV PCM de 16 bits bien formado vuelve con los mismos bytes', () => {
  const entrada = armarWav({ frecuencia: 24000, muestras: [0, 100, -100, 2000] });
  assert.deepEqual(Array.from(normalizarWavParaNavegador(entrada)), Array.from(entrada));
});

test('normalizar: float de 32 bits pasa a PCM de 16 bits conservando canales y frecuencia', () => {
  const salida = leerWavDeSalida(normalizarWavParaNavegador(armarWavFloat32({ canales: 2, frecuencia: 24000, muestras: [0, 0.5, -0.5, 1, -1, 2] })));
  assert.deepEqual({ formato: salida.formato, canales: salida.canales, frecuencia: salida.frecuencia, bits: salida.bits }, { formato: 1, canales: 2, frecuencia: 24000, bits: 16 });
  assert.deepEqual(salida.muestras, [0, 16384, -16384, 32767, -32768, 32767], 'lo que se pasa de 1 se recorta');
});

test('normalizar: tamaño de datos 0xFFFFFFFF (stream sin cerrar) se corrige al tamaño real', () => {
  const entrada = armarWavFloat32({ muestras: [0.25, -0.25], tamanioDeDatosDeclarado: 0xffffffff });
  assert.deepEqual(leerWavDeSalida(normalizarWavParaNavegador(entrada)).muestras, [8192, -8192]);
});

test('normalizar: tamaño de datos 0 con audio detrás (stream) se corrige al tamaño real', () => {
  const entrada = armarWavFloat32({ muestras: [0.25, -0.25, 0.5], tamanioDeDatosDeclarado: 0 });
  assert.deepEqual(leerWavDeSalida(normalizarWavParaNavegador(entrada)).muestras, [8192, -8192, 16384]);
});

test('normalizar: PCM de 16 bits con tamaño 0xFFFFFFFF también se reescribe con cabecera coherente', () => {
  const entrada = armarWav({ muestras: [10, -10, 20] });
  new DataView(entrada.buffer, entrada.byteOffset).setUint32(40, 0xffffffff, true);
  assert.deepEqual(leerWavDeSalida(normalizarWavParaNavegador(entrada)).muestras, [10, -10, 20]);
});

test('normalizar: lo que no se puede interpretar vuelve tal cual, sin romper nada', () => {
  const noEsWav = new Uint8Array(Buffer.from('RIFFvoz-falsa-de-gaucho'));
  assert.deepEqual(Array.from(normalizarWavParaNavegador(noEsWav)), Array.from(noEsWav));
});
