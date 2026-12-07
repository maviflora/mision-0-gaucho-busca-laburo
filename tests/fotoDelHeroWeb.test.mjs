// Spec: specs/recortesDeAssets.md (sección "Foto del hero para la web").
// El master del cartel de neón (PNG de 7424x6552, ~62 MB) se queda en assets/ y la web sirve una copia WebP liviana.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escenarioDelHero } from '../src/data/fotosDelEscenario.js';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const PESO_MAXIMO_EN_BYTES = 8 * 1024 * 1024; // el hero carga esta foto de entrada: tiene que ser liviana

test('el hero sirve la copia WebP liviana del cartel de neón, no el master de 62 MB', () => {
  const { src } = escenarioDelHero.centro;
  assert.match(src, /gaucho_robot_cartel_neon_paisanos_bandera_web\.webp$/);
  const rutaEnDisco = join(RAIZ_DEL_REPO, 'assets', src.replace('/assets/', ''));
  assert.ok(existsSync(rutaEnDisco), `falta ${rutaEnDisco}`);
  assert.ok(statSync(rutaEnDisco).size < PESO_MAXIMO_EN_BYTES, 'la foto del hero pesa demasiado');
});
