// Tests del despliegue en Vercel (specs: specs/despliegueVercel.md y specs/migracionAstro.md).
// Desde el 28/11/2026 la web es un proyecto Astro en la raíz: Vercel corre `npm run build` y publica `dist/`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const RUTA_DE_LA_PAGINA_CONSTRUIDA = join(RAIZ_DEL_REPO, 'dist', 'index.html');

/** Lee las reglas de .vercelignore (sin comentarios ni líneas vacías). */
function leerReglasDeVercelignore() {
  const ruta = join(RAIZ_DEL_REPO, '.vercelignore');
  if (!existsSync(ruta)) return [];
  return readFileSync(ruta, 'utf8').split(/\r?\n/).map((linea) => linea.trim()).filter((linea) => linea && !linea.startsWith('#'));
}

/**
 * Devuelve las rutas (desde la raíz del repo) de los archivos de origen de todas las imágenes locales
 * que usa la página construida:
 *  - /assets/X  -> assets/X   (las fotos originales; antes del build se copian a public/assets)
 *  - /icono.png -> public/icono.png
 */
function archivosQueUsaLaPagina() {
  assert.ok(existsSync(RUTA_DE_LA_PAGINA_CONSTRUIDA), 'falta dist/index.html: correr `npm run build` antes de los tests');
  const html = readFileSync(RUTA_DE_LA_PAGINA_CONSTRUIDA, 'utf8');
  const absolutas = [...html.matchAll(/(?:src|href)="(\/(?!\/)[^"]+)"/g)].map((m) => m[1]);
  return absolutas
    .filter((ruta) => /\.(png|jpe?g|ico|svg|webp|gif)$/i.test(ruta))
    .map((ruta) => (ruta.startsWith('/assets/') ? ruta.slice(1) : `public${ruta}`));
}

/** Una regla simple (carpeta o archivo, con comodín *) ¿deja afuera esta ruta? */
function laReglaIgnoraLaRuta(regla, ruta) {
  const sinBarraFinal = regla.replace(/\/$/, '');
  const patron = new RegExp(`^${sinBarraFinal.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}(/|$)`);
  return patron.test(ruta);
}

/** Comprueba que cada carpeta y archivo de la ruta existe con las mayúsculas EXACTAS (Vercel corre en Linux). */
function existeConMayusculasExactas(rutaDesdeLaRaiz) {
  let carpetaActual = RAIZ_DEL_REPO;
  for (const segmento of rutaDesdeLaRaiz.split('/')) {
    if (!readdirSync(carpetaActual).includes(segmento)) return false;
    carpetaActual = join(carpetaActual, segmento);
  }
  return true;
}

test('todas las rutas de la página coinciden en mayúsculas con los archivos reales (Linux distingue)', () => {
  const archivos = archivosQueUsaLaPagina();
  assert.ok(archivos.length >= 15);
  for (const archivo of archivos) {
    assert.ok(existeConMayusculasExactas(archivo), `${archivo}: las mayúsculas no coinciden con el archivo real, daría 404 en Vercel`);
  }
});

test('vercel.json ya no redirige la raíz a /webGaucho/: la página sale en "/"', () => {
  const ruta = join(RAIZ_DEL_REPO, 'vercel.json');
  // Sin vercel.json también está bien: Vercel detecta Astro solo
  if (!existsSync(ruta)) return;
  const { redirects = [], rewrites = [] } = JSON.parse(readFileSync(ruta, 'utf8'));
  const textoDeLaConfiguracion = JSON.stringify({ redirects, rewrites });
  assert.ok(!textoDeLaConfiguracion.includes('webGaucho'), 'vercel.json todavía apunta a la carpeta webGaucho/, que ya no existe');
  assert.ok(!redirects.some((r) => r.source === '/'), 'la raíz "/" no debe redirigir a ningún lado');
});

test('.vercelignore deja afuera notas, docs, tests y videos pesados', () => {
  const reglas = leerReglasDeVercelignore();
  for (const queDebeIgnorar of ['docs/notasDeMavi.md', 'specs/webGaucho.md', 'tests/webGaucho.test.mjs', 'tools/recortarAssets.py',
    'assets/Gaucho/videitos/gaucho_youtube_el_robot_de_los_80s_que_cobro_vida.mp4', 'CLAUDE.md']) {
    assert.ok(reglas.some((regla) => laReglaIgnoraLaRuta(regla, queDebeIgnorar)), `.vercelignore debería ignorar ${queDebeIgnorar}`);
  }
});

test('.vercelignore NO ignora nada de lo que usa la página', () => {
  const reglas = leerReglasDeVercelignore();
  const archivos = archivosQueUsaLaPagina();
  assert.ok(archivos.length >= 15, `se esperaban al menos 15 imágenes, hay ${archivos.length}`);
  for (const archivo of archivos) {
    assert.ok(existsSync(join(RAIZ_DEL_REPO, archivo)), `la página usa ${archivo} pero no existe`);
    const regla = reglas.find((r) => laReglaIgnoraLaRuta(r, archivo));
    assert.equal(regla, undefined, `${archivo} lo usa la página pero lo ignora la regla "${regla}"`);
  }
});

test('.vercelignore NO ignora lo que necesita el build de Astro', () => {
  const reglas = leerReglasDeVercelignore();
  const necesarios = ['package.json', 'package-lock.json', 'astro.config.mjs', 'src/pages/index.astro', 'src/styles/global.css',
    'public/favicon.ico', 'scripts/sincronizarAssets.mjs', 'assets/Gaucho/fotitos', 'assets/Gaucho/cvFalso/gaucho_bikini_cv_falso.png'];
  for (const archivo of necesarios) {
    const regla = reglas.find((r) => laReglaIgnoraLaRuta(r, archivo));
    assert.equal(regla, undefined, `${archivo} lo necesita el build pero lo ignora la regla "${regla}"`);
  }
});
