// POST /api/entrevista/turno: multipart {entrevistaId, file (WAV mono 16 kHz)} -> stream SSE
// con los eventos de la API de Gaucho (transcript, sentence, sing, tool_start, error, done) o un único "respaldo".
// Si algo no valida, responde JSON {error} con su status (400, 404, 409, 410, 423, 429, 503).
// Ruta server-side: la lógica vive en src/api/servicioDeEntrevista.js.
import { responderConServicioMultipart } from '../../../api/respuestasHttp.js';

export const prerender = false;

export async function POST({ request }) {
  return responderConServicioMultipart(request, (servicio, datos, ip) => servicio.turnoDeVoz(datos, ip));
}
