// Tests de las 3 propuestas con el estilo de EVASION (spec: specs/estiloEvasionPropuestas.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CARPETA = join(import.meta.dirname, '..', 'docs', 'designKits', 'propuestas', 'estiloEvasion');
const CANTIDAD_DE_PROPUESTAS = 3;
// Mismo orden que EVASION: hero, tarjetas laterales (laburos), sección oscura (comunidad), galería, accesorios (taller), datos, foto final (entrevista).
const IDS_EN_ORDEN = ['perfil', 'cinta', 'comunidad', 'taller', 'entrevista', 'contacto'];
const LABUROS = ['Hackware', 'LABITCONF', 'Wallbit', 'La Ofi'];
const MINIMO_TOKENS_DE_PALETA = 8;
const MINIMO_DE_IMAGENES = 6;

/** Lee las propuestas (propuesta1_ a propuesta3_) y falla si no están las 3: ningún test pasa "en vacío". */
function propuestas() {
  const archivos = existsSync(CARPETA)
    ? readdirSync(CARPETA).filter((nombre) => /^propuesta[1-3]_.+\.html$/.test(nombre))
    : [];
  assert.equal(archivos.length, CANTIDAD_DE_PROPUESTAS, 'faltan propuestas');
  return archivos.map((nombre) => ({ nombre, html: readFileSync(join(CARPETA, nombre), 'utf8') }));
}

const sinRoot = (html) => html.replace(/:root[^{]*\{[^}]*\}/g, '');
const sinScripts = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '');

test('hay 3 propuestas y un índice que las lista', () => {
  const lista = propuestas();
  const indice = readFileSync(join(CARPETA, 'index.html'), 'utf8');
  for (const { nombre } of lista) assert.ok(indice.includes(nombre), `el índice no enlaza ${nombre}`);
});

test('son accesibles: idioma, viewport, movimiento reducido y alt en todas las imágenes', () => {
  for (const { nombre, html } of propuestas()) {
    assert.match(html, /<html[^>]*lang="es"/, nombre);
    assert.match(html, /<meta[^>]+viewport/, nombre);
    assert.match(html, /prefers-reduced-motion/, nombre);
    const imagenes = html.match(/<img\b[^>]*>/g) ?? [];
    assert.ok(imagenes.length >= MINIMO_DE_IMAGENES, `${nombre}: pocas imágenes`);
    for (const img of imagenes) assert.match(img, /\balt="[^"]+"/, `${nombre}: imagen sin alt: ${img}`);
  }
});

test('son mobile first: sin max-width en media queries y botones de 44 px', () => {
  for (const { nombre, html } of propuestas()) {
    assert.ok(!/@media[^{]*max-width/.test(html), `${nombre}: usa @media max-width`);
    assert.match(html, /min-height:\s*44px/, `${nombre}: faltan targets de 44 px`);
  }
});

test('usan la paleta por tokens: nada de hex fuera de :root y sin lima', () => {
  for (const { nombre, html } of propuestas()) {
    const raiz = html.match(/:root[^{]*\{([^}]*)\}/)[1];
    assert.ok((raiz.match(/--gaucho-/g) ?? []).length >= MINIMO_TOKENS_DE_PALETA, `${nombre}: pocos tokens de paleta`);
    assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(sinScripts(sinRoot(html))), `${nombre}: hay un hex fuera de :root`);
    assert.ok(!/rgba?\(/.test(sinRoot(html)), `${nombre}: hay rgb() suelto fuera de :root`);
    assert.ok(!/lima/i.test(html), `${nombre}: usa lima`);
  }
});

test('usan Inter y ningún recurso externo salvo Google Fonts', () => {
  for (const { nombre, html } of propuestas()) {
    assert.match(html, /fonts\.googleapis\.com[^"]*Inter/, `${nombre}: falta Inter`);
    const externos = (html.match(/\bsrc="https?:\/\/[^"]+"/g) ?? []);
    assert.deepEqual(externos, [], `${nombre}: recursos externos`);
  }
});

test('tienen nav en píldora con "Contratame" y la palabra GAUCHO gigante en el hero', () => {
  for (const { nombre, html } of propuestas()) {
    assert.match(html, /class="nav-pildora[^"]*"[\s\S]*?href="#entrevista"[^>]*>Contratame</, `${nombre}: falta la nav con Contratame`);
    assert.match(html, /<h1[^>]*class="marca-gigante"[^>]*>Gaucho</i, `${nombre}: falta el h1 gigante`);
  }
});

test('tienen las secciones del portfolio, con id y en orden', () => {
  for (const { nombre, html } of propuestas()) {
    let ultima = -1;
    for (const id of IDS_EN_ORDEN) {
      const posicion = html.indexOf(`id="${id}"`);
      assert.ok(posicion > ultima, `${nombre}: la sección "${id}" falta o está fuera de orden`);
      ultima = posicion;
    }
  }
});

test('muestran los 4 laburos con su relato (problema, qué hice, cómo terminó) y link', () => {
  for (const { nombre, html } of propuestas()) {
    for (const laburo of LABUROS) assert.ok(html.includes(laburo), `${nombre}: falta ${laburo}`);
    assert.ok((html.match(/Problema/g) ?? []).length >= 4, `${nombre}: falta el problema de cada laburo`);
    assert.ok((html.match(/Qué hice/g) ?? []).length >= 4, `${nombre}: falta "qué hice"`);
    assert.ok((html.match(/Cómo terminó/g) ?? []).length >= 4, `${nombre}: falta "cómo terminó"`);
    assert.match(html, /href="https:\/\/www\.labitconf\.com\/"/, `${nombre}: falta el link de LABITCONF`);
  }
});

test('la comunidad usa imágenes y no figuritas', () => {
  for (const { nombre, html } of propuestas()) {
    const comunidad = html.slice(html.indexOf('id="comunidad"'), html.indexOf('id="entrevista"'));
    assert.ok(!/figurita/i.test(html), `${nombre}: menciona figuritas`);
    assert.ok((comunidad.match(/<img\b/g) ?? []).length >= MINIMO_DE_IMAGENES, `${nombre}: la comunidad tiene pocas imágenes`);
    assert.match(comunidad, /Gauchomentary/, `${nombre}: falta la historia`);
  }
});

test('tienen entrevista simulada y contratación que se guarda', () => {
  for (const { nombre, html } of propuestas()) {
    const entrevista = html.slice(html.indexOf('id="entrevista"'), html.indexOf('id="contacto"'));
    for (const boton of ['Llamame', 'Ver mi CV', 'Cortar']) assert.ok(entrevista.includes(boton), `${nombre}: falta ${boton}`);
    assert.match(html, /gaucho-contratacion/, `${nombre}: falta la clave de localStorage`);
    assert.match(entrevista, /<form/, `${nombre}: falta el formulario de contratación`);
  }
});

test('tienen "Contactame" con X y LinkedIn y un footer de 4 columnas', () => {
  for (const { nombre, html } of propuestas()) {
    const contacto = html.slice(html.indexOf('id="contacto"'));
    assert.match(contacto, /Contactame/, nombre);
    assert.match(contacto, /href="https:\/\/x\.com\/gauchopaisano"/, nombre);
    assert.match(contacto, /href="https:\/\/www\.linkedin\.com\/in\/gaucho-paisano\/"/, nombre);
    assert.equal((contacto.match(/class="columna-pie"/g) ?? []).length, 4, `${nombre}: el footer tiene que tener 4 columnas`);
  }
});

test('copian las mecánicas de scroll de EVASION: hero que se expande, tarjetas laterales, galería horizontal y texto que se prende', () => {
  for (const { nombre, html } of propuestas()) {
    // Hero y sección oscura: un escenario sticky donde la foto central se achica y entran 2 columnas de fotos por lado.
    assert.equal((html.match(/data-expande/g) ?? []).length, 2, `${nombre}: tiene que haber 2 escenarios que se expanden (hero y sección oscura)`);
    for (const expande of html.match(/<section[^>]*data-expande[\s\S]*?<\/section>/g)) {
      assert.equal((expande.match(/class="expande-lado/g) ?? []).length, 2, `${nombre}: faltan las 2 columnas laterales`);
      assert.equal((expande.match(/<figure/g) ?? []).length, 4, `${nombre}: cada columna lleva 2 fotos`);
    }
    assert.match(html, /\.expande-escenario\s*{[^}]*position:\s*sticky/, `${nombre}: el escenario tiene que ser sticky`);
    assert.match(html, /\.expande-espacio\s*{[^}]*height:\s*200svh/, `${nombre}: falta el espacio de 200 de alto que da el recorrido del scroll`);
    // Dos tarjetas que entran desde los costados sobre una palabra gigante.
    assert.match(html, /data-tarjetas-laterales/, nombre);
    assert.equal((html.match(/data-lado="(izq|der)"/g) ?? []).length, 2, `${nombre}: tienen que ser 2 tarjetas laterales`);
    assert.match(html, /class="palabra-detras"/, `${nombre}: falta la palabra gigante detrás de las tarjetas`);
    // Galería que avanza hacia el costado mientras se baja.
    assert.match(html, /data-galeria-horizontal/, nombre);
    assert.ok((html.match(/class="galeria-item"/g) ?? []).length >= 8, `${nombre}: la galería tiene que tener 8 imágenes`);
    // Texto que se prende palabra por palabra, al menos en dos lugares.
    assert.ok((html.match(/data-prende/g) ?? []).length >= 2, `${nombre}: falta el texto que se prende`);
    // La nav cambia de transparente (sobre la foto) a blanca al scrollear.
    assert.match(html, /\.nav-pildora\.sobre-foto/, `${nombre}: falta el estado de la nav sobre la foto`);
    assert.match(html, /addEventListener\('scroll'/, `${nombre}: falta el JS de scroll`);
  }
});

test('con movimiento reducido no hay escenarios sticky ni galería que se mueve sola', () => {
  for (const { nombre, html } of propuestas()) {
    const reducido = html.slice(html.indexOf('@media (prefers-reduced-motion: reduce)'));
    assert.match(reducido, /\.expande-escenario\s*{[^}]*position:\s*relative/, `${nombre}: el escenario tiene que quedar estático`);
    assert.match(reducido, /\.expande-espacio\s*{[^}]*height:\s*0/, `${nombre}: el espacio del scroll tiene que desaparecer`);
    assert.match(reducido, /\.galeria-fila\s*{[^}]*overflow-x:\s*auto/, `${nombre}: la galería tiene que scrollear a mano`);
  }
});

test('no usan emojis (la voz de Gaucho no los lleva)', () => {
  for (const { nombre, html } of propuestas()) {
    assert.ok(!/\p{Emoji_Presentation}/u.test(sinScripts(html)), `${nombre}: tiene emojis`);
  }
});
