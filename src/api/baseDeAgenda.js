// Acceso a Postgres (Neon) para la agenda de Gaucho. Requiere db/migraciones/005_agenda.sql.
// Misma interfaz que el doble de prueba de tests/agendaDeGaucho.test.mjs.
import { neon } from '@neondatabase/serverless';

// Código de Postgres cuando una fila rompe una restricción EXCLUDE (acá: dos reservas superpuestas).
const CODIGO_DE_SUPERPOSICION = '23P01';

/**
 * @param {string} urlDeBaseDeDatos cadena de conexión de Neon (DATABASE_URL)
 * @param {{query: Function, transaction: Function}} [sql] cliente SQL; solo se inyecta en los tests
 */
export function crearBaseDeAgendaNeon(urlDeBaseDeDatos, sql = neon(urlDeBaseDeDatos)) {
  return {
    /** Reservas que tocan el período [desde, hasta): [{inicio, fin}]. */
    async listarReservasEntre(desde, hasta) {
      return sql.query('SELECT inicio, fin FROM reservas WHERE inicio < $2 AND fin > $1', [desde.toISOString(), hasta.toISOString()]);
    },

    /** La reserva que está ocurriendo en ese instante, o null. */
    async obtenerReservaEnCurso(instante) {
      const [reserva] = await sql.query(
        'SELECT tipo, inicio, fin, email FROM reservas WHERE inicio <= $1 AND fin > $1 LIMIT 1',
        [instante.toISOString()],
      );
      return reserva ?? null;
    },

    /** True si alguna videollamada abierta (y fuera de respaldo) usó la voz hace poco. */
    async hayLlamadaEnCurso({ vozDesde, inicioDesde }) {
      const [fila] = await sql.query(
        `SELECT EXISTS (
           SELECT 1 FROM entrevistas
            WHERE fin IS NULL AND NOT modo_respaldo AND ultimo_turno_de_voz_en >= $1 AND inicio >= $2
         ) AS hay`,
        [vozDesde.toISOString(), inicioDesde.toISOString()],
      );
      return Boolean(fila?.hay);
    },

    /**
     * Guarda la reserva. La traba por email hace que dos pedidos simultáneos de la misma persona no se salten el tope.
     * @returns {Promise<{reserva: object} | {rechazo: 'tope' | 'ocupado'}>}
     */
    async crearReserva({ reserva, ahora, maximoDeReservasFuturas }) {
      const { tipo, inicio, fin, nombre, email, empresa, rol, consentimiento } = reserva;
      try {
        const [, filasGuardadas] = await sql.transaction([
          sql.query('SELECT pg_advisory_xact_lock(hashtext(lower($1)))', [email]),
          sql.query(
            `INSERT INTO reservas (tipo, inicio, fin, nombre, email, empresa, rol, consentimiento)
             SELECT $1::text, $2::timestamptz, $3::timestamptz, $4::text, $5::text, $6::text, $7::text, $8::boolean
              WHERE (SELECT count(*) FROM reservas WHERE lower(email) = lower($9::text) AND fin > $10::timestamptz) < $11::int
             RETURNING id`,
            [tipo, inicio, fin, nombre, email, empresa, rol, consentimiento, email, ahora.toISOString(), maximoDeReservasFuturas],
          ),
        ]);
        return filasGuardadas.length > 0 ? { reserva } : { rechazo: 'tope' };
      } catch (error) {
        if (error?.code === CODIGO_DE_SUPERPOSICION) return { rechazo: 'ocupado' };
        throw error;
      }
    },
  };
}
