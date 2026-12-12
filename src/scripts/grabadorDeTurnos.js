// Grabador de turnos de voz: escucha el micrófono, detecta cuándo la persona empezó y terminó de hablar
// y entrega UN archivo WAV mono de 16 kHz por turno (el formato que pide la API de Gaucho).
// Spec: specs/entrevistaApiGaucho.md (requisitos E1, E2, E3 y E8).
//
// Las partes puras (energía, detector de silencio, remuestreo y WAV) se testean sin navegador.
// La fábrica `crearGrabadorDeTurnos` recibe todo lo del navegador inyectado (micrófono y contexto de audio).
// Se usa ScriptProcessor (corre en cualquier navegador y es fácil de simular en los tests).

export const FRECUENCIA_DEL_WAV = 16000;
const MUESTRAS_MINIMAS_DE_UN_TURNO = 0.3 * FRECUENCIA_DEL_WAV; // mismo mínimo que valida el servidor

const OPCIONES_POR_DEFECTO = {
  umbral: 0.02, // energía (RMS entre 0 y 1) a partir de la cual consideramos que hay voz
  segundosMinimosDeVoz: 0.3, // menos voz que esto se toma como ruido y se descarta
  segundosDeSilencioFinal: 1.2, // este silencio después de hablar cierra el turno
  segundosMaximos: 15, // un turno nunca dura más que esto
  framesDeColchon: 3, // frames previos a la voz que se conservan para no cortar el inicio de la frase
};

/** Energía RMS de un frame de muestras (0 = silencio). */
export function calcularEnergia(muestras) {
  if (muestras.length === 0) return 0;
  let sumaDeCuadrados = 0;
  for (const muestra of muestras) sumaDeCuadrados += muestra * muestra;
  return Math.sqrt(sumaDeCuadrados / muestras.length);
}

/**
 * Detector de silencio por energía. Se le pasan los frames de a uno con `procesarFrame` y contesta:
 *  - 'esperando': todavía no empezó a hablar (o lo que sonó era solo ruido y se descartó).
 *  - 'hablando':  hay un turno en curso.
 *  - 'terminado': hubo voz suficiente y después el silencio final: el turno se cierra.
 *  - 'maximo':    el turno llegó al máximo de segundos y se corta igual.
 */
export function crearDetectorDeSilencio({ frecuenciaDeMuestreo = FRECUENCIA_DEL_WAV, ...opciones } = {}) {
  const { umbral, segundosMinimosDeVoz, segundosDeSilencioFinal, segundosMaximos } = { ...OPCIONES_POR_DEFECTO, ...opciones };
  // Se cuenta en muestras (enteros) y no en segundos, para evitar errores de redondeo con decimales.
  const muestrasMinimasDeVoz = Math.round(segundosMinimosDeVoz * frecuenciaDeMuestreo);
  const muestrasDeSilencioFinal = Math.round(segundosDeSilencioFinal * frecuenciaDeMuestreo);
  const muestrasMaximas = Math.round(segundosMaximos * frecuenciaDeMuestreo);

  let empezoAHablar;
  let muestrasConVoz;
  let muestrasDeSilencioSeguidas;
  let muestrasDelTurno;

  function reiniciar() {
    empezoAHablar = false;
    muestrasConVoz = 0;
    muestrasDeSilencioSeguidas = 0;
    muestrasDelTurno = 0;
  }
  reiniciar();

  function procesarFrame(muestras) {
    const hayVoz = calcularEnergia(muestras) >= umbral;
    if (!empezoAHablar && !hayVoz) return 'esperando';

    empezoAHablar = true;
    muestrasDelTurno += muestras.length;
    if (hayVoz) {
      muestrasConVoz += muestras.length;
      muestrasDeSilencioSeguidas = 0;
    } else {
      muestrasDeSilencioSeguidas += muestras.length;
    }

    if (muestrasDelTurno >= muestrasMaximas) {
      reiniciar();
      return 'maximo';
    }
    if (muestrasDeSilencioSeguidas >= muestrasDeSilencioFinal) {
      const eraVozSuficiente = muestrasConVoz >= muestrasMinimasDeVoz;
      reiniciar();
      return eraVozSuficiente ? 'terminado' : 'esperando'; // si era solo ruido, se descarta
    }
    return 'hablando';
  }

  return { procesarFrame, reiniciar };
}

/** Pasa muestras de una frecuencia a otra por interpolación lineal (alcanza para voz). */
export function remuestrear(muestras, frecuenciaDeOrigen, frecuenciaDeDestino) {
  if (frecuenciaDeOrigen === frecuenciaDeDestino) return muestras;
  const largoDeDestino = Math.floor((muestras.length * frecuenciaDeDestino) / frecuenciaDeOrigen);
  const resultado = new Float32Array(largoDeDestino);
  const pasoEnOrigen = frecuenciaDeOrigen / frecuenciaDeDestino;
  for (let i = 0; i < largoDeDestino; i += 1) {
    const posicion = i * pasoEnOrigen;
    const anterior = Math.floor(posicion);
    const siguiente = Math.min(anterior + 1, muestras.length - 1);
    const fraccion = posicion - anterior;
    resultado[i] = muestras[anterior] * (1 - fraccion) + muestras[siguiente] * fraccion;
  }
  return resultado;
}

/** Escribe un texto ASCII (por ejemplo 'RIFF') en la vista, byte a byte. */
function escribirTexto(vista, posicion, texto) {
  for (let i = 0; i < texto.length; i += 1) vista.setUint8(posicion + i, texto.charCodeAt(i));
}

/** Codifica muestras float (-1..1) a un WAV PCM de 16 bits, mono. Devuelve un Uint8Array con cabecera de 44 bytes. */
export function codificarWavMono16(muestras, frecuencia = FRECUENCIA_DEL_WAV) {
  const BYTES_POR_MUESTRA = 2;
  const bytesDeDatos = muestras.length * BYTES_POR_MUESTRA;
  const bytes = new Uint8Array(44 + bytesDeDatos);
  const vista = new DataView(bytes.buffer);

  escribirTexto(vista, 0, 'RIFF');
  vista.setUint32(4, 36 + bytesDeDatos, true);
  escribirTexto(vista, 8, 'WAVE');
  escribirTexto(vista, 12, 'fmt ');
  vista.setUint32(16, 16, true); // tamaño del bloque fmt
  vista.setUint16(20, 1, true); // formato PCM
  vista.setUint16(22, 1, true); // mono
  vista.setUint32(24, frecuencia, true);
  vista.setUint32(28, frecuencia * BYTES_POR_MUESTRA, true); // bytes por segundo
  vista.setUint16(32, BYTES_POR_MUESTRA, true); // alineación de bloque
  vista.setUint16(34, 16, true); // bits por muestra
  escribirTexto(vista, 36, 'data');
  vista.setUint32(40, bytesDeDatos, true);

  muestras.forEach((muestra, indice) => {
    const acotada = Math.max(-1, Math.min(1, muestra));
    const entero = acotada < 0 ? Math.round(acotada * 32768) : Math.round(acotada * 32767);
    vista.setInt16(44 + indice * BYTES_POR_MUESTRA, entero, true);
  });
  return bytes;
}

/** Junta una lista de frames en un solo arreglo de muestras. */
function unirFrames(frames) {
  const total = frames.reduce((suma, frame) => suma + frame.length, 0);
  const unido = new Float32Array(total);
  let posicion = 0;
  for (const frame of frames) {
    unido.set(frame, posicion);
    posicion += frame.length;
  }
  return unido;
}

/**
 * Crea el grabador de turnos.
 *  - navegador: objeto con `mediaDevices.getUserMedia` (por defecto `navigator`).
 *  - crearContextoDeAudio: fábrica del AudioContext (en tests, un doble).
 *  - alTerminarTurno(wavBlob): se llama una vez por turno con voz. Si no se detecta voz, nunca se llama.
 *  - alEmpezarAHablar(): opcional, cuando se detecta el inicio de una frase.
 *  - obtenerIdDelMicrofono(): opcional, id del micrófono que eligió la persona (null = el que el navegador prefiera).
 * `disponible` pasa a false si no hay micrófono o se niega el permiso; `motivoDeNoDisponible` dice por qué,
 * para que la UI avise y siga por texto (E8).
 */
export function crearGrabadorDeTurnos({
  navegador = globalThis.navigator,
  crearContextoDeAudio = () => new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(),
  alTerminarTurno = () => {},
  alEmpezarAHablar = () => {},
  obtenerIdDelMicrofono = () => null,
  ...opciones
} = {}) {
  const { framesDeColchon } = { ...OPCIONES_POR_DEFECTO, ...opciones };
  const MENSAJE_SIN_MICROFONO = 'Este navegador no puede usar el micrófono. Seguimos por texto.';
  const MENSAJE_SIN_PERMISO = 'No tengo permiso para usar el micrófono. Seguimos por texto.';
  const MENSAJE_SIN_DISPOSITIVO = 'No encontré ningún micrófono. Seguimos por texto.';
  const MENSAJE_NO_SE_PUDO_ABRIR = 'No pude abrir el micrófono (¿lo está usando otra app?). Seguimos por texto.';
  const MENSAJE_INICIO_CANCELADO = 'Se canceló el pedido de micrófono porque terminó la llamada.';

  const disponible = Boolean(navegador?.mediaDevices?.getUserMedia); // el navegador sabe grabar (el permiso se pide en cada iniciar)
  const motivoDeNoDisponible = disponible ? null : MENSAJE_SIN_MICROFONO;
  let escuchando = true; // false mientras Gaucho habla (pausar/reanudar)
  let flujoDeMicrofono = null;
  let contextoDeAudio = null;
  let procesador = null;
  let frecuenciaDelContexto = FRECUENCIA_DEL_WAV;
  let framesDelTurno = [];
  let detector = null;
  let yaEstabaHablando = false;
  let numeroDeIntentoDeInicio = 0; // sube con cada detener(): un iniciar() que sigue esperando el permiso se da cuenta de que ya no vale

  /** Traduce el error de getUserMedia a un aviso entendible, según error.name (B5). */
  function mensajeParaErrorDeMicrofono(error) {
    switch (error?.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return MENSAJE_SIN_PERMISO;
      case 'NotFoundError':
      case 'OverconstrainedError':
        return MENSAJE_SIN_DISPOSITIVO;
      default:
        return MENSAJE_NO_SE_PUDO_ABRIR;
    }
  }

  function descartarLoGrabado() {
    framesDelTurno = [];
    yaEstabaHablando = false;
    detector?.reiniciar();
  }

  /** Cierra el turno: remuestrea a 16 kHz, arma el WAV y se lo entrega a quien escucha. */
  function entregarTurno() {
    const muestras = remuestrear(unirFrames(framesDelTurno), frecuenciaDelContexto, FRECUENCIA_DEL_WAV);
    descartarLoGrabado();
    // Menos de 0,3 s no es una frase: el servidor lo rechazaría (400), así que ni se manda.
    if (muestras.length < MUESTRAS_MINIMAS_DE_UN_TURNO) return;
    alTerminarTurno(new Blob([codificarWavMono16(muestras, FRECUENCIA_DEL_WAV)], { type: 'audio/wav' }));
  }

  /** Recibe cada frame del micrófono. */
  function alLlegarAudio(evento) {
    if (!escuchando) return;
    const frame = evento.inputBuffer.getChannelData(0).slice(); // copia: el navegador reutiliza el buffer original
    framesDelTurno.push(frame);
    const estado = detector.procesarFrame(frame);

    if (estado === 'esperando') {
      // Sin voz: nos quedamos solo con unos frames de colchón para no cortar el comienzo de la frase.
      if (framesDelTurno.length > framesDeColchon) framesDelTurno = framesDelTurno.slice(-framesDeColchon);
      yaEstabaHablando = false;
    } else if (estado === 'hablando') {
      if (!yaEstabaHablando) alEmpezarAHablar();
      yaEstabaHablando = true;
    } else {
      entregarTurno(); // 'terminado' o 'maximo'
    }
  }

  return {
    get disponible() { return disponible; },
    get motivoDeNoDisponible() { return motivoDeNoDisponible; },

    /** Pide el micrófono y empieza a escuchar. Si no se puede, queda no disponible y tira el error. */
    async iniciar() {
      if (!disponible) throw new Error(motivoDeNoDisponible);
      const miIntento = numeroDeIntentoDeInicio;
      let flujoPedido;
      try {
        const idDelMicrofono = obtenerIdDelMicrofono();
        const restriccionesDeAudio = { channelCount: 1, echoCancellation: true, noiseSuppression: true };
        if (idDelMicrofono) restriccionesDeAudio.deviceId = { exact: idDelMicrofono }; // el micrófono elegido en la pantalla previa
        flujoPedido = await navegador.mediaDevices.getUserMedia({ audio: restriccionesDeAudio });
      } catch (error) {
        // No se marca como no disponible para siempre: el visitante puede dar el permiso o enchufar un micrófono
        // y volver a llamar. Cada iniciar() vuelve a intentarlo (B5).
        throw new Error(mensajeParaErrorDeMicrofono(error));
      }
      // Cortaron la llamada mientras salía el cartel de permiso: se suelta el micrófono apenas llega (A5).
      if (miIntento !== numeroDeIntentoDeInicio) {
        flujoPedido.getTracks().forEach((pista) => pista.stop());
        throw new Error(MENSAJE_INICIO_CANCELADO);
      }
      flujoDeMicrofono = flujoPedido;
      try {
        const contexto = crearContextoDeAudio();
        contextoDeAudio = contexto;
        // Safari/iOS crea el contexto "suspendido" hasta que se lo reanuda (B6).
        if (contexto.state === 'suspended') await contexto.resume?.();
        if (miIntento !== numeroDeIntentoDeInicio) throw new Error(MENSAJE_INICIO_CANCELADO); // cortaron: detener() ya soltó todo
        frecuenciaDelContexto = contexto.sampleRate;
        detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: frecuenciaDelContexto, ...opciones });
        const fuente = contexto.createMediaStreamSource(flujoDeMicrofono);
        procesador = contexto.createScriptProcessor(4096, 1, 1);
        procesador.onaudioprocess = alLlegarAudio;
        fuente.connect(procesador);
        procesador.connect(contexto.destination); // hace falta para que el navegador dispare onaudioprocess
        escuchando = true; // un iniciar() después de detener() vuelve a escuchar
      } catch (error) {
        await this.detener(); // si falla armar el audio no puede quedar el micrófono abierto
        throw error;
      }
    },

    /** Deja de escuchar (Gaucho está hablando) y descarta lo que se venía grabando. */
    pausar() {
      escuchando = false;
      descartarLoGrabado();
    },

    /** Vuelve a escuchar desde cero. */
    reanudar() {
      descartarLoGrabado();
      escuchando = true;
    },

    /** Libera el micrófono y el contexto de audio. */
    async detener() {
      numeroDeIntentoDeInicio += 1; // invalida un iniciar() que todavía espera el permiso
      escuchando = false;
      if (procesador) procesador.onaudioprocess = null;
      flujoDeMicrofono?.getTracks().forEach((pista) => pista.stop());
      await contextoDeAudio?.close();
      flujoDeMicrofono = null;
      contextoDeAudio = null;
      procesador = null;
    },
  };
}
