// Lógica pura de la entrevista con Gaucho (sin Astro, sin red, sin base real).
// Todo lo externo (base de datos, Gemini, prompts, reloj) entra inyectado: así se testea con dobles de prueba.
// Las rutas de src/pages/api/entrevista/ solo traducen HTTP <-> este servicio.
import { ErrorDeApi } from './errorDeApi.js';
import { MENSAJE_DE_GAUCHO_EN_REUNION, MENSAJE_DE_GAUCHO_OCUPADO, MILISEGUNDOS_DE_VOZ_RECIENTE } from '../compartido/constantesDeLlamada.js';
import { crearLimitadorDeRitmo } from './limitadorDeRitmo.js';
import { motivoParaNoLlamar, VENTANA_DE_BUSQUEDA_EN_MS } from './limiteDeLlamadasPorPersona.js';
import { ErrorDeGauchoApi } from './clienteGauchoApi.js';
import { construirContextoDeLlamada } from './contextoDeLlamada.js';
import { convertirWavAMono16k, normalizarWavParaNavegador } from './audioWav.js';
import { ID_DEL_FONDO_POR_DEFECTO, TEXTOS_DE_LOS_FONDOS } from '../compartido/textosDeLosFondos.js';
import {
  validarAudioDeTurno,
  validarDatosDeContratante,
  validarFondoId,
  validarIdDeEntrevista,
  validarTextoDeMensaje,
  validarTextoDeVoz,
} from './validaciones.js';

export { ErrorDeApi };

// Campo trampa anti-spam: un humano nunca lo ve ni lo completa; un bot sí.
export const NOMBRE_DEL_CAMPO_TRAMPA = 'sitioWeb';

// Excusa del personaje cuando no se puede hablar con Gemini (cupo agotado o falla).
export const EXCUSA_DE_GAUCHO_EN_MODO_RESPALDO =
  'Uy, se me cortó la señal acá en el campo, no te escucho más. Escribime por mail y seguimos por ahí, ¿dale?';

// Mensaje amable cuando Gaucho ya está en otra llamada (la API de Sofi tiene una sola memoria global: supuesto S1).
// Vive en src/compartido/ porque el navegador muestra el mismo texto.
export { MENSAJE_DE_GAUCHO_OCUPADO };

// Cuánto se recuerda la respuesta de GET /creditos antes de volver a consultarla.
const MILISEGUNDOS_DE_CACHE_DE_CREDITOS = 60 * 1000;
// Un turno de voz que no termina (cliente que se fue sin avisar, API colgada) suelta solo el candado a los 90 s.
const MILISEGUNDOS_DE_VENCIMIENTO_DEL_CANDADO = 90 * 1000;
const MENSAJE_DE_ERROR_GENERICO_DE_GAUCHO = 'No pude procesar ese turno. Probá de nuevo.';

/**
 * C2: lo único que se le reenvía al navegador de lo que manda la API de Sofi. Solo pasan los eventos conocidos y,
 * de cada uno, solo los campos conocidos; el mensaje del evento "error" se reemplaza por uno genérico (el original
 * podría traer detalles internos). Devuelve null si el evento no se reenvía (ping, desconocidos o con datos rotos).
 */
function depurarEventoDeLaApi(evento, datos) {
  switch (evento) {
    case 'transcript':
      return typeof datos?.text === 'string' ? { evento, datos: { text: datos.text } } : null;
    case 'sentence':
      if (typeof datos?.text !== 'string') return null;
      return { evento, datos: Number.isInteger(datos.index) ? { text: datos.text, index: datos.index } : { text: datos.text } };
    case 'sing':
      return typeof datos?.lyrics === 'string' ? { evento, datos: { lyrics: datos.lyrics } } : null;
    case 'tool_start':
      return { evento, datos: {} };
    case 'error':
      return { evento, datos: { message: MENSAJE_DE_ERROR_GENERICO_DE_GAUCHO } };
    case 'done':
      return { evento, datos: typeof datos?.full === 'string' ? { full: datos.full } : {} };
    default:
      return null;
  }
}

// Tiempo máximo del turno de contexto invisible (tts + conversión + converse + leer el stream). Pasado esto se corta y
// la llamada sigue sin contexto. `iniciar` espera este turno antes de responder, así que no puede ser largo.
const MILISEGUNDOS_MAXIMOS_DEL_TURNO_DE_CONTEXTO = 15 * 1000;
// Tiempo máximo para que Gaucho conteste un mensaje escrito (tts + conversión + converse + leer el stream). Pasado esto
// contesta Gemini (que tiene su propio tope de 15 s): la persona está mirando "Pensando…" mientras tanto.
const MILISEGUNDOS_MAXIMOS_DEL_TURNO_ESCRITO = 20 * 1000;

// Valores por defecto de los topes de la API de Gaucho si la configuración no los trae.
const MAXIMO_DE_TURNOS_POR_VENTANA_POR_DEFECTO = 6; // turnos de voz por IP por ventana de ritmo
const MAXIMO_DE_VOZ_POR_VENTANA_POR_DEFECTO = 60; // pedidos de /voz por IP: hay uno por oración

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

/** Contexto de la llamada (C1) de una entrevista guardada: es el mismo texto que se le dice a Gaucho y se le da a Gemini. */
function contextoDeLaEntrevista(entrevista) {
  const textosDelFondo = TEXTOS_DE_LOS_FONDOS[entrevista.fondoId] ?? TEXTOS_DE_LOS_FONDOS[ID_DEL_FONDO_POR_DEFECTO];
  return construirContextoDeLlamada({
    nombre: entrevista.contratante?.nombre,
    empresa: entrevista.contratante?.empresa,
    puesto: entrevista.contratante?.puesto,
    contextoDelFondo: textosDelFondo.contexto,
  });
}

/** Espera la promesa, pero si la señal se aborta antes, termina con un error (la promesa original se abandona sin ruido). */
function esperarOAbortar(promesa, señal) {
  promesa.catch(() => {}); // si se abandona y después falla, que no quede un rechazo sin atender
  return new Promise((resolver, rechazar) => {
    if (señal.aborted) return rechazar(new Error('abortado'));
    señal.addEventListener('abort', () => rechazar(new Error('abortado')), { once: true });
    promesa.then(resolver, rechazar);
  });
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
 * @param {object|null} [dependencias.clienteGaucho] cliente de la API de Sofi (src/api/clienteGauchoApi.js); null si falta su configuración
 * @param {{obtenerReservaEnCurso: (instante: Date) => Promise<{email: string} | null>} | null} [dependencias.agenda]
 *   la agenda (src/api/baseDeAgenda.js): durante un turno reservado solo puede llamar quien lo reservó
 * @param {() => number} [dependencias.ahora] reloj en ms (inyectable para tests)
 * @param {(mensaje: string) => void} [dependencias.registrarAviso] donde se anotan avisos sin datos personales (por defecto, console.warn)
 */
export function crearServicioDeEntrevista({
  baseDeDatos, gemini, prompts, configuracion, clienteGaucho = null, agenda = null, ahora = Date.now, registrarAviso = console.warn,
}) {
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

  const limitadorDeTurnosDeVoz = crearLimitadorDeRitmo({
    maximo: configuracion.maximoDeTurnosPorVentana ?? MAXIMO_DE_TURNOS_POR_VENTANA_POR_DEFECTO,
    ventanaMs: configuracion.ventanaDeRitmoEnMs,
    ahora,
  });
  const limitadorDeVoz = crearLimitadorDeRitmo({
    maximo: configuracion.maximoDeVozPorVentana ?? MAXIMO_DE_VOZ_POR_VENTANA_POR_DEFECTO,
    ventanaMs: configuracion.ventanaDeRitmoEnMs,
    ahora,
  });
  // Un mensaje escrito que contesta Gaucho gasta saldo igual que un turno de voz: mismo ritmo máximo, contado aparte
  // para que escribir no deje sin voz a la persona. Pasado el ritmo no hay error: contesta Gemini.
  const limitadorDeTextosAGaucho = crearLimitadorDeRitmo({
    maximo: configuracion.maximoDeTurnosPorVentana ?? MAXIMO_DE_TURNOS_POR_VENTANA_POR_DEFECTO,
    ventanaMs: configuracion.ventanaDeRitmoEnMs,
    ahora,
  });

  // El turno de voz en curso, o null: la memoria de Gaucho es global, no se pisan dos turnos (423).
  // Es { desde, controlador }: `controlador` aborta el pedido a Sofi si el visitante se va. Se vence solo (ver arriba).
  let turnoEnCurso = null;
  // true si una llamada terminó mientras había un turno corriendo: el reset de la memoria de Gaucho quedó pendiente.
  let reseteoPendiente = false;

  /** True si hay un turno de voz corriendo que todavía no venció. */
  const hayUnTurnoEnCurso = () => turnoEnCurso !== null && ahora() - turnoEnCurso.desde < MILISEGUNDOS_DE_VENCIMIENTO_DEL_CANDADO;
  function tomarElCandadoDeTurno() {
    turnoEnCurso = { desde: ahora(), controlador: new AbortController() };
    return turnoEnCurso;
  }
  /** Suelta el candado solo si sigue siendo de ese turno (un turno viejo no puede soltar el de otro). */
  function soltarElCandadoDeTurno(turno) {
    if (turno && turnoEnCurso === turno) turnoEnCurso = null;
  }

  /** Guarda un mensaje sin frenar la charla: si la base falla, ese mensaje se pierde pero el turno sigue (C3). */
  async function guardarMensajeSinFrenarElTurno(mensaje) {
    try {
      await baseDeDatos.guardarMensaje(mensaje);
    } catch {
      // se ignora a propósito: es preferible perder una línea de la transcripción a cortarle la voz al visitante
    }
  }
  // Última respuesta de GET /creditos y cuándo se la pidió.
  let creditosRecordados = null;

  /** True si la llamada tuvo un turno de voz hace menos de MILISEGUNDOS_DE_VOZ_RECIENTE. */
  function usoLaVozHacePoco(entrevista) {
    if (!entrevista.ultimoTurnoDeVozEn) return false;
    return ahora() - new Date(entrevista.ultimoTurnoDeVozEn).getTime() < MILISEGUNDOS_DE_VOZ_RECIENTE;
  }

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

  /** Busca la entrevista y exige que siga en curso: 404 si no existe, 409 si terminó, 410 si pasaron los 5 minutos. */
  async function buscarEntrevistaEnCurso(entrevistaId) {
    const entrevista = await buscarEntrevistaExistente(entrevistaId);
    if (entrevista.fin) throw new ErrorDeApi(409, 'La llamada ya terminó.');
    const milisegundosTranscurridos = ahora() - new Date(entrevista.inicio).getTime();
    if (milisegundosTranscurridos > configuracion.duracionMaximaDeLlamadaEnMs) {
      throw new ErrorDeApi(410, 'Se acabó el tiempo de la llamada (máximo 5 minutos).');
    }
    return entrevista;
  }

  /** Lanza 503 nombrando qué variable falta (nunca su valor) si no hay cliente de la API de Gaucho. */
  function exigirApiDeGaucho() {
    if (clienteGaucho) return clienteGaucho;
    const variablesFaltantes = [];
    if (!configuracion.urlDeGauchoApi) variablesFaltantes.push('GAUCHO_API_URL');
    if (!configuracion.claveDeGauchoApi) variablesFaltantes.push('GAUCHO_API_KEY');
    const queFalta = variablesFaltantes.length > 0 ? variablesFaltantes.join(' y ') : 'la configuración de la API de Gaucho';
    throw new ErrorDeApi(503, `La voz de Gaucho no está disponible: falta configurar ${queFalta}.`);
  }

  /** Pide a Sofi que olvide la charla. Si falla no importa: nunca debe frenar el cierre de una llamada. */
  async function resetearConversacionDeGaucho() {
    try {
      await clienteGaucho.reset();
      reseteoPendiente = false;
    } catch {
      // se ignora a propósito
    }
  }

  /**
   * Agenda (specs/agendaDeGaucho.md): si ahora hay un turno reservado por otro email, lanza 423.
   * Si la agenda no responde (por ejemplo, falta la migración 005) la llamada sigue: no se puede saber de quién es.
   */
  async function exigirQueNoSeaElTurnoDeOtraPersona(email) {
    if (!agenda) return;
    let reserva;
    try {
      reserva = await agenda.obtenerReservaEnCurso(new Date(ahora()));
    } catch {
      registrarAviso('[entrevista] No se pudo consultar la agenda; la llamada sigue sin ese control.');
      return;
    }
    if (reserva && reserva.email.toLowerCase() !== email) throw new ErrorDeApi(423, MENSAJE_DE_GAUCHO_EN_REUNION);
  }

  /**
   * C1 y C2: Gaucho atiende de a una llamada. Si otra sigue en curso lanza 423; las vencidas sin cerrar se cierran
   * y se resetea la memoria de Gaucho para que no arrastre esa charla.
   */
  async function prepararLlamadaNueva() {
    // C7: con un turno corriendo no se cierra ni se resetea nada (se le borraría la memoria a mitad de frase).
    if (hayUnTurnoEnCurso()) throw new ErrorDeApi(423, MENSAJE_DE_GAUCHO_OCUPADO);
    const sinTerminar = await baseDeDatos.listarEntrevistasSinTerminar();
    const vencidas = [];
    for (const entrevista of sinTerminar) {
      const edadEnMs = ahora() - new Date(entrevista.inicio).getTime();
      if (edadEnMs > configuracion.duracionMaximaDeLlamadaEnMs) {
        vencidas.push(entrevista);
        continue;
      }
      // C6: solo ocupa a Gaucho una llamada que usó su voz hace poco y no está en modo respaldo. Una que va por texto
      // (o con excusa, o callada hace rato) no toca la memoria de Sofi, así que no hace falta cerrarle la puerta a otra persona.
      if (!entrevista.modoRespaldo && usoLaVozHacePoco(entrevista)) throw new ErrorDeApi(423, MENSAJE_DE_GAUCHO_OCUPADO);
    }
    if (vencidas.length === 0 && !reseteoPendiente) return;
    for (const entrevista of vencidas) await baseDeDatos.cerrarEntrevista(entrevista.id, new Date(ahora()));
    await resetearConversacionDeGaucho();
  }

  /** D3: true si el saldo de Sofi está por debajo del mínimo (consulta con caché corto). Si no se puede consultar, false. */
  async function elSaldoDeGauchoEsBajo() {
    if (!creditosRecordados || ahora() - creditosRecordados.instante >= MILISEGUNDOS_DE_CACHE_DE_CREDITOS) {
      try {
        creditosRecordados = { instante: ahora(), datos: await clienteGaucho.creditos() };
      } catch {
        return false;
      }
    }
    const { activo, saldo } = creditosRecordados.datos ?? {};
    const saldoMinimo = configuracion.saldoMinimoDeGaucho ?? 0;
    return activo === false || (typeof saldo === 'number' && saldo < saldoMinimo);
  }

  /** Guarda la excusa de Gaucho, marca la entrevista en respaldo y emite el único evento "respaldo". */
  async function* cerrarEnModoRespaldo(entrevistaId, motivo, { guardarExcusa = true, estadoHttp = null } = {}) {
    // Diagnóstico para los logs de producción: solo motivo y status numérico (nunca cuerpo, URL ni clave).
    if (guardarExcusa) {
      registrarAviso(`[entrevista] Turno de voz en modo respaldo (motivo: ${motivo}, status ${estadoHttp ?? 'sin respuesta'}).`);
    }
    if (guardarExcusa) {
      // Si la base falla igual se avisa al visitante: el evento "respaldo" es lo que destraba su pantalla.
      try {
        await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'gaucho', texto: EXCUSA_DE_GAUCHO_EN_MODO_RESPALDO });
        await baseDeDatos.marcarModoRespaldo(entrevistaId);
      } catch {
        // se ignora a propósito
      }
    }
    yield { evento: 'respaldo', datos: { motivo, excusa: EXCUSA_DE_GAUCHO_EN_MODO_RESPALDO } };
  }

  /**
   * Corre un turno de voz ya validado: controla los topes, gasta el turno y reenvía los eventos de la API
   * guardando en la base lo que dijo cada uno. Cualquier falla de la API termina en UN evento "respaldo".
   */
  async function* ejecutarTurnoDeVoz(entrevista, audio, turno) {
    const señal = turno?.controlador.signal;
    try {
      if (entrevista.modoRespaldo) {
        yield* cerrarEnModoRespaldo(entrevista.id, 'api_caida', { guardarExcusa: false });
        return;
      }
      if ((entrevista.turnosDeVoz ?? 0) >= (configuracion.maximoDeTurnosPorLlamada ?? Infinity)) {
        yield* cerrarEnModoRespaldo(entrevista.id, 'tope_de_turnos');
        return;
      }
      const fecha = fechaDelDia(ahora());
      if ((await baseDeDatos.leerTurnosDeGauchoDelDia(fecha)) >= (configuracion.limiteDiarioDeTurnosDeGaucho ?? Infinity)) {
        yield* cerrarEnModoRespaldo(entrevista.id, 'tope_diario');
        return;
      }

      // Turno aceptado: se cuenta ya (la API descuenta saldo aunque no entienda el audio). Los contadores son
      // atómicos (UPDATE ... WHERE contador < tope): si dos pedidos llegaron juntos y el tope se agotó, este pierde.
      // Primero el diario, que es el más disputado entre llamadas distintas.
      if (!(await baseDeDatos.sumarTurnoDeGauchoDelDia(fecha, configuracion.limiteDiarioDeTurnosDeGaucho ?? Infinity))) {
        yield* cerrarEnModoRespaldo(entrevista.id, 'tope_diario');
        return;
      }
      if (!(await baseDeDatos.sumarTurnoDeVozDeEntrevista(entrevista.id, configuracion.maximoDeTurnosPorLlamada ?? Infinity, new Date(ahora())))) {
        yield* cerrarEnModoRespaldo(entrevista.id, 'tope_de_turnos');
        return;
      }

      let terminoElTurno = false;
      let huboErrorDeLaApi = false;
      try {
        const eventos = await clienteGaucho.converse({ audio, señal });
        for await (const { evento, datos } of eventos) {
          const eventoParaElNavegador = depurarEventoDeLaApi(evento, datos); // C2: ping y desconocidos no pasan
          if (!eventoParaElNavegador) continue;
          if (evento === 'transcript' && datos.text.trim() !== '') {
            await guardarMensajeSinFrenarElTurno({ entrevistaId: entrevista.id, autor: 'contratante', texto: datos.text.trim() });
          } else if (evento === 'sentence' && datos.text.trim() !== '') {
            await guardarMensajeSinFrenarElTurno({ entrevistaId: entrevista.id, autor: 'gaucho', texto: datos.text.trim() });
          } else if (evento === 'error') {
            huboErrorDeLaApi = true; // se reenvía (genérico), pero no se guarda nada de Gaucho
          }
          yield eventoParaElNavegador;
          if (evento === 'done') {
            terminoElTurno = true;
            break;
          }
        }
      } catch (error) {
        if (!(error instanceof ErrorDeGauchoApi)) throw error;
        if (señal?.aborted) return; // el visitante se fue: no es una caída de la API, no hay excusa que guardar (C4)
        // C8: sin créditos, la próxima llamada no tiene que volver a probar con Sofi hasta que se renueve el caché.
        if (error.motivo === 'sin_creditos') creditosRecordados = { instante: ahora(), datos: { activo: false, saldo: 0 } };
        yield* cerrarEnModoRespaldo(entrevista.id, error.motivo, { estadoHttp: error.estadoHttp });
        return;
      }
      // El stream se cerró sin "done" ni "error": se cortó a mitad de turno.
      if (!terminoElTurno && !huboErrorDeLaApi && !señal?.aborted) yield* cerrarEnModoRespaldo(entrevista.id, 'api_caida');
    } finally {
      soltarElCandadoDeTurno(turno);
    }
  }

  /** C8: sin créditos, la próxima llamada no tiene que volver a probar con Sofi hasta que se renueve el caché. */
  function recordarSiNoHayCreditos(error) {
    if (error instanceof ErrorDeGauchoApi && error.motivo === 'sin_creditos') {
      creditosRecordados = { instante: ahora(), datos: { activo: false, saldo: 0 } };
    }
  }

  /**
   * Le "habla" a Gaucho con un texto (su API solo escucha audio): /tts -> WAV mono 16 kHz -> /audio/converse.
   * Gasta 1 turno (tope diario y de la llamada), contado recién cuando se va a mandar a /converse.
   * Devuelve el iterable de eventos, o null si no quedaban turnos. `alCambiarDePaso` sirve para el log de fallas.
   */
  async function decirleAGauchoUnTexto({ texto, entrevistaId, señal, alCambiarDePaso }) {
    alCambiarDePaso('tts');
    const wavDeLaVoz = await esperarOAbortar(clienteGaucho.tts({ texto }), señal);
    alCambiarDePaso('conversion');
    const audio = convertirWavAMono16k(wavDeLaVoz);

    // Se cuenta recién ahora, cuando de verdad se va a gastar el turno (si tts o la conversión fallaron, no se gastó nada).
    alCambiarDePaso('topes');
    const fecha = fechaDelDia(ahora());
    const limiteDiario = configuracion.limiteDiarioDeTurnosDeGaucho ?? Infinity;
    const limitePorLlamada = configuracion.maximoDeTurnosPorLlamada ?? Infinity;
    if (!(await baseDeDatos.sumarTurnoDeGauchoDelDia(fecha, limiteDiario))) return null;
    if (!(await baseDeDatos.sumarTurnoDeVozDeEntrevista(entrevistaId, limitePorLlamada, new Date(ahora())))) return null;

    alCambiarDePaso('converse');
    return esperarOAbortar(clienteGaucho.converse({ audio, señal }), señal);
  }

  /** Junta las oraciones (y la letra, si canta) en un solo texto. Devuelve null si el turno no terminó bien. */
  async function juntarRespuestaDeGaucho(eventos) {
    const partes = [];
    for await (const { evento, datos } of eventos) {
      const eventoConocido = depurarEventoDeLaApi(evento, datos);
      if (!eventoConocido) continue;
      if (evento === 'error') return null;
      if (evento === 'sentence') partes.push(datos.text.trim());
      if (evento === 'sing') partes.push(datos.lyrics.trim());
      if (evento === 'done') return partes.filter(Boolean).join(' ') || null;
    }
    return null; // el stream se cortó sin "done": no se muestra una respuesta a medias
  }

  /**
   * T1 y T3: le pide a Gaucho que conteste un mensaje escrito. Devuelve su respuesta, o null si hay que usar Gemini:
   * sin API, ocupado, sin saldo, con un tope o el ritmo agotado, o ante cualquier falla. Nunca lanza ni pasa la llamada
   * a modo respaldo. La transcripción que devuelve Sofi es la del audio sintetizado: se ignora.
   *
   * Cada mensaje que contesta Gaucho cuesta 1 turno del saldo real de Sofi (aunque después falle /converse).
   */
  async function pedirRespuestaEscritaAGaucho(entrevista, texto, ip) {
    if (!clienteGaucho || hayUnTurnoEnCurso()) return null;
    // El candado se toma sin ningún await desde el chequeo: si no, dos pedidos podrían pasar a la vez.
    const turno = tomarElCandadoDeTurno();
    const señal = turno.controlador.signal;
    const temporizador = setTimeout(
      () => turno.controlador.abort(),
      configuracion.esperaMaximaDelTextoEnMs ?? MILISEGUNDOS_MAXIMOS_DEL_TURNO_ESCRITO,
    );
    let pasoEnCurso = 'topes';
    try {
      // Se miran los topes antes de /tts para no hacer esperar a la persona por un turno que no se va a poder mandar.
      if ((entrevista.turnosDeVoz ?? 0) >= (configuracion.maximoDeTurnosPorLlamada ?? Infinity)) return null;
      const turnosDeHoy = await baseDeDatos.leerTurnosDeGauchoDelDia(fechaDelDia(ahora()));
      if (turnosDeHoy >= (configuracion.limiteDiarioDeTurnosDeGaucho ?? Infinity)) return null;
      if (await elSaldoDeGauchoEsBajo()) return null;
      if (!limitadorDeTextosAGaucho.intentar(ip)) return null;

      const eventos = await decirleAGauchoUnTexto({
        texto, entrevistaId: entrevista.id, señal, alCambiarDePaso: (paso) => { pasoEnCurso = paso; },
      });
      if (!eventos) return null;
      return await esperarOAbortar(juntarRespuestaDeGaucho(eventos), señal);
    } catch (error) {
      recordarSiNoHayCreditos(error);
      const motivo = error instanceof ErrorDeGauchoApi ? error.motivo : señal.aborted ? 'tiempo_agotado' : 'error_interno';
      // Solo el paso y el motivo: nunca lo que escribió la persona ni el mensaje del error original.
      registrarAviso(`[entrevista] Gaucho no pudo contestar un mensaje escrito en el paso "${pasoEnCurso}" (${motivo}); contesta Gemini.`);
      return null;
    } finally {
      clearTimeout(temporizador);
      turno.controlador.abort(); // si quedó algo colgado del pedido, se corta
      soltarElCandadoDeTurno(turno);
    }
  }

  /**
   * C2: turno de contexto INVISIBLE. Le dice a Gaucho, en voz, con quién habla y dónde está (la API de Sofi no acepta
   * contexto de otra forma): texto de C1 -> /tts -> WAV mono 16 kHz -> /audio/converse. La respuesta se consume entera
   * y se DESCARTA: no se muestra, no se guarda como mensaje ni como transcripción.
   *
   * Cuesta 1 turno de voz: cuenta en el tope diario y en el de la llamada, y Sofi lo descuenta de su saldo real.
   * Se apaga con GAUCHO_ENVIAR_CONTEXTO=false (configuracion.enviarContextoAGaucho) para ahorrar saldo.
   *
   * NUNCA rompe ni bloquea `iniciar`: cualquier falla (tts, conversión, converse, 402, red, tiempo) se anota en el log
   * sin datos personales y la llamada sigue sin contexto. Toma el mismo candado de "un turno a la vez" que un turno real.
   */
  async function enviarContextoInvisibleAGaucho({ entrevistaId, contratante, fondoId }) {
    if (configuracion.enviarContextoAGaucho === false) return;
    const turno = tomarElCandadoDeTurno();
    const esperaMaximaEnMs = configuracion.esperaMaximaDelContextoEnMs ?? MILISEGUNDOS_MAXIMOS_DEL_TURNO_DE_CONTEXTO;
    // Al vencer el tiempo se aborta la señal: corta el pedido a Sofi y destraba la espera de cada paso.
    const temporizador = setTimeout(() => turno.controlador.abort(), esperaMaximaEnMs);
    const señal = turno.controlador.signal;
    let pasoEnCurso = 'tts';
    try {
      const eventos = await decirleAGauchoUnTexto({
        texto: contextoDeLaEntrevista({ contratante, fondoId }),
        entrevistaId,
        señal,
        alCambiarDePaso: (paso) => { pasoEnCurso = paso; },
      });
      if (!eventos) return;
      // Se lee hasta el "done" y se tira todo lo que llegue.
      await esperarOAbortar((async () => {
        for await (const { evento } of eventos) {
          if (evento === 'done') break;
        }
      })(), señal);
    } catch (error) {
      recordarSiNoHayCreditos(error);
      const motivo = error instanceof ErrorDeGauchoApi ? error.motivo : señal.aborted ? 'tiempo_agotado' : 'error_interno';
      // Solo el paso y el motivo: nunca nombre, empresa, email ni el mensaje del error original (podría arrastrar datos).
      registrarAviso(`[entrevista] El turno de contexto de Gaucho falló en el paso "${pasoEnCurso}" (${motivo}); la llamada sigue sin contexto.`);
    } finally {
      clearTimeout(temporizador);
      turno.controlador.abort(); // si quedó algo colgado del pedido, se corta
      soltarElCandadoDeTurno(turno);
    }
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
      const fondoId = validarFondoId(datos.fondoId); // F2: opcional, un id desconocido cae al fondo por defecto
      if (configuracion.limitarLlamadasPorPersona) {
        const anteriores = await baseDeDatos.listarLlamadasDelEmail(contratante.email, new Date(ahora() - VENTANA_DE_BUSQUEDA_EN_MS));
        const motivo = motivoParaNoLlamar(anteriores, ahora());
        if (motivo) throw new ErrorDeApi(429, motivo);
      }
      await exigirQueNoSeaElTurnoDeOtraPersona(contratante.email); // quien reservó pasa; el límite de arriba vale igual
      // Sin API de Gaucho configurada no hay memoria compartida que proteger ni saldo que mirar.
      if (!clienteGaucho) {
        const entrevistaId = await baseDeDatos.crearEntrevista({ contratante, inicio: new Date(ahora()), fondoId });
        return { entrevistaId };
      }
      await prepararLlamadaNueva();
      const sinSaldo = await elSaldoDeGauchoEsBajo();
      // El alta vuelve a mirar en la base si Gaucho sigue libre (una sola sentencia): cierra la carrera entre dos
      // visitantes que inician a la vez, aunque caigan en instancias distintas de Vercel.
      const entrevistaId = await baseDeDatos.crearEntrevista({
        contratante,
        inicio: new Date(ahora()),
        fondoId,
        exigirGauchoLibreDesde: new Date(ahora() - MILISEGUNDOS_DE_VOZ_RECIENTE),
      });
      if (!entrevistaId) throw new ErrorDeApi(423, MENSAJE_DE_GAUCHO_OCUPADO);
      if (sinSaldo) {
        // D3: la llamada arranca igual, pero Gaucho ya está "sin señal" (se habla por texto).
        await baseDeDatos.marcarModoRespaldo(entrevistaId);
        return { entrevistaId, modoRespaldo: true };
      }
      // C2: le pasamos a Gaucho el contexto de la llamada (nunca falla ni bloquea: ver la función).
      await enviarContextoInvisibleAGaucho({ entrevistaId, contratante, fondoId });
      return { entrevistaId };
    },

    /** POST /api/entrevista/mensaje */
    async enviarMensaje(datos, ip) {
      if (!limitadorDeMensajes.intentar(ip)) {
        throw new ErrorDeApi(429, 'Estás mandando mensajes muy rápido. Esperá un ratito.');
      }
      const entrevistaId = validarIdDeEntrevista(datos?.entrevistaId);
      const texto = validarTextoDeMensaje(datos?.texto);
      const entrevista = await buscarEntrevistaEnCurso(entrevistaId);

      await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'contratante', texto });

      // Si la entrevista ya está en modo respaldo no se vuelve a gastar cupo de Gemini.
      if (entrevista.modoRespaldo) return responderEnModoRespaldo(entrevistaId);

      // T1: primero contesta Gaucho (su cerebro real); Gemini queda de respaldo.
      const respuestaDeGaucho = await pedirRespuestaEscritaAGaucho(entrevista, texto, ip);
      if (respuestaDeGaucho) {
        await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'gaucho', texto: respuestaDeGaucho });
        return { respuesta: respuestaDeGaucho, modoRespaldo: false };
      }

      const mensajes = await baseDeDatos.listarMensajes(entrevistaId);
      const respuestaDeGemini = await pedirAGeminiSiHayCupo({
        // C3: el prompt de Gaucho lleva al final el contexto de la llamada (el mismo texto que se le dice por voz).
        instruccionDeSistema: entrevista.contratante
          ? `${prompts.promptDeGaucho}\n\n${contextoDeLaEntrevista(entrevista)}`
          : prompts.promptDeGaucho,
        historial: mensajes.map(({ autor, texto: textoDelMensaje }) => ({ autor, texto: textoDelMensaje })),
      });
      if (!respuestaDeGemini || respuestaDeGemini.trim() === '') return responderEnModoRespaldo(entrevistaId);

      await baseDeDatos.guardarMensaje({ entrevistaId, autor: 'gaucho', texto: respuestaDeGemini });
      return { respuesta: respuestaDeGemini, modoRespaldo: false };
    },

    /**
     * POST /api/entrevista/turno: {entrevistaId, audio} -> iterable de eventos {evento, datos}.
     * Valida todo ANTES de devolver el iterable (así la ruta puede responder 4xx/5xx en JSON); los eventos
     * empiezan a fluir recién cuando se lo recorre.
     * @param {{entrevistaId: string, audio: Uint8Array}} datos audio WAV mono 16 kHz
     */
    async turnoDeVoz(datos, ip) {
      if (!limitadorDeTurnosDeVoz.intentar(ip)) {
        throw new ErrorDeApi(429, 'Estás hablando muy rápido. Esperá un ratito.');
      }
      const entrevistaId = validarIdDeEntrevista(datos?.entrevistaId);
      exigirApiDeGaucho();
      const entrevista = await buscarEntrevistaEnCurso(entrevistaId);
      const audio = validarAudioDeTurno(datos?.audio, configuracion.tamanoMaximoDeAudioEnBytes);
      // Una llamada en modo respaldo no usa a Sofi (solo devuelve la excusa): ni espera ni ocupa el candado.
      if (!entrevista.modoRespaldo && hayUnTurnoEnCurso()) throw new ErrorDeApi(423, MENSAJE_DE_GAUCHO_OCUPADO);
      // El candado se toma ya, antes de devolver el iterable: si no, dos pedidos podrían pasar la validación a la vez.
      const turno = entrevista.modoRespaldo ? null : tomarElCandadoDeTurno();
      const eventos = ejecutarTurnoDeVoz(entrevista, audio, turno);
      // Lo llama la ruta si el navegador corta: aborta el pedido a Sofi y suelta el candado (si el iterable nunca se
      // llegó a recorrer, su `finally` no corre, por eso se suelta acá también).
      eventos.cancelar = () => {
        turno?.controlador.abort();
        soltarElCandadoDeTurno(turno);
      };
      return eventos;
    },

    /** POST /api/entrevista/voz: {entrevistaId, texto} -> bytes del WAV con la voz de Gaucho (/tts). */
    async voz(datos, ip) {
      if (!limitadorDeVoz.intentar(ip)) {
        throw new ErrorDeApi(429, 'Demasiados pedidos de voz. Esperá un ratito.');
      }
      const entrevistaId = validarIdDeEntrevista(datos?.entrevistaId);
      const texto = validarTextoDeVoz(datos?.texto);
      exigirApiDeGaucho();
      await buscarEntrevistaEnCurso(entrevistaId);
      try {
        // Se normaliza la cabecera/formato: Safari/iOS no reproduce un WAV float32 ni con el largo de datos en 0 o 0xFFFFFFFF.
        return normalizarWavParaNavegador(await clienteGaucho.tts({ texto }));
      } catch {
        // No se reenvía el error original: la UI cae a la voz del navegador.
        throw new ErrorDeApi(502, 'La voz de Gaucho no está disponible ahora.');
      }
    },

    /** POST /api/entrevista/finalizar */
    async finalizar(datos) {
      const entrevistaId = validarIdDeEntrevista(datos?.entrevistaId);
      const entrevista = await buscarEntrevistaExistente(entrevistaId);
      if (entrevista.fin) throw new ErrorDeApi(409, 'La llamada ya estaba finalizada.');

      // La próxima llamada tiene que arrancar de cero en la memoria de Gaucho (si falla, igual se cierra).
      if (clienteGaucho) {
        // C7: con un turno corriendo no se toca la memoria de Gaucho; el reset se hace antes de la próxima llamada.
        if (hayUnTurnoEnCurso()) reseteoPendiente = true;
        else await resetearConversacionDeGaucho();
      }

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
