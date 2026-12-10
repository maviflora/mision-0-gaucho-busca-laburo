// El mail de Gaucho en "Contactame": enlace mailto con la dirección escrita y el mismo estilo que X y LinkedIn.
// El HTML se prueba ya construido (dist/index.html, lo genera `npm run build`).
// Spec: specs/webGaucho.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MAIL_DE_GAUCHO = 'gaucho@paisanos.io';
const RUTA_PAGINA = join(import.meta.dirname, '..', 'dist', 'index.html');

/** Solo el HTML de la sección "Contactame", sin el pie. */
function leerSeccionDeContacto() {
  const html = readFileSync(RUTA_PAGINA, 'utf8');
  const inicio = html.indexOf('id="contacto"');
  assert.ok(inicio >= 0, 'falta la sección de contacto');
  return html.slice(inicio, html.indexOf('</section>', inicio));
}

test('Contactame tiene el mail de Gaucho como enlace mailto, escrito y con estilo de botón', () => {
  const enlaceDelMail = leerSeccionDeContacto().match(new RegExp(`<a[^>]*href="mailto:${MAIL_DE_GAUCHO}"[^>]*>([^<]*)</a>`));
  assert.ok(enlaceDelMail, 'falta el enlace mailto');
  const [enlaceCompleto, textoVisible] = enlaceDelMail;
  assert.ok(textoVisible.includes(MAIL_DE_GAUCHO), 'la dirección tiene que verse escrita');
  assert.match(enlaceCompleto, /class="boton"/);
  assert.doesNotMatch(enlaceCompleto, /target="_blank"/, 'un mailto no abre una pestaña nueva');
});
