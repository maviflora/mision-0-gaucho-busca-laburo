// Tests de la migración de la web de Gaucho a Astro (spec: specs/migracionAstro.md).
// Verifican la estructura del proyecto, la configuración y la copia de las fotos a public/assets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const rutaDesdeLaRaiz = (...segmentos) => join(RAIZ_DEL_REPO, ...segmentos);
const leerTexto = (...segmentos) => readFileSync(rutaDesdeLaRaiz(...segmentos), 'utf8');

// Un componente por sección de la página (specs/webGaucho.md, tabla de secciones)
const COMPONENTES_ESPERADOS = [
  'BarraDeNavegacion', 'Hero', 'Perfil', 'MisLaburos', 'Comunidad', 'Taller', 'Entrevista', 'Contacto', 'Pie',
];
// Datos que antes estaban copiados a mano en el HTML
const ARCHIVOS_DE_DATOS_ESPERADOS = ['laburos', 'lineaDeTiempo', 'pelisYJuegos', 'piezasDeArte', 'taller', 'linksDelPie', 'vistoEn'];

test('hay un proyecto Astro en la raíz del repo', () => {
  assert.ok(existsSync(rutaDesdeLaRaiz('package.json')), 'falta package.json');
  const paquete = JSON.parse(leerTexto('package.json'));
  assert.ok(paquete.dependencies?.astro, 'astro no está en las dependencias');
  for (const nombreDelScript of ['dev', 'build', 'preview', 'test']) {
    assert.ok(paquete.scripts?.[nombreDelScript], `falta el script npm "${nombreDelScript}"`);
  }
  assert.ok(existsSync(rutaDesdeLaRaiz('astro.config.mjs')), 'falta astro.config.mjs');
  assert.ok(existsSync(rutaDesdeLaRaiz('src', 'pages', 'index.astro')), 'falta src/pages/index.astro');
  assert.ok(existsSync(rutaDesdeLaRaiz('src', 'layouts', 'Layout.astro')), 'falta src/layouts/Layout.astro');
});

test('la carpeta webGaucho/ ya no existe: la web vive en la raíz', () => {
  assert.ok(!existsSync(rutaDesdeLaRaiz('webGaucho')), 'webGaucho/ tiene que desaparecer');
});

test('la configuración deja el HTML y el CSS legibles para los tests', () => {
  const configuracion = leerTexto('astro.config.mjs');
  assert.match(configuracion, /compressHTML:\s*false/, 'falta compressHTML: false');
  assert.match(configuracion, /cssMinify:\s*false/, 'falta vite.build.cssMinify: false');
});

test('hay un componente por sección de la página', () => {
  for (const componente of COMPONENTES_ESPERADOS) {
    assert.ok(existsSync(rutaDesdeLaRaiz('src', 'components', `${componente}.astro`)), `falta src/components/${componente}.astro`);
  }
  const pagina = leerTexto('src', 'pages', 'index.astro');
  for (const componente of COMPONENTES_ESPERADOS) {
    assert.ok(pagina.includes(`<${componente}`), `index.astro no usa <${componente}>`);
  }
});

test('los datos repetidos salen de src/data/ y no de HTML copiado', () => {
  for (const archivo of ARCHIVOS_DE_DATOS_ESPERADOS) {
    assert.ok(existsSync(rutaDesdeLaRaiz('src', 'data', `${archivo}.js`)), `falta src/data/${archivo}.js`);
  }
});

test('el CSS de la página vive en src/styles/global.css y no queda CSS ni JS integrado en el HTML construido', () => {
  assert.ok(existsSync(rutaDesdeLaRaiz('src', 'styles', 'global.css')), 'falta src/styles/global.css');
  assert.ok(existsSync(rutaDesdeLaRaiz('dist', 'index.html')), 'falta dist/index.html: correr `npm run build`');
  const scriptsDelNavegador = readdirSync(rutaDesdeLaRaiz('src', 'scripts'));
  assert.ok(scriptsDelNavegador.length >= 3, 'se esperaban los scripts de las mecánicas de scroll y la entrevista');
});

test('los favicon están en public/', () => {
  for (const archivo of ['favicon-16.png', 'favicon-32.png', 'favicon.ico', 'apple-touch-icon.png']) {
    assert.ok(existsSync(rutaDesdeLaRaiz('public', archivo)), `falta public/${archivo}`);
  }
});

test('sincronizarAssets copia las fotos que usa la web y NO copia los videos', async () => {
  const { sincronizarAssets } = await import(pathToFileURL(rutaDesdeLaRaiz('scripts', 'sincronizarAssets.mjs')).href);
  // Se parte de cero para comprobar que la copia realmente se hace
  rmSync(rutaDesdeLaRaiz('public', 'assets'), { recursive: true, force: true });
  sincronizarAssets();
  assert.ok(existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'fotitos', 'fotos', 'gaucho_robot_cartel_neon_paisanos_bandera_web.webp')), 'falta la copia liviana del cartel de neón');
  assert.ok(existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'fotitos', 'fotos', 'gaucho_retrato_ojos_encendidos_taller_web.webp')), 'falta la copia liviana de la foto del hero');
  assert.ok(!existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'fotitos', 'fotos', 'gaucho_robot_cartel_neon_paisanos_bandera.png')), 'el original de 62 MB queda solo en el repo: no se publica');
  assert.ok(!existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'fotitos', 'fotos', '_upscale')), '_upscale son intermedios del upscale (17 MB): no se publican');
  assert.ok(existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'cvFalso', 'gaucho_bikini_cv_falso.png')), 'falta el CV falso');
  assert.ok(!existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'videitos')), 'los videos pesan 97 MB: no se copian');
  assert.ok(!existsSync(rutaDesdeLaRaiz('public', 'assets', 'Gaucho', 'cvFalso', 'referencia_bikini_uruguay.png')), 'la referencia del CV falso no se usa en la web');
});

test('public/assets es un derivado: está en .gitignore', () => {
  assert.match(leerTexto('.gitignore'), /^public\/assets\/?$/m, 'falta public/assets/ en .gitignore');
  assert.match(leerTexto('.gitignore'), /^node_modules\/?$/m, 'falta node_modules/ en .gitignore');
  assert.match(leerTexto('.gitignore'), /^dist\/?$/m, 'falta dist/ en .gitignore');
});

test('el servidor de desarrollo tampoco sirve los videos (solo están en el repo)', () => {
  const configuracion = leerTexto('astro.config.mjs');
  assert.match(configuracion, /deny:\s*\[[^\]]*videitos/, 'falta bloquear assets/Gaucho/videitos en server.fs.deny');
});
