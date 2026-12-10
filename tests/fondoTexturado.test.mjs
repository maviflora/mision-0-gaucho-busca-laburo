// Fondo texturado de la home: tostado con una grilla de puntitos, hecho en CSS puro.
// Spec: specs/webGaucho.md ("Fondo texturado de la home").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const css = leer('src/styles/global.css');

/** Devuelve las declaraciones de la primera regla cuyo selector es exactamente `selector` ('' si no existe). */
function declaracionesDe(selector) {
  const selectorLiteral = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return css.match(new RegExp(`(?:^|\\n)\\s*${selectorLiteral}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
}

const reglaDeLaTextura = declaracionesDe('body.fondo-texturado:not(.modo-omnibot)');

test('la home pide el fondo texturado y la videollamada no', () => {
  assert.match(leer('src/pages/index.astro'), /<Layout[^>]*\sfondoTexturado[\s>]/);
  assert.doesNotMatch(leer('src/pages/videollamada/index.astro'), /fondoTexturado/);
  assert.match(leer('src/layouts/Layout.astro'), /'fondo-texturado':\s*fondoTexturado/);
});

test('el fondo es crema sucio con un punto apenas más oscuro cada 24 px, sin imágenes', () => {
  assert.match(reglaDeLaTextura, /--fondo-pagina:\s*var\(--gaucho-crema-sucio\)/);
  assert.match(reglaDeLaTextura, /--punto-del-fondo:\s*color-mix\(in srgb, var\(--gaucho-marron-sombrero\) \d+%, var\(--fondo-pagina\)\)/);
  assert.match(reglaDeLaTextura, /background-color:\s*var\(--fondo-pagina\)/);
  assert.match(reglaDeLaTextura, /background-image:\s*radial-gradient\([^;]*var\(--punto-del-fondo\)/);
  assert.match(reglaDeLaTextura, /background-size:\s*24px 24px/);
  assert.doesNotMatch(reglaDeLaTextura, /url\(/);
});

test('las secciones claras no tapan la textura y la sección oscura sigue oscura', () => {
  for (const selector of ['.expande', '.texto-prende', '.galeria']) {
    assert.doesNotMatch(declaracionesDe(selector), /background/, `${selector} tapa la textura con un color liso`);
  }
  assert.match(declaracionesDe('.expande--oscuro'), /background:\s*var\(--oscuro\)/);
});

test('la foto de contacto se desvanece con una máscara, no con un degradé liso encima', () => {
  assert.equal(declaracionesDe('.contacto-foto::after'), '');
  // Transparente abajo y también arriba: la foto tiene fondo gris claro y sin eso queda un borde recto sobre el tostado.
  assert.match(declaracionesDe('.contacto-foto img'), /mask-image:\s*linear-gradient\(to top, transparent, .*, transparent\);/);
});

/** Luminancia relativa de un color '#RRGGBB' (fórmula de WCAG 2.x). */
function luminancia(hex) {
  const [rojo, verde, azul] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rojo + 0.7152 * verde + 0.0722 * azul;
}

/** Valor hexadecimal de un token --gaucho-* definido en :root. */
const hexDe = (token) => css.match(new RegExp(`--${token}:\\s*(#[0-9A-Fa-f]{6})`))[1];

test('el texto tenue llega a WCAG AA (4.5:1) sobre el fondo y sobre el punto', () => {
  const porcentajeDelPunto = Number(reglaDeLaTextura.match(/--punto-del-fondo:[^;]*?(\d+)%/)?.[1]) / 100;
  const fondo = hexDe('gaucho-crema-sucio');
  const tenue = hexDe('gaucho-marron-sombrero');
  // Mismo cálculo que color-mix(in srgb): promedio canal por canal.
  const punto = '#' + [1, 3, 5].map((inicio) => Math.round(
    parseInt(tenue.slice(inicio, inicio + 2), 16) * porcentajeDelPunto
    + parseInt(fondo.slice(inicio, inicio + 2), 16) * (1 - porcentajeDelPunto),
  ).toString(16).padStart(2, '0')).join('');
  for (const superficie of [fondo, punto]) {
    const contraste = (luminancia(superficie) + 0.05) / (luminancia(tenue) + 0.05);
    assert.ok(contraste >= 4.5, `contraste ${contraste.toFixed(2)} sobre ${superficie}`);
  }
});

// ---------- Guarda pampa: separador tenue entre secciones claras (specs/webGaucho.md) ----------
const SEPARADOR = '<div class="guarda-pampa" aria-hidden="true"></div>';
const reglaDeLaGuarda = declaracionesDe('body.fondo-texturado:not(.modo-omnibot) .guarda-pampa');
const reglaDeLosRombos = declaracionesDe('.guarda-pampa::before');

test('la guarda pampa está en 4 lugares, todos entre secciones claras y decorativa', () => {
  const index = leer('src/pages/index.astro').replace(/\r\n/g, '\n');
  assert.ok(index.includes(`<Perfil />\n    ${SEPARADOR}\n    <MisLaburos />`), 'falta entre Perfil y Mis laburos');
  assert.ok(index.includes(`<Entrevista />\n    ${SEPARADOR}\n    <Contacto />`), 'falta entre Entrevista y Contacto');
  assert.match(leer('src/components/MisLaburos.astro'), /<\/video>\s*<\/div>\s*<div class="guarda-pampa" aria-hidden="true"><\/div>\s*<div class="titulo-centrado">/);
  assert.match(leer('src/components/Entrevista.astro'), /<div class="guarda-pampa" aria-hidden="true"><\/div>\s*<section aria-label="Gaucho en datos">/);
  const archivos = ['pages/index.astro', 'components/MisLaburos.astro', 'components/Entrevista.astro', 'components/Hero.astro',
    'components/Comunidad.astro', 'components/Contacto.astro', 'components/Pie.astro', 'pages/videollamada/index.astro'];
  const total = archivos.reduce((suma, archivo) => suma + leer(`src/${archivo}`).split('class="guarda-pampa"').length - 1, 0);
  assert.equal(total, 4);
});

test('la guarda tiene las medidas de la maqueta y solo se ve con el fondo texturado (no en modo Omnibot)', () => {
  assert.match(declaracionesDe('.guarda-pampa'), /display:\s*none/);
  assert.match(reglaDeLaGuarda, /display:\s*block/);
  assert.match(reglaDeLaGuarda, /height:\s*39px/);
  assert.match(reglaDeLaGuarda, /border-block:\s*1px solid var\(--borde\)/);
  assert.match(css, /--borde:\s*color-mix\(in srgb, var\(--gaucho-marron-sombrero\) 30%, transparent\)/);
});

test('los rombos son el SVG de módulo 3px repetido cada 51x27, marrón sombrero al 34%', () => {
  assert.match(reglaDeLosRombos, /background-color:\s*color-mix\(in srgb, var\(--gaucho-marron-sombrero\) 34%, transparent\)/);
  assert.match(reglaDeLosRombos, /inset:\s*5px 0/);
  assert.match(reglaDeLosRombos, /mask:\s*url\("data:image\/svg\+xml,[^"]*width%3D%2251%22%20height%3D%2227%22[^"]*"\) repeat-x center \/ 51px 27px/);
});

test('donde la guarda toca la fila de datos reemplaza su línea (no quedan dos)', () => {
  assert.match(declaracionesDe('body.fondo-texturado:not(.modo-omnibot) .guarda-pampa + section .datos'), /border-top:\s*0/);
});
