// Spec: specs/contextoYFondosDeGaucho.md (sección "Copia liviana de la oficina").
// El original de la oficina (PNG de 7424x6552, ~62 MB) no se sirve en la web: el tile de la videollamada usa una copia
// de ~1600 px y el hero usa su copia WebP. Estos tests protegen que nadie vuelva a apuntar al original.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { laburos } from '../src/data/laburos.js';
import { fondosDeGaucho } from '../src/data/fondosDeGaucho.js';
import { escenarioDelHero, fotoDeLaLlamada } from '../src/data/fotosDelEscenario.js';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUTA_DEL_ORIGINAL = '/assets/Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera.png';
const RUTA_DE_LA_COPIA_WEBP = '/assets/Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera_web.webp';
const RUTA_DE_LA_COPIA = '/assets/Gaucho/fondosVideollamada/gaucho_fondo_oficina_web.jpg';
const TOPE_DE_PESO_EN_BYTES = 1024 * 1024; // 1 MB
const MEDIDAS_DEL_ORIGINAL = { ancho: 7424, alto: 6552 };

/** Lee ancho y alto de un JPEG recorriendo sus marcadores hasta el SOF (sin dependencias). */
function leerMedidasDeJpeg(rutaEnDisco) {
  const bytes = readFileSync(rutaEnDisco);
  let posicion = 2; // salta el marcador de inicio FFD8
  while (posicion < bytes.length) {
    const marcador = bytes[posicion + 1];
    const largoDelBloque = bytes.readUInt16BE(posicion + 2);
    const esInicioDeFrame = marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador);
    if (esInicioDeFrame) return { alto: bytes.readUInt16BE(posicion + 5), ancho: bytes.readUInt16BE(posicion + 7) };
    posicion += 2 + largoDelBloque;
  }
  throw new Error('JPEG sin marcador SOF');
}

const rutaDeLaCopiaEnDisco = join(RAIZ_DEL_REPO, RUTA_DE_LA_COPIA.slice(1));

test('la copia liviana de la oficina existe y pesa menos de 1 MB', () => {
  assert.ok(existsSync(rutaDeLaCopiaEnDisco), `falta ${RUTA_DE_LA_COPIA}: correr python scripts/generarCopiasLivianas.py`);
  assert.ok(statSync(rutaDeLaCopiaEnDisco).size < TOPE_DE_PESO_EN_BYTES, 'la copia pesa demasiado');
});

test('la copia liviana mantiene la proporción del original (tolerancia 0,5%)', () => {
  const { ancho, alto } = leerMedidasDeJpeg(rutaDeLaCopiaEnDisco);
  const proporcionDelOriginal = MEDIDAS_DEL_ORIGINAL.ancho / MEDIDAS_DEL_ORIGINAL.alto;
  assert.ok(Math.abs(ancho / alto - proporcionDelOriginal) / proporcionDelOriginal < 0.005, `${ancho}x${alto} deforma la foto`);
  assert.ok(ancho >= 1400 && ancho <= 1800, `se esperaban ~1600 px de ancho y tiene ${ancho}`);
});

test('el catálogo de fondos apunta a la copia liviana y su tamanoDeLaImagen es el real', () => {
  const oficina = fondosDeGaucho.find((fondo) => fondo.id === 'oficina');
  assert.equal(oficina.src, RUTA_DE_LA_COPIA);
  assert.deepEqual(oficina.tamanoDeLaImagen, leerMedidasDeJpeg(rutaDeLaCopiaEnDisco));
});

test('ningún fondo ni el hero ni la llamada sirven el original de 62 MB', () => {
  for (const fondo of fondosDeGaucho) assert.notEqual(fondo.src, RUTA_DEL_ORIGINAL, `fondo ${fondo.id}`);
  assert.notEqual(escenarioDelHero.centro.src, RUTA_DEL_ORIGINAL);
  assert.notEqual(fotoDeLaLlamada.src, RUTA_DEL_ORIGINAL);
});

test('la tarjeta "React BA" usa la foto liviana de la meetup', () => {
  const reactBa = laburos.find((laburo) => laburo.nombre === 'React BA');
  assert.equal(reactBa.foto, '/assets/Gaucho/fotitos/eventos/react_ba_gaucho_frente_al_publico_web.webp');
  assert.doesNotMatch(reactBa.textoAlternativo, /no es de la meetup/);
  const rutaEnDisco = join(RAIZ_DEL_REPO, reactBa.foto.slice(1));
  assert.ok(existsSync(rutaEnDisco), 'falta la foto de la meetup');
  assert.ok(statSync(rutaEnDisco).size < TOPE_DE_PESO_EN_BYTES);
});

test('ningún laburo sirve el original de 62 MB', () => {
  for (const laburo of laburos) assert.notEqual(laburo.foto, RUTA_DEL_ORIGINAL, laburo.nombre);
});

// Spec: specs/despliegueVercel.md. Esta prueba mira la web ya construida: corre si existe dist/ (tras `npx astro build`).
test('la web construida (dist) no contiene ni referencia el original de 62 MB', () => {
  const carpetaDist = join(RAIZ_DEL_REPO, 'dist');
  if (!existsSync(carpetaDist)) return; // sin build no hay nada que revisar
  const nombreDelOriginal = RUTA_DEL_ORIGINAL.split('/').pop();
  const archivos = readdirSync(carpetaDist, { recursive: true, withFileTypes: true }).filter((entrada) => entrada.isFile());
  for (const archivo of archivos) {
    assert.notEqual(archivo.name, nombreDelOriginal, 'dist contiene el original');
    if (/\.(html|js|css|json)$/.test(archivo.name)) {
      const contenido = readFileSync(join(archivo.parentPath, archivo.name), 'utf8');
      assert.ok(!contenido.includes(nombreDelOriginal), `${archivo.name} referencia el original`);
    }
  }
});
