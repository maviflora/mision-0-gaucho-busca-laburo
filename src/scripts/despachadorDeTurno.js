// Despachador de eventos de un turno de voz con Gaucho.
// El servidor (/api/entrevista/turno) reenvía los eventos de la API de Sofi: transcript, sentence, sing,
// tool_start, error, done, y el nuestro, respaldo. Este módulo los recorre y le avisa a la UI qué pasó,
// sin conocer el DOM: así se testea con listas de eventos de prueba.
// Spec: specs/entrevistaApiGaucho.md (requisitos B4, E4, E5 y E6)

const MENSAJE_DE_ERROR_POR_DEFECTO = 'No pude procesar ese turno. Probá de nuevo.';
const MAXIMO_DE_CARACTERES_POR_ORACION = 450; // el servidor acepta hasta 500 por pedido de voz
const ESTATUS_DE_SERVIDOR_SIN_VOZ = 503; // la API de voz de Gaucho no está disponible
const ESTATUS_QUE_PIDEN_VOZ_DEL_NAVEGADOR = [502, 503]; // /voz sin configurar (503) o la API de Sofi caída (502)

/** Devuelve el texto recortado si es un texto con contenido; si no, null. */
function textoUtil(valor) {
  return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : null;
}

/**
 * Parte la letra de una canción en tandas que entran en un pedido de voz.
 * Junta renglones mientras entren; un renglón más largo que el máximo se corta por palabras.
 * No pierde texto: unir las tandas con espacios da la letra original.
 */
export function partirLetraEnOraciones(letra, maximo = MAXIMO_DE_CARACTERES_POR_ORACION) {
  const texto = textoUtil(letra);
  if (!texto) return [];

  // Primero se pasa todo a palabras sueltas (un renglón gigante igual se puede cortar).
  const palabras = texto.split(/\s+/).filter(Boolean);
  const oraciones = [];
  let actual = '';
  for (const palabra of palabras) {
    const candidata = actual ? `${actual} ${palabra}` : palabra;
    if (candidata.length <= maximo) {
      actual = candidata;
      continue;
    }
    if (actual) oraciones.push(actual);
    // Una palabra más larga que el máximo se parte a la fuerza (caso raro, pero no puede tirar error).
    let resto = palabra;
    while (resto.length > maximo) {
      oraciones.push(resto.slice(0, maximo));
      resto = resto.slice(maximo);
    }
    actual = resto;
  }
  if (actual) oraciones.push(actual);
  return oraciones;
}

/**
 * Recorre los eventos de un turno y avisa a la UI con los manejadores (todos opcionales):
 *   alTranscript(texto)         lo que entendió de la persona
 *   alOracion(texto, indice)    una oración de la respuesta de Gaucho
 *   alCanto(letra)              la letra completa cuando le piden que cante
 *   alBuscando()                Gaucho está buscando algo antes de contestar
 *   alRespaldo({motivo, excusa}) sin créditos, API caída o tope alcanzado: entra la excusa del personaje
 *   alErrorDeApi(mensaje)       la API no pudo con este turno
 *   alTerminar(datos)           fin normal del turno (evento done)
 *   alCorte()                   el stream se cortó sin avisar cómo terminó
 *
 * Devuelve { termino: 'done' | 'respaldo' | 'error' | 'corte', huboAudioParaDecir }.
 * huboAudioParaDecir es true si el turno trajo algo para decir en voz alta: oraciones o una canción.
 * Los eventos desconocidos o con datos rotos se ignoran sin romper el turno.
 */
export async function procesarEventosDelTurno(eventos, manejadores = {}) {
  let huboAudioParaDecir = false;

  for await (const { evento, datos } of eventos) {
    switch (evento) {
      case 'transcript': {
        const texto = textoUtil(datos?.text);
        if (texto) manejadores.alTranscript?.(texto);
        break;
      }
      case 'sentence': {
        const texto = textoUtil(datos?.text);
        if (texto) {
          huboAudioParaDecir = true;
          manejadores.alOracion?.(texto, datos.index);
        }
        break;
      }
      case 'sing': {
        const letra = textoUtil(datos?.lyrics);
        if (letra) {
          huboAudioParaDecir = true; // la canción también se dice en voz alta (A1)
          manejadores.alCanto?.(letra);
        }
        break;
      }
      case 'tool_start':
        manejadores.alBuscando?.();
        break;
      case 'respaldo':
        manejadores.alRespaldo?.(datos);
        return { termino: 'respaldo', huboAudioParaDecir };
      case 'error':
        manejadores.alErrorDeApi?.(textoUtil(datos?.message) ?? MENSAJE_DE_ERROR_POR_DEFECTO);
        return { termino: 'error', huboAudioParaDecir };
      case 'done':
        manejadores.alTerminar?.(datos ?? {});
        return { termino: 'done', huboAudioParaDecir };
      default:
        break; // evento que no conocemos: se ignora
    }
  }

  manejadores.alCorte?.();
  return { termino: 'corte', huboAudioParaDecir };
}

/**
 * Decide cómo cerrar un turno de voz, haya terminado bien o con error (A3 y A4).
 * Regla: el turno SIEMPRE se cierra con `reproductor.marcarFin()`. Si todavía hay audio en cola, la UI vuelve a
 * "escuchando" cuando suena la última oración; si la cola está vacía, vuelve enseguida. Así nunca queda trabada
 * en "pensando" ni abre el micrófono con audio sonando.
 *
 * Recibe { error } (opcional, lo que tiró brain.enviarTurnoDeVoz o el procesamiento) y devuelve:
 *   marcarFin            siempre true
 *   desactivarVozPorApi  true si el servidor dijo que no hay voz (503): se sigue con la voz del navegador o por texto
 *   mensajeParaElChat    texto del error para mostrar como aviso del sistema, o null si no hay nada que avisar
 */
export function decidirCierreDelTurno({ error = null } = {}) {
  if (!error) return { marcarFin: true, desactivarVozPorApi: false, mensajeParaElChat: null };
  if (error.status === ESTATUS_DE_SERVIDOR_SIN_VOZ) return { marcarFin: true, desactivarVozPorApi: true, mensajeParaElChat: null };
  return { marcarFin: true, desactivarVozPorApi: false, mensajeParaElChat: textoUtil(error.message) ?? MENSAJE_DE_ERROR_POR_DEFECTO };
}

/**
 * Respaldo de voz (B2): si el servidor no puede dar el audio de una oración (/voz da 502 o 503), esa oración se dice con
 * la voz del navegador (speechSynthesis) en vez de quedar muda. Devuelve { obtenerAudio, reproducir } para el reproductor
 * de oraciones, que sigue su ciclo normal (en orden, un solo "hablando", vuelve a escuchar al terminar la última).
 *
 *   obtenerAudio  pide el audio real; si falla con 502/503 y el navegador puede hablar, devuelve una marca con el texto.
 *   reproducir    si recibe la marca, habla con la voz del navegador; si recibe un audio real, lo reproduce como siempre.
 *
 * `voz` es el módulo voz.js (puedeHablar, hablar, callar). Cualquier otro error se propaga igual que antes.
 */
export function conRespaldoDeVozDelNavegador({ obtenerAudio, reproducir, voz }) {
  return {
    async obtenerAudio(texto) {
      try {
        return await obtenerAudio(texto);
      } catch (error) {
        if (voz.puedeHablar && ESTATUS_QUE_PIDEN_VOZ_DEL_NAVEGADOR.includes(error?.status)) return { textoParaLaVozDelNavegador: texto };
        throw error;
      }
    },
    reproducir(audio) {
      if (typeof audio?.textoParaLaVozDelNavegador !== 'string') return reproducir(audio);
      let terminarDeHablar;
      const terminado = new Promise((resolver) => { terminarDeHablar = resolver; });
      voz.hablar(audio.textoParaLaVozDelNavegador, { alTerminar: terminarDeHablar });
      return { terminado, detener: () => { voz.callar(); terminarDeHablar(); } };
    },
  };
}
