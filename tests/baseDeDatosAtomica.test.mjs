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
