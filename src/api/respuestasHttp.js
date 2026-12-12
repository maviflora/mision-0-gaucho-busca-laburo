// Traduce el resultado (o el error) del servicio a una Response HTTP, igual para todas las rutas:
// JSON (iniciar, mensaje, finalizar), stream de eventos SSE (turno) y binario (voz).
import { ErrorDeApi } from './errorDeApi.js';
import { ErrorDeConfiguracion } from './configuracion.js';
import { formatearEventoSse } from '../compartido/eventosSse.js';

// Tope del cuerpo de un turno de voz (15 s de WAV mono 16 kHz pesan ~480 KB). Se mira antes de leerlo entero.
const BYTES_MAXIMOS_DEL_CUERPO_DE_TURNO = 2_000_000;

function respuestaJson(cuerpo, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/**
 * Obtiene el servicio real. Se importa recién al usarlo: dependenciasReales.js usa import.meta.glob (solo de Vite/Astro),
 * así este módulo se puede importar y testear desde Node con un servicio falso.
 */
async function obtenerServicioReal() {
  const { obtenerServicioDeEntrevista } = await import('./dependenciasReales.js');
  return obtenerServicioDeEntrevista();
}

/** IP del visitante según los headers que pone Vercel. */
export function leerIpDelPedido(request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida';
}

/** Convierte un error en la Response JSON que corresponde. */
function respuestaDeError(error) {
  if (error instanceof ErrorDeApi) return respuestaJson({ error: error.message }, error.estado);
  // El mensaje de configuración solo nombra variables faltantes (nunca valores): es seguro mostrarlo.
  if (error instanceof ErrorDeConfiguracion) return respuestaJson({ error: error.message }, 503);
  // Se loguea nombre, mensaje y código (p. ej. 42P01 = tabla inexistente) para poder diagnosticar en los logs de Vercel.
  // Nunca se loguea el objeto entero: podría arrastrar la cadena de conexión u otros datos. Al visitante solo le llega el genérico.
  console.error('Error inesperado en la API de la entrevista:', {
    nombre: error?.name,
    mensaje: error?.message,
    codigo: error?.code,
  });
  return respuestaJson({ error: 'Algo salió mal. Probá de nuevo.' }, 500);
}

/**
 * Stream SSE (text/event-stream) a partir de un iterable asíncrono de {evento, datos}.
 * Cada evento sale como "event: <nombre>\ndata: <json>\n\n". Si el navegador cierra, se corta la iteración.
 */
export function crearRespuestaDeEventos(eventos) {
  const codificador = new TextEncoder();
  const iterador = eventos[Symbol.asyncIterator]();
  const cuerpo = new ReadableStream({
    async pull(controlador) {
      try {
        const { done, value } = await iterador.next();
        if (done) controlador.close();
        else controlador.enqueue(codificador.encode(formatearEventoSse(value.evento, value.datos)));
      } catch (error) {
        console.error('Se cortó el stream del turno de voz:', error?.name);
        controlador.close();
      }
    },
    async cancel() {
      // El navegador cortó: se avisa al servicio (aborta el pedido a Sofi y libera el candado) y se cierra el iterador.
      eventos.cancelar?.();
      await iterador.return?.();
    },
  });
  return new Response(cuerpo, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' },
  });
}

/** Respuesta binaria (por ejemplo el WAV de la voz de Gaucho). */
export function crearRespuestaBinaria(bytes, tipoDeContenido) {
  return new Response(bytes, { status: 200, headers: { 'Content-Type': tipoDeContenido, 'Cache-Control': 'no-store' } });
}

/**
 * Ejecuta una acción del servicio y arma la Response JSON.
 * @param {Request} request
 * @param {(servicio: object, cuerpo: any, ip: string) => Promise<object>} accion
 * @param {() => object | Promise<object>} [obtenerServicio] inyectable para tests
 * @param {number} [estadoDeExito] código si sale bien (201 al crear una reserva)
 */
export async function responderConServicio(request, accion, obtenerServicio = obtenerServicioReal, estadoDeExito = 200) {
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return respuestaJson({ error: 'El cuerpo del pedido tiene que ser JSON.' }, 400);
  }
  try {
    const servicio = await obtenerServicio();
    return respuestaJson(await accion(servicio, cuerpo, leerIpDelPedido(request)), estadoDeExito);
  } catch (error) {
    return respuestaDeError(error);
  }
}

/** Pedido GET (sin cuerpo) -> Response JSON. Lo usan las consultas de la agenda. */
export async function responderConsulta(request, accion, obtenerServicio) {
  try {
    const servicio = await obtenerServicio();
    return respuestaJson(await accion(servicio, leerIpDelPedido(request)));
  } catch (error) {
    return respuestaDeError(error);
  }
}

/**
 * Pedido multipart (entrevistaId + file) -> stream de eventos SSE.
 * La acción valida y devuelve el iterable; si valida mal, se responde JSON {error} con su status ANTES de abrir el stream.
 */
export async function responderConServicioMultipart(request, accion, obtenerServicio = obtenerServicioReal) {
  const largoDeclarado = Number(request.headers.get('content-length'));
  if (largoDeclarado > BYTES_MAXIMOS_DEL_CUERPO_DE_TURNO) return respuestaJson({ error: 'El audio es demasiado largo.' }, 400);
  let formulario;
  try {
    formulario = await request.formData();
  } catch {
    return respuestaJson({ error: 'El pedido tiene que ser multipart con entrevistaId y file.' }, 400);
  }
  const archivo = formulario.get('file');
  const datos = {
    entrevistaId: formulario.get('entrevistaId'),
    audio: archivo && typeof archivo !== 'string' ? new Uint8Array(await archivo.arrayBuffer()) : undefined,
  };
  try {
    const servicio = await obtenerServicio();
    return crearRespuestaDeEventos(await accion(servicio, datos, leerIpDelPedido(request)));
  } catch (error) {
    return respuestaDeError(error);
  }
}

/** Pedido JSON -> respuesta de audio/wav (la acción devuelve los bytes). Los errores salen en JSON. */
export async function responderConServicioBinario(request, accion, obtenerServicio = obtenerServicioReal) {
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return respuestaJson({ error: 'El cuerpo del pedido tiene que ser JSON.' }, 400);
  }
  try {
    const servicio = await obtenerServicio();
    return crearRespuestaBinaria(await accion(servicio, cuerpo, leerIpDelPedido(request)), 'audio/wav');
  } catch (error) {
    return respuestaDeError(error);
  }
}
