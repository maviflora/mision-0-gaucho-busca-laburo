// Arma el servicio de la entrevista con las piezas REALES (Neon + Gemini + prompts del personaje).
// Es lo único que lee variables de entorno; las rutas lo usan y los tests no lo necesitan.
import { crearBaseDeAgendaNeon } from './baseDeAgenda.js';
import { crearBaseDeDatosNeon } from './baseDeDatos.js';
import { crearClienteGauchoApi } from './clienteGauchoApi.js';
import { crearClienteGemini } from './clienteGemini.js';
import { ErrorDeConfiguracion, leerConfiguracion } from './configuracion.js';
import { crearServicioDeEntrevista } from './servicioDeEntrevista.js';

// Los prompts los escribe otro módulo (src/data/personaGaucho.js). Se carga con import.meta.glob
// para que el build no se rompa si el archivo todavía no existe: en ese caso falla con un mensaje claro al usarlo.
const modulosDelPersonaje = import.meta.glob('../data/personaGaucho.js', { eager: true });

let servicioCompartido = null;

/** Devuelve el servicio real (se crea una sola vez por instancia). Lanza ErrorDeConfiguracion si falta algo. */
export function obtenerServicioDeEntrevista() {
  if (servicioCompartido) return servicioCompartido;

  const configuracion = leerConfiguracion({ ...import.meta.env, ...process.env });
  const personaje = Object.values(modulosDelPersonaje)[0];
  if (!personaje?.PROMPT_DE_GAUCHO || !personaje?.PROMPT_DE_EXTRACCION_DE_OFERTA) {
    throw new ErrorDeConfiguracion('Falta src/data/personaGaucho.js con PROMPT_DE_GAUCHO y PROMPT_DE_EXTRACCION_DE_OFERTA.');
  }

  servicioCompartido = crearServicioDeEntrevista({
    baseDeDatos: crearBaseDeDatosNeon(configuracion.urlDeBaseDeDatos),
    gemini: crearClienteGemini({ claveDeGemini: configuracion.claveDeGemini, modeloDeGemini: configuracion.modeloDeGemini }),
    prompts: { promptDeGaucho: personaje.PROMPT_DE_GAUCHO, promptDeExtraccion: personaje.PROMPT_DE_EXTRACCION_DE_OFERTA },
    // Sin URL o sin clave no hay cliente: el servicio responde 503 nombrando la variable que falta.
    clienteGaucho:
      configuracion.urlDeGauchoApi && configuracion.claveDeGauchoApi
        ? crearClienteGauchoApi({ urlBase: configuracion.urlDeGauchoApi, clave: configuracion.claveDeGauchoApi })
        : null,
    configuracion,
    agenda: crearBaseDeAgendaNeon(configuracion.urlDeBaseDeDatos),
  });
  return servicioCompartido;
}
