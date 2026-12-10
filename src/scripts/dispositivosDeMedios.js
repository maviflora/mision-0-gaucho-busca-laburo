// Cámara y micrófono de la persona en la videollamada (pantalla previa y sala). Es la parte SIN DOM:
// recibe el `navegador` por parámetro, así se prueba en Node con un navegador de mentira.
// La cámara solo se muestra en la propia página: nunca se envía a ningún servidor.
// Spec: specs/videollamadaPantallaCompleta.md (tests: tests/videollamadaPantallaCompleta.test.mjs)

const MENSAJE_SIN_SOPORTE = 'Este navegador no deja usar cámara ni micrófono. Podés unirte igual y charlamos por texto.';

/** Qué se pide y cómo se llama cada dispositivo en los mensajes. */
const TEXTOS_POR_DISPOSITIVO = {
  camara: { nombre: 'la cámara', sinPermiso: 'No tengo permiso para usar tu cámara. Podés unirte igual: se va a ver tu inicial.', noEncontrado: 'No encontré ninguna cámara. Podés unirte igual: se va a ver tu inicial.', noSePudoAbrir: 'No pude abrir la cámara (¿la está usando otra app?). Podés unirte igual: se va a ver tu inicial.' },
  microfono: { nombre: 'el micrófono', sinPermiso: 'No tengo permiso para usar tu micrófono. Podés unirte igual y charlamos por texto.', noEncontrado: 'No encontré ningún micrófono. Podés unirte igual y charlamos por texto.', noSePudoAbrir: 'No pude abrir el micrófono (¿lo está usando otra app?). Podés unirte igual y charlamos por texto.' },
};

/** Chrome agrega al nombre el id USB del fabricante y del modelo, por ejemplo " (046d:08e5)". */
const ID_DE_HARDWARE_AL_FINAL = /\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i;

/**
 * Separa la lista de enumerateDevices en cámaras y micrófonos con { id, nombre }.
 * Ignora parlantes y entradas sin id (el navegador no las identifica hasta que se da el permiso).
 * Si un dispositivo no trae etiqueta, se llama "Cámara 2" / "Micrófono 1" según su lugar en la lista.
 */
export function agruparDispositivos(listaDeDispositivos = []) {
  const aOpcion = (nombreGenerico) => (dispositivo, indice) => ({ id: dispositivo.deviceId, nombre: (dispositivo.label ?? '').replace(ID_DE_HARDWARE_AL_FINAL, '') || `${nombreGenerico} ${indice + 1}` });
  const conId = (tipo) => listaDeDispositivos.filter((dispositivo) => dispositivo.kind === tipo && dispositivo.deviceId);
  return {
    camaras: conId('videoinput').map(aOpcion('Cámara')),
    microfonos: conId('audioinput').map(aOpcion('Micrófono')),
  };
}

/** Devuelve el id preferido si sigue en la lista; si no, el primero; null si no hay dispositivos. */
export function elegirDispositivo(opciones, idPreferido) {
  if (opciones.some((opcion) => opcion.id === idPreferido)) return idPreferido;
  return opciones[0]?.id ?? null;
}

/**
 * Arma las restricciones de getUserMedia. Con id pide ese dispositivo exacto; sin id, cualquiera.
 * Devuelve null si no se quiere ni cámara ni micrófono (no hay nada que pedir).
 */
export function armarRestriccionesDeMedios({ camaraId = null, microfonoId = null, camara = true, microfono = true } = {}) {
  if (!camara && !microfono) return null;
  const pedirDispositivo = (quiere, id) => {
    if (!quiere) return false;
    return id ? { deviceId: { exact: id } } : true;
  };
  return { video: pedirDispositivo(camara, camaraId), audio: pedirDispositivo(microfono, microfonoId) };
}

/** Traduce un error de getUserMedia a un mensaje amable que siempre aclara que se puede unir igual. */
export function describirProblemaDeMedios(error, dispositivo) {
  const textos = TEXTOS_POR_DISPOSITIVO[dispositivo];
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return textos.sinPermiso;
    case 'NotFoundError':
    case 'OverconstrainedError':
      return textos.noEncontrado;
    default:
      return textos.noSePudoAbrir;
  }
}

/** Inicial en mayúscula para el avatar cuando la cámara está apagada ('?' si todavía no hay nombre). */
export function obtenerInicial(nombre) {
  const primeraLetra = String(nombre ?? '').trim().charAt(0);
  return primeraLetra ? primeraLetra.toUpperCase() : '?';
}

/**
 * Nivel del micrófono entre 0 y 1 a partir de una muestra de AnalyserNode.getByteTimeDomainData
 * (bytes de 0 a 255 donde 128 es silencio). Se amplifica para que una voz normal mueva bien el indicador.
 */
export function calcularNivelDeMicrofono(bytesDeTiempo) {
  if (!bytesDeTiempo?.length) return 0;
  let sumaDeCuadrados = 0;
  for (const byte of bytesDeTiempo) {
    const amplitud = (byte - 128) / 128;
    sumaDeCuadrados += amplitud * amplitud;
  }
  const energia = Math.sqrt(sumaDeCuadrados / bytesDeTiempo.length);
  return Math.min(1, energia * 4);
}

/**
 * Gestor de las pistas de cámara y micrófono. Guarda solo las pistas (no el stream): la página arma el
 * MediaStream que necesite para el <video>. Apagar una pista usa track.stop() para que se apague la luz de la cámara.
 */
export function crearGestorDeMedios({ navegador = globalThis.navigator } = {}) {
  const hayMedios = Boolean(navegador?.mediaDevices?.getUserMedia);
  let pistaDeCamara = null;
  let pistaDeMicrofono = null;

  const pedir = (restricciones) => navegador.mediaDevices.getUserMedia(restricciones);

  /** Guarda las pistas de un stream en su lugar (la de video es la cámara, la de audio el micrófono). */
  function guardarPistasDe(flujo) {
    pistaDeCamara = flujo.getVideoTracks()[0] ?? pistaDeCamara;
    pistaDeMicrofono = flujo.getAudioTracks()[0] ?? pistaDeMicrofono;
  }

  function soltarCamara() {
    pistaDeCamara?.stop();
    pistaDeCamara = null;
  }
  function soltarMicrofono() {
    pistaDeMicrofono?.stop();
    pistaDeMicrofono = null;
  }

  /** Pide un solo dispositivo y devuelve su pista, o el aviso si no se pudo. */
  async function pedirUno(dispositivo, restricciones) {
    try {
      const flujo = await pedir(restricciones);
      return { pista: dispositivo === 'camara' ? flujo.getVideoTracks()[0] : flujo.getAudioTracks()[0], aviso: null };
    } catch (error) {
      return { pista: null, aviso: describirProblemaDeMedios(error, dispositivo) };
    }
  }

  return {
    get pistaDeCamara() { return pistaDeCamara; },
    get pistaDeMicrofono() { return pistaDeMicrofono; },
    /** Id del dispositivo que está usando cada pista (null si está apagada). */
    idDeCamara: () => pistaDeCamara?.getSettings?.().deviceId ?? null,
    idDeMicrofono: () => pistaDeMicrofono?.getSettings?.().deviceId ?? null,

    /**
     * Abre cámara y micrófono (apaga antes lo que hubiera). Prueba pedir los dos juntos, así el navegador muestra un
     * solo cartel de permiso; si falla, prueba cada uno por separado para quedarse con el que sí funcione.
     * Nunca tira: devuelve { camara, microfono, avisos: { camara, microfono } } con un aviso amable por cada falla.
     */
    async abrir({ camara = true, microfono = true, camaraId = null, microfonoId = null } = {}) {
      this.detenerTodo();
      const avisos = { camara: null, microfono: null };
      if (!hayMedios) {
        return { camara: false, microfono: false, avisos: { camara: camara ? MENSAJE_SIN_SOPORTE : null, microfono: microfono ? MENSAJE_SIN_SOPORTE : null } };
      }
      if (camara && microfono) {
        try {
          guardarPistasDe(await pedir(armarRestriccionesDeMedios({ camaraId, microfonoId })));
        } catch {
          // Algo falló: se prueba cada dispositivo por separado para saber cuál es el problema.
        }
      }
      if (camara && !pistaDeCamara) {
        const { pista, aviso } = await pedirUno('camara', armarRestriccionesDeMedios({ camaraId, camara: true, microfono: false }));
        pistaDeCamara = pista;
        avisos.camara = aviso;
      }
      if (microfono && !pistaDeMicrofono) {
        const { pista, aviso } = await pedirUno('microfono', armarRestriccionesDeMedios({ microfonoId, camara: false, microfono: true }));
        pistaDeMicrofono = pista;
        avisos.microfono = aviso;
      }
      return { camara: Boolean(pistaDeCamara), microfono: Boolean(pistaDeMicrofono), avisos };
    },

    /** Cambia de cámara reabriendo el stream con el dispositivo exacto. Si falla, se conserva la que andaba. */
    async cambiarCamara(camaraId) {
      const { pista, aviso } = await pedirUno('camara', armarRestriccionesDeMedios({ camaraId, camara: true, microfono: false }));
      if (!pista) return { ok: false, aviso };
      soltarCamara();
      pistaDeCamara = pista;
      return { ok: true, aviso: null };
    },
    /** Cambia de micrófono reabriendo solo el audio. Si falla, se conserva el que andaba. */
    async cambiarMicrofono(microfonoId) {
      const { pista, aviso } = await pedirUno('microfono', armarRestriccionesDeMedios({ microfonoId, camara: false, microfono: true }));
      if (!pista) return { ok: false, aviso };
      soltarMicrofono();
      pistaDeMicrofono = pista;
      return { ok: true, aviso: null };
    },

    /** Apaga la cámara de verdad (stop): se apaga también la luz del dispositivo. */
    apagarCamara: soltarCamara,
    /** Vuelve a prender la cámara (con la que se haya elegido, o cualquiera). */
    async encenderCamara(camaraId = null) {
      return this.cambiarCamara(camaraId);
    },

    /** Silencia o reactiva el micrófono sin soltarlo. Devuelve si quedó activo, o null si no hay micrófono. */
    alternarMicrofono() {
      if (!pistaDeMicrofono) return null;
      pistaDeMicrofono.enabled = !pistaDeMicrofono.enabled;
      return pistaDeMicrofono.enabled;
    },

    /** Suelta el micrófono (al unirse: el grabador de turnos abre el suyo con el dispositivo elegido). */
    soltarMicrofono,
    /** Apaga cámara y micrófono. Se llama al terminar la llamada y al salir de la página. */
    detenerTodo() {
      soltarCamara();
      soltarMicrofono();
    },

    /** Lista de cámaras y micrófonos disponibles (con etiquetas completas recién después de dar el permiso). */
    async listarDispositivos() {
      if (!navegador?.mediaDevices?.enumerateDevices) return { camaras: [], microfonos: [] };
      try {
        return agruparDispositivos(await navegador.mediaDevices.enumerateDevices());
      } catch {
        return { camaras: [], microfonos: [] };
      }
    },
  };
}

/**
 * Decide qué menús de dispositivos (micrófono / cámara) hay que cerrar tras un clic o toque.
 * `menus` es una lista de { id, menu, boton }. Se cierra cada menú abierto (menu.hidden falso) salvo que el clic
 * haya caído dentro del menú o en su propia flechita (la flechita se ocupa de abrir/cerrar por su cuenta).
 * Devuelve los ids a cerrar.
 */
export function decidirMenusACerrar(elementoClickeado, menus = []) {
  const cayoDentroDe = (contenedor) => Boolean(elementoClickeado) && contenedor.contains(elementoClickeado);
  return menus
    .filter(({ menu, boton }) => !menu.hidden && !cayoDentroDe(menu) && !cayoDentroDe(boton))
    .map(({ id }) => id);
}
