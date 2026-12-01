// Tests del mazo de figuritas de "Comunidad e historia" (spec: specs/figuritasComunidad.md).
// El HTML se prueba ya construido (dist/index.html, lo genera `npm run build`).
import { test as testDeNode } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// PAUSADAS el 01/12/2026 (pedido de Mavi): la web volvió a mostrar imágenes y por ahora no usa el mazo de figuritas.
// El mazo (src/data/figuritas.js, public/figuritas/, el componente y el CSS archivados en docs/designKits/archivo/web108Supply/)
// se conserva para usarlo después: al reponerlo, quitar el `skip` de abajo.
const MOTIVO_DE_LA_PAUSA = 'figuritas pausadas el 01/12/2026: la web usa imágenes (ver specs/figuritasComunidad.md)';
const test = (nombre, funcion) => testDeNode(nombre, { skip: MOTIVO_DE_LA_PAUSA }, funcion);

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const html = readFileSync(join(RAIZ_DEL_REPO, 'dist', 'index.html'), 'utf8');
const css = readFileSync(join(RAIZ_DEL_REPO, 'src', 'styles', 'global.css'), 'utf8');
const CANTIDAD_DE_FIGURITAS = 11;
const PESO_MAXIMO_EN_BYTES = 300 * 1024;
const URL_DEL_TWEET_DE_WALLBIT = 'https://x.com/wallbit_app/status/2125209070684565757';

const HEX_DE_LA_PALETA = [
  '#0B0F14', '#0A2B46', '#133A51', '#F4E2C4', '#E8C69D', '#F3462E', '#FF6A55',
  '#EAA540', '#74ACDF', '#F28409', '#523823', '#000320',
];

const seccion = html.slice(html.indexOf('id="comunidad"'), html.indexOf('id="taller"'));
const figuritasEnHtml = seccion.match(/<article[^>]*class="[^"]*\bfigurita\b[^"]*"[\s\S]*?<\/article>/g) ?? [];

test('el mazo tiene las 11 figuritas, con su imagen WebP liviana y existente', () => {
  assert.equal(figuritasEnHtml.length, CANTIDAD_DE_FIGURITAS);
  const imagenes = seccion.match(/<img\b[^>]*>/g) ?? [];
  assert.equal(imagenes.length, CANTIDAD_DE_FIGURITAS, 'una imagen por figurita');
  for (const etiqueta of imagenes) {
    const ruta = etiqueta.match(/src="([^"]+)"/)?.[1];
    assert.match(ruta, /^\/figuritas\/figurita\d{2}\.webp$/, `ruta inesperada: ${ruta}`);
    const archivo = join(RAIZ_DEL_REPO, 'public', ruta);
    assert.ok(existsSync(archivo), `no existe ${ruta}`);
    assert.ok(statSync(archivo).size < PESO_MAXIMO_EN_BYTES, `${ruta} pesa demasiado para la web`);
    assert.match(etiqueta, /alt="[^"]{20,}"/, `imagen sin alt descriptivo: ${ruta}`);
    assert.match(etiqueta, /width="\d+"/);
    assert.match(etiqueta, /height="\d+"/);
    assert.match(etiqueta, /loading="lazy"/);
  }
});

test('el contenido sale de src/data y conserva los textos y links reales', async () => {
  const { figuritas } = await import(pathToFileURL(join(RAIZ_DEL_REPO, 'src', 'data', 'figuritas.js')).href);
  assert.equal(figuritas.length, CANTIDAD_DE_FIGURITAS);
  const escapar = (texto) => texto.replaceAll('&', '&amp;');
  for (const figurita of figuritas) {
    assert.ok(seccion.includes(figurita.titulo), `falta ${figurita.titulo}`);
    assert.ok(seccion.includes(figurita.linea), `falta la línea de ${figurita.titulo}`);
    if (figurita.url) assert.ok(seccion.includes(escapar(figurita.url)), `falta el link de ${figurita.titulo}`);
  }
  for (const dato of ['Gaucho: El Origen', 'Gauchomentary', 'Gaucho Adventures', 'San Gaucho', 'Facundo Burgos', 'GauchoStudio']) {
    assert.ok(seccion.includes(dato), `falta ${dato}`);
  }
});

test('las piezas que Mavi sacó del mazo (30/11/2026) no aparecen', () => {
  // Gaucho: El Origen como hito, Gaucho Adventures como hito y portada, Gauchomentary como doc, Misión Despertar, Press start y Do it for him
  assert.ok(!seccion.includes('Misión Despertar'));
  assert.ok(!seccion.includes('Press start'));
  assert.ok(!seccion.includes('Do it for him'));
  assert.ok(!seccion.includes('thecualcaexperience'));
  assert.equal((seccion.match(/<h3 class="dorso-titulo">Gaucho Adventures<\/h3>/g) ?? []).length, 1, 'Gaucho Adventures va una sola vez (el juego)');
  assert.equal((seccion.match(/<h3 class="dorso-titulo">Gaucho: El Origen\.?<\/h3>/g) ?? []).length, 1, 'El Origen va una sola vez (la peli)');
  assert.equal((seccion.match(/<h3 class="dorso-titulo">Gauchomentary[^<]*<\/h3>/g) ?? []).length, 1, 'Gauchomentary va una sola vez (el hito)');
});

test('la última figurita es la de Wallbit y enlaza al tweet de Wallbit', () => {
  const wallbit = figuritasEnHtml[CANTIDAD_DE_FIGURITAS - 1];
  assert.match(wallbit, /Wallbit/);
  assert.ok(wallbit.includes('24/11/2026'));
  assert.ok(wallbit.includes('delivery de alto voltaje'), 'falta la respuesta de Gaucho');
  assert.ok(wallbit.includes(URL_DEL_TWEET_DE_WALLBIT));
});

test('la chinita es Gaucho y la chinita (el Omnibot 2000), con su foto real, y nunca "Mavi y la chinita"', () => {
  const chinita = figuritasEnHtml[CANTIDAD_DE_FIGURITAS - 2];
  assert.ok(chinita.includes('Gaucho y la chinita'));
  assert.ok(chinita.includes('Omnibot 2000'));
  assert.ok(!seccion.includes('Mavi y la chinita'), 'siempre fue "Gaucho y la chinita"');
  assert.ok(!seccion.includes('todavía no está'), 'ya no es un lugar reservado');
  assert.ok(!seccion.includes('foto-pendiente'));
  assert.ok(existsSync(join(RAIZ_DEL_REPO, 'assets', 'Gaucho', 'fotitos', 'fotos', 'gaucho_y_la_chinita_omnibot_2000.png')), 'falta la foto original de la chinita');
});

test('los links son seguros y el dorso está inerte hasta dar vuelta la figurita', () => {
  const enlaces = seccion.match(/<a\b[^>]*href="https?:\/\/[^"]+"[^>]*>/g) ?? [];
  assert.ok(enlaces.length >= 7, `se esperaban al menos 7 links, hay ${enlaces.length}`);
  for (const etiqueta of enlaces) {
    assert.match(etiqueta, /target="_blank"/);
    assert.match(etiqueta, /rel="noopener noreferrer"/);
  }
  const dorsos = seccion.match(/class="[^"]*\bcara-dorso\b[^"]*"[^>]*>/g) ?? [];
  assert.equal(dorsos.length, CANTIDAD_DE_FIGURITAS);
  for (const dorso of dorsos) assert.match(dorso, /\binert\b/);
});

test('el mazo es accesible: nombre, botones con aria-label, contador y filtros por grupo', () => {
  assert.match(seccion, /id="mazo"[^>]*aria-label="[^"]+"/);
  assert.match(seccion, /id="anterior"[^>]*aria-label="[^"]+"/);
  assert.match(seccion, /id="siguiente"[^>]*aria-label="[^"]+"/);
  assert.match(seccion, /id="contador"[^>]*role="status"/);
  for (const grupo of ['historia', 'pelis', 'arte']) {
    assert.match(seccion, new RegExp(`data-grupo="${grupo}"`), `falta el botón del grupo ${grupo}`);
  }
  assert.match(seccion, /Comunidad e historia/);
});

test('el CSS del mazo respeta el movimiento reducido y usa solo colores de la paleta', () => {
  assert.match(css, /\.mazo\s*{/, 'falta el CSS del mazo');
  assert.match(css, /\.cara-dorso\s*{[^}]*rotateY\(180deg\)/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*{[^@]*\.figurita-giro/);
  const reglasDelMazo = css.split('\n').filter((linea) => /figurita|\.mazo|\.cara|dorso/.test(linea)).join('\n');
  const hexUsados = [...new Set((reglasDelMazo.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((hex) => hex.toUpperCase()))];
  assert.deepEqual(hexUsados.filter((hex) => !HEX_DE_LA_PALETA.includes(hex)), []);
});

test('se eliminó el CSS viejo de la comunidad y no hay emojis ni tercera persona', () => {
  for (const claseVieja of ['.linea-de-tiempo', '.grilla-comunidad', '.pieza']) {
    assert.ok(!css.includes(claseVieja), `quedó CSS viejo: ${claseVieja}`);
  }
  assert.doesNotMatch(seccion, /[\u{1F300}-\u{1FAFF}]/u);
  for (const terceraPersona of ['Contratar a Gaucho', 'Llamar a Gaucho', 'sobre su vida']) {
    assert.ok(!seccion.includes(terceraPersona), `tercera persona: ${terceraPersona}`);
  }
});
