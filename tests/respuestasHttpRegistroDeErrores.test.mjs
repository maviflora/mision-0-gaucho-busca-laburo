// Verifica que un error inesperado deje en el log del servidor su nombre, mensaje y código (para diagnosticar en Vercel)
// y que al visitante siempre le llegue el mensaje genérico, sin detalles internos.
import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import { test } from 'node:test';
import { responderConsulta } from '../src/api/respuestasHttp.js';

/** Ejecuta una consulta cuya acción falla con `error` y devuelve la respuesta y lo que se mandó a console.error. */
async function provocarError(error) {
  const lineasLogueadas = [];
  const consoleErrorOriginal = console.error;
  console.error = (...partes) => lineasLogueadas.push(partes.map((parte) => (typeof parte === 'string' ? parte : inspect(parte))).join(' '));
  try {
    const respuesta = await responderConsulta(
      new Request('http://localhost/api/prueba'),
      async () => { throw error; },
      () => ({}),
    );
    return { respuesta, registro: lineasLogueadas.join('\n') };
  } finally {
    console.error = consoleErrorOriginal;
  }
}

test('un error inesperado loguea nombre, mensaje y código pero responde 500 genérico', async () => {
  const errorDeBase = Object.assign(new Error('relation "reservas" does not exist'), { name: 'NeonDbError', code: '42P01' });
  const { respuesta, registro } = await provocarError(errorDeBase);

  assert.equal(respuesta.status, 500);
  assert.deepEqual(await respuesta.json(), { error: 'Algo salió mal. Probá de nuevo.' });
  assert.match(registro, /NeonDbError/);
  assert.match(registro, /relation "reservas" does not exist/);
  assert.match(registro, /42P01/);
});

test('un error sin código ni mensaje no rompe el registro', async () => {
  const { respuesta, registro } = await provocarError('texto suelto');
  assert.equal(respuesta.status, 500);
  assert.ok(registro.includes('Error inesperado'));
});
