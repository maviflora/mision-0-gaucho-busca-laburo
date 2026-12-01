// Lógica pura de la entrevista con Gaucho (sin Astro, sin red, sin base real).
// Todo lo externo (base de datos, Gemini, prompts, reloj) entra inyectado: así se testea con dobles de prueba.
// Las rutas de src/pages/api/entrevista/ solo traducen HTTP <-> este servicio.
import { ErrorDeApi } from './errorDeApi.js';
import { crearLimitadorDeRitmo } from './limitadorDeRitmo.js';
import { validarDatosDeContratante, validarIdDeEntrevista, validarTextoDeMensaje } from './validaciones.js';

export { ErrorDeApi };

// Campo trampa anti-spam: un humano nunca lo ve ni lo completa; un bot sí.
export const NOMBRE_DEL_CAMPO_TRAMPA = 'sitioWeb';

// Excusa del personaje cuando no se puede hablar con Gemini (cupo agotado o falla).
export const EXCUSA_DE_GAUCHO_EN_MODO_RESPALDO =
  'Uy, se me cortó la señal acá en el campo, no te escucho más. Escribime por mail y seguimos por ahí, ¿dale?';

/** Convierte un instante en la fecha (UTC, AAAA-MM-DD) con la que se cuenta el uso diario de Gemini. */
function fechaDelDia(instanteEnMs) {
  return new Date(instanteEnMs).toISOString().slice(0, 10);
}

/** Recorta un valor a texto limpio de largo máximo; devuelve null si no es texto utilizable. */
function textoOpcional(valor, largoMaximo) {
  if (typeof valor !== 'string' || valor.trim() === '') return null;
  return valor.trim().slice(0, largoMaximo);
}

/**
 * Intenta leer un JSON de la respuesta de Gemini (tolera que venga envuelto en ```json ... ```).
 * Devuelve null si no se puede interpretar.
 */
function interpretarJson(textoDeGemini) {
  if (typeof textoDeGemini !== 'string') return null;
  const sinCercas = textoDeGemini.replace(/```(?:json)?/gi, '').trim();
  try {
    const interpretado = JSON.parse(sinCercas);
    return interpretado !== null && typeof interpretado === 'object' ? interpretado : null;
  } catch {
    return null;
  }
}

/** Oferta mínima armada con lo que la persona completó en el formulario. */
function ofertaDelFormulario(contratante) {
  return {
    puesto: contratante.puesto,
    empresa: contratante.empresa,
    sueldo: null,
    modalidad: null,
    resumen: 'Oferta tomada del formulario: no se pudo extraer el detalle de la conversación.',
    estado: 'del_formulario',
  };
}

/** Normaliza lo que devolvió Gemini; los campos que falten se completan con el formulario. */
function ofertaExtraida(jsonDeGemini, contratante) {
  return {
    puesto: textoOpcional(jsonDeGemini.puesto, 120) ?? contratante.puesto,
    empresa: textoOpcional(jsonDeGemini.empresa, 120) ?? contratante.empresa,
    sueldo: textoOpcional(jsonDeGemini.sueldo, 120),
    modalidad: textoOpcional(jsonDeGemini.modalidad, 120),
    resumen: textoOpcional(jsonDeGemini.resumen, 1000),
    estado: 'extraida',
  };
}

/**
 * @param {object} dependencias
 * @param {object} dependencias.baseDeDatos interfaz de src/api/baseDeDatos.js
 * @param {{generar: (pedido: object) => Promise<string>}} dependencias.gemini
 * @param {{promptDeGaucho: string, promptDeExtraccion: string}} dependencias.prompts
 * @param {object} dependencias.configuracion límites (ver src/api/configuracion.js)
 * @param {() => number} [dependencias.ahora] reloj en ms (inyectable para tests)
 */
export function crearServicioDeEntrevista({ baseDeDatos, gemini, prompts, configuracion, ahora = Date.now }) {
  const limitadorDeInicio = crearLimitadorDeRitmo({
    maximo: configuracion.maximoDeInicioPorVentana,
    ventanaMs: configuracion.ventanaDeInicioEnMs ?? configuracion.ventanaDeRitmoEnMs,
    ahora,
  });
  const limitadorDeMensajes = crearLimitadorDeRitmo({
    maximo: configuracion.maximoDeMensajesPorVentana,
    ventanaMs: configuracion.ventanaDeRitmoEnMs,
    ahora,
  });

  /** Busca la entrevista o lanza 404. */
  async function buscarEntrevistaExistente(entrevistaId) {
    const entrevista = await baseDeDatos.obtenerEntrevista(entrevistaId);
    if (!entrevista) throw new ErrorDeApi(404, 'No encontré esa entrevista.');
    return entrevista;
  }

  /**
   * Hace un pedido a Gemini respetando el tope diario.
   * Devuelve el texto, o null si no se puede (cupo agotado o Gemini falló): el que llama decide el plan B.
   * Nunca deja escapar el error original (podría arrastrar datos sensibles).
   */
  async function pedirAGeminiSiHayCupo(pedido) {
    const fecha = fechaDelDia(ahora());
    const pedidosDeHoy = await baseDeDatos.leerPedidosDeGeminiDelDia(fecha);
    if (pedidosDeHoy >= configuracion.limiteDiarioDeGemini) return null;
    await baseDeDatos.sumarPedidoDeGemini(fecha);
    try {
      return await gemini.generar(pedido);
    } catch {
      return null;
    }
  }

  /** Guarda la excusa de Gaucho, marca la entrevista en modo respaldo y arma la respuesta. */
  async function responderEnModoRespaldo(entrevistaId) {
    await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'gaucho', texto: EXCUSA_DE_GAUCHO_EN_MODO_RESPALDO });
    await baseDeDatos.marcarModoRespaldo(entrevistaId);
    return { respuesta: EXCUSA_DE_GAUCHO_EN_MODO_RESPALDO, modoRespaldo: true };
  }

  return {
    /** POST /api/entrevista/iniciar */
    async iniciar(datos, ip) {
      if (!limitadorDeInicio.intentar(ip)) {
        throw new ErrorDeApi(429, 'Demasiados intentos. Probá de nuevo más tarde.');
      }
      // Honeypot: si el campo trampa viene lleno es un bot. Se le responde "bien" sin guardar nada.
      if (datos && typeof datos === 'object' && datos[NOMBRE_DEL_CAMPO_TRAMPA]) {
        return { entrevistaId: `trampa-${ahora()}` };
      }
      const contratante = validarDatosDeContratante(datos);
      const entrevistaId = await baseDeDatos.crearEntrevista({ contratante, inicio: new Date(ahora()) });
      return { entrevistaId };
    },

    /** POST /api/entrevista/mensaje */
    async enviarMensaje(datos, ip) {
      if (!limitadorDeMensajes.intentar(ip)) {
        throw new ErrorDeApi(429, 'Estás mandando mensajes muy rápido. Esperá un ratito.');
      }
      const entrevistaId = validarIdDeEntrevista(datos?.entrevistaId);
      const texto = validarTextoDeMensaje(datos?.texto);
      const entrevista = await buscarEntrevistaExistente(entrevistaId);

      if (entrevista.fin) throw new ErrorDeApi(409, 'La llamada ya terminó.');
      const milisegundosTranscurridos = ahora() - new Date(entrevista.inicio).getTime();
      if (milisegundosTranscurridos > configuracion.duracionMaximaDeLlamadaEnMs) {
        throw new ErrorDeApi(410, 'Se acabó el tiempo de la llamada (máximo 5 minutos).');
      }

      await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'contratante', texto });

      // Si la entrevista ya está en modo respaldo no se vuelve a gastar cupo de Gemini.
      if (entrevista.modoRespaldo) return responderEnModoRespaldo(entrevistaId);

      const mensajes = await baseDeDatos.listarMensajes(entrevistaId);
      const respuestaDeGemini = await pedirAGeminiSiHayCupo({
        instruccionDeSistema: prompts.promptDeGaucho,
        historial: mensajes.map(({ autor, texto: textoDelMensaje }) => ({ autor, texto: textoDelMensaje })),
      });
      if (!respuestaDeGemini || respuestaDeGemini.trim() === '') return responderEnModoRespaldo(entrevistaId);

      await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'gaucho', texto: respuestaDeGemini });
      return { respuesta: respuestaDeGemini, modoRespaldo: false };
    },

    /** POST /api/entrevista/finalizar */
    async finalizar(datos) {
      const entrevistaId = validarIdDeEntrevista(datos?.entrevistaId);
      const entrevista = await buscarEntrevistaExistente(entrevistaId);
      if (entrevista.fin) throw new ErrorDeApi(409, 'La llamada ya estaba finalizada.');

      const mensajes = await baseDeDatos.listarMensajes(entrevistaId);
      let oferta = ofertaDelFormulario(entrevista.contratante);

      // Solo se intenta extraer la oferta si hubo conversación y no estamos en modo respaldo.
      if (mensajes.length > 0 && !entrevista.modoRespaldo) {
        const transcripcion = mensajes.map((m) => `${m.autor}: ${m.texto}`).join('\n');
        const respuestaDeGemini = await pedirAGeminiSiHayCupo({
          instruccionDeSistema: prompts.promptDeExtraccion,
          historial: [{ autor: 'contratante', texto: transcripcion }],
          pedirJson: true,
        });
        const json = interpretarJson(respuestaDeGemini);
        if (json) oferta = ofertaExtraida(json, entrevista.contratante);
      }

      await baseDeDatos.guardarOferta({ entrevistaId, oferta });
      await baseDeDatos.cerrarEntrevista(entrevistaId, new Date(ahora()));
      return { ok: true, oferta };
    },
  };
}
