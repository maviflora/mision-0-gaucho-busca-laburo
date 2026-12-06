// Reproductor de oraciones: cola que pide el audio de cada oración apenas llega (prefetch) y las hace sonar
// EN ORDEN, una tras otra, aunque las descargas terminen desordenadas.
// Spec: specs/entrevistaApiGaucho.md (requisitos E3, E4 y E6).
//
// Todo lo del navegador va inyectado:
//  - obtenerAudio(texto): Promise del audio de la oración (en la app: brain.obtenerVozDeOracion).
//  - reproducir(audio): hace sonar el audio y devuelve { terminado: Promise, detener() }.
//  - alEmpezarAHablar(): suena la primera oración de la tanda (la UI pasa de "pensando" a "hablando").
//  - alTerminarTodo(): la cola quedó vacía y se marcó el fin (la UI vuelve a "escuchando" y prende el micrófono).
//  - alFallarOracion(texto, error): no se pudo conseguir o reproducir una oración; se sigue con la siguiente.

export function crearReproductorDeOraciones({
  obtenerAudio,
  reproducir,
  alEmpezarAHablar = () => {},
  alTerminarTodo = () => {},
  alFallarOracion = () => {},
}) {
  let colaDeOraciones = []; // { texto, audioPendiente } en el orden en que llegaron
  let cicloEnMarcha = false;
  let finMarcado = false;
  let empezoALaTanda = false;
  let reproduccionActual = null;
  let numeroDeTanda = 0; // sube con cada `callar`, para que un ciclo viejo se dé cuenta de que ya no vale

  /** Cierra la tanda si ya no queda nada por sonar y quien manda las oraciones avisó que terminó. */
  function avisarSiTerminoTodo() {
    if (!finMarcado || cicloEnMarcha || colaDeOraciones.length > 0) return;
    finMarcado = false;
    empezoALaTanda = false;
    alTerminarTodo();
  }

  /** Recorre la cola en orden: espera el audio de la primera, la reproduce y sigue con la siguiente. */
  async function reproducirLaCola() {
    cicloEnMarcha = true;
    const tandaDeEsteCiclo = numeroDeTanda;
    while (colaDeOraciones.length > 0) {
      const oracion = colaDeOraciones.shift();
      const resultado = await oracion.audioPendiente;
      if (tandaDeEsteCiclo !== numeroDeTanda) return; // mientras esperábamos, se mandó a callar
      if (!resultado.exito) {
        alFallarOracion(oracion.texto, resultado.error);
        continue;
      }
      if (!empezoALaTanda) {
        empezoALaTanda = true;
        alEmpezarAHablar();
      }
      try {
        reproduccionActual = reproducir(resultado.audio);
        await reproduccionActual.terminado;
      } catch (error) {
        alFallarOracion(oracion.texto, error);
      }
      if (tandaDeEsteCiclo !== numeroDeTanda) return;
      reproduccionActual = null;
    }
    cicloEnMarcha = false;
    avisarSiTerminoTodo();
  }

  return {
    /** Suma una oración a la cola y pide su audio ya mismo, mientras suena la anterior. */
    agregarOracion(texto) {
      // El resultado se guarda como objeto (no como rechazo) para no dejar promesas sin atender.
      let descarga;
      try {
        descarga = Promise.resolve(obtenerAudio(texto)); // se pide en el acto, no en el próximo tick
      } catch (error) {
        descarga = Promise.reject(error);
      }
      const audioPendiente = descarga.then((audio) => ({ exito: true, audio }), (error) => ({ exito: false, error }));
      colaDeOraciones.push({ texto, audioPendiente });
      if (!cicloEnMarcha) reproducirLaCola();
    },

    /** Avisa que no van a llegar más oraciones en esta tanda; al sonar la última se llama a alTerminarTodo. */
    marcarFin() {
      finMarcado = true;
      avisarSiTerminoTodo();
    },

    /** Corta lo que suena y vacía la cola, sin avisar que terminó. Después se puede volver a usar. */
    callar() {
      numeroDeTanda += 1;
      colaDeOraciones = [];
      finMarcado = false;
      empezoALaTanda = false;
      cicloEnMarcha = false;
      const sonandoAhora = reproduccionActual;
      reproduccionActual = null;
      sonandoAhora?.detener();
    },
  };
}
