// Interfaz GauchoBrain: el "cerebro" de Gaucho en la entrevista. Habla con el backend (lo hace otro agente):
//   POST /api/entrevista/iniciar   { nombre, email, empresa, puesto, consentimiento } -> { entrevistaId }
//   POST /api/entrevista/mensaje   { entrevistaId, texto }                            -> { respuesta, modoRespaldo }
//   POST /api/entrevista/finalizar { entrevistaId }                                   -> {}
// En los tests se inyecta un fetch de prueba (o un brain entero de prueba). Spec: specs/videollamadaGaucho.md

export const MENSAJE_DE_ERROR_AMABLE = 'Se me cortó el cable: todavía no tengo la línea lista. Probá de nuevo en un rato.';

/** Error que la UI puede mostrar tal cual, sin asustar a nadie. */
export class ErrorDelBrain extends Error {}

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
    if (!respuestaHttp.ok) throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
    try {
      return await respuestaHttp.json();
    } catch {
      throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
    }
  }

  return {
    /** Arranca la entrevista con los datos del lobby y guarda el id. */
    async iniciar({ nombre, email, empresa, puesto, consentimiento }) {
      const respuesta = await publicarJson('/api/entrevista/iniciar', { nombre, email, empresa, puesto, consentimiento });
      if (!respuesta?.entrevistaId) throw new ErrorDelBrain(MENSAJE_DE_ERROR_AMABLE);
      entrevistaId = respuesta.entrevistaId;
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
