// Lectura y validación de la configuración del backend de la entrevista (variables de entorno).

/** Se lanza cuando faltan variables de entorno obligatorias. El mensaje nombra las variables, nunca sus valores. */
export class ErrorDeConfiguracion extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.name = 'ErrorDeConfiguracion';
  }
}

import { DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS } from '../compartido/constantesDeLlamada.js';

// Modelo por defecto: familia Flash-Lite vigente (la más barata y con cupo gratis).
// Se puede cambiar con GEMINI_MODEL sin tocar código.
export const MODELO_DE_GEMINI_POR_DEFECTO = 'gemini-3.1-flash-lite';

// Tope conservador de pedidos a Gemini por día (el free tier ronda los cientos).
export const LIMITE_DIARIO_DE_GEMINI_POR_DEFECTO = 150;

// API de Gaucho (backend de Sofi): topes por defecto. Ver specs/entrevistaApiGaucho.md (D1, D2, D3).
export const MAXIMO_DE_TURNOS_POR_LLAMADA_POR_DEFECTO = 20;
export const LIMITE_DIARIO_DE_TURNOS_DE_GAUCHO_POR_DEFECTO = 100;
export const SALDO_MINIMO_DE_GAUCHO_POR_DEFECTO = 10;

// Valores de GAUCHO_ENVIAR_CONTEXTO que APAGAN el turno de contexto (cualquier otro valor, o la variable ausente, lo deja encendido).
const VALORES_QUE_APAGAN_UNA_OPCION = ['false', '0', 'no', 'off'];

const CINCO_MINUTOS_EN_MS = DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS * 1000;

/** Convierte un texto de entorno a entero positivo; si no sirve, devuelve el valor por defecto. */
function leerEnteroPositivo(valorDeEntorno, valorPorDefecto) {
  const numero = Number.parseInt(valorDeEntorno, 10);
  return Number.isInteger(numero) && numero > 0 ? numero : valorPorDefecto;
}

/** Opción encendida por defecto: solo se apaga si la variable vale false, 0, no u off (sin importar mayúsculas). */
function leerOpcionEncendidaPorDefecto(valorDeEntorno) {
  return !VALORES_QUE_APAGAN_UNA_OPCION.includes(String(valorDeEntorno ?? '').trim().toLowerCase());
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
    // API de Gaucho: la URL y la clave son opcionales acá; si faltan, las rutas de voz responden 503 (el texto sigue andando).
    urlDeGauchoApi: entorno.GAUCHO_API_URL || undefined,
    claveDeGauchoApi: entorno.GAUCHO_API_KEY || undefined,
    maximoDeTurnosPorLlamada: leerEnteroPositivo(entorno.GAUCHO_MAX_TURNOS_POR_LLAMADA, MAXIMO_DE_TURNOS_POR_LLAMADA_POR_DEFECTO),
    limiteDiarioDeTurnosDeGaucho: leerEnteroPositivo(entorno.GAUCHO_LIMITE_DIARIO_DE_TURNOS, LIMITE_DIARIO_DE_TURNOS_DE_GAUCHO_POR_DEFECTO),
    saldoMinimoDeGaucho: leerEnteroPositivo(entorno.GAUCHO_SALDO_MINIMO, SALDO_MINIMO_DE_GAUCHO_POR_DEFECTO),
    // Turno de contexto invisible (C2 de specs/contextoYFondosDeGaucho.md): gasta 1 turno de saldo de Sofi por llamada.
    // GAUCHO_ENVIAR_CONTEXTO=false lo apaga para ahorrar saldo (la llamada sigue, solo que sin contexto en la voz).
    enviarContextoAGaucho: leerOpcionEncendidaPorDefecto(entorno.GAUCHO_ENVIAR_CONTEXTO),
    // Límite por persona (specs/cierreYLimitesDeLlamada.md): GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA=false lo apaga.
    limitarLlamadasPorPersona: leerOpcionEncendidaPorDefecto(entorno.GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA),
    duracionMaximaDeLlamadaEnMs: CINCO_MINUTOS_EN_MS,
    // Rate limit por IP: pocas llamadas nuevas por hora, mensajes más holgados por minuto.
    // El mismo interruptor del límite por persona apaga este freno (para probar en local).
    maximoDeInicioPorVentana: leerOpcionEncendidaPorDefecto(entorno.GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA) ? 5 : Infinity,
    ventanaDeInicioEnMs: 60 * 60 * 1000,
    maximoDeMensajesPorVentana: 20,
    ventanaDeRitmoEnMs: 60 * 1000,
  };
}
