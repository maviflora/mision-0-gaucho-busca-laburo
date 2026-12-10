// POST /api/agenda/reservas: {tipo,inicio,nombre,email,empresa,rol?,consentimiento} -> 201 con la reserva.
// La lógica vive en src/api/servicioDeAgenda.js.
import { responderConServicio } from '../../../api/respuestasHttp.js';
import { obtenerServicioDeAgenda } from '../../../api/dependenciasDeAgenda.js';

export const prerender = false;

export async function POST({ request }) {
  return responderConServicio(request, (servicio, cuerpo, ip) => servicio.reservar(cuerpo, ip), obtenerServicioDeAgenda, 201);
}
