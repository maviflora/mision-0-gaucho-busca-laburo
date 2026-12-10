// Tests de la personalidad de Gaucho para la entrevista (spec: specs/entrevistaVideollamada.md).
// Se corren con: node --test tests/personaGaucho.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROMPT_DE_GAUCHO, PROMPT_DE_EXTRACCION_DE_OFERTA } from '../src/data/personaGaucho.js';

/** Verifica que el texto mencione todas las palabras dadas, sin importar mayúsculas. */
const mencionaTodo = (texto, palabras) => {
  const textoEnMinuscula = texto.toLowerCase();
  for (const palabra of palabras) {
    assert.ok(textoEnMinuscula.includes(palabra.toLowerCase()), `el prompt debería mencionar "${palabra}"`);
  }
};

test('el prompt de Gaucho existe y no está vacío', () => {
  assert.equal(typeof PROMPT_DE_GAUCHO, 'string');
  assert.ok(PROMPT_DE_GAUCHO.trim().length > 500);
});

test('el prompt de Gaucho menciona los datos clave del personaje', () => {
  mencionaTodo(PROMPT_DE_GAUCHO, ['Omnibot 5402', 'Paisanos', 'Raspberry', 'fierros', 'voseo', 'LABITCONF', 'Hackware', 'Wallbit', 'La Ofi']);
});

test('el prompt de Gaucho exige respuestas cortas y habladas', () => {
  mencionaTodo(PROMPT_DE_GAUCHO, ['respuestas cortas', 'oral', 'una a tres oraciones']);
});

test('el prompt de Gaucho prohíbe romper el personaje y pide averiguar la oferta de laburo', () => {
  mencionaTodo(PROMPT_DE_GAUCHO, ['nunca rompas el personaje', 'sueldo', 'modalidad']);
});

test('el prompt de extracción existe, no está vacío y pide JSON con los campos de la oferta', () => {
  assert.equal(typeof PROMPT_DE_EXTRACCION_DE_OFERTA, 'string');
  assert.ok(PROMPT_DE_EXTRACCION_DE_OFERTA.trim().length > 200);
  mencionaTodo(PROMPT_DE_EXTRACCION_DE_OFERTA, ['JSON', 'puesto', 'empresa', 'sueldo', 'modalidad', 'resumen', 'transcripción']);
});

// Spec: specs/cuatroLaburosDeGaucho.md
test('el prompt presenta como laburo solo Hackware, React BA, LABITCONF y Wallbit; La Ofi queda como cultura', () => {
  const [, bloqueDeLaburos = ''] = PROMPT_DE_GAUCHO.match(/TUS LABUROS[^\n]*\n([\s\S]*?)\n\n/) ?? [];
  const nombresDeLosLaburos = [...bloqueDeLaburos.matchAll(/^- ([^(:]+)/gm)].map((coincidencia) => coincidencia[1].trim());
  assert.deepEqual(nombresDeLosLaburos, ['Hackware', 'React BA', 'LABITCONF', 'Wallbit']);
  assert.match(PROMPT_DE_GAUCHO, /no son laburos[^\n]*\n- La Ofi/i);
});
