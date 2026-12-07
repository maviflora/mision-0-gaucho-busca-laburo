// POST /api/entrevista/iniciar: {nombre,email,empresa,puesto,consentimiento,fondoId?} -> {entrevistaId}
// Ruta server-side: la lógica vive en src/api/servicioDeEntrevista.js.
import { responderConServicio } from '../../../api/respuestasHttp.js';

export const prerender = false;

export async function POST({ request }) {
  return responderConServicio(request, (servicio, cuerpo, ip) => servicio.iniciar(cuerpo, ip));
}
