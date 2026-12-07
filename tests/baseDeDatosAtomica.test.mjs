// Tests de la capa de Postgres (src/api/baseDeDatos.js) para la migración 003: contadores atómicos y "una llamada a la vez".
// No se conecta a ninguna base: se inyecta un `sql` falso que anota la consulta y sus parámetros, y devuelve filas preparadas.
// Correr con: node --test tests/baseDeDatosAtomica.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { crearBaseDeDatosNeon } from '../src/api/baseDeDatos.js';

/** `sql` falso: guarda cada consulta y responde con las filas que se le indiquen (una lista por consulta, en orden). */
function crearSqlFalso(...respuestas) {
  const consultas = [];
  return {
    consultas,
    query: async (texto, parametros) => {
      consultas.push({ texto, parametros });
      return respuestas.shift() ?? [];
    },
  };
}

const contratante = { nombre: 'Ana', email: 'ana@empresa.com', empresa: 'Empresa SA', puesto: 'Operario', consentimiento: true };
const instante = new Date('2026-12-06T12:00:00.000Z');

test('sumarTurnoDeVozDeEntrevista: UPDATE atómico con tope y fecha del turno; true si lo contó', async () => {
  const sql = crearSqlFalso([{ turnos_de_voz: 3 }]);
  const base = crearBaseDeDatosNeon('url-falsa', sql);
  assert.equal(await base.sumarTurnoDeVozDeEntrevista('id-1', 8, instante), true);
  const { texto, parametros } = sql.consultas[0];
  assert.match(texto, /UPDATE entrevistas/);
  assert.match(texto, /turnos_de_voz < \$2/);
  assert.match(texto, /ultimo_turno_de_voz_en = \$3/);
  assert.match(texto, /RETURNING/);
  assert.deepEqual(parametros, ['id-1', 8, instante.toISOString()]);
});

test('sumarTurnoDeVozDeEntrevista: false si el UPDATE no devolvió filas (se alcanzó el tope)', async () => {
  const base = crearBaseDeDatosNeon('url-falsa', crearSqlFalso([]));
  assert.equal(await base.sumarTurnoDeVozDeEntrevista('id-1', 8, instante), false);
});

test('sumarTurnoDeGauchoDelDia: upsert atómico con tope; true si lo contó, false si no devolvió filas', async () => {
  const sql = crearSqlFalso([{ turnos_gaucho: 1 }], []);
  const base = crearBaseDeDatosNeon('url-falsa', sql);
  assert.equal(await base.sumarTurnoDeGauchoDelDia('2026-12-06', 40), true);
  assert.equal(await base.sumarTurnoDeGauchoDelDia('2026-12-06', 40), false);
  const { texto, parametros } = sql.consultas[0];
  assert.match(texto, /ON CONFLICT \(fecha\) DO UPDATE/);
  assert.match(texto, /WHERE uso_diario\.turnos_gaucho < \$2/);
  assert.match(texto, /RETURNING/);
  assert.deepEqual(parametros, ['2026-12-06', 40]);
});

test('listarEntrevistasSinTerminar devuelve ultimoTurnoDeVozEn', async () => {
  const sql = crearSqlFalso([{ id: 'a', inicio: instante, modo_respaldo: false, turnos_de_voz: 2, ultimo_turno_de_voz_en: instante }]);
  const [entrevista] = await crearBaseDeDatosNeon('url-falsa', sql).listarEntrevistasSinTerminar();
  assert.equal(entrevista.ultimoTurnoDeVozEn, instante);
  assert.match(sql.consultas[0].texto, /ultimo_turno_de_voz_en/);
});

test('crearEntrevista con exigirGauchoLibreDesde: una sola sentencia con NOT EXISTS; devuelve null si la base no insertó', async () => {
  const sql = crearSqlFalso([]);
  const base = crearBaseDeDatosNeon('url-falsa', sql);
  const id = await base.crearEntrevista({ contratante, inicio: instante, exigirGauchoLibreDesde: new Date('2026-12-06T11:58:00.000Z') });
  assert.equal(id, null);
  assert.equal(sql.consultas.length, 1, 'todo en una sentencia: no hay hueco entre mirar y crear');
  assert.match(sql.consultas[0].texto, /NOT EXISTS/);
  assert.match(sql.consultas[0].texto, /ultimo_turno_de_voz_en >= \$/);
});

test('crearEntrevista con exigirGauchoLibreDesde: devuelve el id cuando la base insertó', async () => {
  const base = crearBaseDeDatosNeon('url-falsa', crearSqlFalso([{ id: 'nueva' }]));
  assert.equal(await base.crearEntrevista({ contratante, inicio: instante, exigirGauchoLibreDesde: instante }), 'nueva');
});

test('crearEntrevista sin exigirGauchoLibreDesde sigue funcionando como antes (dos inserts)', async () => {
  const sql = crearSqlFalso([{ id: 'c1' }], [{ id: 'e1' }]);
  const id = await crearBaseDeDatosNeon('url-falsa', sql).crearEntrevista({ contratante, inicio: instante });
  assert.equal(id, 'e1');
  assert.equal(sql.consultas.length, 2);
});

// --- Migración 004: fondo de la videollamada guardado en la entrevista ---

test('crearEntrevista guarda el fondoId (con y sin exigirGauchoLibreDesde)', async () => {
  const sqlAtomico = crearSqlFalso([{ id: 'nueva' }]);
  await crearBaseDeDatosNeon('url-falsa', sqlAtomico).crearEntrevista({ contratante, inicio: instante, exigirGauchoLibreDesde: instante, fondoId: 'sierras' });
  assert.match(sqlAtomico.consultas[0].texto, /INSERT INTO entrevistas \(contratante_id, inicio, fondo_id\)/);
  assert.equal(sqlAtomico.consultas[0].parametros.at(-1), 'sierras');

  const sqlSimple = crearSqlFalso([{ id: 'c1' }], [{ id: 'e1' }]);
  await crearBaseDeDatosNeon('url-falsa', sqlSimple).crearEntrevista({ contratante, inicio: instante, fondoId: 'campera' });
  assert.match(sqlSimple.consultas[1].texto, /fondo_id/);
  assert.equal(sqlSimple.consultas[1].parametros.at(-1), 'campera');
});

test('crearEntrevista sin fondoId usa el fondo por defecto', async () => {
  const sql = crearSqlFalso([{ id: 'c1' }], [{ id: 'e1' }]);
  await crearBaseDeDatosNeon('url-falsa', sql).crearEntrevista({ contratante, inicio: instante });
  assert.equal(sql.consultas[1].parametros.at(-1), 'oficina');
});

test('obtenerEntrevista devuelve el fondoId (las filas viejas sin fondo caen al de por defecto)', async () => {
  const idValido = '123e4567-e89b-12d3-a456-426614174000';
  const fila = { id: idValido, inicio: instante, fin: null, modo_respaldo: false, turnos_de_voz: 0, nombre: 'Ana', email: 'a@b.co', empresa: 'E', puesto: 'P', consentimiento: true };
  const conFondo = await crearBaseDeDatosNeon('url-falsa', crearSqlFalso([{ ...fila, fondo_id: 'uruguay' }])).obtenerEntrevista(idValido);
  assert.equal(conFondo.fondoId, 'uruguay');
  const sql = crearSqlFalso([fila]);
  const sinFondo = await crearBaseDeDatosNeon('url-falsa', sql).obtenerEntrevista(idValido);
  assert.equal(sinFondo.fondoId, 'oficina');
  assert.match(sql.consultas[0].texto, /e\.fondo_id/);
});
