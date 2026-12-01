// POST /api/entrevista/mensaje: {entrevistaId,texto} -> {respuesta, modoRespaldo}
// Ruta server-side: la lógica vive en src/api/servicioDeEntrevista.js.
import { responderConServicio } from '../../../api/respuestasHttp.js';

export const prerender = false;

export async function POST({ request }) {
  return responderConServicio(request, (servicio, cuerpo, ip) => servicio.enviarMensaje(cuerpo, ip));
}
