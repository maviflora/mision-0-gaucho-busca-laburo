// Lógica de la agenda de Gaucho (sin Astro, sin red, sin base real): la base y el reloj entran inyectados.
// Las rutas de src/pages/api/agenda/ solo traducen HTTP <-> este servicio. Spec: specs/agendaDeGaucho.md
import { ErrorDeApi } from './errorDeApi.js';
import { crearLimitadorDeRitmo } from './limitadorDeRitmo.js';
import { validarDatosDeReserva, validarTipoDeReserva } from './validaciones.js';
import { MAXIMO_DE_RESERVAS_FUTURAS, turnosLibres, turnosPosibles } from '../compartido/calendarioDeGaucho.js';
import { DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS, MILISEGUNDOS_DE_VOZ_RECIENTE } from '../compartido/constantesDeLlamada.js';

const MAXIMO_DE_CONSULTAS_POR_MINUTO = 60;
const MAXIMO_DE_INTENTOS_DE_RESERVA_POR_HORA = 10;
const UN_MINUTO_EN_MS = 60 * 1000;

/**
 * @param {object} dependencias
 * @param {object} dependencias.baseDeAgenda interfaz de src/api/baseDeAgenda.js
 * @param {() => number} [dependencias.ahora] reloj en ms (inyectable para tests)
 */
export function crearServicioDeAgenda({ baseDeAgenda, ahora = Date.now }) {
  const limitadorDeConsultas = crearLimitadorDeRitmo({ maximo: MAXIMO_DE_CONSULTAS_POR_MINUTO, ventanaMs: UN_MINUTO_EN_MS, ahora });
  const limitadorDeReservas = crearLimitadorDeRitmo({
    maximo: MAXIMO_DE_INTENTOS_DE_RESERVA_POR_HORA, ventanaMs: 60 * UN_MINUTO_EN_MS, ahora,
  });

  function exigirRitmo(limitador, ip) {
    if (!limitador.intentar(ip)) throw new ErrorDeApi(429, 'Demasiados intentos. Probá de nuevo más tarde.');
  }

  return {
    /** GET /api/agenda/estado -> {disponibleAhora, motivo: null | 'reunion' | 'llamada'} */
    async estado(ip) {
      exigirRitmo(limitadorDeConsultas, ip);
      const instante = ahora();
      if (await baseDeAgenda.obtenerReservaEnCurso(new Date(instante))) return { disponibleAhora: false, motivo: 'reunion' };
      const hayLlamada = await baseDeAgenda.hayLlamadaEnCurso({
        vozDesde: new Date(instante - MILISEGUNDOS_DE_VOZ_RECIENTE),
        inicioDesde: new Date(instante - DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS * 1000),
      });
      return hayLlamada ? { disponibleAhora: false, motivo: 'llamada' } : { disponibleAhora: true, motivo: null };
    },

    /** GET /api/agenda/libres?tipo= -> {libres: [{inicio, fin}]} */
    async libres(tipo, ip) {
      exigirRitmo(limitadorDeConsultas, ip);
      const tipoValido = validarTipoDeReserva(tipo);
      const posibles = turnosPosibles(tipoValido, ahora());
      if (posibles.length === 0) return { libres: [] };
      const reservas = await baseDeAgenda.listarReservasEntre(new Date(posibles[0].inicio), new Date(posibles.at(-1).fin));
      return { libres: turnosLibres(tipoValido, ahora(), reservas) };
    },

    /** POST /api/agenda/reservas -> la reserva guardada (400 datos, 409 horario tomado, 429 tope o ritmo) */
    async reservar(datos, ip) {
      exigirRitmo(limitadorDeReservas, ip);
      // Campo trampa anti-spam (el mismo nombre que en la entrevista). Se rechaza con un mensaje genérico: contestar
      // "Listo" sin guardar engañaría a una persona a la que el autocompletado le llenó el campo escondido.
      if (datos && typeof datos === 'object' && datos.sitioWeb) {
        throw new ErrorDeApi(400, 'No pude anotar la reserva. Recargá la página y probá de nuevo.');
      }

      const pedido = validarDatosDeReserva(datos);
      const turno = turnosPosibles(pedido.tipo, ahora()).find(({ inicio }) => Date.parse(inicio) === pedido.inicioEnMs);
      if (!turno) throw new ErrorDeApi(400, 'Ese horario no está en la agenda. Elegí uno de la lista.');

      const reserva = {
        tipo: pedido.tipo,
        inicio: turno.inicio,
        fin: turno.fin, // lo calcula el servidor: nunca se toma el que mande el navegador
        nombre: pedido.nombre,
        email: pedido.email,
        empresa: pedido.empresa,
        rol: pedido.rol,
        consentimiento: true,
      };
      const resultado = await baseDeAgenda.crearReserva({
        reserva, ahora: new Date(ahora()), maximoDeReservasFuturas: MAXIMO_DE_RESERVAS_FUTURAS,
      });
      if (resultado.rechazo === 'ocupado') throw new ErrorDeApi(409, 'Ese horario ya está tomado.');
      if (resultado.rechazo === 'tope') {
        throw new ErrorDeApi(429, `Ya tenés ${MAXIMO_DE_RESERVAS_FUTURAS} fechas conmigo. Cuando pase una, anotamos otra.`);
      }
      return resultado.reserva;
    },
  };
}
