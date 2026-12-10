// Spec: specs/webGaucho.md (sección "Fotos de la comunidad en la galería").
// Las tres fotos que pasó Mavi van al final de la galería de #comunidad, en copias livianas y sin cortar a nadie.
// Necesita el build hecho (`npm test` lo hace).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fotosDeComunidad } from '../src/data/fotosDeComunidad.js';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const CARPETA_PUBLICADA = '/assets/Gaucho/fotitos/comunidad/';
const LADO_LARGO_MAXIMO_EN_PX = 1600;
const PESO_MAXIMO_EN_BYTES = 300 * 1024;

const html = readFileSync(join(RAIZ_DEL_REPO, 'dist', 'index.html'), 'utf8');
const galeria = html.slice(html.indexOf('aria-label="Lo que me dibujaron'), html.indexOf('id="taller"'));

/** Lee ancho y alto de un WebP con pérdida (bloque "VP8 "), sin dependencias: 14 bits desde los bytes 26 y 28. */
function leerMedidasDeWebp(rutaEnDisco) {
  const bytes = readFileSync(rutaEnDisco);
  assert.equal(bytes.toString('ascii', 12, 16), 'VP8 ', 'se esperaba un WebP con pérdida');
  return { ancho: bytes.readUInt16LE(26) & 0x3fff, alto: bytes.readUInt16LE(28) & 0x3fff };
}

test('las tres fotos son copias web livianas y publicadas', () => {
  assert.equal(fotosDeComunidad.length, 3);
  for (const { foto } of fotosDeComunidad) {
    assert.ok(foto.startsWith(CARPETA_PUBLICADA), foto);
    const rutaEnDisco = join(RAIZ_DEL_REPO, foto.slice(1));
    assert.ok(existsSync(rutaEnDisco), `falta ${foto}`);
    const { ancho, alto } = leerMedidasDeWebp(rutaEnDisco);
    assert.ok(Math.max(ancho, alto) <= LADO_LARGO_MAXIMO_EN_PX, `${foto} mide ${ancho}x${alto}`);
    assert.ok(statSync(rutaEnDisco).size < PESO_MAXIMO_EN_BYTES, `${foto} pesa demasiado`);
    assert.ok(existsSync(join(RAIZ_DEL_REPO, 'public', foto.slice(1))), `falta la copia en public/ de ${foto}`);
  }
});

test('la galería muestra las 11 imágenes y las tres nuevas van al final, con su texto alternativo y su pie', () => {
  const imagenes = [...galeria.matchAll(/<img src="([^"]+)" alt="([^"]*)"/g)];
  assert.equal(imagenes.length, 11);
  assert.deepEqual(imagenes.slice(-3).map(([, src]) => src), fotosDeComunidad.map(({ foto }) => foto));
  for (const { nombre, pieTercero, textoAlternativo } of fotosDeComunidad) {
    assert.match(textoAlternativo, /Gaucho/);
    assert.ok(galeria.includes(`${nombre} · ${pieTercero}`), `falta el pie de ${nombre}`);
  }
});

test('cada foto nueva dice cómo encuadrarse: las verticales corren el recorte y la apaisada se ve entera', () => {
  const [kobo, fogon, grupo] = fotosDeComunidad;
  assert.match(kobo.encuadre, /^\d+% \d+%$/);
  assert.match(grupo.encuadre, /^\d+% \d+%$/);
  assert.equal(fogon.entera, true);
  assert.equal((galeria.match(/galeria-item galeria-item--entera/g) ?? []).length, 1);
  assert.equal((galeria.match(/style="object-position: /g) ?? []).length, 2);
  const css = readFileSync(join(RAIZ_DEL_REPO, 'src', 'styles', 'global.css'), 'utf8');
  assert.match(css, /\.galeria-item img\[style\] \+ \.pildora-foto\s*{[^}]*--gaucho-taller/, 'sobre fotos claras el pie va con fondo oscuro');
  assert.match(css, /\.galeria-item--entera img\s*{[^}]*object-fit:\s*contain/);
});
