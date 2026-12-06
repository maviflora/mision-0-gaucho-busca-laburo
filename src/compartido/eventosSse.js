// Eventos SSE (Server-Sent Events), compartidos por el servidor y el navegador.
// El servidor los LEE del stream de la API de Gaucho y los ARMA para mandárselos al navegador;
// el navegador los LEE del stream de /api/entrevista/turno. Antes había dos lectores casi iguales
// (src/api/lectorSse.js y src/scripts/lectorDeEventosSse.js): este módulo los reemplaza a los dos.
// Spec: specs/entrevistaApiGaucho.md (requisito A3). Tests: tests/eventosSse.test.mjs
//
// Formato de un evento: líneas "event: nombre" y "data: json", y una línea en blanco que lo cierra.
// Las líneas que empiezan con ":" son comentarios (la API manda ": ping" para mantener viva la conexión).

/**
 * Convierte un bloque (las líneas entre dos líneas en blanco) en { evento, datos }.
 * Devuelve null si es solo un comentario, no trae datos o el JSON está roto: ese evento se descarta
 * y el resto del turno sigue.
 */
function interpretarBloque(bloque) {
  let nombreDelEvento = 'message'; // nombre por defecto de SSE cuando no viene "event:"
  const lineasDeDatos = [];
  for (const linea of bloque.split('\n')) {
    if (linea === '' || linea.startsWith(':')) continue; // línea vacía o comentario (": ping")
    const posicionDeDosPuntos = linea.indexOf(':');
    const campo = posicionDeDosPuntos === -1 ? linea : linea.slice(0, posicionDeDosPuntos);
    const valor = posicionDeDosPuntos === -1 ? '' : linea.slice(posicionDeDosPuntos + 1).replace(/^ /, '');
    if (campo === 'event') nombreDelEvento = valor;
    else if (campo === 'data') lineasDeDatos.push(valor);
  }
  if (lineasDeDatos.length === 0) return null;
  try {
    return { evento: nombreDelEvento, datos: JSON.parse(lineasDeDatos.join('\n')) };
  } catch {
    return null; // JSON roto
  }
}

/**
 * Parser incremental. `alimentar(texto)` recibe cualquier trozo del stream (aunque venga cortado a mitad de
 * línea) y devuelve los eventos que quedaron completos. `terminar()` se llama al final del stream y devuelve el
 * último evento si el stream se cortó justo antes de la línea en blanco que lo cierra.
 */
export function crearParserSse() {
  let textoPendiente = '';

  return {
    /** @returns {Array<{evento: string, datos: any}>} los eventos completos que hay hasta ahora */
    alimentar(texto) {
      // Se normaliza CRLF sobre el texto ya acumulado, así un "\r\n" partido entre dos chunks también se entiende.
      textoPendiente = (textoPendiente + texto).replace(/\r\n/g, '\n');
      const bloques = textoPendiente.split('\n\n');
      textoPendiente = bloques.pop(); // el último bloque puede estar incompleto: espera al próximo chunk
      return bloques.map(interpretarBloque).filter(Boolean);
    },

    /** @returns {Array<{evento: string, datos: any}>} el evento que quedó sin cerrar (0 o 1), una sola vez */
    terminar() {
      const bloqueSinCerrar = textoPendiente;
      textoPendiente = '';
      const evento = interpretarBloque(bloqueSinCerrar);
      return evento ? [evento] : [];
    },
  };
}

/**
 * Recorre un stream de bytes (por ejemplo `respuesta.body` de fetch) y entrega cada evento { evento, datos }.
 * @param {ReadableStream<Uint8Array>} flujo
 * @returns {AsyncGenerator<{evento: string, datos: any}>}
 */
export async function* leerEventosSse(flujo) {
  const lector = flujo.getReader();
  const decodificador = new TextDecoder('utf-8');
  const parser = crearParserSse();
  let leyoHastaElFinal = false;
  try {
    while (true) {
      const { done, value } = await lector.read();
      if (done) break;
      // `stream: true` conserva los bytes de un carácter multibyte partido entre dos chunks.
      yield* parser.alimentar(decodificador.decode(value, { stream: true }));
    }
    yield* parser.alimentar(decodificador.decode()); // vacía lo que haya quedado en el decodificador
    yield* parser.terminar();
    leyoHastaElFinal = true;
  } finally {
    // Si quien lee se fue antes del final (cortó la iteración o falló), se cancela el stream de origen para que
    // la conexión se cierre en vez de quedar abierta gastando recursos.
    if (!leyoHastaElFinal) await lector.cancel?.().catch(() => {});
    lector.releaseLock?.();
  }
}

/** Arma el texto de un evento SSE para mandarlo al navegador. */
export function formatearEventoSse(nombreDelEvento, datos) {
  return `event: ${nombreDelEvento}\ndata: ${JSON.stringify(datos)}\n\n`;
}
