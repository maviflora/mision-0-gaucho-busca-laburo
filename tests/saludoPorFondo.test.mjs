// Tests del saludo propio de cada fondo de la videollamada (lado navegador).
// Spec: specs/contextoYFondosDeGaucho.md ("Textos aprobados de cada fondo"). Los textos viven en
// src/compartido/textosDeLosFondos.js (fuente única, solo lectura): acá solo se prueba cómo se arman y se cablean.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...partes) => readFileSync(join(RAIZ_DEL_REPO, ...partes), 'utf8');

const { TEXTOS_DE_LOS_FONDOS, ID_DEL_FONDO_POR_DEFECTO } = await import('../src/compartido/textosDeLosFondos.js');
const { fondosDeGaucho } = await import('../src/data/fondosDeGaucho.js');
const { armarSaludoDelFondo, armarSaludoParaElFondo, resolverIdDelFondo } = await import('../src/scripts/saludoDelFondo.js');
const { crearGauchoBrain } = await import('../src/scripts/gauchoBrain.js');

// ---------------------------------------------------------------------------
// armarSaludoDelFondo (función pura)
// ---------------------------------------------------------------------------
test('los 4 saludos reales se arman con nombre y empresa, sin llaves sobrantes', () => {
  for (const [id, { saludo }] of Object.entries(TEXTOS_DE_LOS_FONDOS)) {
    const armado = armarSaludoDelFondo({ saludo, nombre: 'Lucía', empresa: 'Acme' });
    assert.doesNotMatch(armado, /[{}]/, `${id}: quedaron marcadores sin reemplazar`);
    assert.doesNotMatch(armado, /\s{2}/, `${id}: quedó un doble espacio`);
  }
  assert.equal(
    armarSaludoDelFondo({ saludo: TEXTOS_DE_LOS_FONDOS.campera.saludo, nombre: 'Lucía', empresa: 'Acme' }),
    'Buenas, Lucía. Soy Gaucho, el Omnibot 5402. Contame qué laburo tenés en Acme.',
  );
  assert.match(armarSaludoDelFondo({ saludo: TEXTOS_DE_LOS_FONDOS.uruguay.saludo, nombre: 'Lucía', empresa: 'Acme' }), /^¡Hola, Lucía! .*Contame sobre Acme\.$/);
});

test('un saludo sin marcadores (la oficina) se devuelve igual', () => {
  const { saludo } = TEXTOS_DE_LOS_FONDOS.oficina;
  assert.equal(armarSaludoDelFondo({ saludo, nombre: 'Lucía', empresa: 'Acme' }), saludo);
});

test('reemplaza todas las apariciones y recorta espacios de los datos', () => {
  assert.equal(armarSaludoDelFondo({ saludo: '{nombre}, {nombre}: {empresa}', nombre: '  Ana ', empresa: ' Acme  ' }), 'Ana, Ana: Acme');
});

test('sin empresa saca la frase de la empresa, sin llaves ni dobles espacios', () => {
  const uruguay = armarSaludoDelFondo({ saludo: TEXTOS_DE_LOS_FONDOS.uruguay.saludo, nombre: 'Lucía', empresa: '   ' });
  assert.doesNotMatch(uruguay, /[{}]|empresa/);
  assert.doesNotMatch(uruguay, /\s{2}|Contame sobre/);
  const campera = armarSaludoDelFondo({ saludo: TEXTOS_DE_LOS_FONDOS.campera.saludo, nombre: 'Lucía', empresa: undefined });
  assert.equal(campera, 'Buenas, Lucía. Soy Gaucho, el Omnibot 5402.');
});

test('sin nombre saca el nombre y la coma que lo precede', () => {
  assert.equal(armarSaludoDelFondo({ saludo: TEXTOS_DE_LOS_FONDOS.uruguay.saludo.split(' ').slice(0, 2).join(' '), nombre: '', empresa: 'Acme' }), '¡Hola!');
  assert.equal(armarSaludoDelFondo({ saludo: 'Buenas, {nombre}. Soy Gaucho.', nombre: null, empresa: 'Acme' }), 'Buenas. Soy Gaucho.');
});

test('caracteres raros en los datos ({ } $& $1) no rompen el reemplazo', () => {
  const armado = armarSaludoDelFondo({ saludo: 'Hola {nombre}, de {empresa}.', nombre: 'A{b}$&$1', empresa: '$`C}' });
  assert.equal(armado, 'Hola A{b}$&$1, de $`C}.');
});

// ---------------------------------------------------------------------------
// Fondo de la llamada: id desconocido y saludo por fondo
// ---------------------------------------------------------------------------
test('un fondoId desconocido o vacío cae al fondo por defecto', () => {
  assert.equal(resolverIdDelFondo('sierras'), 'sierras');
  for (const raro of ['marte', '', undefined, null, '__proto__', 'constructor']) {
    assert.equal(resolverIdDelFondo(raro), ID_DEL_FONDO_POR_DEFECTO, String(raro));
  }
  const saludo = armarSaludoParaElFondo({ fondoId: 'marte', nombre: 'Lucía', empresa: 'Acme' });
  assert.equal(saludo, TEXTOS_DE_LOS_FONDOS[ID_DEL_FONDO_POR_DEFECTO].saludo);
});

test('el saludo de cada fondo sale del módulo compartido', () => {
  assert.match(armarSaludoParaElFondo({ fondoId: 'sierras', nombre: 'Lucía', empresa: 'Acme' }), /Cascada del Indio/);
});

// ---------------------------------------------------------------------------
// Catálogo vs textos compartidos
// ---------------------------------------------------------------------------
test('el catálogo y los textos compartidos tienen exactamente los mismos ids', () => {
  assert.deepEqual(fondosDeGaucho.map((fondo) => fondo.id).sort(), Object.keys(TEXTOS_DE_LOS_FONDOS).sort());
  assert.ok(fondosDeGaucho.some((fondo) => fondo.id === ID_DEL_FONDO_POR_DEFECTO));
});

// ---------------------------------------------------------------------------
// Cableado del fondoId hasta el POST de iniciar
// ---------------------------------------------------------------------------
test('iniciar manda el fondoId en el body y nunca el texto del contexto', async () => {
  const pedidos = [];
  const fetchDePrueba = async (url, opciones) => {
    pedidos.push({ url, cuerpo: JSON.parse(opciones.body) });
    return { ok: true, json: async () => ({ entrevistaId: 'e1' }) };
  };
  const brain = crearGauchoBrain({ fetchImpl: fetchDePrueba });
  await brain.iniciar({ nombre: 'Lucía', email: 'l@x.com', empresa: 'Acme', puesto: 'Dev', consentimiento: true, fondoId: 'sierras' });
  assert.equal(pedidos[0].url, '/api/entrevista/iniciar');
  assert.equal(pedidos[0].cuerpo.fondoId, 'sierras');
  assert.doesNotMatch(JSON.stringify(pedidos[0].cuerpo), /Cascada|contexto/);
});

test('entrevista.js usa el saludo del fondo y ya no trae el saludo fijo', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  assert.doesNotMatch(fuente, /Soy Gaucho, el Omnibot 5402/);
  assert.match(fuente, /armarSaludoParaElFondo/);
  assert.match(fuente, /dataset\.fondo/);
  assert.match(fuente, /fondoId/);
});
