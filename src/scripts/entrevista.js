// Videollamada con Gaucho: conecta el DOM de la sala (src/components/SalaDeVideollamada.astro) con
//  - la máquina de estados pura (estadoLlamada.js),
//  - el cerebro de Gaucho que habla con el backend (gauchoBrain.js),
//  - la voz del navegador (voz.js), que queda como respaldo,
//  - el grabador de turnos (grabadorDeTurnos.js) y el reproductor de oraciones (reproductorDeOraciones.js),
//    que hablan con la API de Gaucho (voz real del robot) a través de nuestras rutas /api/entrevista/turno y /voz.
// Esta capa solo pinta y escucha eventos; las reglas viven en los módulos puros, que son los que tienen tests.
// Ya no se monta solo: lo monta src/scripts/videollamadaPagina.js (ruta /videollamada/), que maneja cámara, pantalla completa
// y selectores de dispositivos, y se engancha con este módulo mediante `integracion` (ver montarVideollamada).
// Spec: specs/videollamadaGaucho.md, specs/entrevistaApiGaucho.md y specs/videollamadaPantallaCompleta.md
import {
  crearEstadoInicial, reducir, hayLlamadaActiva, formatearTiempo, validarFormularioDelLobby, decidirSiHayQueEscuchar, ultimaFraseDeGaucho,
} from './estadoLlamada.js';
import { crearGauchoBrain } from './gauchoBrain.js';
import { armarSaludoParaElFondo, resolverIdDelFondo } from './saludoDelFondo.js';
import { pideCortar } from './cierreDeLlamada.js';
import { huboCierreDeContratacion, recordarFelicidad } from './felicidadDeContratacion.js';
import { crearVoz } from './voz.js';
import { crearGrabadorDeTurnos } from './grabadorDeTurnos.js';
import { crearAudioDeLaLlamada, formatearDiagnosticoDeAudio } from './audioDeLaLlamada.js';
import { programarEntradaDeGaucho } from './salaDeVideollamada.js';
import { crearReproductorDeOraciones } from './reproductorDeOraciones.js';
import { procesarEventosDelTurno, partirLetraEnOraciones, decidirCierreDelTurno, conRespaldoDeVozDelNavegador } from './despachadorDeTurno.js';

const MILISEGUNDOS_POR_LETRA_AL_HABLAR_SIN_VOZ = 45;
const AVISO_VOZ_NO_DISPONIBLE = 'Mi voz no está disponible ahora: charlamos por texto, escribime en el chat.';
const AVISO_SIN_AUDIO_DE_GAUCHO = 'No pude traer mi voz esta vez, pero lo que digo queda escrito en el chat.';

// El audio de la voz (desbloqueo en el gesto de "Unirse", un único <audio> y aviso "Activar sonido") vive en audioDeLaLlamada.js (B6).
const TEXTOS_DE_CIERRE = {
  colgo: { titulo: 'Se cortó la llamada', texto: 'Gracias por la charla. Guardé la transcripción para que no se pierda ni un chiste.' },
  tiempo: { titulo: 'Se me acabó la batería', texto: 'Pasaron los 5 minutos. Gracias por la charla, la transcripción quedó guardada.' },
  gauchoCorto: { titulo: 'Gaucho cortó la llamada', texto: 'La transcripción quedó guardada.' },
};
const CIERRE_FELIZ = { titulo: '¡Me contrataste!', texto: 'Estoy feliz, con los ojos a full. Abajo podés anotar el día que arranco.' };
const NOMBRES_DE_AUTOR = { visitante: 'Vos', gaucho: 'Gaucho' };

/**
 * Arma la videollamada sobre #sala-videollamada. `brain`, `voz`, `crearGrabador` y `reproducirAudio` se pueden
 * inyectar (tests o pruebas manuales); por defecto usa el backend real (/api/entrevista/*), el micrófono y los
 * audios del navegador, y la Web Speech API como respaldo cuando la API de voz de Gaucho no está disponible.
 *
 * `integracion` (todo opcional) es cómo la página engancha lo que este módulo no sabe (cámara, pantalla completa):
 *  - alUnirse(datos): síncrono, dentro del gesto del submit (pantalla completa, soltar el micrófono de la vista previa).
 *  - microfonoInicialActivo(): si devuelve false, la llamada arranca con el micrófono silenciado.
 *  - obtenerIdDelMicrofono(): id del micrófono que abre el grabador de turnos.
 *  - alVolverALaPrevia(): "Volver a llamar", o falló la conexión: sale de pantalla completa y reabre la vista previa.
 *  - alTerminarLaLlamada(): colgaron o se acabó el tiempo: apaga cámara y micrófono y sale de pantalla completa.
 * Devuelve { reabrirMicrofono }, para cuando se cambia de micrófono en plena llamada.
 */
export function montarVideollamada({
  documento = document,
  integracion = {},
  brain = crearGauchoBrain(),
  voz = crearVoz({ ventana: window }),
  crearGrabador = (opciones) => crearGrabadorDeTurnos({ ...opciones, obtenerIdDelMicrofono: () => integracion.obtenerIdDelMicrofono?.() ?? null }),
  reproducirAudio = null, // por defecto, el audio real de la llamada (audioDeLaLlamada.js)
  desbloquearAudio = null,
  // ?debug=1 en la URL: el chat muestra cada intento de sonar la voz (para leer el motivo en el celu). Sin eso, solo se muestran los fallos.
  modoDebug = new URLSearchParams(globalThis.location?.search ?? '').get('debug') === '1',
} = {}) {
  const sala = documento.querySelector('#sala-videollamada');
  if (!sala) return {};
  const buscar = (selector) => sala.querySelector(selector) ?? documento.querySelector(selector);
  // Audio real: si iOS bloquea la voz, se muestra en el chat un botón "Activar sonido" (ver mostrarAvisoDeActivarSonido).
  const audioReal = reproducirAudio && desbloquearAudio ? null : crearAudioDeLaLlamada({
    alNecesitarActivarElSonido: (reintentar) => mostrarAvisoDeActivarSonido(reintentar),
    alDiagnosticar: (datos) => mostrarDiagnosticoDeAudio(datos),
  });
  reproducirAudio ??= audioReal.reproducir;
  desbloquearAudio ??= audioReal.desbloquear;

  const elementos = {
    formularioLobby: buscar('#formulario-lobby'),
    errorDelLobby: buscar('#error-del-lobby'),
    estadoLlamada: buscar('#estado-llamada'),
    estadoConexion: buscar('#estado-conexion'),
    reloj: buscar('#reloj-llamada'),
    avisoDeTiempo: buscar('#aviso-de-tiempo'),
    indicadorBuscando: buscar('#indicador-buscando'),
    subtitulos: buscar('#subtitulos-en-vivo'),
    pantallaCompartida: buscar('#pantalla-compartida'),
    detalles: buscar('#detalles-llamada'),
    panelChat: buscar('#panel-chat'),
    listaDeMensajes: buscar('#lista-mensajes'),
    formularioMensaje: buscar('#formulario-mensaje'),
    campoMensaje: buscar('#campo-mensaje'),
    botonEnviar: buscar('#boton-enviar'),
    botonMicrofono: buscar('#boton-microfono'),
    botonSubtitulos: buscar('#boton-subtitulos'),
    botonCompartir: buscar('#boton-compartir'),
    botonColgar: buscar('#boton-colgar'),
    botonInfo: buscar('#boton-info'),
    botonPersonas: buscar('#boton-personas'),
    botonChat: buscar('#boton-chat'),
    botonCerrarChat: buscar('#boton-cerrar-chat'),
    botonVolver: buscar('#boton-volver'),
    mensajeConectando: buscar('#mensaje-conectando'),
    tituloDeCierre: buscar('#titulo-de-cierre'),
    textoDeCierre: buscar('#texto-de-cierre'),
    anuncioEstado: buscar('#anuncio-estado'), // región role="status" para lectores de pantalla (B8)
    anuncioUltimaFrase: buscar('#anuncio-ultima-frase'),
  };

  let estado = crearEstadoInicial();
  let temporizador = null;
  let mensajesPintados = 0;
  let escuchandoCon = null; // quién está escuchando ahora: 'grabador', 'reconocimiento' o null (ver decidirSiHayQueEscuchar)
  let numeroDeLlamada = 0; // sube al empezar y al terminar cada llamada: una espera vieja (permiso del micrófono) se da cuenta de que ya no vale
  let cvVisible = false;
  let cortarAlTerminarDeHablar = false; // lo pidieron o entró la excusa: Gaucho corta cuando termina su turno
  let nombreDelVisitante = '';
  // vozPorApi: Gaucho habla con su voz real (reproductor + /api/entrevista/voz). No necesita micrófono.
  //            Pasa a false si el servidor avisa que la API de voz no está disponible: ahí usa la voz del navegador.
  // grabadorActivo: lo que dice la persona se graba y va como turno a la API (necesita permiso de micrófono).
  //            Si no, se escucha con el reconocimiento del navegador (solo si Gaucho tampoco habla por API) o por texto.
  let vozPorApi = false;
  let grabadorActivo = false;
  let avisoDeAudioFallidoMostrado = false;
  let diagnosticosDeFalloMostrados = 0; // tope de diagnósticos de fallo por llamada (ver mostrarDiagnosticoDeAudio)
  let finalizacionPendiente = Promise.resolve(); // el finalizar de la llamada anterior: "Volver a llamar" lo espera para no chocar con uno mismo (B4)

  // Reproductor: trae el audio de cada oración (/api/entrevista/voz) y los hace sonar en orden.
  // Si /voz no puede dar el audio (502/503), la oración se dice con la voz del navegador en vez de quedar muda (B2).
  const audioConRespaldo = conRespaldoDeVozDelNavegador({ obtenerAudio: (texto) => brain.obtenerVozDeOracion(texto), reproducir: reproducirAudio, voz });
  const reproductor = crearReproductorDeOraciones({
    obtenerAudio: audioConRespaldo.obtenerAudio,
    reproducir: audioConRespaldo.reproducir,
    alEmpezarAHablar: () => despachar({ tipo: 'hablando' }),
    alTerminarTodo: () => terminarElTurnoDeGaucho(),
    alFallarOracion: () => {
      if (avisoDeAudioFallidoMostrado) return; // una sola vez por llamada, para no llenar el chat
      avisoDeAudioFallidoMostrado = true;
      agregarMensaje('sistema', AVISO_SIN_AUDIO_DE_GAUCHO);
    },
  });
  // Grabador: detecta cuándo hablaste, arma el WAV y lo manda como turno de voz.
  const grabador = crearGrabador({ alTerminarTurno: (audioWav) => hacerTurnoDeVoz(audioWav) });

  // ---------- Pintar ----------

  /**
   * Muestra en el chat (mensaje de sistema) por qué falló, o cómo salió, un intento de sonar la voz. Con ?debug=1 muestra todos;
   * sin él, solo los fallos y como mucho 3 por llamada para no llenar el chat. Sin datos personales.
   */
  function mostrarDiagnosticoDeAudio(datos) {
    if (datos.resultado !== 'error' && !modoDebug) return;
    if (!modoDebug && diagnosticosDeFalloMostrados >= 3) return;
    if (datos.resultado === 'error') diagnosticosDeFalloMostrados += 1;
    agregarMensaje('sistema', formatearDiagnosticoDeAudio(datos));
    abrirElChat();
  }

  /** Abre el panel de chat sin darle foco al campo (para que no salte el teclado). */
  function abrirElChat() {
    elementos.panelChat.hidden = false;
    elementos.botonChat.setAttribute('aria-expanded', 'true');
    elementos.listaDeMensajes.scrollTop = elementos.listaDeMensajes.scrollHeight;
  }

  /**
   * El navegador (iOS) bloqueó la voz de Gaucho: avisa en el chat con un botón "Activar sonido". Al tocarlo se reintenta la
   * oración pendiente dentro de ese toque, que es el gesto que iOS necesita. El aviso se saca al tocar el botón.
   */
  function mostrarAvisoDeActivarSonido(reintentar) {
    const aviso = documento.createElement('li');
    aviso.className = 'mensaje es-sistema';
    const texto = documento.createElement('span');
    texto.textContent = 'Tu celu no me deja hablar todavía. ';
    const boton = documento.createElement('button');
    boton.type = 'button';
    boton.textContent = 'Activar sonido';
    boton.addEventListener('click', () => { aviso.remove(); reintentar(); });
    aviso.append(texto, boton);
    elementos.listaDeMensajes.append(aviso);
    abrirElChat(); // el chat arranca cerrado: se abre para que el botón se vea
  }

  /** Agrega al panel de chat los mensajes nuevos (sin repintar los anteriores). */
  function pintarMensajesNuevos() {
    const hayMensajesNuevos = estado.mensajes.length > mensajesPintados;
    for (const mensaje of estado.mensajes.slice(mensajesPintados)) {
      const item = documento.createElement('li');
      item.className = `mensaje es-${mensaje.autor}`;
      const nombreDelAutor = NOMBRES_DE_AUTOR[mensaje.autor];
      if (nombreDelAutor) {
        const autor = documento.createElement('span');
        autor.className = 'autor';
        autor.textContent = mensaje.origen === 'voz' ? `${nombreDelAutor} (voz)` : nombreDelAutor;
        item.append(autor);
      }
      const texto = documento.createElement('span');
      texto.textContent = mensaje.texto;
      item.append(texto);
      elementos.listaDeMensajes.append(item);
    }
    mensajesPintados = estado.mensajes.length;
    // Solo se baja al fondo si llegó algo: si no, cada tick del reloj le arrebataría el scroll a quien está releyendo.
    if (hayMensajesNuevos) elementos.listaDeMensajes.scrollTop = elementos.listaDeMensajes.scrollHeight;
  }

  /** Texto corto que acompaña el nombre de Gaucho en el tile. */
  function textoDeConexion() {
    if (estado.fase === 'conectando') return 'Uniéndose…';
    if (estado.fase === 'terminada') return 'Se fue';
    if (!hayLlamadaActiva(estado)) return 'Esperando';
    const textoPorSubestado = { escuchando: 'Escuchando', pensando: 'Pensando…', hablando: 'Hablando' };
    const base = estado.buscando ? 'Buscando…' : (textoPorSubestado[estado.subestado] ?? 'En llamada');
    return estado.fase === 'modoRespaldo' ? `${base} (con excusa)` : base;
  }

  /** Refleja todo el estado en el DOM. Se llama después de cada evento. */
  function pintar() {
    const activa = hayLlamadaActiva(estado);
    sala.dataset.fase = estado.fase;
    sala.dataset.subestado = estado.subestado ?? '';
    elementos.estadoConexion.textContent = textoDeConexion();
    elementos.anuncioEstado.textContent = `Gaucho: ${textoDeConexion()}.`;
    const ultimaFrase = ultimaFraseDeGaucho(estado);
    elementos.anuncioUltimaFrase.textContent = ultimaFrase ? `Gaucho dijo: ${ultimaFrase}` : '';
    elementos.reloj.textContent = formatearTiempo(estado.segundosTranscurridos);

    for (const boton of [elementos.botonMicrofono, elementos.botonSubtitulos, elementos.botonCompartir, elementos.botonColgar]) {
      boton.disabled = !activa;
    }
    elementos.botonMicrofono.setAttribute('aria-pressed', String(!estado.microfonoActivo));
    elementos.botonMicrofono.setAttribute('aria-label', estado.microfonoActivo ? 'Silenciar mi micrófono' : 'Activar mi micrófono');
    elementos.botonSubtitulos.setAttribute('aria-pressed', String(estado.subtitulosActivos));
    elementos.botonCompartir.setAttribute('aria-pressed', String(cvVisible && activa));
    elementos.pantallaCompartida.hidden = !(cvVisible && activa);

    elementos.avisoDeTiempo.hidden = !(activa && estado.avisoDeTiempo);
    elementos.indicadorBuscando.hidden = !(activa && estado.buscando);
    pintarMensajesNuevos();
    pintarSubtitulos();

    const puedeEscribir = activa && estado.subestado === 'escuchando';
    elementos.campoMensaje.disabled = !activa;
    elementos.botonEnviar.disabled = !puedeEscribir || !elementos.campoMensaje.value.trim();

    if (estado.fase === 'terminada') {
      const cierre = huboCierreDeContratacion(estado.mensajes)
        ? CIERRE_FELIZ
        : TEXTOS_DE_CIERRE[estado.motivoDeCierre] ?? TEXTOS_DE_CIERRE.colgo;
      elementos.tituloDeCierre.textContent = cierre.titulo;
      elementos.textoDeCierre.textContent = cierre.texto;
    }
    actualizarEscucha();
  }

  /** Los subtítulos muestran lo último que se dijo, solo si están prendidos y hay llamada. */
  function pintarSubtitulos() {
    const ultimo = estado.mensajes.filter((mensaje) => mensaje.autor !== 'sistema').at(-1);
    const mostrar = estado.subtitulosActivos && hayLlamadaActiva(estado) && Boolean(ultimo);
    elementos.subtitulos.hidden = !mostrar;
    if (mostrar) elementos.subtitulos.textContent = ultimo.texto;
  }

  /** Foco accesible: al cambiar de fase lo llevamos a lo primero que importa en la fase nueva. */
  function moverElFocoSegunLaFase(faseAnterior) {
    if (faseAnterior === estado.fase) return;
    if (estado.fase === 'conectando') elementos.mensajeConectando.focus();
    else if (estado.fase === 'enLlamada') elementos.botonMicrofono.focus();
    else if (estado.fase === 'terminada') elementos.tituloDeCierre.focus();
    else if (estado.fase === 'lobby' && faseAnterior === 'conectando') elementos.errorDelLobby.focus?.();
  }

  // ---------- Estado ----------

  /** Aplica un evento a la máquina de estados y repinta. */
  function despachar(evento) {
    const faseAnterior = estado.fase;
    estado = reducir(estado, evento);
    pintar();
    moverElFocoSegunLaFase(faseAnterior);
  }

  /**
   * Prende el micrófono solo cuando corresponde (llamada activa, mic abierto y Gaucho no está hablando).
   * La decisión de quién escucha es pura (decidirSiHayQueEscuchar): con la API de Gaucho escucha el grabador de turnos,
   * sin ella el reconocimiento del navegador, y nunca los dos a la vez.
   */
  function actualizarEscucha() {
    const quienDebeEscuchar = decidirSiHayQueEscuchar({ estado, grabadorActivo, vozPorApi, reconocimientoDisponible: voz.puedeEscuchar });
    if (quienDebeEscuchar === escuchandoCon) return;
    // Primero se apaga el que escuchaba y recién después se prende el nuevo.
    if (escuchandoCon === 'grabador') grabador.pausar();
    else if (escuchandoCon === 'reconocimiento') voz.dejarDeEscuchar();
    escuchandoCon = quienDebeEscuchar;
    if (quienDebeEscuchar === 'grabador') grabador.reanudar();
    else if (quienDebeEscuchar === 'reconocimiento') voz.escuchar({ alTextoFinal: (texto) => responderAlVisitante(texto, 'voz'), alError: () => {} });
  }

  function agregarMensaje(autor, texto, origen = 'texto') {
    despachar({ tipo: 'mensaje', autor, texto, origen });
  }

  /** Pone un texto en la cola de voz de Gaucho (partido en tandas que entran en un pedido) y avisa que no hay más. */
  function decirConLaVozDeGaucho(texto) {
    ponerEnLaColaDeVoz(texto);
    reproductor.marcarFin();
  }

  /** Pone un texto en la cola del reproductor partido en tandas de hasta 450 caracteres (el servidor acepta 500 por pedido de voz) (B3). */
  function ponerEnLaColaDeVoz(texto) {
    for (const tanda of partirLetraEnOraciones(texto)) reproductor.agregarOracion(tanda);
  }

  /**
   * Gaucho dice un texto: lo pone en el chat y lo habla.
   * Con la API de voz lo habla el reproductor (el estado pasa a 'hablando' cuando suena la primera oración);
   * si no, usa la voz del navegador, o simula el tiempo de habla si tampoco hay.
   */
  function gauchoDice(texto) {
    agregarMensaje('gaucho', texto);
    if (vozPorApi) {
      despachar({ tipo: 'pensando' }); // mic apagado hasta que termine de sonar (el grabador solo escucha en 'escuchando')
      decirConLaVozDeGaucho(texto);
      return;
    }
    despachar({ tipo: 'hablando' });
    const volverAEscuchar = () => terminarElTurnoDeGaucho();
    if (voz.puedeHablar) {
      voz.hablar(texto, { alTerminar: volverAEscuchar });
    } else {
      setTimeout(volverAEscuchar, texto.length * MILISEGUNDOS_POR_LETRA_AL_HABLAR_SIN_VOZ);
    }
  }

  /** Gaucho terminó de hablar: vuelve a escuchar o, si quedó pendiente, corta la llamada. */
  function terminarElTurnoDeGaucho() {
    if (!cortarAlTerminarDeHablar || !hayLlamadaActiva(estado)) {
      despachar({ tipo: 'escuchando' });
      return;
    }
    despachar({ tipo: 'gauchoCorta' });
    cvVisible = false;
    terminarLaLlamada();
    pintar();
  }

  /** Manda lo que dijo o escribió el visitante al brain y deja a Gaucho contestar; si falla, avisa con onda. */
  async function responderAlVisitante(texto, origen) {
    if (!hayLlamadaActiva(estado) || estado.subestado !== 'escuchando') return;
    agregarMensaje('visitante', texto, origen);
    if (pideCortar(texto)) cortarAlTerminarDeHablar = true;
    despachar({ tipo: 'pensando' });
    try {
      const { respuesta, modoRespaldo } = await brain.enviarMensaje(texto);
      if (!hayLlamadaActiva(estado)) return; // colgaron mientras pensaba
      if (modoRespaldo) {
        despachar({ tipo: 'modoRespaldo' });
        cortarAlTerminarDeHablar = true;
      }
      gauchoDice(respuesta);
    } catch (error) {
      if (!hayLlamadaActiva(estado)) return;
      agregarMensaje('sistema', error.message);
      despachar({ tipo: 'escuchando' });
    }
  }

  /**
   * Un turno de voz: manda el audio que grabó el grabador a /api/entrevista/turno y va reaccionando a los eventos
   * (lo que entendió, cada oración de Gaucho, búsquedas, canto, respaldo). Las oraciones van al reproductor,
   * que las hace sonar en orden; cuando termina de sonar la última, vuelve a escuchar.
   */
  async function hacerTurnoDeVoz(audioWav) {
    if (!hayLlamadaActiva(estado) || estado.subestado !== 'escuchando') return;
    const miLlamada = numeroDeLlamada;
    despachar({ tipo: 'pensando' }); // esto también pausa el grabador (ver actualizarEscucha)
    let errorDelTurno = null;
    try {
      const eventos = await brain.enviarTurnoDeVoz(audioWav);
      await procesarEventosDelTurno(eventos, {
        alTranscript: (texto) => {
          agregarMensaje('visitante', texto, 'voz');
          if (pideCortar(texto)) cortarAlTerminarDeHablar = true;
        },
        alOracion: (texto) => {
          agregarMensaje('gaucho', texto);
          ponerEnLaColaDeVoz(texto);
        },
        alCanto: (letra) => {
          agregarMensaje('gaucho', letra);
          ponerEnLaColaDeVoz(letra);
        },
        alBuscando: () => despachar({ tipo: 'buscando' }),
        alRespaldo: ({ excusa }) => {
          despachar({ tipo: 'modoRespaldo' });
          cortarAlTerminarDeHablar = true;
          if (excusa) {
            agregarMensaje('gaucho', excusa);
            ponerEnLaColaDeVoz(excusa);
          }
        },
        alErrorDeApi: (mensaje) => agregarMensaje('sistema', mensaje),
      });
    } catch (error) {
      errorDelTurno = error;
    }
    if (miLlamada !== numeroDeLlamada || !hayLlamadaActiva(estado)) return; // colgaron mientras Gaucho contestaba

    // Todo turno se cierra igual, termine como termine (fin normal, respaldo con o sin excusa, error o corte de red):
    // marcarFin avisa que no vienen más oraciones; al sonar la última (o enseguida, si no hay ninguna) vuelve a escuchar.
    const cierre = decidirCierreDelTurno({ error: errorDelTurno });
    if (cierre.desactivarVozPorApi) {
      // La API de voz de Gaucho no está disponible: seguimos con la voz del navegador (o por texto).
      vozPorApi = false;
      grabadorActivo = false;
      escuchandoCon = null;
      grabador.detener().catch(() => {});
      agregarMensaje('sistema', AVISO_VOZ_NO_DISPONIBLE);
    } else if (cierre.mensajeParaElChat) {
      agregarMensaje('sistema', cierre.mensajeParaElChat);
    }
    if (cierre.marcarFin) reproductor.marcarFin();
  }

  /** Arranca el reloj de la llamada (un tick por segundo). */
  function arrancarReloj() {
    detenerReloj();
    temporizador = setInterval(() => {
      despachar({ tipo: 'tick' });
      if (!hayLlamadaActiva(estado)) terminarLaLlamada();
    }, 1000);
  }
  function detenerReloj() {
    clearInterval(temporizador);
    temporizador = null;
  }

  /** Limpieza al terminar (por cortar o por tiempo): corta voz, reloj y avisa al backend sin bloquear la UI. */
  function terminarLaLlamada() {
    numeroDeLlamada += 1; // invalida cualquier espera que siga en pie (permiso del micrófono, turno en curso)
    detenerReloj();
    cortarAlTerminarDeHablar = false;
    voz.callar();
    reproductor.callar();
    grabador.detener().catch(() => {});
    finalizacionPendiente = brain.finalizar().catch(() => {});
    olvidarComoSeHablabaEnLaLlamada();
    // Si lo contrataron, la portada festeja (specs/felicidadDeContratacion.md)
    if (huboCierreDeContratacion(estado.mensajes)) {
      recordarFelicidad({ empresa: String(new FormData(elementos.formularioLobby).get('empresa') ?? '').trim() });
    }
    integracion.alTerminarLaLlamada?.(); // apaga cámara y micrófono y sale de pantalla completa
  }

  /** Deja listo el estado de voz para la próxima llamada: nada sobrevive entre llamadas (A2). */
  function olvidarComoSeHablabaEnLaLlamada() {
    vozPorApi = false;
    grabadorActivo = false;
  }

  // ---------- Eventos de la UI ----------

  function leerDatosDelLobby() {
    const datos = new FormData(elementos.formularioLobby);
    return {
      nombre: String(datos.get('nombre') ?? ''), email: String(datos.get('email') ?? ''),
      empresa: String(datos.get('empresa') ?? ''), puesto: String(datos.get('puesto') ?? ''),
      consentimiento: datos.get('consentimiento') === 'on',
    };
  }

  /** Muestra (o limpia) el error de cada campo del lobby y devuelve el primer campo con problema. */
  function mostrarErroresDelLobby(errores) {
    for (const lugar of elementos.formularioLobby.querySelectorAll('[data-error-de]')) {
      lugar.textContent = errores[lugar.dataset.errorDe] ?? '';
    }
    return elementos.formularioLobby.querySelector(`[name="${Object.keys(errores)[0]}"]`);
  }

  /**
   * Pide el micrófono para esta llamada. Gaucho siempre intenta hablar con su voz real (API); para escucharte necesita
   * permiso de micrófono. Si no hay micrófono o no dan permiso, se avisa y la charla sigue por texto.
   * `miLlamada` es el número de llamada que pidió el permiso: si cortaron mientras tanto, no se avisa ni se activa nada.
   */
  async function prepararLaVoz(miLlamada) {
    if (!grabador.disponible) {
      agregarMensaje('sistema', grabador.motivoDeNoDisponible); // "Este navegador no puede usar el micrófono. Seguimos por texto."
      return;
    }
    try {
      await grabador.iniciar();
      if (miLlamada === numeroDeLlamada) grabadorActivo = true;
    } catch (error) {
      if (miLlamada === numeroDeLlamada) agregarMensaje('sistema', error.message); // "No tengo permiso para usar el micrófono. Seguimos por texto."
    }
  }

  elementos.formularioLobby.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    elementos.errorDelLobby.hidden = true;
    const datos = leerDatosDelLobby();
    const { valido, errores } = validarFormularioDelLobby(datos);
    const primerCampoConError = mostrarErroresDelLobby(errores);
    if (!valido) {
      primerCampoConError?.focus();
      return;
    }
    desbloquearAudio(); // dentro del gesto del usuario y antes de cualquier espera: Safari/iOS no deja sonar audios si no (B6)
    integracion.alUnirse?.(datos); // también dentro del gesto: la pantalla completa solo se concede así
    nombreDelVisitante = datos.nombre.trim();
    // Fondo de esta llamada: montarFondoDeLaSala (videollamadaPagina.js) lo deja en tile.dataset.fondo antes de montar la sala,
    // así que se lee del DOM sin tocar `integracion`. Un id ausente o desconocido cae al fondo por defecto.
    const fondoId = resolverIdDelFondo(documento.querySelector('.tile-gaucho')?.dataset.fondo);
    numeroDeLlamada += 1;
    const miLlamada = numeroDeLlamada;
    // La voz de esta llamada se decide ANTES de 'conectado' (A2): así el reconocimiento del navegador no arranca
    // mientras todavía se espera el permiso del micrófono del grabador.
    avisoDeAudioFallidoMostrado = false;
    diagnosticosDeFalloMostrados = 0;
    vozPorApi = true;
    grabadorActivo = false;
    despachar({ tipo: 'unirse' });
    if (integracion.microfonoInicialActivo?.() === false) despachar({ tipo: 'alternarMicrofono' }); // lo silenciaste en la pantalla previa
    // Estás solo en la sala y a los 2 s exactos Gaucho "se une". El reloj de los 2 s corre en paralelo al pedido al backend:
    // Gaucho entra cuando pasaron los dos (nunca antes de los 2 s).
    const esperaDeGaucho = new Promise((resolver) => programarEntradaDeGaucho(resolver));
    try {
      const inicioEnElBackend = (async () => {
        await finalizacionPendiente; // si recién cortó otra llamada, esperar a que termine de cerrarse (si no, el servidor responde 423 contra uno mismo)
        return brain.iniciar({ ...datos, fondoId }); // solo el id del fondo: el servidor arma el contexto
      })();
      const [{ modoRespaldo: arrancaEnRespaldo }] = await Promise.all([inicioEnElBackend, esperaDeGaucho]);
      despachar({ tipo: 'conectado' });
      if (arrancaEnRespaldo) despachar({ tipo: 'modoRespaldo' }); // sin saldo: Gaucho entra con la excusa del personaje
      arrancarReloj();
      await prepararLaVoz(miLlamada);
      if (miLlamada !== numeroDeLlamada || !hayLlamadaActiva(estado)) return; // cortaron mientras salía el permiso del micrófono
      gauchoDice(armarSaludoParaElFondo({ fondoId, nombre: nombreDelVisitante, empresa: datos.empresa })); // saludo propio del fondo elegido
    } catch (error) {
      elementos.errorDelLobby.textContent = error.message;
      elementos.errorDelLobby.hidden = false;
      elementos.errorDelLobby.tabIndex = -1;
      // 423 = Gaucho está en otra llamada: el lobby lo muestra como "ocupado" y no como un error de conexión.
      despachar({ tipo: 'falloConexion', mensaje: error.message, ocupado: error.status === 423 });
      integracion.alVolverALaPrevia?.(); // sale de pantalla completa y vuelve a prender la vista previa
      elementos.errorDelLobby.focus();
    }
  });

  elementos.botonMicrofono.addEventListener('click', () => despachar({ tipo: 'alternarMicrofono' }));
  elementos.botonSubtitulos.addEventListener('click', () => despachar({ tipo: 'alternarSubtitulos' }));
  elementos.botonCompartir.addEventListener('click', () => {
    cvVisible = !cvVisible;
    pintar();
    elementos.estadoLlamada.textContent = cvVisible ? 'Te compartí pantalla. Este sería mi CV si fuera un tipo sin gracia.' : 'Dejé de compartir pantalla.';
  });
  elementos.botonColgar.addEventListener('click', () => {
    despachar({ tipo: 'colgar' });
    cvVisible = false;
    terminarLaLlamada();
    pintar();
  });
  elementos.botonVolver.addEventListener('click', () => {
    despachar({ tipo: 'volverAlLobby' });
    olvidarComoSeHablabaEnLaLlamada();
    integracion.alVolverALaPrevia?.(); // vuelve a prender la vista previa (la cámara y el micrófono se habían apagado al colgar)
    mensajesPintados = 0;
    elementos.listaDeMensajes.replaceChildren();
    elementos.estadoLlamada.textContent = 'Antes de entrar te pido unos datos.';
    elementos.formularioLobby.querySelector('[name="nombre"]').focus();
  });

  elementos.botonInfo.addEventListener('click', () => {
    elementos.detalles.hidden = !elementos.detalles.hidden;
    elementos.botonInfo.setAttribute('aria-pressed', String(!elementos.detalles.hidden));
  });
  elementos.botonPersonas.addEventListener('click', () => {
    elementos.estadoLlamada.textContent = 'En la llamada estamos vos y yo. Dos nomás, como en un buen taller.';
  });

  /** Abre o cierra el panel de chat y lleva el foco adonde corresponde. */
  function alternarChat(abrir) {
    elementos.panelChat.hidden = !abrir;
    elementos.botonChat.setAttribute('aria-expanded', String(abrir));
    if (abrir) elementos.campoMensaje.focus();
    else elementos.botonChat.focus();
  }
  elementos.botonChat.addEventListener('click', () => alternarChat(elementos.panelChat.hidden));
  elementos.botonCerrarChat.addEventListener('click', () => alternarChat(false));
  // Escape cierra el chat esté donde esté el foco (dentro de la sala).
  documento.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && !elementos.panelChat.hidden) alternarChat(false);
  });

  elementos.campoMensaje.addEventListener('input', pintar);
  elementos.formularioMensaje.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const texto = elementos.campoMensaje.value.trim();
    if (!texto) return;
    elementos.campoMensaje.value = '';
    responderAlVisitante(texto, 'texto');
  });

  /** Cambió el micrófono en plena llamada: se suelta el grabador y se vuelve a abrir con el dispositivo nuevo. */
  async function reabrirMicrofono() {
    if (!grabadorActivo) return;
    const miLlamada = numeroDeLlamada;
    escuchandoCon = null;
    await grabador.detener();
    try {
      await grabador.iniciar();
    } catch (error) {
      if (miLlamada === numeroDeLlamada) {
        grabadorActivo = false;
        agregarMensaje('sistema', error.message);
      }
    }
    if (miLlamada === numeroDeLlamada) actualizarEscucha();
  }

  pintar();
  return { reabrirMicrofono };
}
