// Acceso a Postgres (Neon) para la entrevista. Misma interfaz que el doble de prueba de tests/entrevistaApi.test.mjs.
// Usa el driver HTTP serverless de Neon: no mantiene conexiones abiertas, ideal para funciones de Vercel.
import { neon } from '@neondatabase/serverless';

const FORMATO_DE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** @param {string} urlDeBaseDeDatos cadena de conexión de Neon (DATABASE_URL) */
export function crearBaseDeDatosNeon(urlDeBaseDeDatos) {
  const sql = neon(urlDeBaseDeDatos);

  return {
    /** Guarda al contratante y abre su entrevista. Devuelve el id de la entrevista. */
    async crearEntrevista({ contratante, inicio }) {
      const [contratanteGuardado] = await sql.query(
        'INSERT INTO contratantes (nombre, email, empresa, puesto, consentimiento) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [contratante.nombre, contratante.email, contratante.empresa, contratante.puesto, contratante.consentimiento],
      );
      const [entrevista] = await sql.query(
        'INSERT INTO entrevistas (contratante_id, inicio) VALUES ($1, $2) RETURNING id',
        [contratanteGuardado.id, inicio.toISOString()],
      );
      return entrevista.id;
    },

    /** Devuelve la entrevista con los datos de su contratante, o null si no existe. */
    async obtenerEntrevista(entrevistaId) {
      // Un id con formato inválido haría fallar a Postgres: se trata como "no existe".
      if (!FORMATO_DE_UUID.test(entrevistaId)) return null;
      const [fila] = await sql.query(
        `SELECT e.id, e.inicio, e.fin, e.modo_respaldo, e.turnos_de_voz,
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

    // --- API de Gaucho (specs/entrevistaApiGaucho.md): requiere db/migraciones/002_api_gaucho.sql ---

    /**
     * Entrevistas que todavía no se cerraron: [{id, inicio, modoRespaldo, turnosDeVoz}].
     * Sirve para saber si Gaucho está en otra llamada (solo cuenta una que usó su voz y no está en respaldo).
     */
    async listarEntrevistasSinTerminar() {
      const filas = await sql.query('SELECT id, inicio, modo_respaldo, turnos_de_voz FROM entrevistas WHERE fin IS NULL ORDER BY inicio');
      return filas.map((fila) => ({ id: fila.id, inicio: fila.inicio, modoRespaldo: fila.modo_respaldo, turnosDeVoz: fila.turnos_de_voz ?? 0 }));
    },

    /** Suma 1 al contador de turnos de voz de la entrevista. */
    async sumarTurnoDeVozDeEntrevista(entrevistaId) {
      await sql.query('UPDATE entrevistas SET turnos_de_voz = turnos_de_voz + 1 WHERE id = $1', [entrevistaId]);
    },

    /** Cuántos turnos de voz de Gaucho se gastaron en la fecha (AAAA-MM-DD). */
    async leerTurnosDeGauchoDelDia(fecha) {
      const [fila] = await sql.query('SELECT turnos_gaucho FROM uso_diario WHERE fecha = $1', [fecha]);
      return fila ? fila.turnos_gaucho : 0;
    },

    /** Suma un turno de voz al contador del día (lo crea si es el primero). */
    async sumarTurnoDeGauchoDelDia(fecha) {
      await sql.query(
        `INSERT INTO uso_diario (fecha, turnos_gaucho) VALUES ($1, 1)
         ON CONFLICT (fecha) DO UPDATE SET turnos_gaucho = uso_diario.turnos_gaucho + 1`,
        [fecha],
      );
    },
  };
}
