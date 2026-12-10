// Datos y medios del carrusel "Chusmeate quién soy" (spec: specs/chusmeaQuienSoy.md).
// Solo mira src/data/ y assets/ (donde viven los originales y las copias): no depende de public/ ni de dist/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { historiaDeGaucho } from '../src/data/historiaDeGaucho.js';
import { escenarioDelHero } from '../src/data/fotosDelEscenario.js';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const KB = 1024;
const MB = 1024 * KB;
const PESO_MAXIMO_DE_UNA_FOTO = 350 * KB;
const PESO_MAXIMO_DE_UN_VIDEO = 3 * MB;
const PESO_MAXIMO_DE_EL_ORIGEN = 15 * MB; // dura 4:40, es el único que puede pesar más
const VIDEO_DE_EL_ORIGEN = '/assets/Gaucho/videosDeLaWeb/historia_el_origen.mp4';

/** Ruta pública (/assets/...) -> ruta del archivo en el repo. */
const rutaEnElRepo = (rutaPublica) => join(RAIZ_DEL_REPO, rutaPublica);
const videos = historiaDeGaucho.filter((momento) => momento.tipo === 'video');
const fotos = historiaDeGaucho.filter((momento) => momento.tipo === 'foto');
/** Convierte 'DD/MM/AAAA' en un número AAAAMMDD, que se puede comparar. */
const fechaComoNumero = (fecha) => Number(fecha.split('/').reverse().join(''));

test('hay 6 momentos, 2 de ellos videos', () => {
  assert.equal(historiaDeGaucho.length, 6);
  assert.equal(videos.length, 2);
  assert.equal(videos.length + fotos.length, historiaDeGaucho.length, 'el tipo es foto o video');
});

test('los laburos no están en el carrusel: van más abajo, en "Mis laburos" (pedido de Mavi)', () => {
  const textos = historiaDeGaucho.map(({ src, pie, textoAlternativo }) => `${src} ${pie} ${textoAlternativo}`).join(' ');
  assert.doesNotMatch(textos, /hackware|react.?ba|labitconf|wallbit/i);
});

test('cada momento tiene sus campos obligatorios y solo campos del contrato', () => {
  const camposDelContrato = ['tipo', 'src', 'poster', 'textoAlternativo', 'pie', 'fecha', 'url', 'encuadre', 'entera'];
  for (const momento of historiaDeGaucho) {
    for (const campo of ['src', 'textoAlternativo', 'pie', 'fecha']) {
      assert.ok(momento[campo]?.trim(), `${momento.src}: falta ${campo}`);
    }
    for (const campo of Object.keys(momento)) {
      assert.ok(camposDelContrato.includes(campo), `${momento.src}: campo desconocido ${campo}`);
    }
    assert.match(momento.textoAlternativo, /Gaucho/, `${momento.src}: el texto alternativo nombra a Gaucho`);
    assert.match(momento.fecha, /^\d{2}\/\d{2}\/2026$/, `${momento.src}: fecha DD/MM/AAAA`);
    if (momento.url) assert.match(momento.url, /^https:\/\//);
    if ('entera' in momento) assert.equal(momento.entera, true);
  }
});

test('los momentos van en orden cronológico', () => {
  const fechas = historiaDeGaucho.map((momento) => fechaComoNumero(momento.fecha));
  assert.deepEqual(fechas, [...fechas].sort((a, b) => a - b));
});

test('no se repite ningún archivo, ni las fotos del collage de la portada', () => {
  const rutas = historiaDeGaucho.map((momento) => momento.src);
  assert.equal(new Set(rutas).size, rutas.length);
  const rutasDelCollage = [...escenarioDelHero.izquierda, ...escenarioDelHero.derecha].map((foto) => foto.src);
  for (const ruta of rutas) assert.ok(!rutasDelCollage.includes(ruta), `${ruta} ya está en el collage`);
});

test('las fotos existen, son copias WebP y pesan menos de 350 KB', () => {
  for (const { src } of fotos) {
    assert.match(src, /^\/assets\/Gaucho\/fotitos\/historia\/[\w-]+\.webp$/);
    assert.ok(existsSync(rutaEnElRepo(src)), `no existe ${src}`);
    assert.ok(statSync(rutaEnElRepo(src)).size < PESO_MAXIMO_DE_UNA_FOTO, `${src} pesa de más`);
  }
});

test('los videos existen, con póster .jpg liviano, y respetan el peso máximo', () => {
  for (const { src, poster } of videos) {
    assert.match(src, /^\/assets\/Gaucho\/videosDeLaWeb\/[\w-]+\.mp4$/);
    assert.ok(poster, `${src}: falta el póster`);
    assert.match(poster, /^\/assets\/Gaucho\/videosDeLaWeb\/[\w-]+\.jpg$/);
    assert.ok(existsSync(rutaEnElRepo(src)), `no existe ${src}`);
    assert.ok(existsSync(rutaEnElRepo(poster)), `no existe ${poster}`);
    assert.ok(statSync(rutaEnElRepo(poster)).size < PESO_MAXIMO_DE_UNA_FOTO, `${poster} pesa de más`);
    const pesoMaximo = src === VIDEO_DE_EL_ORIGEN ? PESO_MAXIMO_DE_EL_ORIGEN : PESO_MAXIMO_DE_UN_VIDEO;
    assert.ok(statSync(rutaEnElRepo(src)).size < pesoMaximo, `${src} pesa de más`);
  }
});

test('los videos son H.264 y arrancan sin bajarse enteros (faststart: moov antes que mdat)', () => {
  for (const { src } of videos) {
    const contenido = readFileSync(rutaEnElRepo(src));
    assert.ok(contenido.includes('avc1'), `${src} no es H.264`);
    assert.ok(contenido.indexOf('moov') < contenido.indexOf('mdat'), `${src} no tiene faststart`);
  }
});

test('están la precuela y "El Origen", y el documental va como foto con link a YouTube', () => {
  const rutasDeLosVideos = videos.map((video) => video.src);
  assert.ok(rutasDeLosVideos.includes('/assets/Gaucho/videosDeLaWeb/historia_precuela_el_origen.mp4'));
  assert.ok(rutasDeLosVideos.includes(VIDEO_DE_EL_ORIGEN));
  const documental = fotos.find((foto) => foto.url?.includes('youtube.com/watch?v=jlnoMtGMSz4'));
  assert.ok(documental, 'falta el documental');
});
