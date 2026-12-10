// GET /api/agenda/estado -> {disponibleAhora, motivo}. La lógica vive en src/api/servicioDeAgenda.js.
import { responderConsulta } from '../../../api/respuestasHttp.js';
import { obtenerServicioDeAgenda } from '../../../api/dependenciasDeAgenda.js';

export const prerender = false;

export async function GET({ request }) {
  return responderConsulta(request, (servicio, ip) => servicio.estado(ip), obtenerServicioDeAgenda);
}
