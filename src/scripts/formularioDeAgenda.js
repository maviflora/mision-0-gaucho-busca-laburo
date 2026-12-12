// Conecta un formulario de reserva (reunión o contratación) con la agenda. Lo usan los diálogos de la portada y el
// formulario del fin de la llamada. Los campos salen de src/components/CamposDeReserva.astro.
import { textoDeConfirmacion } from './clienteDeAgenda.js';
import { conectarSelectorDeTurnos } from './selectorDeTurnos.js';
import { OPCION_DE_OTRO_ROL } from '../data/rolesDeContratacion.js';

export const MENSAJE_DE_AGENDA_LLENA = 'No me queda nada libre en los próximos 30 días. Probá más adelante.';

/**
 * @param {HTMLFormElement} formulario
 * @param {{tipo: 'reunion'|'contratacion', cliente: object, alReservar?: (reserva: object) => void}} opciones
 * @returns {{cargarTurnos: () => Promise<void>}} se llama cuando el formulario aparece en pantalla
 */
export function conectarFormularioDeAgenda(formulario, { tipo, cliente, alReservar = () => {} }) {
  const buscar = (selector) => formulario.querySelector(selector);
  const botonEnviar = buscar('button[type="submit"]');
  const textoDeEstado = buscar('[data-estado]');
  const leerCampo = (nombre) => buscar(`[name="${nombre}"]`)?.value.trim() ?? '';

  // "Otro rol…" muestra el campo para escribirlo
  const selectorDeRol = buscar('[name="rol"]');
  selectorDeRol?.addEventListener?.('change', () => {
    const esOtro = selectorDeRol.value === OPCION_DE_OTRO_ROL;
    buscar('[data-campo-otro-rol]').hidden = !esOtro;
    buscar('[name="otroRol"]').required = esOtro;
  });
  const leerRol = () => (leerCampo('rol') === OPCION_DE_OTRO_ROL ? leerCampo('otroRol') : leerCampo('rol'));

  let enviando = false;
  const selector = conectarSelectorDeTurnos(formulario, { tipo, alElegir: revisarBoton });

  /** Solo se puede enviar con un turno elegido a la vista y sin otro envío en curso. */
  function revisarBoton() {
    botonEnviar.disabled = enviando || !selector.turnoElegido();
  }

  revisarBoton(); // todavía no hay turno elegido

  /** Trae los turnos libres. Si no se pudo o no queda ninguno, el motivo queda en pantalla. */
  async function actualizarTurnos() {
    botonEnviar.disabled = true;
    selector.anunciarCarga();
    try {
      const libres = await cliente.listarLibres(tipo);
      selector.mostrar(libres);
      if (libres.length === 0) textoDeEstado.textContent = MENSAJE_DE_AGENDA_LLENA;
    } catch (error) {
      selector.vaciar();
      textoDeEstado.textContent = error.message;
    }
    revisarBoton();
  }

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const inicio = selector.turnoElegido();
    if (enviando || !inicio || !formulario.reportValidity()) return;
    enviando = true; // evita la doble reserva por doble clic
    revisarBoton();
    textoDeEstado.textContent = 'Anotando en mi agenda…';
    const pedido = {
      tipo,
      inicio,
      nombre: leerCampo('nombre'),
      email: leerCampo('email'),
      empresa: leerCampo('empresa'),
      ...(tipo === 'contratacion' && { rol: leerRol() }),
      consentimiento: Boolean(buscar('[name="consentimiento"]')?.checked),
      sitioWeb: leerCampo('sitioWeb'),
    };
    try {
      const reserva = await cliente.reservar(pedido);
      alReservar(reserva);
      selector.soltarEleccion();
      await actualizarTurnos(); // el turno recién tomado desaparece de la lista
      textoDeEstado.textContent = textoDeConfirmacion(reserva);
    } catch (error) {
      // Si otro ganó el horario se refresca la lista antes de avisar.
      if (error.status === 409) await actualizarTurnos();
      textoDeEstado.textContent = error.message;
    }
    enviando = false;
    revisarBoton();
  });

  return {
    async cargarTurnos() {
      await actualizarTurnos();
    },
  };
}
