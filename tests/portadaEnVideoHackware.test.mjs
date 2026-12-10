// Portada en video de Hackware. Spec: specs/portadaEnVideoHackware.md
// El HTML se prueba construido (dist/, lo genera `npm run build`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { cargarPaginaDeVideos } from './paginaFalsaDeVideos.mjs';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const html = readFileSync(join(RAIZ_DEL_REPO, 'dist', 'index.html'), 'utf8');
const script = readFileSync(join(RAIZ_DEL_REPO, 'src', 'scripts', 'portadasEnVideo.js'), 'utf8');

const RUTA_DEL_VIDEO = '/assets/Gaucho/videosDeLaWeb/hackware_portada.mp4';
const PESO_MAXIMO = 3 * 1024 * 1024;

test('Hackware muestra el video en la tarjeta lateral y en la grilla, mudo y en loop', () => {
  const etiquetas = html.match(/<video[^>]*hackware_portada[^>]*>/g) ?? [];
  assert.equal(etiquetas.length, 2);
  for (const etiqueta of etiquetas) {
    for (const atributo of ['muted', 'loop', 'playsinline', 'preload="none"', 'poster=', 'aria-label=']) {
      assert.ok(etiqueta.includes(atributo), `falta ${atributo}`);
    }
    assert.ok(!etiqueta.includes('autoplay'), 'lo arranca el script, para respetar el movimiento reducido');
  }
});

test('el video publicado es liviano y no tiene audio', () => {
  const ruta = join(RAIZ_DEL_REPO, 'public', RUTA_DEL_VIDEO);
  assert.ok(existsSync(ruta));
  assert.ok(statSync(ruta).size < PESO_MAXIMO);
  assert.ok(!readFileSync(ruta).includes('soun'), 'el mp4 trae una pista de audio');
});

test('arranca solo al estar a la vista y nunca con movimiento reducido', () => {
  assert.match(script, /pidioMovimientoReducido\(\)/);
  assert.match(script, /IntersectionObserver/);
  assert.match(script, /\.pause\(\)/);
});

test('LABITCONF muestra su video en las dos tarjetas, con botón de sonido', () => {
  assert.equal((html.match(/<video(?=[^>]*data-portada-en-video)[^>]*labitconf_portada[^>]*>/g) ?? []).length, 2);
  // El botón va pegado al video: así se cuenta el de LABITCONF y no el de otra portada.
  assert.equal((html.match(/<video[^>]*labitconf_portada[^>]*><\/video>\s*<button[^>]*data-sonido-de-portada/g) ?? []).length, 2);
  assert.match(html, /<button[^>]*aria-label="Activar sonido"/);
});

test('el video de LABITCONF es liviano y conserva el audio', () => {
  const ruta = join(RAIZ_DEL_REPO, 'public', '/assets/Gaucho/videosDeLaWeb/labitconf_portada.mp4');
  assert.ok(statSync(ruta).size < PESO_MAXIMO);
  assert.ok(readFileSync(ruta).includes('soun'), 'falta la pista de audio');
});

test('al activar el sonido arranca de cero y al salir de pantalla vuelve a mudo', () => {
  assert.match(script, /currentTime = 0/);
  assert.match(script, /ponerSonido\(video, false\)/);
});

test('al activar el sonido de una portada se pausa el video del CV y enmudece la otra', async () => {
  const { videoDelCv, labitconf, otroLabitconf } = await cargarPaginaDeVideos();
  videoDelCv.play();
  labitconf.boton.click();
  assert.equal(videoDelCv.paused, true);
  otroLabitconf.boton.click();
  assert.equal(labitconf.muted, true);
  assert.equal(otroLabitconf.muted, false);
});

test('las portadas mudas en loop no cortan nada', async () => {
  const { videoDelCv, labitconf, otroLabitconf, hackware, ponerALaVista } = await cargarPaginaDeVideos();
  videoDelCv.play();
  [labitconf, otroLabitconf, hackware].forEach((portada) => ponerALaVista(portada, true));
  assert.equal(videoDelCv.paused, false);

  videoDelCv.pause();
  labitconf.boton.click();
  hackware.pause();
  hackware.play();
  assert.equal(labitconf.muted, false);
});

test('con movimiento reducido, silenciar una portada la pausa', async () => {
  const { labitconf } = await cargarPaginaDeVideos({ movimientoReducido: true });
  labitconf.boton.click();
  assert.equal(labitconf.paused, false);
  labitconf.boton.click();
  assert.equal(labitconf.muted, true);
  assert.equal(labitconf.paused, true);
});

test('sin movimiento reducido, silenciar una portada la deja en loop', async () => {
  const { labitconf } = await cargarPaginaDeVideos();
  labitconf.boton.click();
  labitconf.boton.click();
  assert.equal(labitconf.muted, true);
  assert.equal(labitconf.paused, false);
});

// Wallbit no tiene tarjeta lateral (MisLaburos.astro), así que aparece una sola vez: en la grilla.
test('Wallbit muestra su video en su tarjeta de la grilla, con botón de sonido', () => {
  assert.equal((html.match(/<video[^>]*wallbit_portada[^>]*><\/video>\s*<button[^>]*data-sonido-de-portada/g) ?? []).length, 1);
  // Dos de LABITCONF y uno de Wallbit: ninguna otra portada tiene sonido.
  assert.equal((html.match(/<button[^>]*data-sonido-de-portada[^>]*>/g) ?? []).length, 3);
});

test('el video de Wallbit es liviano y conserva el audio, con su imagen de portada', () => {
  const carpeta = join(RAIZ_DEL_REPO, 'public', 'assets', 'Gaucho', 'videosDeLaWeb');
  const ruta = join(carpeta, 'wallbit_portada.mp4');
  assert.ok(statSync(ruta).size < PESO_MAXIMO);
  assert.ok(readFileSync(ruta).includes('soun'), 'falta la pista de audio');
  assert.ok(existsSync(join(carpeta, 'wallbit_portada.jpg')));
});
