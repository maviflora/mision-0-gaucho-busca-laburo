// Voz de la videollamada: escucha con SpeechRecognition (es-AR) y habla con speechSynthesis.
// Todo entra por `ventana` para poder inyectar dobles en los tests. Si el navegador no soporta la
// Web Speech API, `puedeEscuchar` / `puedeHablar` quedan en false y la UI cae a solo texto.
// Spec: specs/videollamadaGaucho.md

const IDIOMA = 'es-AR';

/** Crea el manejador de voz a partir de la "ventana" (window en el navegador, un objeto de prueba en los tests). */
export function crearVoz({ ventana = globalThis } = {}) {
  const ConstructorDeReconocimiento = ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition ?? null;
  const sintesis = ventana.speechSynthesis ?? null;
  const ConstructorDeDeclaracion = ventana.SpeechSynthesisUtterance ?? null;
  let reconocimiento = null;

  return {
    puedeEscuchar: Boolean(ConstructorDeReconocimiento),
    puedeHablar: Boolean(sintesis && ConstructorDeDeclaracion),

    /** Empieza a escuchar. Llama a alTextoFinal con cada frase terminada (sin espacios de más). */
    escuchar({ alTextoFinal, alError = () => {} }) {
      if (!ConstructorDeReconocimiento) return;
      this.dejarDeEscuchar();
      reconocimiento = new ConstructorDeReconocimiento();
      reconocimiento.lang = IDIOMA;
      reconocimiento.continuous = true;
      reconocimiento.interimResults = false;
      reconocimiento.onresult = (evento) => {
        for (let posicion = evento.resultIndex; posicion < evento.results.length; posicion += 1) {
          const resultado = evento.results[posicion];
          const texto = resultado[0]?.transcript?.trim();
          if (resultado.isFinal && texto) alTextoFinal(texto);
        }
      };
      reconocimiento.onerror = (evento) => alError(evento);
      reconocimiento.start();
    },

    /** Corta la escucha (mic silenciado, Gaucho hablando o llamada terminada). */
    dejarDeEscuchar() {
      if (!reconocimiento) return;
      reconocimiento.onresult = null;
      reconocimiento.onend = null;
      try { reconocimiento.stop(); } catch { /* ya estaba parado */ }
      reconocimiento = null;
    },

    /** Gaucho dice el texto en voz alta. Avisa cuando empieza y cuando termina (también si hay error). */
    hablar(texto, { alEmpezar = () => {}, alTerminar = () => {} } = {}) {
      if (!sintesis || !ConstructorDeDeclaracion) {
        alTerminar();
        return;
      }
      const declaracion = new ConstructorDeDeclaracion(texto);
      declaracion.lang = IDIOMA;
      declaracion.onstart = alEmpezar;
      declaracion.onend = alTerminar;
      declaracion.onerror = alTerminar;
      sintesis.speak(declaracion);
    },

    /** Calla a Gaucho de inmediato (colgar o cambio de pantalla). */
    callar() {
      sintesis?.cancel();
    },
  };
}
