// Tests de la segunda aparición de Gaucho y la chinita: el paseo "a upa" en el pie de la página
// (spec: specs/animacionesYEasterEggs.md, E6). La coreografía es una función pura; el HTML se mira ya construido.
// Correr con: node --test tests/paseoAUpa.test.mjs (necesita `npm run build` antes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { calcularEscenaDelPaseoAUpa, DURACION_DEL_PASEO_EN_MS, ALTURA_A_UPA_EN_PX } from '../src/scripts/logicaDelPaseoAUpa.js';
import { SPRITES_DEL_ENCUENTRO } from '../src/scripts/logicaDeEasterEggs.js';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...ruta) => readFileSync(join(RAIZ_DEL_REPO, ...ruta), 'utf8');
const html = existsSync(join(RAIZ_DEL_REPO, 'dist', 'index.html')) ? leer('dist', 'index.html') : '';
const css = leer('src', 'styles', 'global.css');

/** Todos los instantes de la escena, de a 50 ms. */
const INSTANTES = Array.from({ length: Math.floor(DURACION_DEL_PASEO_EN_MS / 50) + 1 }, (_, indice) => indice * 50);

test('paseo a upa: entran por la derecha, yendo hacia la izquierda, con Gaucho arriba de la chinita saludando', () => {
  const { chinita, gaucho } = calcularEscenaDelPaseoAUpa(0);
  assert.ok(chinita.posicionX > 100, 'arrancan fuera de pantalla, a la derecha');
  assert.equal(gaucho.posicionX, chinita.posicionX);
  assert.equal(gaucho.desplazamientoX, chinita.desplazamientoX);
  assert.equal(gaucho.altura, ALTURA_A_UPA_EN_PX);
  assert.equal(chinita.altura, 0);
  assert.equal(chinita.mirandoA, 'izquierda');
  assert.match(chinita.pose, /^camina[12]$/);
  assert.match(gaucho.pose, /^saluda[12]$/);
});

test('paseo a upa: la chinita frena de golpe y Gaucho sale volando, girando, más alto que donde iba sentado', () => {
  const vuelo = INSTANTES.map(calcularEscenaDelPaseoAUpa);
  assert.ok(vuelo.some(({ chinita }) => chinita.inclinacion < 0), 'la chinita se inclina al frenar');
  assert.ok(vuelo.some(({ gaucho }) => gaucho.altura > ALTURA_A_UPA_EN_PX), 'Gaucho sube en el aire');
  assert.ok(vuelo.some(({ gaucho }) => gaucho.inclinacion < -90 && gaucho.altura > 0), 'Gaucho da una vuelta');
});

test('paseo a upa: Gaucho aterriza parado adelante de la chinita y saluda como si nada', () => {
  const caido = calcularEscenaDelPaseoAUpa(4500);
  assert.equal(caido.gaucho.altura, 0);
  assert.equal(caido.gaucho.inclinacion, 0);
  assert.ok(caido.gaucho.desplazamientoX < caido.chinita.desplazamientoX, 'quedó más a la izquierda que ella');
  assert.match(caido.gaucho.pose, /^saluda[12]$/);
  assert.equal(caido.chinita.pose, 'frente');
});

test('paseo a upa: la chinita lo pasa a buscar, él vuelve a subirse y se van por la izquierda', () => {
  const yendose = calcularEscenaDelPaseoAUpa(DURACION_DEL_PASEO_EN_MS - 500);
  assert.equal(yendose.gaucho.altura, ALTURA_A_UPA_EN_PX);
  assert.equal(yendose.gaucho.desplazamientoX, yendose.chinita.desplazamientoX);
  const alFinal = calcularEscenaDelPaseoAUpa(DURACION_DEL_PASEO_EN_MS);
  assert.ok(alFinal.terminada);
  assert.ok(alFinal.chinita.posicionX < 0);
});

test('paseo a upa: sin saltos bruscos, nadie bajo el piso y solo poses que existen en los sprites', () => {
  let anterior = calcularEscenaDelPaseoAUpa(0);
  for (const instante of INSTANTES) {
    const escena = calcularEscenaDelPaseoAUpa(instante);
    for (const nombre of ['chinita', 'gaucho']) {
      assert.ok(SPRITES_DEL_ENCUENTRO[nombre].poses[escena[nombre].pose], `pose inexistente a los ${instante} ms`);
      assert.ok(escena[nombre].altura >= 0, `${nombre} bajo el piso a los ${instante} ms`);
      assert.ok(Math.abs(escena[nombre].altura - anterior[nombre].altura) <= 25, `${nombre} se teletransporta en alto a los ${instante} ms`);
      assert.ok(Math.abs(escena[nombre].desplazamientoX - anterior[nombre].desplazamientoX) <= 20, `${nombre} se teletransporta de costado a los ${instante} ms`);
    }
    anterior = escena;
  }
});

test('HTML: el paseo vive en el pie, es decorativo, no agrega textos y el primer encuentro sigue igual', () => {
  const pie = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
  const paseo = pie.match(/<div[^>]*id="paseo-a-upa"[^>]*>/)?.[0] ?? '';
  assert.match(paseo, /aria-hidden="true"/);
  assert.match(pie, /data-integrante="chinita"/);
  assert.match(pie, /data-integrante="gaucho"/);
  const contenidoDelPaseo = pie.slice(pie.indexOf('id="paseo-a-upa"'), pie.indexOf('class="pie-final"'));
  assert.equal(contenidoDelPaseo.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, '').replace(/^[^>]*>/, '').replace(/<div\s*$/, '').trim(), '');
  assert.match(html, /id="paso-del-omnibot"/);
});

test('CSS: el paseo no intercepta clics, no genera scroll horizontal y solo existe si se aceptan animaciones', () => {
  const regla = css.match(/\.paseo-a-upa\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(regla, /display:\s*none/);
  assert.match(regla, /pointer-events:\s*none/);
  assert.match(regla, /overflow-x:\s*clip/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.paseo-a-upa \{ display: block; \}/);
});

test('JS: el paseo arranca al ver su propia pista del pie y respeta el movimiento reducido', () => {
  const script = leer('src', 'scripts', 'paseoAUpa.js');
  assert.match(script, /getElementById\('paseo-a-upa'\)/);
  assert.match(script, /IntersectionObserver/);
  assert.match(script, /pidioMovimientoReducido\(\)/);
});

// Pedido de Mavi: los easter eggs de Gaucho y la chinita (el encuentro y el paseo a upa) no tienen sonido.
test('los easter eggs de Gaucho y la chinita son mudos: ni audio, ni voz, ni vibración', () => {
  const ARCHIVOS_DE_LOS_EASTER_EGGS = [
    'components/EasterEggs.astro', 'components/PaseoAUpa.astro', 'scripts/easterEggs.js', 'scripts/logicaDeEasterEggs.js',
    'scripts/spritesDelEncuentro.js', 'scripts/paseoAUpa.js', 'scripts/logicaDelPaseoAUpa.js', 'scripts/utilidades.js',
  ];
  const MANERAS_DE_HACER_RUIDO = /AudioContext|new Audio\b|<audio|<video|createOscillator|speechSynthesis|SpeechSynthesisUtterance|\.play\(|\.(mp3|wav|ogg)\b|\.vibrate\(/;
  for (const archivo of ARCHIVOS_DE_LOS_EASTER_EGGS) {
    assert.doesNotMatch(leer('src', ...archivo.split('/')), MANERAS_DE_HACER_RUIDO, `${archivo} hace ruido`);
  }
});
