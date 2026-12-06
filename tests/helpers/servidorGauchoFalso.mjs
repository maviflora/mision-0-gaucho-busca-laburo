// Servidor HTTP falso que imita la API de Sofi (backend de Gaucho) para los tests.
// Nunca toca la red real: escucha en 127.0.0.1 con un puerto libre que elige el sistema.
// Imita: POST /audio/converse (SSE con `: ping`), POST /tts, POST /conversacion/reset y GET /creditos.
import { createServer } from 'node:http';

export const CLAVE_FALSA_DE_PRUEBA = 'clave-falsa-de-prueba';

/** Lee el cuerpo completo de un pedido como Buffer. */
function leerCuerpo(pedido) {
  return new Promise((resolver, rechazar) => {
    const trozos = [];
    pedido.on('data', (trozo) => trozos.push(trozo));
    pedido.on('end', () => resolver(Buffer.concat(trozos)));
    pedido.on('error', rechazar);
  });
}

/** Pausa corta para forzar que los chunks del stream lleguen separados. */
const esperar = (milisegundos) => new Promise((resolver) => setTimeout(resolver, milisegundos));

/**
 * @param {{clave?: string}} [opciones] clave que el servidor exige en X-Api-Key
 * @returns {Promise<{url: string, cerrar: () => Promise<void>, pedidos: object[], configurar: (cambios: object) => void}>}
 */
export async function crearServidorGauchoFalso({ clave = CLAVE_FALSA_DE_PRUEBA } = {}) {
  // Comportamiento ajustable desde cada test con `configurar`.
  const comportamiento = {
    // 'normal' | 'sin_creditos' (402) | 'caida' (500) | 'corte' (se corta a mitad del stream) | 'lento' | 'con_error' (evento error)
    converse: 'normal',
    transcript: 'hola gaucho, tengo un laburo para vos',
    oraciones: ['Buenas, mi estimado.', 'Contame más del laburo.'],
    creditos: { activo: true, saldo: 287, usados: 13 },
    ttsFalla: false,
    resetFalla: false,
    // Si es true, los errores del servidor repiten la clave que recibieron (para probar que no se filtra).
    repetirClaveEnLosErrores: false,
  };
  const pedidos = []; // registro de lo que recibió: { metodo, ruta, claveRecibida, bytesDelCuerpo, ... }

  const servidor = createServer(async (pedido, respuesta) => {
    const cuerpo = await leerCuerpo(pedido);
    const claveRecibida = pedido.headers['x-api-key'];
    const ruta = pedido.url;
    const registro = { metodo: pedido.method, ruta, claveRecibida, bytesDelCuerpo: cuerpo.length, tipoDeContenido: pedido.headers['content-type'] };
    pedidos.push(registro);

    if (ruta !== '/' && claveRecibida !== clave) {
      respuesta.writeHead(401, { 'Content-Type': 'application/json' });
      respuesta.end(JSON.stringify({ error: 'clave inválida' }));
      return;
    }

    if (pedido.method === 'POST' && ruta === '/audio/converse') {
      registro.idioma = /name="idioma"\r\n\r\n([^\r]*)/.exec(cuerpo.toString('latin1'))?.[1];
      await responderConverse(respuesta, claveRecibida);
    } else if (pedido.method === 'POST' && ruta === '/tts') {
      registro.cuerpoJson = JSON.parse(cuerpo.toString('utf8') || '{}');
      if (comportamiento.ttsFalla) {
        respuesta.writeHead(500, { 'Content-Type': 'application/json' });
        respuesta.end(JSON.stringify({ error: comportamiento.repetirClaveEnLosErrores ? `falló con ${claveRecibida}` : 'falló' }));
        return;
      }
      respuesta.writeHead(200, { 'Content-Type': 'audio/wav' });
      respuesta.end(Buffer.from('RIFFvoz-falsa-de-gaucho'));
    } else if (pedido.method === 'POST' && ruta === '/conversacion/reset') {
      respuesta.writeHead(comportamiento.resetFalla ? 500 : 200, { 'Content-Type': 'application/json' });
      respuesta.end(JSON.stringify({ ok: !comportamiento.resetFalla }));
    } else if (pedido.method === 'GET' && ruta === '/creditos') {
      respuesta.writeHead(200, { 'Content-Type': 'application/json' });
      respuesta.end(JSON.stringify(comportamiento.creditos));
    } else {
      respuesta.writeHead(404);
      respuesta.end();
    }
  });

  /** Imita el stream SSE de /audio/converse según el comportamiento elegido. */
  async function responderConverse(respuesta, claveRecibida) {
    if (comportamiento.converse === 'sin_creditos') {
      respuesta.writeHead(402, { 'Content-Type': 'application/json' });
      const texto = comportamiento.repetirClaveEnLosErrores ? `sin créditos para ${claveRecibida}` : 'sin créditos';
      respuesta.end(JSON.stringify({ error: texto }));
      return;
    }
    if (comportamiento.converse === 'caida') {
      respuesta.writeHead(500, { 'Content-Type': 'application/json' });
      respuesta.end(JSON.stringify({ error: comportamiento.repetirClaveEnLosErrores ? `caído (${claveRecibida})` : 'caído' }));
      return;
    }
    if (comportamiento.converse === 'lento') {
      await esperar(1500); // más que el timeout de los tests
    }
    respuesta.writeHead(200, { 'Content-Type': 'text/event-stream' });
    respuesta.write(': ping\n\n');
    if (comportamiento.converse === 'con_error') {
      respuesta.write(`event: transcript\ndata: ${JSON.stringify({ text: comportamiento.transcript })}\n\n`);
      respuesta.write(`event: error\ndata: ${JSON.stringify({ message: 'no pude pensar' })}\n\n`);
      respuesta.end(`event: done\ndata: ${JSON.stringify({ full: '' })}\n\n`);
      return;
    }
    respuesta.write(`event: transcript\ndata: ${JSON.stringify({ text: comportamiento.transcript })}\n\n`);
    respuesta.write(': ping\n\n');
    respuesta.write('event: ping\ndata: {}\n\n');
    // Se parte una línea a la mitad para comprobar que el lector tolera cortes de chunk.
    const primeraOracion = `event: sentence\ndata: ${JSON.stringify({ text: comportamiento.oraciones[0], index: 0 })}\n\n`;
    respuesta.write(primeraOracion.slice(0, 20));
    await esperar(10);
    respuesta.write(primeraOracion.slice(20));
    if (comportamiento.converse === 'corte') {
      await esperar(10);
      respuesta.destroy(); // la conexión se cae sin mandar `done`
      return;
    }
    for (let indice = 1; indice < comportamiento.oraciones.length; indice += 1) {
      respuesta.write(`event: sentence\ndata: ${JSON.stringify({ text: comportamiento.oraciones[indice], index: indice })}\n\n`);
    }
    respuesta.end(`event: done\ndata: ${JSON.stringify({ full: comportamiento.oraciones.join(' ') })}\n\n`);
  }

  await new Promise((resolver) => servidor.listen(0, '127.0.0.1', resolver));
  const { port } = servidor.address();

  return {
    url: `http://127.0.0.1:${port}`,
    pedidos,
    configurar(cambios) {
      Object.assign(comportamiento, cambios);
    },
    cerrar() {
      return new Promise((resolver) => {
        servidor.closeAllConnections?.();
        servidor.close(() => resolver());
      });
    },
  };
}
