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

/**
 * Crea el audio de la llamada. Todo lo del navegador se inyecta para poder probarlo con dobles:
 *  - crearElementoDeAudio: fábrica del <audio> (por defecto `new Audio()`).
 *  - crearContextoDeAudio: fábrica del AudioContext de Web Audio (por defecto el del navegador; si no existe, se ignora).
 *  - crearUrl / revocarUrl: URL temporales de los Blob (por defecto URL.createObjectURL / revokeObjectURL).
 *  - armarSilencio: devuelve el Blob de silencio con que se desbloquea.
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
  alNecesitarActivarElSonido = () => {},
} = {}) {
  let elementoDeAudio = null;
  let contextoDeAudio = null;

  // Un único <audio> para toda la llamada: uno nuevo por oración volvería a estar bloqueado en iOS.
  const obtenerElementoDeAudio = () => {
    if (!elementoDeAudio) {
      elementoDeAudio = crearElementoDeAudio();
      elementoDeAudio.setAttribute?.('playsinline', ''); // que iOS no lo trate como video a pantalla completa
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

  /** Tiene que llamarse dentro de un gesto del usuario (el submit de "Unirse"), antes de cualquier espera. */
  function desbloquear() {
    reanudarContextoDeWebAudio();
    const audio = obtenerElementoDeAudio();
    const urlDelSilencio = crearUrl(armarSilencio());
    audio.src = urlDelSilencio;
    // La URL se libera recién cuando el silencio terminó de intentar sonar; un rechazo se ignora (la voz real avisará).
    audio.play().catch(() => {}).finally(() => revocarUrl(urlDelSilencio));
  }

  /**
   * Hace sonar un audio (Blob WAV). Devuelve { terminado, detener } como pide el reproductor de oraciones.
   * `terminado` se resuelve al terminar o al detener, y se rechaza si el audio falla de verdad.
   */
  function reproducir(audioBlob) {
    const audio = obtenerElementoDeAudio();
    const direccion = crearUrl(audioBlob);
    let terminarLaEspera;
    const terminado = new Promise((resolver, rechazar) => {
      // El <audio> se reutiliza: las escuchas se sueltan al terminar para que no se acumulen entre oraciones.
      const soltarEscuchas = () => {
        audio.removeEventListener('ended', alTerminar);
        audio.removeEventListener('error', alFallar);
      };
      const alTerminar = () => { soltarEscuchas(); resolver(); };
      const alFallar = () => { soltarEscuchas(); rechazar(new Error('No se pudo reproducir el audio.')); };
      terminarLaEspera = alTerminar;
      audio.addEventListener('ended', alTerminar);
      audio.addEventListener('error', alFallar);
      audio.src = direccion;
      audio.play().catch((error) => {
        if (error?.name !== 'NotAllowedError') { soltarEscuchas(); rechazar(error); return; }
        // iOS bloqueó el audio: se espera un toque en "Activar sonido" y se reintenta la misma oración dentro de ese gesto.
        alNecesitarActivarElSonido(() => {
          audio.play().catch((errorDelReintento) => { soltarEscuchas(); rechazar(errorDelReintento); });
        });
      });
    }).finally(() => revocarUrl(direccion));
    return { terminado, detener: () => { audio.pause(); terminarLaEspera(); } };
  }

  return { desbloquear, reproducir };
}
