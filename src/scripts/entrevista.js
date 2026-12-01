// Videollamada con Gaucho: conecta el DOM de la sala (src/components/Entrevista.astro) con
//  - la máquina de estados pura (estadoLlamada.js),
//  - el cerebro de Gaucho que habla con el backend (gauchoBrain.js),
//  - la voz del navegador (voz.js).
// Esta capa solo pinta y escucha eventos; las reglas viven en los módulos puros, que son los que tienen tests.
// Spec: specs/videollamadaGaucho.md
import {
  crearEstadoInicial, reducir, hayLlamadaActiva, formatearTiempo, validarFormularioDelLobby,
} from './estadoLlamada.js';
import { crearGauchoBrain } from './gauchoBrain.js';
import { crearVoz } from './voz.js';

const PAUSA_DE_CONEXION_EN_MS = 1200;
const MILISEGUNDOS_POR_LETRA_AL_HABLAR_SIN_VOZ = 45;
const AVISO_SIN_VOZ = 'Tu navegador no tiene voz: charlamos por texto, escribime en el chat.';
const TEXTOS_DE_CIERRE = {
  colgo: { titulo: 'Se cortó la llamada', texto: 'Gracias por la charla. Guardé la transcripción para que no se pierda ni un chiste.' },
  tiempo: { titulo: 'Se me acabó la batería', texto: 'Pasaron los 5 minutos. Gracias por la charla, la transcripción quedó guardada.' },
};
const NOMBRES_DE_AUTOR = { visitante: 'Vos', gaucho: 'Gaucho' };

/**
 * Arma la videollamada sobre #sala-videollamada. `brain` y `voz` se pueden inyectar (tests o pruebas manuales);
 * por defecto usa el backend real (/api/entrevista/*) y la Web Speech API del navegador.
 */
export function montarVideollamada({ documento = document, brain = crearGauchoBrain(), voz = crearVoz({ ventana: window }) } = {}) {
  const sala = documento.querySelector('#sala-videollamada');
  if (!sala) return;
  const buscar = (selector) => sala.querySelector(selector) ?? documento.querySelector(selector);

  const elementos = {
    formularioLobby: buscar('#formulario-lobby'),
    errorDelLobby: buscar('#error-del-lobby'),
    botonLlamar: buscar('#boton-llamar'),
    estadoLlamada: buscar('#estado-llamada'),
    estadoConexion: buscar('#estado-conexion'),
    reloj: buscar('#reloj-llamada'),
    avisoDeTiempo: buscar('#aviso-de-tiempo'),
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
  };

  let estado = crearEstadoInicial();
  let temporizador = null;
  let mensajesPintados = 0;
  let escuchando = false;
  let cvVisible = false;
  let nombreDelVisitante = '';

  // ---------- Pintar ----------

  /** Agrega al panel de chat los mensajes nuevos (sin repintar los anteriores). */
  function pintarMensajesNuevos() {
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
    elementos.listaDeMensajes.scrollTop = elementos.listaDeMensajes.scrollHeight;
  }

  /** Texto corto que acompaña el nombre de Gaucho en el tile. */
  function textoDeConexion() {
    if (estado.fase === 'conectando') return 'Uniéndose…';
    if (estado.fase === 'terminada') return 'Se fue';
    if (!hayLlamadaActiva(estado)) return 'Esperando';
    const textoPorSubestado = { escuchando: 'Escuchando', pensando: 'Pensando…', hablando: 'Hablando' };
    const base = textoPorSubestado[estado.subestado] ?? 'En llamada';
    return estado.fase === 'modoRespaldo' ? `${base} (con excusa)` : base;
  }

  /** Refleja todo el estado en el DOM. Se llama después de cada evento. */
  function pintar() {
    const activa = hayLlamadaActiva(estado);
    sala.dataset.fase = estado.fase;
    sala.dataset.subestado = estado.subestado ?? '';
    elementos.estadoConexion.textContent = textoDeConexion();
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
    pintarMensajesNuevos();
    pintarSubtitulos();

    const puedeEscribir = activa && estado.subestado === 'escuchando';
    elementos.campoMensaje.disabled = !activa;
    elementos.botonEnviar.disabled = !puedeEscribir || !elementos.campoMensaje.value.trim();

    if (estado.fase === 'terminada') {
      const cierre = TEXTOS_DE_CIERRE[estado.motivoDeCierre] ?? TEXTOS_DE_CIERRE.colgo;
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

  /** Prende el micrófono del navegador solo cuando corresponde (llamada activa, mic abierto y Gaucho no está hablando). */
  function actualizarEscucha() {
    const debeEscuchar = hayLlamadaActiva(estado) && estado.microfonoActivo && estado.subestado === 'escuchando' && voz.puedeEscuchar;
    if (debeEscuchar && !escuchando) {
      escuchando = true;
      voz.escuchar({ alTextoFinal: (texto) => responderAlVisitante(texto, 'voz'), alError: () => {} });
    } else if (!debeEscuchar && escuchando) {
      escuchando = false;
      voz.dejarDeEscuchar();
    }
  }

  function agregarMensaje(autor, texto, origen = 'texto') {
    despachar({ tipo: 'mensaje', autor, texto, origen });
  }

  /** Gaucho dice un texto: lo pone en el chat y lo habla (o simula el tiempo de habla si no hay voz). */
  function gauchoDice(texto) {
    agregarMensaje('gaucho', texto);
    despachar({ tipo: 'hablando' });
    const volverAEscuchar = () => despachar({ tipo: 'escuchando' });
    if (voz.puedeHablar) {
      voz.hablar(texto, { alTerminar: volverAEscuchar });
    } else {
      setTimeout(volverAEscuchar, texto.length * MILISEGUNDOS_POR_LETRA_AL_HABLAR_SIN_VOZ);
    }
  }

  /** Manda lo que dijo o escribió el visitante al brain y deja a Gaucho contestar; si falla, avisa con onda. */
  async function responderAlVisitante(texto, origen) {
    if (!hayLlamadaActiva(estado) || estado.subestado !== 'escuchando') return;
    agregarMensaje('visitante', texto, origen);
    despachar({ tipo: 'pensando' });
    try {
      const { respuesta, modoRespaldo } = await brain.enviarMensaje(texto);
      if (!hayLlamadaActiva(estado)) return; // colgaron mientras pensaba
      if (modoRespaldo) despachar({ tipo: 'modoRespaldo' });
      gauchoDice(respuesta);
    } catch (error) {
      if (!hayLlamadaActiva(estado)) return;
      agregarMensaje('sistema', error.message);
      despachar({ tipo: 'escuchando' });
    }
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
    detenerReloj();
    voz.callar();
    brain.finalizar().catch(() => {});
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
    nombreDelVisitante = datos.nombre.trim();
    despachar({ tipo: 'unirse' });
    try {
      await brain.iniciar(datos);
      await new Promise((resolver) => setTimeout(resolver, PAUSA_DE_CONEXION_EN_MS));
      despachar({ tipo: 'conectado' });
      arrancarReloj();
      if (!voz.puedeEscuchar || !voz.puedeHablar) agregarMensaje('sistema', AVISO_SIN_VOZ);
      gauchoDice(`Buenas, ${nombreDelVisitante}. Soy Gaucho, el Omnibot 5402. Contame qué laburo tenés en ${datos.empresa.trim()}.`);
    } catch (error) {
      elementos.errorDelLobby.textContent = error.message;
      elementos.errorDelLobby.hidden = false;
      elementos.errorDelLobby.tabIndex = -1;
      despachar({ tipo: 'falloConexion', mensaje: error.message });
      elementos.errorDelLobby.focus();
    }
  });

  elementos.botonLlamar.addEventListener('click', () => {
    sala.scrollIntoView({ behavior: 'smooth', block: 'center' });
    elementos.formularioLobby.querySelector('[name="nombre"]').focus({ preventScroll: true });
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
  elementos.panelChat.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') alternarChat(false);
  });

  elementos.campoMensaje.addEventListener('input', pintar);
  elementos.formularioMensaje.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const texto = elementos.campoMensaje.value.trim();
    if (!texto) return;
    elementos.campoMensaje.value = '';
    responderAlVisitante(texto, 'texto');
  });

  pintar();
}

// En el navegador se monta solo; en los tests se importa `montarVideollamada` con dobles.
if (typeof document !== 'undefined' && document.querySelector('#sala-videollamada')) montarVideollamada();
