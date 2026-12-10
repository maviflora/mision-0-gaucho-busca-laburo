// Spec: specs/maquetasCasosDeLaburo.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { laburos } from '../src/data/laburos.js';

const CARPETA = join(import.meta.dirname, '..', 'docs', 'designKits', 'propuestas', 'laburosCasos');
const MAQUETAS = ['casoA_titulares.html', 'casoB_elegiElQuilombo.html', 'casoC_antesDurante.html'];
const contar = (texto, expresion) => (texto.match(expresion) ?? []).length;

for (const nombre of MAQUETAS) {
  test(`${nombre}: 4 casos completos, con repreguntas y mobile first`, () => {
    const ruta = join(CARPETA, nombre);
    assert.ok(existsSync(ruta), `falta ${nombre}`);
    const html = readFileSync(ruta, 'utf8');
    for (const laburo of laburos) assert.ok(html.includes(laburo.nombre), `falta ${laburo.nombre}`);
    assert.equal(contar(html, /class="titular"/g), 4);
    for (const rotulo of ['Problema', 'Qué hice', 'Cómo terminó']) assert.equal(contar(html, new RegExp(`>${rotulo}<`, 'g')), 4);
    assert.equal(contar(html, /class="repregunta"/g), 8);
    assert.match(html, /ficción de taller/i);
    assert.doesNotMatch(html, /max-width:\s*\d+px\)/);
    for (const [, ruta_] of html.matchAll(/<img src="([^"]+)"/g)) assert.ok(existsSync(join(dirname(ruta), ruta_)), `no existe ${ruta_}`);
  });
}
