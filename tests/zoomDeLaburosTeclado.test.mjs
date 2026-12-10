// Llegar con el teclado a un laburo scrollea hasta su tramo de lectura (specs/zoomDeLaburos.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularZoomDeLaburos, calcularProgresoDeLectura } from '../src/scripts/logicaDeAnimaciones.js';

test('el progreso de lectura de cada laburo lo deja a pantalla completa', () => {
  for (let indice = 0; indice < 4; indice++) {
    assert.deepEqual(calcularZoomDeLaburos(calcularProgresoDeLectura(indice, 4), 4), { indice, zoom: 1 });
  }
});
