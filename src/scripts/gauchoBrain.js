// Interfaz GauchoBrain: el "cerebro" de Gaucho en la entrevista. Habla con el backend:
//   POST /api/entrevista/iniciar   { nombre, email, empresa, puesto, consentimiento, fondoId } -> { entrevistaId, modoRespaldo? }
//        fondoId: id del fondo de la sala (uruguay, oficina, sierras, campera). Solo el id: el texto del contexto lo arma el
//        servidor desde src/compartido/textosDeLosFondos.js (así no se puede inyectar texto desde el navegador).
//   POST /api/entrevista/mensaje   { entrevistaId, texto }                            -> { respuesta, modoRespaldo }   (chat por texto: contesta Gaucho; Gemini de respaldo)
//   POST /api/entrevista/turno     multipart { entrevistaId, file: WAV mono 16 kHz }  -> stream SSE de eventos          (voz, API de Gaucho)
//        eventos: transcript, sentence, sing, tool_start, error, done y respaldo { motivo, excusa }
//        errores previos (JSON { error }): 400, 404, 409, 410, 423 (Gaucho ocupado), 429, 503
//   POST /api/entrevista/voz       { entrevistaId, texto }                            -> audio/wav (la voz de una oración)
//   POST /api/entrevista/finalizar { entrevistaId }                                   -> {}
// El navegador nunca habla con la API de Gaucho ni ve su clave: solo llama a estas rutas.
// En los tests se inyecta un fetch de prueba (o un brain entero de prueba).
// Specs: specs/videollamadaGaucho.md y specs/entrevistaApiGaucho.md

import { leerEventosSse } from '../compartido/eventosSse.js';
import { MENSAJE_DE_GAUCHO_EN_REUNION, MENSAJE_DE_GAUCHO_OCUPADO, MENSAJE_DE_LLAMADA_RECIENTE, MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY } from '../compartido/constantesDeLlamada.js';

export const MENSAJE_DE_ERROR_AMABLE = 'Se me cortó el cable: todavía no tengo la línea lista. Probá de nuevo en un rato.';

/** Error que la UI puede mostrar tal cual, sin asustar a nadie. */
export class ErrorDelBrain extends Error {
  /** `status` es el código HTTP del servidor cuando el error vino de una respuesta (p. ej. 423 = Gaucho ocupado). */
  constructor(mensaje, { status = null } = {}) {
    super(mensaje);
    this.status = status;
  }
}

export { MENSAJE_DE_GAUCHO_OCUPADO }; // el texto vive en src/compartido/ (lo comparte con el servidor)

/** Mensaje amable según el código HTTP con el que contestó el servidor antes de empezar el stream o el audio. */
function traducirErrorHttp(status) {
  const mensajePorStatus = {
    423: MENSAJE_DE_GAUCHO_OCUPADO,
    429: 'Hay mucha gente llamando a Gaucho. Esperá un ratito y probá de nuevo.',
    410: 'La llamada ya terminó.',
    409: 'La llamada ya está cerrada.',
  };
  return new ErrorDelBrain(mensajePorStatus[status] ?? MENSAJE_DE_ERROR_AMABLE, { status });
}

/**
 * Crea el brain. `fetchImpl` se puede reemplazar en los tests; por defecto usa el fetch del navegador.
 * Guarda el entrevistaId que devuelve `iniciar` para los mensajes siguientes.
 */
export function crearGauchoBrain({ fetchImpl = (...argumentos) => globalThis.fetch(...argumentos) } = {}) {
  let entrevistaId = null;

  /** POST con JSON; si la red falla o el servidor contesta mal, tira un ErrorDelBrain amable. */
  async function publicarJson(ruta, cuerpo) {
    let respuestaHttp;
    try {
      respuestaHttp = await fetchImpl(ruta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      });
    } catch {
      throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
    }
    if (!respuestaHttp.ok) {
      // Los carteles del límite por persona y el de "en una reunión" se muestran tal cual; cualquier otro texto del servidor se traduce.
      const textoDelServidor = (await respuestaHttp.json?.().catch(() => null))?.error;
      if ([MENSAJE_DE_LLAMADA_RECIENTE, MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY, MENSAJE_DE_GAUCHO_EN_REUNION].includes(textoDelServidor)) {
        throw new ErrorDelBrain(textoDelServidor, { status: respuestaHttp.status });
      }
      throw traducirErrorHttp(respuestaHttp.status);
    }
    try {
      return await respuestaHttp.json();
    } catch {
      throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
    }
  }

  return {
    /** Arranca la entrevista con los datos del lobby y guarda el id. */
    async iniciar({ nombre, email, empresa, puesto, consentimiento, fondoId }) {
      const respuesta = await publicarJson('/api/entrevista/iniciar', { nombre, email, empresa, puesto, consentimiento, fondoId });
      if (!respuesta?.entrevistaId) throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
      entrevistaId = respuesta.entrevistaId;
      return { modoRespaldo: Boolean(respuesta.modoRespaldo) }; // true si el servidor ya arranca a Gaucho en respaldo (sin saldo)
    },

    /**
     * Manda un turno de voz (WAV mono 16 kHz) y devuelve un async iterator de eventos { evento, datos }
     * (transcript, sentence, sing, tool_start, error, done, respaldo). Si el servidor rechaza el pedido antes
     * de empezar el stream, tira un ErrorDelBrain con `status` (p. ej. 423 = Gaucho ocupado).
     */
    async enviarTurnoDeVoz(wavBlob) {
      if (!entrevistaId) throw new ErrorDelBrain('Primero hay que iniciar la entrevista.');
      const formulario = new FormData(); // sin Content-Type: el navegador arma el boundary del multipart
      formulario.append('entrevistaId', entrevistaId);
      formulario.append('file', wavBlob, 'turno.wav');
      let respuestaHttp;
      try {
        respuestaHttp = await fetchImpl('/api/entrevista/turno', { method: 'POST', body: formulario });
      } catch {
        throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
      }
      if (!respuestaHttp.ok) throw traducirErrorHttp(respuestaHttp.status);
      if (!respuestaHttp.body) throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
      return leerEventosSse(respuestaHttp.body);
    },

    /** Pide la voz de Gaucho para una oración y devuelve el audio WAV como Blob. */
    async obtenerVozDeOracion(texto) {
      if (!entrevistaId) throw new ErrorDelBrain('Primero hay que iniciar la entrevista.');
      let respuestaHttp;
      try {
        respuestaHttp = await fetchImpl('/api/entrevista/voz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entrevistaId, texto }),
        });
      } catch {
        throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
      }
      if (!respuestaHttp.ok) throw traducirErrorHttp(respuestaHttp.status);
      try {
        return await respuestaHttp.blob();
      } catch {
        throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
      }
    },

    /** Le manda lo que dijo o escribió el visitante y devuelve { respuesta, modoRespaldo }. */
    async enviarMensaje(texto) {
      if (!entrevistaId) throw new ErrorDelBrain('Primero hay que iniciar la entrevista.');
      const { respuesta, modoRespaldo } = await publicarJson('/api/entrevista/mensaje', { entrevistaId, texto });
      return { respuesta, modoRespaldo: Boolean(modoRespaldo) };
    },

    /** Cierra la entrevista en el backend. Si ya estaba cerrada o nunca arrancó, no hace nada. */
    async finalizar() {
      if (!entrevistaId) return;
      const idACerrar = entrevistaId;
      entrevistaId = null;
      await publicarJson('/api/entrevista/finalizar', { entrevistaId: idACerrar });
    },
  };
}
