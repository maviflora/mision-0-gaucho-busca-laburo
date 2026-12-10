// Los nombres de cámaras y micrófonos se muestran sin el id de hardware que agrega Chrome.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agruparDispositivos } from '../src/scripts/dispositivosDeMedios.js';

const nombreDe = (label) => agruparDispositivos([{ kind: 'audioinput', deviceId: 'a', label }]).microfonos[0].nombre;

test('se saca el id de hardware del final', () => {
  assert.equal(nombreDe('HD Pro Webcam C920 (046d:08e5)'), 'HD Pro Webcam C920');
  assert.equal(nombreDe('Micrófono (HyperX Cloud II Wireless) (0951:1718)'), 'Micrófono (HyperX Cloud II Wireless)');
});

test('los paréntesis que no son un id se conservan y sin etiqueta va el nombre genérico', () => {
  assert.equal(nombreDe('Micrófono (Realtek Audio)'), 'Micrófono (Realtek Audio)');
  assert.equal(nombreDe(''), 'Micrófono 1');
});
