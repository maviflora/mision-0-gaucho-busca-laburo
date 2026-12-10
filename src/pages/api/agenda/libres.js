// GET /api/agenda/libres?tipo=reunion|contratacion -> {libres: [{inicio, fin}]}. Lógica: src/api/servicioDeAgenda.js.
import { responderConsulta } from '../../../api/respuestasHttp.js';
import { obtenerServicioDeAgenda } from '../../../api/dependenciasDeAgenda.js';

export const prerender = false;

export async function GET({ request }) {
  const tipo = new URL(request.url).searchParams.get('tipo');
  return responderConsulta(request, (servicio, ip) => servicio.libres(tipo, ip), obtenerServicioDeAgenda);
}
