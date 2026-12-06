// Tests del lector de eventos SSE compartido por el servidor y el navegador (src/compartido/eventosSse.js).
// Antes había dos lectores casi iguales (src/api/lectorSse.js y src/scripts/lectorDeEventosSse.js): se unificaron.
// Spec: specs/entrevistaApiGaucho.md (requisito A3 y el stream de /api/entrevista/turno).
// Correr con: node --test tests/eventosSse.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { crearParserSse, leerEventosSse, formatearEventoSse } from '../src/compartido/eventosSse.js';

// ---------- Ayudantes de prueba ----------

/** Stream de bytes armado con los trozos de texto indicados (cada trozo llega como un chunk aparte). */
function streamDeTrozos(trozos) {
  const codificador = new TextEncoder();
  return new ReadableStream({
    start(controlador) {
      for (const trozo of trozos) controlador.enqueue(codificador.encode(trozo));
      controlador.close();
    },
  });
}

/** Junta todo lo que entrega un generador asíncrono en una lista. */
async function recolectar(generador) {
  const recolectados = [];
  for await (const elemento of generador) recolectados.push(elemento);
  return recolectados;
}

// ---------- Parser incremental ----------

test('parser: separa eventos con nombre y datos JSON', () => {
  const parser = crearParserSse();
  const eventos = parser.alimentar('event: transcript\ndata: {"text":"hola"}\n\nevent: done\ndata: {"full":"chau"}\n\n');
  assert.deepEqual(eventos, [
    { evento: 'transcript', datos: { text: 'hola' } },
    { evento: 'done', datos: { full: 'chau' } },
  ]);
});

test('parser: tolera chunks cortados a mitad de línea (letra por letra)', () => {
  const parser = crearParserSse();
  const crudo = 'event: sentence\ndata: {"text":"buenas","index":0}\n\n';
  const eventos = [];
  for (const letra of crudo) eventos.push(...parser.alimentar(letra));
  assert.deepEqual(eventos, [{ evento: 'sentence', datos: { text: 'buenas', index: 0 } }]);
});

test('parser: ignora comentarios ping, descarta JSON roto y entiende CRLF', () => {
  const parser = crearParserSse();
  const eventos = parser.alimentar(': ping\n\nevent: sentence\ndata: {roto\n\nevent: done\r\ndata: {"full":"ok"}\r\n\r\n');
  assert.deepEqual(eventos, [{ evento: 'done', datos: { full: 'ok' } }]);
});

test('parser: un evento sin nombre se llama "message" y varias líneas data se unen', () => {
  const parser = crearParserSse();
  const eventos = parser.alimentar('data: {"a":\ndata: 1}\n\n');
  assert.deepEqual(eventos, [{ evento: 'message', datos: { a: 1 } }]);
});

test('parser.terminar(): entrega el último evento aunque el stream se corte sin la línea en blanco final', () => {
  const parser = crearParserSse();
  assert.deepEqual(parser.alimentar('event: done\ndata: {"full":"chau"}'), []); // todavía no se sabe si terminó
  assert.deepEqual(parser.terminar(), [{ evento: 'done', datos: { full: 'chau' } }]);
  assert.deepEqual(parser.terminar(), []); // no repite lo ya entregado
});

test('parser.terminar(): sin nada pendiente devuelve una lista vacía', () => {
  const parser = crearParserSse();
  parser.alimentar('event: done\ndata: {}\n\n');
  assert.deepEqual(parser.terminar(), []);
});

// ---------- Lector de un stream de bytes ----------

test('leerEventosSse parte el stream en eventos {evento, datos} e ignora los comentarios ": ping"', async () => {
  const stream = streamDeTrozos([': ping\n\nevent: transcript\ndata: {"text":"hola"}\n\n: ping\n\nevent: done\ndata: {"full":"chau"}\n\n']);
  assert.deepEqual(await recolectar(leerEventosSse(stream)), [
    { evento: 'transcript', datos: { text: 'hola' } },
    { evento: 'done', datos: { full: 'chau' } },
  ]);
});

test('leerEventosSse recorre un stream con chunks partidos en mitad de una palabra', async () => {
  const stream = streamDeTrozos(['event: transcript\nda', 'ta: {"text":"ho', 'la"}\n\n: ping\n\nevent: done\ndata: {}\n\n']);
  assert.deepEqual(await recolectar(leerEventosSse(stream)), [
    { evento: 'transcript', datos: { text: 'hola' } },
    { evento: 'done', datos: {} },
  ]);
});

test('leerEventosSse tolera un carácter multibyte partido entre dos chunks', async () => {
  const completo = 'event: sentence\ndata: {"text":"Buenas, ñandú","index":0}\n\n';
  const bytes = new TextEncoder().encode(completo);
  const corte = completo.indexOf('ñ') + 1; // en mitad de los 2 bytes de la ñ
  const stream = new ReadableStream({
    start(controlador) {
      controlador.enqueue(bytes.slice(0, 20));
      controlador.enqueue(bytes.slice(20, corte));
      controlador.enqueue(bytes.slice(corte));
      controlador.close();
    },
  });
  assert.deepEqual(await recolectar(leerEventosSse(stream)), [{ evento: 'sentence', datos: { text: 'Buenas, ñandú', index: 0 } }]);
});

test('leerEventosSse descarta un evento con JSON roto sin tirar abajo el resto', async () => {
  const stream = streamDeTrozos(['event: sentence\ndata: {roto\n\nevent: sentence\ndata: {"text":"ok","index":1}\n\n']);
  assert.deepEqual(await recolectar(leerEventosSse(stream)), [{ evento: 'sentence', datos: { text: 'ok', index: 1 } }]);
});

test('leerEventosSse entrega el último evento aunque falte la línea en blanco final (stream cortado justo al terminar)', async () => {
  const stream = streamDeTrozos(['event: sentence\ndata: {"text":"uno","index":0}\n\nevent: done\ndata: {"full":"uno"}']);
  assert.deepEqual(await recolectar(leerEventosSse(stream)), [
    { evento: 'sentence', datos: { text: 'uno', index: 0 } },
    { evento: 'done', datos: { full: 'uno' } },
  ]);
});

// ---------- Armado de eventos (lado servidor) ----------

test('formatearEventoSse arma "event: x\\ndata: json\\n\\n"', () => {
  assert.equal(formatearEventoSse('sentence', { text: 'hola', index: 0 }), 'event: sentence\ndata: {"text":"hola","index":0}\n\n');
});

test('lo que arma formatearEventoSse lo lee leerEventosSse sin perder nada (ida y vuelta servidor -> navegador)', async () => {
  const original = [
    { evento: 'transcript', datos: { text: 'hola, ¿qué tal? ñandú' } },
    { evento: 'sentence', datos: { text: 'Buenas.', index: 0 } },
    { evento: 'done', datos: { full: 'Buenas.' } },
  ];
  const texto = original.map(({ evento, datos }) => formatearEventoSse(evento, datos)).join('');
  assert.deepEqual(await recolectar(leerEventosSse(streamDeTrozos([texto]))), original);
});

// C4 (specs/entrevistaApiGaucho.md): si quien lee deja de recorrer los eventos, el stream de origen se cancela.
test('leerEventosSse: al cortar la iteración antes de tiempo cancela el lector del stream', async () => {
  let cancelado = false;
  const flujo = new ReadableStream({
    start(controlador) { controlador.enqueue(new TextEncoder().encode('event: sentence\ndata: {"text":"a"}\n\n')); },
    cancel() { cancelado = true; },
  });
  for await (const _evento of leerEventosSse(flujo)) break; // el consumidor se va después del primer evento
  assert.equal(cancelado, true);
});
