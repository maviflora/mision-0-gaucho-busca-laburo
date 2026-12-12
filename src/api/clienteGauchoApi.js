// Cliente de la API de Sofi (backend de Gaucho: transcripción, cerebro y voz del robot), con fetch.
// Todo lo externo entra inyectado (fetch, URL base, clave) para testear con un servidor falso.
// La clave viaja SOLO en el header X-Api-Key y jamás se incluye en los errores que lanza este módulo.
import { leerEventosSse } from '../compartido/eventosSse.js';

const MILISEGUNDOS_MAXIMOS_DE_ESPERA_POR_DEFECTO = 60_000;

/**
 * Falla de la API de Gaucho ya traducida a un motivo que el servicio entiende.
 * motivo: 'sin_creditos' (402) | 'api_caida' (cualquier otra falla, corte o timeout).
 * estadoHttp: status HTTP numérico de la respuesta (diagnóstico), o null si no hubo respuesta (red, timeout, corte).
 * El mensaje es genérico a propósito: no arrastra el cuerpo ni el error original (podrían traer la clave).
 */
export class ErrorDeGauchoApi extends Error {
  constructor(motivo, estadoHttp = null) {
    super(motivo === 'sin_creditos' ? 'La API de Gaucho no tiene créditos.' : 'La API de Gaucho no responde.');
    this.name = 'ErrorDeGauchoApi';
    this.motivo = motivo;
    this.estadoHttp = estadoHttp;
  }
}

/**
 * @param {{urlBase: string, clave: string, fetchInyectado?: typeof fetch, esperaMaximaEnMs?: number}} opciones
 */
export function crearClienteGauchoApi({ urlBase, clave, fetchInyectado = fetch, esperaMaximaEnMs = MILISEGUNDOS_MAXIMOS_DE_ESPERA_POR_DEFECTO }) {
  const urlSinBarraFinal = urlBase.replace(/\/+$/, '');

  /** Hace el pedido. Cualquier falla (red, timeout, estado no 2xx) se traduce a ErrorDeGauchoApi. */
  async function pedir(ruta, opciones = {}, señalDeCorte = AbortSignal.timeout(esperaMaximaEnMs)) {
    let respuesta;
    try {
      respuesta = await fetchInyectado(`${urlSinBarraFinal}${ruta}`, {
        ...opciones,
        headers: { ...opciones.headers, 'X-Api-Key': clave },
        signal: señalDeCorte,
      });
    } catch {
      throw new ErrorDeGauchoApi('api_caida'); // el error original podría traer la clave: no se reenvía
    }
    if (respuesta.status === 402) throw new ErrorDeGauchoApi('sin_creditos', respuesta.status);
    if (!respuesta.ok) throw new ErrorDeGauchoApi('api_caida', respuesta.status);
    return respuesta;
  }

  return {
    /**
     * POST /audio/converse. Devuelve un iterable asíncrono de eventos {evento, datos}.
     * Si el stream se corta o vence el tiempo mientras se lee, la iteración falla con ErrorDeGauchoApi('api_caida').
     * @param {{audio: Uint8Array, idioma?: string, señal?: AbortSignal}} datos audio WAV mono 16 kHz; `señal` corta el pedido
     *   (por ejemplo, cuando el visitante se fue y ya no hace falta que Sofi siga contestando)
     */
    async converse({ audio, idioma = 'es', señal }) {
      const formulario = new FormData();
      formulario.append('file', new Blob([audio], { type: 'audio/wav' }), 'turno.wav');
      formulario.append('idioma', idioma);
      // La espera máxima y la señal de corte valen las dos: corta la primera que ocurra.
      const señalDeCorte = señal ? AbortSignal.any([AbortSignal.timeout(esperaMaximaEnMs), señal]) : undefined;
      const respuesta = await pedir('/audio/converse', { method: 'POST', body: formulario }, señalDeCorte);
      if (!respuesta.body) throw new ErrorDeGauchoApi('api_caida');
      return (async function* () {
        try {
          yield* leerEventosSse(respuesta.body);
        } catch {
          throw new ErrorDeGauchoApi('api_caida');
        }
      })();
    },

    /** POST /tts. Devuelve los bytes del WAV con la voz de Gaucho. No descuenta turnos. */
    async tts({ texto }) {
      const respuesta = await pedir('/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: texto }),
      });
      try {
        return new Uint8Array(await respuesta.arrayBuffer());
      } catch {
        throw new ErrorDeGauchoApi('api_caida');
      }
    },

    /** POST /conversacion/reset: la próxima charla arranca de cero. */
    async reset() {
      await pedir('/conversacion/reset', { method: 'POST' });
    },

    /** GET /creditos -> {activo, saldo, usados}. */
    async creditos() {
      const respuesta = await pedir('/creditos', { method: 'GET' });
      try {
        return await respuesta.json();
      } catch {
        throw new ErrorDeGauchoApi('api_caida');
      }
    },
  };
}
