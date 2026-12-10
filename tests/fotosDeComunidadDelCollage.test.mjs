// Spec: specs/recortesDeAssets.md (sección "Collage de la portada: 4 fotos de Gaucho con la comunidad").
// Las 4 fotos de los costados de la portada son fotos reales de Gaucho con gente.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escenarioDelHero } from '../src/data/fotosDelEscenario.js';

const RAIZ_DEL_REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const CARPETA_DE_COMUNIDAD = '/assets/Gaucho/fotitos/comunidad/';
const PESO_MAXIMO_EN_BYTES = 350 * 1024;

const fotosDeLosCostados = [...escenarioDelHero.izquierda, ...escenarioDelHero.derecha];

test('las 4 fotos de los costados de la portada son de Gaucho con la comunidad', () => {
  assert.deepEqual(fotosDeLosCostados.map(({ src }) => src.replace(CARPETA_DE_COMUNIDAD, '')), [
    'gaucho_con_equipo_de_hackware_web.webp',
    'gaucho_en_la_charla_de_react_ba_web.webp',
    'gaucho_con_la_meetup_de_opencode_web.webp',
    'gaucho_en_brazos_en_hackware_web.webp',
  ]);
});

test('cada foto es liviana, está publicada y su texto alternativo nombra a Gaucho', () => {
  for (const { src, alt } of fotosDeLosCostados) {
    const rutaEnDisco = join(RAIZ_DEL_REPO, src.slice(1));
    assert.ok(existsSync(rutaEnDisco), `falta ${src}`);
    assert.ok(statSync(rutaEnDisco).size < PESO_MAXIMO_EN_BYTES, `${src} pesa demasiado`);
    assert.ok(existsSync(join(RAIZ_DEL_REPO, 'public', src.slice(1))), `falta la copia de ${src} en public/`);
    assert.match(alt, /Gaucho/);
  }
});

test('la portada aplica el encuadre propio a las fotos de los costados', () => {
  const componente = readFileSync(join(RAIZ_DEL_REPO, 'src', 'components', 'Hero.astro'), 'utf8');
  assert.equal(componente.match(/style=\{foto\.encuadre && `object-position: \$\{foto\.encuadre\}`\}/g)?.length, 2);
});
