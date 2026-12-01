// POST /api/entrevista/finalizar: {entrevistaId} -> {ok, oferta}
// Ruta server-side: la lógica vive en src/api/servicioDeEntrevista.js.
import { responderConServicio } from '../../../api/respuestasHttp.js';

export const prerender = false;

export async function POST({ request }) {
  return responderConServicio(request, (servicio, cuerpo, ip) => servicio.finalizar(cuerpo));
}
