// Habla con /api/agenda/* y arma los textos de la agenda. Sin DOM propio: se testea con dobles.
// Regla (specs/agendaDeGaucho.md): si algo falla, se avisa; nunca se simula que se guardó.
import { textoDelTurno } from '../compartido/calendarioDeGaucho.js';

export const RUTA_DE_LA_SALA = '/videollamada/';
export const MENSAJE_DE_AGENDA_CAIDA = 'Se me trabó la agenda, che. No guardé nada: probá de nuevo en un rato.';
export const MENSAJE_DE_HORARIO_GANADO = 'Uh, ese horario me lo acaban de ganar. Elegí otro.';
export const TEXTO_DE_LLAMADA_DISPONIBLE = 'Antes de entrar te pido unos datos.';
export const TEXTO_DE_GAUCHO_EN_REUNION = 'Estoy en una reunión. Podés programar una para después.';

// Respuesta cuando no se pudo consultar: deja llamar (la sala vuelve a validar al entrar). Es siempre este mismo
// objeto, así la pantalla puede reconocerlo y no afirmar que Gaucho está "En línea" sin saberlo.
const SIN_DATOS_DE_DISPONIBILIDAD = Object.freeze({ disponibleAhora: true, motivo: null });

function crearErrorDeAgenda(mensaje, status = null) {
  return Object.assign(new Error(mensaje), { status });
}

/** @param {{fetchImpl?: Function}} [opciones] `fetchImpl` se reemplaza en los tests */
export function crearClienteDeAgenda({ fetchImpl = (...argumentos) => globalThis.fetch(...argumentos) } = {}) {
  /** Pide JSON; cualquier problema sale como un error con un mensaje que se puede mostrar tal cual. */
  async function pedir(ruta, opciones) {
    let respuesta;
    let cuerpo;
    try {
      respuesta = await fetchImpl(ruta, opciones);
      cuerpo = await respuesta.json();
    } catch {
      throw crearErrorDeAgenda(MENSAJE_DE_AGENDA_CAIDA);
    }
    if (respuesta.ok) return cuerpo;
    if (respuesta.status === 409) throw crearErrorDeAgenda(MENSAJE_DE_HORARIO_GANADO, 409);
    // 400 y 429 son mensajes escritos para la persona; el resto no se muestra.
    const esParaLaPersona = [400, 429].includes(respuesta.status) && cuerpo?.error;
    throw crearErrorDeAgenda(esParaLaPersona ? cuerpo.error : MENSAJE_DE_AGENDA_CAIDA, respuesta.status);
  }

  return {
    /** Nunca falla: si no se puede saber, "Llamar ahora" queda habilitado. */
    async consultarEstado() {
      try {
        const estado = await pedir('/api/agenda/estado');
        return typeof estado?.disponibleAhora === 'boolean' ? estado : SIN_DATOS_DE_DISPONIBILIDAD;
      } catch {
        return SIN_DATOS_DE_DISPONIBILIDAD;
      }
    },

    async listarLibres(tipo) {
      const cuerpo = await pedir(`/api/agenda/libres?tipo=${encodeURIComponent(tipo)}`);
      if (!Array.isArray(cuerpo?.libres)) throw crearErrorDeAgenda(MENSAJE_DE_AGENDA_CAIDA);
      return cuerpo.libres;
    },

    async reservar(pedido) {
      return pedir('/api/agenda/reservas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedido),
      });
    },
  };
}

/** Lo que se lee en pantalla después de reservar. No hay mails ni invitaciones: está todo acá. */
export function textoDeConfirmacion({ tipo, inicio, email, empresa, rol }) {
  const cuando = textoDelTurno(tipo, inicio);
  if (tipo === 'contratacion') return `Listo. Arranco en ${empresa} como ${rol} el ${cuando}.`;
  return `Listo. Videollamada anotada: ${cuando} (hora de Argentina). A esa hora tocá "Entrá a la sala" y usá este mismo email: ${email}.`;
}

/** Recordatorio al volver a la web, o null si no hay una contratación vigente guardada en este navegador. */
export function textoDeContratacionGuardada(guardada, ahoraEnMs) {
  // Las anotaciones viejas de la demo no tienen fecha: nunca estuvieron en la agenda, así que no se muestran.
  if (!guardada?.inicio || !guardada.empresa || !guardada.rol) return null;
  if (Date.parse(guardada.fin ?? guardada.inicio) < ahoraEnMs) return null;
  return `Arranco en ${guardada.empresa} como ${guardada.rol} el ${textoDelTurno('contratacion', guardada.inicio)}.`;
}

/**
 * Habilita o deshabilita "Llamar ahora". Deshabilitado es un link sin href y con aria-disabled; el link aparte
 * "¿Tenés turno?" deja entrar a quien reservó (el servidor comprueba el email al iniciar).
 * `pantallaAtajo` (la foto de Gaucho, que también lleva a la sala) e `indicador` ("En línea") son opcionales.
 */
export function aplicarDisponibilidad({ botonLlamar, estado, enlaceConTurno, pantallaAtajo, indicador }, disponibilidad) {
  const { disponibleAhora } = disponibilidad;
  if (disponibleAhora) {
    botonLlamar.setAttribute('href', RUTA_DE_LA_SALA);
    botonLlamar.removeAttribute('aria-disabled');
    pantallaAtajo?.setAttribute('href', RUTA_DE_LA_SALA);
  } else {
    botonLlamar.removeAttribute('href');
    botonLlamar.setAttribute('aria-disabled', 'true');
    pantallaAtajo?.removeAttribute('href');
  }
  if (indicador) mostrarIndicador(indicador, disponibilidad);
  estado.textContent = disponibleAhora ? TEXTO_DE_LLAMADA_DISPONIBLE : TEXTO_DE_GAUCHO_EN_REUNION;
  // Solo hay turno que reclamar si lo que ocupa a Gaucho es una reunión agendada (no otra llamada).
  enlaceConTurno.hidden = disponibilidad.motivo !== 'reunion';
}

/** Punto "En línea" / "En reunión" sobre la pantalla de Gaucho. Sin respuesta de la agenda, se esconde. */
function mostrarIndicador(indicador, disponibilidad) {
  const hayDatos = disponibilidad !== SIN_DATOS_DE_DISPONIBILIDAD;
  const { disponibleAhora } = disponibilidad;
  indicador.hidden = !hayDatos;
  indicador.textContent = hayDatos ? (disponibleAhora ? 'En línea' : 'En reunión') : '';
  indicador.dataset.estado = disponibleAhora ? 'en-linea' : 'en-reunion';
}
