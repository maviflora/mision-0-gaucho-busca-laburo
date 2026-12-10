// El selector de turnos de un formulario de reserva: una fila de días y, en una reunión, los horarios del día elegido.
// Son radios nativos (andan con teclado y lector de pantalla) y nunca viene nada preseleccionado.
// Los contenedores salen de src/components/CamposDeReserva.astro. Spec: specs/agendaDeGaucho.md
import { textoDelTurno } from '../compartido/calendarioDeGaucho.js';
import { agruparPorDia } from './turnosPorDia.js';

export const TEXTO_SIN_TURNOS = 'Sin turnos para mostrar';

/**
 * @param {HTMLFormElement} formulario
 * @param {{tipo: 'reunion'|'contratacion', alElegir: () => void}} opciones
 */
export function conectarSelectorDeTurnos(formulario, { tipo, alElegir }) {
  const buscar = (selector) => formulario.querySelector(selector);
  const contenedorDeDias = buscar('[data-dias]');
  const campoDeHorarios = buscar('[data-campo-horarios]'); // solo existe en las reuniones
  const contenedorDeHorarios = buscar('[data-horarios]');
  const resumen = buscar('[data-elegido]');
  const esReunion = tipo === 'reunion';

  let dias = []; // lo que se está mostrando
  let claveDelDiaElegido = null;
  let inicioElegido = null; // se recuerda entre recargas: vale solo si el turno sigue en la lista

  const turnoElegido = () => (dias.some(({ turnos }) => turnos.some(({ inicio }) => inicio === inicioElegido)) ? inicioElegido : '');

  /** <label><input type="radio"><span>texto</span></label> */
  function crearOpcion({ nombre, valor, texto, marcada }) {
    const documento = formulario.ownerDocument;
    const etiqueta = documento.createElement('label');
    etiqueta.className = 'opcion-de-turno';
    const radio = documento.createElement('input');
    Object.assign(radio, { type: 'radio', name: nombre, value: valor, checked: marcada, required: true });
    const cartel = documento.createElement('span');
    cartel.textContent = texto;
    etiqueta.append(radio, cartel);
    return etiqueta;
  }

  function dibujarDias() {
    contenedorDeDias.replaceChildren(...dias.map(({ clave, etiqueta, turnos }) => {
      // En una contratación el día ya es el turno; en una reunión falta elegir el horario.
      if (!esReunion) {
        const [{ inicio }] = turnos;
        return crearOpcion({ nombre: 'inicio', valor: inicio, texto: etiqueta, marcada: inicio === inicioElegido });
      }
      return crearOpcion({ nombre: 'dia', valor: clave, texto: etiqueta, marcada: clave === claveDelDiaElegido });
    }));
  }

  function dibujarHorarios() {
    if (!esReunion) return;
    const dia = dias.find(({ clave }) => clave === claveDelDiaElegido);
    campoDeHorarios.hidden = !dia;
    contenedorDeHorarios.replaceChildren(...(dia?.turnos ?? []).map(({ inicio, hora }) =>
      crearOpcion({ nombre: 'inicio', valor: inicio, texto: hora, marcada: inicio === inicioElegido })));
  }

  function escribirResumen() {
    const inicio = turnoElegido();
    if (inicio) resumen.textContent = `Elegiste: ${textoDelTurno(tipo, inicio)}`;
    else if (dias.length === 0) resumen.textContent = TEXTO_SIN_TURNOS;
    else if (!esReunion) resumen.textContent = 'Todavía no elegiste el día.';
    else resumen.textContent = claveDelDiaElegido ? 'Ahora elegí el horario.' : 'Todavía no elegiste día y horario.';
  }

  formulario.addEventListener('change', ({ target }) => {
    if (target.name === 'dia') {
      claveDelDiaElegido = target.value;
      inicioElegido = null;
      dibujarHorarios(); // los días no se redibujan, así el foco del teclado no se pierde
    } else if (target.name === 'inicio') {
      inicioElegido = target.value;
    } else {
      return;
    }
    escribirResumen();
    alElegir();
  });

  return {
    turnoElegido,
    /** Muestra los turnos libres y conserva lo elegido si sigue estando. */
    mostrar(libres) {
      dias = agruparPorDia(libres);
      if (!turnoElegido()) inicioElegido = null;
      if (!dias.some(({ clave }) => clave === claveDelDiaElegido)) claveDelDiaElegido = null;
      dibujarDias();
      dibujarHorarios();
      escribirResumen();
    },
    /** No se pudo consultar la agenda: no queda nada para elegir (pero se recuerda lo elegido). */
    vaciar() {
      dias = [];
      dibujarDias();
      if (campoDeHorarios) campoDeHorarios.hidden = true;
      contenedorDeHorarios?.replaceChildren();
      escribirResumen();
    },
    /** Después de reservar hay que elegir otro turno. El día de una reunión queda a la vista. */
    soltarEleccion() {
      inicioElegido = null;
    },
    anunciarCarga() {
      resumen.textContent = 'Cargando mi agenda…';
    },
  };
}
