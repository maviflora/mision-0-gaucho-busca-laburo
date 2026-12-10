// Zoom a cada laburo con el scroll (specs/zoomDeLaburos.md). La lógica se prueba pura; el HTML, ya construido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calcularZoomDeLaburos } from '../src/scripts/logicaDeAnimaciones.js';

const CANTIDAD = 4;
const muestras = Array.from({ length: 1001 }, (_, i) => calcularZoomDeLaburos(i / 1000, CANTIDAD));

test('primero se ven los 4 juntos, sin zoom, y al final se vuelve a ver todo', () => {
  assert.equal(muestras[0].zoom, 0);
  assert.equal(muestras[50].zoom, 0, 'hay un tramo quieto para mirar los cuatro');
  assert.equal(muestras.at(-1).zoom, 0);
});

test('después hace zoom a cada laburo, en orden, y se queda un rato con cada uno', () => {
  for (let indice = 0; indice < CANTIDAD; indice++) {
    const aPleno = muestras.filter((m) => m.indice === indice && m.zoom === 1);
    assert.ok(aPleno.length > 60, `el laburo ${indice} no se queda a pantalla completa`);
  }
  assert.deepEqual([...new Set(muestras.map((m) => m.indice))], [0, 1, 2, 3]);
});

test('el zoom no salta y solo se cambia de laburo con los cuatro a la vista', () => {
  for (let i = 1; i < muestras.length; i++) {
    assert.ok(Math.abs(muestras[i].zoom - muestras[i - 1].zoom) < 0.05, 'el zoom saltó');
    if (muestras[i].indice !== muestras[i - 1].indice) assert.ok(muestras[i].zoom < 0.01);
  }
});

test('la sección de laburos trae la pista y el escenario del zoom, con las 4 tarjetas adentro', () => {
  const html = readFileSync(join(import.meta.dirname, '..', 'dist', 'index.html'), 'utf8');
  const seccion = html.slice(html.indexOf('data-zoom-de-laburos'), html.indexOf('id="comunidad"'));
  assert.ok(seccion.includes('laburos-escenario'));
  assert.equal((seccion.match(/class="feature"/g) ?? []).length, 4);
});

test('el párrafo bajo el título invita a scrollear, no a tocar "Cómo fue"', () => {
  const html = readFileSync(join(import.meta.dirname, '..', 'dist', 'index.html'), 'utf8');
  assert.ok(html.includes('Scrolleá y te cuento el problema, qué hice y cómo terminó.'));
  assert.ok(!html.includes('Tocá "Cómo fue"'));
});
