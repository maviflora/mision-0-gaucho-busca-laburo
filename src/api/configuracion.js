// Lectura y validación de la configuración del backend de la entrevista (variables de entorno).

/** Se lanza cuando faltan variables de entorno obligatorias. El mensaje nombra las variables, nunca sus valores. */
export class ErrorDeConfiguracion extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.name = 'ErrorDeConfiguracion';
  }
}

// Modelo por defecto: familia Flash-Lite vigente (la más barata y con cupo gratis).
// Se puede cambiar con GEMINI_MODEL sin tocar código.
export const MODELO_DE_GEMINI_POR_DEFECTO = 'gemini-3.1-flash-lite';

// Tope conservador de pedidos a Gemini por día (el free tier ronda los cientos).
export const LIMITE_DIARIO_DE_GEMINI_POR_DEFECTO = 150;

const CINCO_MINUTOS_EN_MS = 5 * 60 * 1000;

/** Convierte un texto de entorno a entero positivo; si no sirve, devuelve el valor por defecto. */
function leerEnteroPositivo(valorDeEntorno, valorPorDefecto) {
  const numero = Number.parseInt(valorDeEntorno, 10);
  return Number.isInteger(numero) && numero > 0 ? numero : valorPorDefecto;
}

/**
 * Lee la configuración desde un objeto de entorno (process.env o import.meta.env).
 * Falla con un mensaje claro si falta DATABASE_URL o GEMINI_API_KEY.
 */
export function leerConfiguracion(entorno) {
  const variablesFaltantes = ['DATABASE_URL', 'GEMINI_API_KEY'].filter((nombre) => !entorno[nombre]);
  if (variablesFaltantes.length > 0) {
    throw new ErrorDeConfiguracion(
      `Faltan variables de entorno: ${variablesFaltantes.join(', ')}. Cargalas en .env (local) o en Vercel (producción).`,
    );
  }
  return {
    urlDeBaseDeDatos: entorno.DATABASE_URL,
    claveDeGemini: entorno.GEMINI_API_KEY,
    modeloDeGemini: entorno.GEMINI_MODEL || MODELO_DE_GEMINI_POR_DEFECTO,
    limiteDiarioDeGemini: leerEnteroPositivo(entorno.GEMINI_DAILY_LIMIT, LIMITE_DIARIO_DE_GEMINI_POR_DEFECTO),
    duracionMaximaDeLlamadaEnMs: CINCO_MINUTOS_EN_MS,
    // Rate limit por IP: pocas llamadas nuevas por hora, mensajes más holgados por minuto.
    maximoDeInicioPorVentana: 5,
    ventanaDeInicioEnMs: 60 * 60 * 1000,
    maximoDeMensajesPorVentana: 20,
    ventanaDeRitmoEnMs: 60 * 1000,
  };
}
