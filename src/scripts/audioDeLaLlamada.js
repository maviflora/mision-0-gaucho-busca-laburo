// Audio de la voz de Gaucho en la videollamada, pensado para Safari/iOS.
// iOS solo deja sonar un audio si la reproducción nace de un gesto del usuario (el "Unirse"); la voz llega recién después de
// un fetch, así que hay que "desbloquear" el audio durante el gesto y reutilizar siempre el mismo <audio>.
// Si aun así el navegador bloquea play() (NotAllowedError), no se falla en silencio: se pide un toque en "Activar sonido",
// y ese toque es un gesto nuevo con el que la oración pendiente sí puede sonar.
// Spec: specs/entrevistaApiGaucho.md (B6, audio en iOS)
import { codificarWavMono16 } from './grabadorDeTurnos.js';

const FRECUENCIA_DEL_SILENCIO = 16000;
const MUESTRAS_DEL_SILENCIO = 1600; // 100 ms: 10 ms era tan corto que algunos navegadores ni lo cargaban

/** Arma un WAV de silencio (Blob) para desbloquear el <audio> sin que se oiga nada. */
function armarSilencioPorDefecto() {
  return new Blob([codificarWavMono16(new Float32Array(MUESTRAS_DEL_SILENCIO), FRECUENCIA_DEL_SILENCIO)], { type: 'audio/wav' });
}

/** Cuelga el <audio> (invisible) del body: en iOS un elemento dentro del documento suena con más confiabilidad. */
function anexarOcultoAlDocumento(audio) {
  if (typeof document === 'undefined' || !document.body || !('nodeType' in audio)) return;
  audio.hidden = true;
  document.body.append(audio);
}

/** Datos de un intento de sonar, listos para mostrar. Sin datos personales: solo nombre/mensaje del error y tamaños. */
function armarDiagnostico({ etapa, resultado, audio, blob, error, sesionDeAudio }) {
  return {
    etapa, resultado,
    nombre: error?.name ?? null,
    mensaje: error?.message ?? null,
    codigoDeError: audio.error?.code ?? null, // 1 abortado, 2 red, 3 no se pudo decodificar, 4 formato no soportado
    bytes: blob?.size ?? null,
    tipo: blob?.type ?? null,
    duracion: Number.isFinite(audio.duration) ? audio.duration : null,
    sesion: sesionDeAudio?.type ?? null,
  };
}

/** Una línea corta para el chat con el motivo exacto del intento de sonar (la lee Mavi en el iPhone con ?debug=1). */
export function formatearDiagnosticoDeAudio({ etapa, resultado, nombre, mensaje, codigoDeError, bytes, tipo, duracion, sesion }) {
  const dato = (valor) => valor ?? '-';
  const error = nombre || mensaje ? ` ${dato(nombre)}: ${dato(mensaje)}` : '';
  return `Audio ${etapa}: ${resultado}${error} | code ${dato(codigoDeError)} | ${dato(bytes)} bytes | tipo ${dato(tipo)} | dur ${dato(duracion)} | sesion ${dato(sesion)}`;
}

/**
 * Crea el audio de la llamada. Todo lo del navegador se inyecta para poder probarlo con dobles:
 *  - crearElementoDeAudio: fábrica del <audio> (por defecto `new Audio()`).
 *  - crearContextoDeAudio: fábrica del AudioContext de Web Audio (por defecto el del navegador; si no existe, se ignora).
 *  - crearUrl / revocarUrl: URL temporales de los Blob (por defecto URL.createObjectURL / revokeObjectURL).
 *  - armarSilencio: devuelve el Blob de silencio con que se desbloquea.
 *  - sesionDeAudio: navigator.audioSession (Safari 16.4+). En iOS, con el micrófono abierto la sesión es "play-and-record" y la
 *    voz sale por el auricular, muy baja; mientras suena Gaucho se pasa a "playback" (altavoz) y después se vuelve a la anterior.
 *  - anexarAlDocumento(audio): deja el <audio> colgado del DOM (iOS es más confiable con elementos en la página).
 *  - alDiagnosticar(datos): recibe cada intento de sonar (ok o error) con el motivo exacto; se muestra en el chat (ver ?debug=1).
 *  - alNecesitarActivarElSonido(reintentar): el navegador bloqueó el audio; quien llama muestra el botón "Activar sonido"
 *    y, cuando lo tocan, ejecuta `reintentar()` (tiene que ser dentro de ese toque).
 * Devuelve { desbloquear, reproducir }.
 */
export function crearAudioDeLaLlamada({
  crearElementoDeAudio = () => new Audio(),
  crearContextoDeAudio = () => new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(),
  crearUrl = (blob) => URL.createObjectURL(blob),
  revocarUrl = (url) => URL.revokeObjectURL(url),
  armarSilencio = armarSilencioPorDefecto,
  sesionDeAudio = globalThis.navigator?.audioSession,
  anexarAlDocumento = anexarOcultoAlDocumento,
  alDiagnosticar = () => {},
  alNecesitarActivarElSonido = () => {},
} = {}) {
  let elementoDeAudio = null;
  let contextoDeAudio = null;

  // Un único <audio> para toda la llamada: uno nuevo por oración volvería a estar bloqueado en iOS.
  const obtenerElementoDeAudio = () => {
    if (!elementoDeAudio) {
      elementoDeAudio = crearElementoDeAudio();
      elementoDeAudio.setAttribute?.('playsinline', ''); // que iOS no lo trate como video a pantalla completa
      elementoDeAudio.playsInline = true;
      elementoDeAudio.preload = 'auto';
      elementoDeAudio.volume = 1;
      elementoDeAudio.muted = false;
      try { anexarAlDocumento(elementoDeAudio); } catch { /* sin DOM (o sin permiso): el <audio> suelto también suena */ }
    }
    return elementoDeAudio;
  };

  /** Crea (una vez) y reanuda el AudioContext: Safari lo deja "suspendido" hasta que lo reanuda un gesto. */
  function reanudarContextoDeWebAudio() {
    try {
      contextoDeAudio ??= crearContextoDeAudio();
      if (contextoDeAudio.state === 'suspended') contextoDeAudio.resume?.()?.catch?.(() => {});
    } catch {
      // Sin Web Audio no pasa nada: el <audio> desbloqueado alcanza para reproducir.
    }
  }

  /** Cambia el tipo de sesión de audio si el navegador lo permite (iOS): 'playback' = altavoz, 'play-and-record' = con micrófono. */
  function ponerSesionDeAudio(tipo) {
    try { if (sesionDeAudio) sesionDeAudio.type = tipo; } catch { /* tipo no soportado: se sigue con la sesión por defecto */ }
  }

  /** Tiene que llamarse dentro de un gesto del usuario (el submit de "Unirse"), antes de cualquier espera. */
  function desbloquear() {
    reanudarContextoDeWebAudio();
    const audio = obtenerElementoDeAudio();
    const urlDelSilencio = crearUrl(armarSilencio());
    audio.src = urlDelSilencio;
    // La URL se libera recién cuando el silencio terminó de intentar sonar; un rechazo se ignora (la voz real avisará).
    audio.play()
      .catch((error) => alDiagnosticar(armarDiagnostico({ etapa: 'desbloqueo', resultado: 'error', audio, error, sesionDeAudio })))
      .finally(() => revocarUrl(urlDelSilencio));
  }

  /**
   * Hace sonar un audio (Blob WAV). Devuelve { terminado, detener } como pide el reproductor de oraciones.
   * `terminado` se resuelve al terminar o al detener, y se rechaza si el audio falla de verdad.
   */
  function reproducir(audioBlob) {
    const audio = obtenerElementoDeAudio();
    const direccion = crearUrl(audioBlob);
    const sesionAnterior = sesionDeAudio?.type ?? 'play-and-record';
    let terminarLaEspera;
    const informar = (resultado, error) => alDiagnosticar(armarDiagnostico({ etapa: 'reproduccion', resultado, audio, blob: audioBlob, error, sesionDeAudio }));
    ponerSesionDeAudio('playback'); // la voz sale por el altavoz aunque el micrófono esté abierto (Gaucho habla: no se escucha al visitante)
    const terminado = new Promise((resolver, rechazar) => {
      // El <audio> se reutiliza: las escuchas se sueltan al terminar para que no se acumulen entre oraciones.
      const soltarEscuchas = () => {
        audio.removeEventListener('ended', alTerminar);
        audio.removeEventListener('error', alFallar);
      };
      const alTerminar = () => { soltarEscuchas(); informar('ok'); resolver(); };
      const alFallar = () => { soltarEscuchas(); informar('error'); rechazar(new Error('No se pudo reproducir el audio.')); };
      const fallarPorRechazo = (error) => { soltarEscuchas(); informar('error', error); rechazar(error); };
      terminarLaEspera = () => { soltarEscuchas(); resolver(); };
      audio.addEventListener('ended', alTerminar);
      audio.addEventListener('error', alFallar);
      audio.src = direccion;
      audio.play().catch((error) => {
        if (error?.name !== 'NotAllowedError') { fallarPorRechazo(error); return; }
        informar('error', error); // se informa ya: el aviso "Activar sonido" no dice por qué se bloqueó
        // iOS bloqueó el audio: se espera un toque en "Activar sonido" y se reintenta la misma oración dentro de ese gesto.
        alNecesitarActivarElSonido(() => {
          ponerSesionDeAudio('playback');
          audio.play().catch(fallarPorRechazo);
        });
      });
    }).finally(() => { revocarUrl(direccion); ponerSesionDeAudio(sesionAnterior); });
    return { terminado, detener: () => { audio.pause(); terminarLaEspera(); } };
  }

  return { desbloquear, reproducir };
}
