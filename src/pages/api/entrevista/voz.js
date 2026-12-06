// POST /api/entrevista/voz: {entrevistaId, texto} -> audio/wav con la voz de Gaucho (proxy de /tts de la API).
// Errores en JSON {error}. Ruta server-side: la lógica vive en src/api/servicioDeEntrevista.js.
import { responderConServicioBinario } from '../../../api/respuestasHttp.js';

export const prerender = false;

export async function POST({ request }) {
  return responderConServicioBinario(request, (servicio, cuerpo, ip) => servicio.voz(cuerpo, ip));
}
