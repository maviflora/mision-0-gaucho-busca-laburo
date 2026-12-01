// Traduce el resultado (o el error) del servicio a una Response HTTP en JSON, igual para las tres rutas.
import { ErrorDeApi } from './errorDeApi.js';
import { ErrorDeConfiguracion } from './configuracion.js';
import { obtenerServicioDeEntrevista } from './dependenciasReales.js';

function respuestaJson(cuerpo, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/** IP del visitante según los headers que pone Vercel. */
export function leerIpDelPedido(request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'desconocida';
}

/**
 * Ejecuta una acción del servicio y arma la Response.
 * @param {Request} request
 * @param {(servicio: object, cuerpo: any, ip: string) => Promise<object>} accion
 */
export async function responderConServicio(request, accion) {
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return respuestaJson({ error: 'El cuerpo del pedido tiene que ser JSON.' }, 400);
  }
  try {
    const servicio = obtenerServicioDeEntrevista();
    return respuestaJson(await accion(servicio, cuerpo, leerIpDelPedido(request)));
  } catch (error) {
    if (error instanceof ErrorDeApi) return respuestaJson({ error: error.message }, error.estado);
    // El mensaje de configuración solo nombra variables faltantes (nunca valores): es seguro mostrarlo.
    if (error instanceof ErrorDeConfiguracion) return respuestaJson({ error: error.message }, 503);
    console.error('Error inesperado en la API de la entrevista:', error?.name);
    return respuestaJson({ error: 'Algo salió mal. Probá de nuevo.' }, 500);
  }
}
