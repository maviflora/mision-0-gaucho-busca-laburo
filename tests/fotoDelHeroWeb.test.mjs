// Spec: specs/recortesDeAssets.md (sección "Foto del hero para la web").
// Desde 10/12/2026 la portada muestra un retrato real y nítido de Gaucho (archivoDeEventos, 03/09/2026) en una copia
// WebP liviana. El cartel de neón sigue en la llamada de la entrevista y en el CV.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escenarioDelHero, fotoDeLaLlamada } from '../src/data/fotosDelEscenario.js';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUTA_DEL_RETRATO = '/assets/Gaucho/fotitos/fotos/gaucho_retrato_ojos_encendidos_taller_web.webp';
const ANCHO_ESPERADO_EN_PX = 2048;
const PESO_MAXIMO_EN_BYTES = 300 * 1024; // el hero carga esta foto de entrada: tiene que ser liviana

/** Lee el ancho de un WebP con pérdida (bloque "VP8 "), sin dependencias: 14 bits a partir del byte 26. */
function leerAnchoDeWebp(rutaEnDisco) {
  const bytes = readFileSync(rutaEnDisco);
  assert.equal(bytes.toString('ascii', 12, 16), 'VP8 ', 'se esperaba un WebP con pérdida');
  return bytes.readUInt16LE(26) & 0x3fff;
}

test('la portada muestra el retrato nítido de Gaucho en una copia WebP de 2048 px y menos de 300 KB', () => {
  const { src } = escenarioDelHero.centro;
  assert.equal(src, RUTA_DEL_RETRATO);
  const rutaEnDisco = join(RAIZ_DEL_REPO, src.slice(1));
  assert.ok(existsSync(rutaEnDisco), `falta ${rutaEnDisco}: correr python tools/optimizarFotoDelHero.py`);
  assert.equal(leerAnchoDeWebp(rutaEnDisco), ANCHO_ESPERADO_EN_PX);
  assert.ok(statSync(rutaEnDisco).size < PESO_MAXIMO_EN_BYTES, 'la foto del hero pesa demasiado');
});

test('el texto alternativo de la portada describe la foto nueva (sin neón ni bandera)', () => {
  const { alt } = escenarioDelHero.centro;
  assert.match(alt, /Gaucho/);
  assert.match(alt, /ojos rojos/);
  assert.match(alt, /plantas/);
  assert.doesNotMatch(alt, /neón|bandera|Paisanos/i);
});

test('la llamada de la entrevista sigue usando la foto del cartel de neón', () => {
  assert.match(fotoDeLaLlamada.src, /gaucho_robot_cartel_neon_paisanos_bandera_web\.webp$/);
});

test('el encuadre propio del retrato se aplica solo a la portada, no a la sección de la comunidad', () => {
  const css = readFileSync(join(RAIZ_DEL_REPO, 'src', 'styles', 'global.css'), 'utf8');
  assert.match(css, /\[data-escenario="hero"\] \.expande-centro > img\s*\{[^}]*object-position:\s*\d+% \d+%/);
});

test('sin la foto (cargando o fallada), la portada queda oscura para que se lean la nav y la palabra GAUCHO', () => {
  const css = readFileSync(join(RAIZ_DEL_REPO, 'src', 'styles', 'global.css'), 'utf8');
  assert.match(css, /\[data-escenario="hero"\] \.expande-centro\s*\{[^}]*background:\s*var\(--gaucho-taller\)/);
  // El texto alternativo se encimaba con la nav: no se dibuja, pero el alt sigue para los lectores de pantalla
  assert.match(css, /\[data-escenario="hero"\] \.expande-centro > img\s*\{[^}]*color:\s*transparent/);
});

test('el navegador pide la foto de la portada con prioridad alta', () => {
  const componente = readFileSync(join(RAIZ_DEL_REPO, 'src', 'components', 'Hero.astro'), 'utf8');
  assert.match(componente, /<img src=\{centro\.src\}[^>]*fetchpriority="high"/);
});

test('la web publica la copia del retrato', () => {
  const rutaPublicada = join(RAIZ_DEL_REPO, 'public', RUTA_DEL_RETRATO.slice(1));
  assert.ok(existsSync(rutaPublicada), 'falta la copia en public/: correr node scripts/sincronizarAssets.mjs');
});
