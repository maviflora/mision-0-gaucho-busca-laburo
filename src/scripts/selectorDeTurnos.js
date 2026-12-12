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
  const campoDeFecha = buscar('[data-fecha]'); // solo en las contrataciones: la fecha se escribe a mano

  let dias = []; // lo que se está mostrando
  let claveDelDiaElegido = null;
  let inicioElegido = null; // se recuerda entre recargas: vale solo si el turno sigue en la lista
  let fechaEscrita = ''; // 'AAAA-MM-DD', o '' mientras no esté completa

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
    if (!esReunion) return; // en una contratación no hay lista: la fecha se escribe
    contenedorDeDias.replaceChildren(...dias.map(({ clave, etiqueta }) =>
      crearOpcion({ nombre: 'dia', valor: clave, texto: etiqueta, marcada: clave === claveDelDiaElegido })));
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
    else if (!esReunion && fechaEscrita) resumen.textContent = 'Ese día no lo tengo libre (trabajo de lunes a viernes). Probá otro.';
    else if (!esReunion) resumen.textContent = 'Todavía no escribiste la fecha.';
    else resumen.textContent = claveDelDiaElegido ? 'Ahora elegí el horario.' : 'Todavía no elegiste día y horario.';
  }

  /** 'dd/mm/aaaa' escrito a mano -> el turno de ese día, si está libre. */
  function anotarFecha(texto) {
    const partes = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(texto.trim());
    fechaEscrita = partes ? `${partes[3]}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}` : '';
    inicioElegido = dias.find(({ clave }) => clave === fechaEscrita)?.turnos[0].inicio ?? null;
  }

  // Mientras se escribe, así el botón se habilita apenas la fecha está completa (sin tener que salir del campo)
  formulario.addEventListener('input', ({ target }) => {
    if (target.name !== 'fecha') return;
    anotarFecha(target.value);
    escribirResumen();
    alElegir();
  });

  formulario.addEventListener('change', ({ target }) => {
    if (target.name === 'dia') {
      claveDelDiaElegido = target.value;
      inicioElegido = null;
      dibujarHorarios(); // los días no se redibujan, así el foco del teclado no se pierde
    } else if (target.name === 'fecha') {
      anotarFecha(target.value);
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
      fechaEscrita = '';
      if (campoDeFecha) campoDeFecha.value = '';
    },
    anunciarCarga() {
      resumen.textContent = 'Cargando mi agenda…';
    },
  };
}
