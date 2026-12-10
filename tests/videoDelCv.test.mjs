// Video del CV arriba de la grilla de laburos. Spec: specs/videoDelCv.md
// El HTML se prueba construido (dist/, lo genera `npm run build`) y el CSS desde su fuente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { cargarPaginaDeVideos } from './paginaFalsaDeVideos.mjs';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...partes) => readFileSync(join(RAIZ_DEL_REPO, ...partes), 'utf8');
const html = leer('dist', 'index.html');
const css = leer('src', 'styles', 'global.css');

const FRASE = 'Antes de que me preguntes por mi CV mira este video:';
const RUTA_DEL_VIDEO = '/assets/Gaucho/videosDeLaWeb/gaucho_cv_web.mp4';
const RUTA_DE_LA_PORTADA = '/assets/Gaucho/videosDeLaWeb/gaucho_cv_portada.jpg';
const PESO_MAXIMO_DEL_VIDEO = 4 * 1024 * 1024;

test('la frase y el video van en "Mis laburos", inmediatamente arriba de la grilla', () => {
  const orden = ['id="cinta"', FRASE, RUTA_DEL_VIDEO, 'Cuatro laburos,', 'class="features"'];
  let anterior = -1;
  for (const marca of orden) {
    const posicion = html.indexOf(marca);
    assert.ok(posicion > anterior, `"${marca}" falta o está fuera de orden`);
    anterior = posicion;
  }
});

test('el video tiene controles, portada y no arranca solo', () => {
  const etiqueta = html.match(/<video[^>]*gaucho_cv_web[^>]*>/)?.[0] ?? '';
  for (const atributo of ['controls', 'playsinline', 'preload="metadata"', `poster="${RUTA_DE_LA_PORTADA}"`]) {
    assert.ok(etiqueta.includes(atributo), `falta ${atributo}`);
  }
  assert.ok(!etiqueta.includes('autoplay'));
});

test('el video y su portada se publican y el video es liviano', () => {
  for (const ruta of [RUTA_DEL_VIDEO, RUTA_DE_LA_PORTADA]) {
    assert.ok(existsSync(join(RAIZ_DEL_REPO, 'public', ruta)), `falta public${ruta}`);
  }
  assert.ok(statSync(join(RAIZ_DEL_REPO, 'public', RUTA_DEL_VIDEO)).size < PESO_MAXIMO_DEL_VIDEO);
});

test('hace un zoom in leve con el scroll, salvo con movimiento reducido', () => {
  const sinMovimientoReducido = css.slice(css.indexOf('/* Video del CV'));
  assert.match(sinMovimientoReducido, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.video-del-cv video\s*\{[^}]*animation-timeline:\s*view\(\)/);
  assert.match(css, /@keyframes zoom-del-video\s*\{[^}]*scale\(0\.9\)/);
});

test('al darle play al video del CV con sonido, enmudece la portada que estaba sonando', async () => {
  const { videoDelCv, labitconf } = await cargarPaginaDeVideos();
  labitconf.boton.click();
  videoDelCv.play();
  assert.equal(labitconf.muted, true);
  assert.equal(videoDelCv.paused, false);
});

test('si el video del CV está mudo no corta nada, y al activarle el sonido sí', async () => {
  const { videoDelCv, labitconf } = await cargarPaginaDeVideos();
  videoDelCv.muted = true;
  labitconf.boton.click();
  videoDelCv.muted = false; // todavía en pausa: no suena
  assert.equal(labitconf.muted, false);

  videoDelCv.muted = true;
  videoDelCv.paused = false; // andando mudo
  videoDelCv.muted = false;
  assert.equal(labitconf.muted, true);
});

test('el video del CV se pausa al salir de pantalla y no arranca solo al volver', async () => {
  const { videoDelCv, ponerALaVista } = await cargarPaginaDeVideos();
  videoDelCv.play();
  ponerALaVista(videoDelCv, false);
  assert.equal(videoDelCv.paused, true);
  ponerALaVista(videoDelCv, true);
  assert.equal(videoDelCv.paused, true);
});

test('el video del CV entra en pantallas bajas (celu apaisado) sin deformarse ni dejar bandas', () => {
  const regla = css.match(/\.video-del-cv video\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(regla, /max-height:\s*80svh/);
  // El ancho acompaña al tope de alto con la proporción del video: así la caja no queda más ancha que la imagen.
  assert.match(regla, /width:\s*min\(100%,\s*calc\(80svh \* 1148 \/ 874\)\)/);
  assert.match(regla, /height:\s*auto/);
  assert.match(regla, /margin:\s*0 auto/);
});
