// Acceso a Postgres (Neon) para la entrevista. Misma interfaz que el doble de prueba de tests/entrevistaApi.test.mjs.
// Usa el driver HTTP serverless de Neon: no mantiene conexiones abiertas, ideal para funciones de Vercel.
import { neon } from '@neondatabase/serverless';
import { ID_DEL_FONDO_POR_DEFECTO } from '../compartido/textosDeLosFondos.js';

const FORMATO_DE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Valor que Postgres acepta como "sin tope" en un entero de 32 bits (los topes sin configurar llegan como Infinity).
const TOPE_MAXIMO_DE_POSTGRES = 2147483647;
const aTopeDePostgres = (tope) => (Number.isFinite(tope) ? tope : TOPE_MAXIMO_DE_POSTGRES);

/**
 * @param {string} urlDeBaseDeDatos cadena de conexión de Neon (DATABASE_URL)
 * @param {{query: Function}} [sql] cliente SQL; solo se inyecta en los tests (por defecto, el driver HTTP de Neon)
 */
export function crearBaseDeDatosNeon(urlDeBaseDeDatos, sql = neon(urlDeBaseDeDatos)) {

  return {
    /**
     * Guarda al contratante y abre su entrevista. Devuelve el id de la entrevista.
     * Con `exigirGauchoLibreDesde` (una fecha) todo pasa en UNA sentencia que solo inserta si ninguna otra llamada
     * abierta y fuera de respaldo usó la voz desde esa fecha: así "una llamada a la vez" lo decide la base y no la
     * memoria de cada instancia. Si Gaucho está ocupado no se inserta nada y devuelve null.
     * `fondoId` es el fondo de videollamada ya validado (columna fondo_id de la migración 004).
     */
    async crearEntrevista({ contratante, inicio, exigirGauchoLibreDesde = null, fondoId = ID_DEL_FONDO_POR_DEFECTO }) {
      if (exigirGauchoLibreDesde) {
        const [entrevistaNueva] = await sql.query(
          `WITH gaucho_libre AS (
             SELECT NOT EXISTS (
               SELECT 1 FROM entrevistas
                WHERE fin IS NULL AND NOT modo_respaldo AND ultimo_turno_de_voz_en >= $6
             ) AS esta_libre
           ),
           contratante_nuevo AS (
             INSERT INTO contratantes (nombre, email, empresa, puesto, consentimiento)
             SELECT $1, $2, $3, $4, $5 FROM gaucho_libre WHERE esta_libre
             RETURNING id
           )
           INSERT INTO entrevistas (contratante_id, inicio, fondo_id)
           SELECT id, $7::timestamptz, $8 FROM contratante_nuevo
           RETURNING id`,
          [
            contratante.nombre, contratante.email, contratante.empresa, contratante.puesto, contratante.consentimiento,
            exigirGauchoLibreDesde.toISOString(), inicio.toISOString(), fondoId,
          ],
        );
        return entrevistaNueva?.id ?? null;
      }
      const [contratanteGuardado] = await sql.query(
        'INSERT INTO contratantes (nombre, email, empresa, puesto, consentimiento) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [contratante.nombre, contratante.email, contratante.empresa, contratante.puesto, contratante.consentimiento],
      );
      const [entrevista] = await sql.query(
        'INSERT INTO entrevistas (contratante_id, inicio, fondo_id) VALUES ($1, $2, $3) RETURNING id',
        [contratanteGuardado.id, inicio.toISOString(), fondoId],
      );
      return entrevista.id;
    },

    /** Llamadas de una persona (por email) desde una fecha: [{inicio, fin}]. Para el límite por persona. */
    async listarLlamadasDelEmail(email, desde) {
      const filas = await sql.query(
        `SELECT e.inicio, e.fin FROM entrevistas e JOIN contratantes c ON c.id = e.contratante_id
          WHERE lower(c.email) = lower($1) AND e.inicio >= $2`,
        [email, desde.toISOString()],
      );
      return filas.map((fila) => ({ inicio: fila.inicio, fin: fila.fin }));
    },

    /** Devuelve la entrevista con los datos de su contratante, o null si no existe. */
    async obtenerEntrevista(entrevistaId) {
      // Un id con formato inválido haría fallar a Postgres: se trata como "no existe".
      if (!FORMATO_DE_UUID.test(entrevistaId)) return null;
      const [fila] = await sql.query(
        `SELECT e.id, e.inicio, e.fin, e.modo_respaldo, e.turnos_de_voz, e.fondo_id,
                c.nombre, c.email, c.empresa, c.puesto, c.consentimiento
           FROM entrevistas e JOIN contratantes c ON c.id = e.contratante_id
          WHERE e.id = $1`,
        [entrevistaId],
      );
      if (!fila) return null;
      return {
        id: fila.id,
        inicio: fila.inicio,
        fin: fila.fin,
        modoRespaldo: fila.modo_respaldo,
        turnosDeVoz: fila.turnos_de_voz ?? 0,
        fondoId: fila.fondo_id ?? ID_DEL_FONDO_POR_DEFECTO,
        contratante: {
          nombre: fila.nombre,
          email: fila.email,
          empresa: fila.empresa,
          puesto: fila.puesto,
          consentimiento: fila.consentimiento,
        },
      };
    },

    /** Mensajes de la entrevista ordenados de primero a último. */
    async listarMensajes(entrevistaId) {
      return sql.query('SELECT autor, texto, orden FROM mensajes WHERE entrevista_id = $1 ORDER BY orden', [entrevistaId]);
    },

    /** Agrega un mensaje al final de la conversación (el orden es el siguiente al último). */
    async guardarMensaje({ entrevistaId, autor, texto }) {
      await sql.query(
        `INSERT INTO mensajes (entrevista_id, autor, texto, orden)
         VALUES ($1, $2, $3, (SELECT COALESCE(MAX(orden), 0) + 1 FROM mensajes WHERE entrevista_id = $1))`,
        [entrevistaId, autor, texto],
      );
    },

    async marcarModoRespaldo(entrevistaId) {
      await sql.query('UPDATE entrevistas SET modo_respaldo = TRUE WHERE id = $1', [entrevistaId]);
    },

    /** Cierra la entrevista y calcula su duración. */
    async cerrarEntrevista(entrevistaId, fin) {
      await sql.query(
        'UPDATE entrevistas SET fin = $2, duracion_segundos = GREATEST(0, EXTRACT(EPOCH FROM ($2::timestamptz - inicio))::int) WHERE id = $1',
        [entrevistaId, fin.toISOString()],
      );
    },

    async guardarOferta({ entrevistaId, oferta }) {
      await sql.query(
        'INSERT INTO ofertas_laburo (entrevista_id, puesto, empresa, sueldo, modalidad, resumen, estado) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [entrevistaId, oferta.puesto, oferta.empresa, oferta.sueldo, oferta.modalidad, oferta.resumen, oferta.estado],
      );
    },

    /** Cuántos pedidos a Gemini se hicieron en la fecha (AAAA-MM-DD). */
    async leerPedidosDeGeminiDelDia(fecha) {
      const [fila] = await sql.query('SELECT pedidos_gemini FROM uso_diario WHERE fecha = $1', [fecha]);
      return fila ? fila.pedidos_gemini : 0;
    },

    /** Suma un pedido al contador del día (lo crea si es el primero). */
    async sumarPedidoDeGemini(fecha) {
      await sql.query(
        `INSERT INTO uso_diario (fecha, pedidos_gemini) VALUES ($1, 1)
         ON CONFLICT (fecha) DO UPDATE SET pedidos_gemini = uso_diario.pedidos_gemini + 1`,
        [fecha],
      );
    },

    // --- API de Gaucho (specs/entrevistaApiGaucho.md): requiere db/migraciones/002_api_gaucho.sql y 003_turnos_atomicos.sql ---

    /**
     * Entrevistas que todavía no se cerraron: [{id, inicio, modoRespaldo, turnosDeVoz, ultimoTurnoDeVozEn}].
     * Sirve para saber si Gaucho está en otra llamada (solo cuenta una que usó su voz hace poco y no está en respaldo).
     */
    async listarEntrevistasSinTerminar() {
      const filas = await sql.query(
        'SELECT id, inicio, modo_respaldo, turnos_de_voz, ultimo_turno_de_voz_en FROM entrevistas WHERE fin IS NULL ORDER BY inicio',
      );
      return filas.map((fila) => ({
        id: fila.id,
        inicio: fila.inicio,
        modoRespaldo: fila.modo_respaldo,
        turnosDeVoz: fila.turnos_de_voz ?? 0,
        ultimoTurnoDeVozEn: fila.ultimo_turno_de_voz_en ?? null,
      }));
    },

    /**
     * Cuenta un turno de voz de la entrevista y anota cuándo fue, SOLO si todavía no se llegó al tope.
     * Es un único UPDATE ... WHERE turnos_de_voz < tope: dos pedidos simultáneos no pueden pasarse del tope.
     * Devuelve true si el turno se contó, false si el tope ya estaba alcanzado.
     */
    async sumarTurnoDeVozDeEntrevista(entrevistaId, maximo, instante) {
      const filas = await sql.query(
        `UPDATE entrevistas SET turnos_de_voz = turnos_de_voz + 1, ultimo_turno_de_voz_en = $3
          WHERE id = $1 AND turnos_de_voz < $2
          RETURNING turnos_de_voz`,
        [entrevistaId, aTopeDePostgres(maximo), instante.toISOString()],
      );
      return filas.length > 0;
    },

    /** Cuántos turnos de voz de Gaucho se gastaron en la fecha (AAAA-MM-DD). */
    async leerTurnosDeGauchoDelDia(fecha) {
      const [fila] = await sql.query('SELECT turnos_gaucho FROM uso_diario WHERE fecha = $1', [fecha]);
      return fila ? fila.turnos_gaucho : 0;
    },

    /**
     * Suma un turno de voz al contador del día (lo crea si es el primero), SOLO si no se llegó al tope diario.
     * Devuelve true si el turno se contó, false si el tope ya estaba alcanzado.
     */
    async sumarTurnoDeGauchoDelDia(fecha, maximo) {
      const filas = await sql.query(
        `INSERT INTO uso_diario (fecha, turnos_gaucho) SELECT $1, 1 WHERE $2 > 0
         ON CONFLICT (fecha) DO UPDATE SET turnos_gaucho = uso_diario.turnos_gaucho + 1
           WHERE uso_diario.turnos_gaucho < $2
         RETURNING turnos_gaucho`,
        [fecha, aTopeDePostgres(maximo)],
      );
      return filas.length > 0;
    },
  };
}
