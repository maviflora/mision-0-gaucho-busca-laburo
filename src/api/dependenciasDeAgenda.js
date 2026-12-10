// Arma el servicio de la agenda con la base real. Solo necesita DATABASE_URL (no usa Gemini ni la API de Gaucho).
import { crearBaseDeAgendaNeon } from './baseDeAgenda.js';
import { ErrorDeConfiguracion } from './configuracion.js';
import { crearServicioDeAgenda } from './servicioDeAgenda.js';

let servicioCompartido = null;

/** Devuelve el servicio real (se crea una sola vez por instancia). Lanza ErrorDeConfiguracion si falta la URL. */
export function obtenerServicioDeAgenda() {
  if (servicioCompartido) return servicioCompartido;
  const { DATABASE_URL: urlDeBaseDeDatos } = { ...import.meta.env, ...process.env };
  if (!urlDeBaseDeDatos) throw new ErrorDeConfiguracion('Faltan variables de entorno: DATABASE_URL.');
  servicioCompartido = crearServicioDeAgenda({ baseDeAgenda: crearBaseDeAgendaNeon(urlDeBaseDeDatos) });
  return servicioCompartido;
}
