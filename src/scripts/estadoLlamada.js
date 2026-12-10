// Máquina de estados de la videollamada con Gaucho. Es PURA: no toca el DOM ni el reloj, solo recibe
// un estado y un evento y devuelve el estado nuevo. Así se testea sin navegador (tests/entrevistaVideollamada.test.mjs).
//
// Fases:      lobby -> conectando -> enLlamada <-> modoRespaldo -> terminada -> (volverAlLobby) lobby
// Subestados (solo dentro de la llamada): escuchando | pensando | hablando
// Spec: specs/videollamadaGaucho.md

import { DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS } from '../compartido/constantesDeLlamada.js';

export const DURACION_MAXIMA_EN_SEGUNDOS = DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS;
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
    huboRespaldo: false, // true si Gaucho entró en modo excusa en algún momento de la llamada
    error: null,
    ocupado: false, // true si el lobby volvió porque Gaucho está en otra llamada (423)
    buscando: false, // true mientras Gaucho busca algo (evento tool_start)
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
      return estado.fase === 'lobby' ? { ...estado, fase: 'conectando', error: null, ocupado: false } : estado;
    case 'conectado':
      return estado.fase === 'conectando' ? { ...estado, fase: 'enLlamada', subestado: 'escuchando' } : estado;
    case 'falloConexion':
      // `ocupado` (423): Gaucho está en otra llamada; la UI del lobby lo muestra distinto a un error cualquiera.
      return estado.fase === 'conectando'
        ? { ...estado, fase: 'lobby', error: evento.mensaje ?? 'No pude conectar.', ocupado: Boolean(evento.ocupado) }
        : estado;
    case 'escuchando':
    case 'pensando':
    case 'hablando':
      // Al hablar o escuchar, Gaucho ya terminó de buscar (el indicador se apaga solo).
      return hayLlamadaActiva(estado) ? { ...cambiarSubestado(estado, evento.tipo), buscando: false } : estado;
    case 'buscando': // evento tool_start: Gaucho busca algo; no cambia la fase ni el subestado, solo prende el indicador
      return hayLlamadaActiva(estado) ? { ...estado, buscando: true } : estado;
    case 'dejoDeBuscar':
      return { ...estado, buscando: false };
    case 'modoRespaldo':
      return estado.fase === 'enLlamada' ? { ...estado, fase: 'modoRespaldo', huboRespaldo: true } : estado;
    case 'tick':
      return pasarUnSegundo(estado);
    case 'colgar':
      return hayLlamadaActiva(estado) ? { ...estado, fase: 'terminada', subestado: null, motivoDeCierre: 'colgo' } : estado;
    case 'gauchoCorta': // se lo pidieron o ya dio su excusa
      return hayLlamadaActiva(estado) ? { ...estado, fase: 'terminada', subestado: null, motivoDeCierre: 'gauchoCorto' } : estado;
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

/** Lo último que dijo Gaucho en el chat ('' si todavía no dijo nada). Lo usa la región que anuncia a lectores de pantalla. */
export function ultimaFraseDeGaucho(estado) {
  return estado.mensajes.filter((mensaje) => mensaje.autor === 'gaucho').at(-1)?.texto ?? '';
}

/**
 * Decide quién tiene que estar escuchando al visitante ahora (A2). Devuelve:
 *   'grabador'        graba lo que dice y lo manda como turno de voz a la API de Gaucho
 *   'reconocimiento'  reconocimiento de voz del navegador (solo si Gaucho tampoco habla por la API)
 *   null              nadie: no hay llamada, el micrófono está silenciado, Gaucho piensa o habla, o no hay con qué escuchar
 * Nunca escuchan los dos a la vez: si el grabador está activo, manda el grabador.
 */
export function decidirSiHayQueEscuchar({ estado, grabadorActivo, vozPorApi, reconocimientoDisponible }) {
  const puedeEscuchar = estado.microfonoActivo && estado.subestado === 'escuchando' && hayLlamadaActiva(estado);
  if (!puedeEscuchar) return null;
  if (grabadorActivo) return 'grabador';
  if (!vozPorApi && reconocimientoDisponible) return 'reconocimiento';
  return null;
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
