// Máquina de estados de la videollamada con Gaucho. Es PURA: no toca el DOM ni el reloj, solo recibe
// un estado y un evento y devuelve el estado nuevo. Así se testea sin navegador (tests/entrevistaVideollamada.test.mjs).
//
// Fases:      lobby -> conectando -> enLlamada <-> modoRespaldo -> terminada -> (volverAlLobby) lobby
// Subestados (solo dentro de la llamada): escuchando | pensando | hablando
// Spec: specs/videollamadaGaucho.md

export const DURACION_MAXIMA_EN_SEGUNDOS = 5 * 60;
export const SEGUNDOS_RESTANTES_PARA_AVISAR = 30;

const FASES_CON_LLAMADA_ACTIVA = ['enLlamada', 'modoRespaldo'];
const SUBESTADOS_VALIDOS = ['escuchando', 'pensando', 'hablando'];
const FORMATO_DE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Estado de una llamada que todavía no empezó. */
export function crearEstadoInicial() {
  return {
    fase: 'lobby',
    subestado: null,
    segundosTranscurridos: 0,
    segundosRestantes: DURACION_MAXIMA_EN_SEGUNDOS,
    avisoDeTiempo: false,
    microfonoActivo: true,
    subtitulosActivos: false,
    mensajes: [],
    motivoDeCierre: null,
    error: null,
  };
}

/** True si la llamada está andando (normal o con Gaucho en modo respaldo). */
export const hayLlamadaActiva = (estado) => FASES_CON_LLAMADA_ACTIVA.includes(estado.fase);

/** Pasa segundos a "m:ss" para el reloj de la barra. */
export function formatearTiempo(segundos) {
  const minutos = Math.floor(segundos / 60);
  const resto = String(segundos % 60).padStart(2, '0');
  return `${minutos}:${resto}`;
}

/** Suma un segundo al reloj; avisa cuando faltan 30 s y termina la llamada al llegar al máximo. */
function pasarUnSegundo(estado) {
  if (!hayLlamadaActiva(estado)) return estado;
  const segundosTranscurridos = estado.segundosTranscurridos + 1;
  const segundosRestantes = DURACION_MAXIMA_EN_SEGUNDOS - segundosTranscurridos;
  const siguiente = {
    ...estado,
    segundosTranscurridos,
    segundosRestantes,
    avisoDeTiempo: segundosRestantes <= SEGUNDOS_RESTANTES_PARA_AVISAR,
  };
  if (segundosRestantes <= 0) return { ...siguiente, fase: 'terminada', subestado: null, motivoDeCierre: 'tiempo' };
  return siguiente;
}

/** Cambia el subestado (escuchando/pensando/hablando) solo si hay llamada activa. */
function cambiarSubestado(estado, subestado) {
  return hayLlamadaActiva(estado) && SUBESTADOS_VALIDOS.includes(subestado) ? { ...estado, subestado } : estado;
}

/** Reducer: (estado, evento) -> estado nuevo. Los eventos que no corresponden a la fase actual se ignoran. */
export function reducir(estado, evento) {
  switch (evento.tipo) {
    case 'unirse':
      return estado.fase === 'lobby' ? { ...estado, fase: 'conectando', error: null } : estado;
    case 'conectado':
      return estado.fase === 'conectando' ? { ...estado, fase: 'enLlamada', subestado: 'escuchando' } : estado;
    case 'falloConexion':
      return estado.fase === 'conectando' ? { ...estado, fase: 'lobby', error: evento.mensaje ?? 'No pude conectar.' } : estado;
    case 'escuchando':
    case 'pensando':
    case 'hablando':
      return cambiarSubestado(estado, evento.tipo);
    case 'modoRespaldo':
      return estado.fase === 'enLlamada' ? { ...estado, fase: 'modoRespaldo' } : estado;
    case 'tick':
      return pasarUnSegundo(estado);
    case 'colgar':
      return hayLlamadaActiva(estado) ? { ...estado, fase: 'terminada', subestado: null, motivoDeCierre: 'colgo' } : estado;
    case 'volverAlLobby':
      return estado.fase === 'terminada' ? crearEstadoInicial() : estado;
    case 'alternarMicrofono':
      return { ...estado, microfonoActivo: !estado.microfonoActivo };
    case 'alternarSubtitulos':
      return { ...estado, subtitulosActivos: !estado.subtitulosActivos };
    case 'mensaje':
      return { ...estado, mensajes: [...estado.mensajes, { autor: evento.autor, texto: evento.texto, origen: evento.origen }] };
    default:
      return estado;
  }
}

/**
 * Valida el formulario del lobby. Devuelve { valido, errores } donde errores tiene un texto por campo con problema.
 * El consentimiento es obligatorio porque se guarda la transcripción.
 */
export function validarFormularioDelLobby({ nombre = '', email = '', empresa = '', puesto = '', consentimiento = false }) {
  const errores = {};
  if (!nombre.trim()) errores.nombre = 'Decime cómo te llamás.';
  if (!FORMATO_DE_EMAIL.test(email.trim())) errores.email = 'Pasame un email que funcione.';
  if (!empresa.trim()) errores.empresa = 'Decime de qué empresa sos.';
  if (!puesto.trim()) errores.puesto = 'Contame qué puesto tenés.';
  if (!consentimiento) errores.consentimiento = 'Sin tu OK no puedo guardar la charla, y sin eso no hay entrevista.';
  return { valido: Object.keys(errores).length === 0, errores };
}
