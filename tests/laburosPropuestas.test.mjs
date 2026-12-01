// Tests de las 6 propuestas de diseño de "Mis laburos" (spec: specs/laburosPropuestas.md).
// Verifican que cada propuesta muestre los requisitos del brief y que sea mobile first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CARPETA_PROPUESTAS = join(import.meta.dirname, '..', 'docs', 'designKits', 'propuestas', 'laburos');
const RUTA_DATOS = join(CARPETA_PROPUESTAS, 'tools', 'datosLaburos.mjs');
const CANTIDAD_DE_PROPUESTAS = 6;
const NOMBRES_DE_LOS_LABUROS = ['Hackware', 'LABITCONF', 'Wallbit', 'La Ofi'];
const MINIMO_TOKENS_DE_PALETA = 5;

/** Devuelve { nombre, html } de cada propuesta (propuesta1_ a propuesta6_). */
function leerPropuestas() {
  if (!existsSync(CARPETA_PROPUESTAS)) return [];
  return readdirSync(CARPETA_PROPUESTAS)
    .filter((nombre) => /^propuesta[1-6]_.+\.html$/.test(nombre))
    .map((nombre) => ({ nombre, html: readFileSync(join(CARPETA_PROPUESTAS, nombre), 'utf8') }));
}

/** Igual que leerPropuestas, pero falla si no están las 6 (así ningún test pasa "en vacío"). */
function propuestasObligatorias() {
  const propuestas = leerPropuestas();
  assert.equal(propuestas.length, CANTIDAD_DE_PROPUESTAS, 'faltan propuestas');
  return propuestas;
}

/** Cuenta cuántas veces aparece una expresión regular (con flag g) en un texto. */
function contar(texto, expresion) {
  return (texto.match(expresion) ?? []).length;
}

/** Devuelve el HTML sin el bloque :root, para revisar que no haya colores sueltos. */
function sinBloqueRoot(html) {
  return html.replace(/:root\s*\{[^}]*\}/, '');
}

test('hay exactamente 6 propuestas, una por cada numero', () => {
  const numeros = leerPropuestas().map(({ nombre }) => nombre[9]).sort();
  assert.deepEqual(numeros, ['1', '2', '3', '4', '5', '6']);
  assert.equal(leerPropuestas().length, CANTIDAD_DE_PROPUESTAS);
});

test('los datos compartidos tienen los 4 laburos con problema, qué hizo, final y preguntas con repregunta', async () => {
  assert.ok(existsSync(RUTA_DATOS), 'falta tools/datosLaburos.mjs');
  const { laburos } = await import(pathToFileURL(RUTA_DATOS).href);
  assert.deepEqual(laburos.map((laburo) => laburo.nombre), NOMBRES_DE_LOS_LABUROS);
  for (const laburo of laburos) {
    for (const campo of ['problema', 'queHice', 'comoTermino', 'confirmado', 'foto', 'textoAlternativo', 'fecha', 'url']) {
      assert.ok(laburo[campo], `${laburo.nombre}: falta ${campo}`);
    }
    assert.ok(existsSync(join(CARPETA_PROPUESTAS, laburo.foto)), `${laburo.nombre}: la foto no existe`);
    assert.ok(laburo.preguntas.length >= 1, `${laburo.nombre}: falta la pregunta trampa`);
    for (const pregunta of laburo.preguntas) {
      assert.ok(pregunta.texto && pregunta.respuesta, `${laburo.nombre}: pregunta incompleta`);
      assert.ok(pregunta.repregunta?.texto && pregunta.repregunta?.respuesta, `${laburo.nombre}: falta la repregunta`);
    }
  }
});

test('cada propuesta cuenta los 4 laburos con Problema, Lo que hice y Cómo terminó', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    for (const laburo of NOMBRES_DE_LOS_LABUROS) {
      assert.ok(html.includes(laburo), `${nombre}: falta ${laburo}`);
    }
    for (const rotulo of ['Problema', 'Lo que hice', 'Cómo terminó']) {
      assert.ok(contar(html, new RegExp(`data-bloque="${rotulo}"`, 'g')) >= 4,
        `${nombre}: faltan bloques "${rotulo}" (uno por laburo)`);
    }
  }
});

test('cada propuesta tiene la pregunta trampa y la repregunta de cada laburo (entra en la entrevista)', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    assert.ok(contar(html, /data-pregunta=/g) >= 4, `${nombre}: faltan preguntas trampa`);
    assert.ok(contar(html, /data-repregunta=/g) >= 4, `${nombre}: faltan repreguntas`);
    assert.match(html, /qué pasó el día que se cortó la luz/i, `${nombre}: falta la pregunta de la luz del brief`);
  }
});

test('cada propuesta tiene el cierre de contratación con empresa y rol, y recuerda el estado', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    assert.match(html, /id="contratar"/, `${nombre}: falta #contratar`);
    assert.match(html, /name="empresa"/, `${nombre}: falta el campo empresa`);
    assert.match(html, /name="rol"/, `${nombre}: falta el campo rol`);
    assert.match(html, /gaucho-contratacion/, `${nombre}: no guarda la contratación`);
    assert.match(html, /id="estado-contratacion"/, `${nombre}: falta mostrar quién lo contrató`);
  }
});

test('cada laburo muestra en una línea lo confirmado y lo que es ficción de taller', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    assert.ok(contar(html, /data-confirmado/g) >= 4, `${nombre}: falta rotular lo confirmado`);
  }
});

test('son mobile first: solo min-width, sin max-width, con targets de 44px', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    assert.match(html, /<meta[^>]+viewport/, `${nombre}: falta viewport`);
    assert.match(html, /@media \(min-width:/, `${nombre}: no tiene breakpoints min-width`);
    assert.doesNotMatch(html, /@media[^{]*max-width/, `${nombre}: usa max-width (no es mobile first)`);
    assert.match(html, /min-height:\s*44px/, `${nombre}: faltan targets táctiles de 44px`);
  }
});

test('son modo claro, accesibles y con la paleta de Gaucho', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    assert.match(html, /<html[^>]*lang="es"/, `${nombre}: falta lang="es"`);
    assert.match(html, /color-scheme:\s*light/, `${nombre}: falta color-scheme: light`);
    assert.match(html, /prefers-reduced-motion/, `${nombre}: no respeta movimiento reducido`);
    const tokens = new Set(html.match(/--gaucho-[a-z-]+/g) ?? []);
    assert.ok(tokens.size >= MINIMO_TOKENS_DE_PALETA, `${nombre}: pocos tokens --gaucho-*`);
    assert.doesNotMatch(sinBloqueRoot(html), /#[0-9a-fA-F]{6}\b/, `${nombre}: hay un hex fuera de :root`);
    assert.doesNotMatch(html, /lima/i, `${nombre}: no usa la lima de 108 Supply`);
  }
});

test('las imágenes existen en disco y tienen texto alternativo', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    const imagenes = [...html.matchAll(/<img\b[^>]*>/g)].map(([etiqueta]) => etiqueta);
    assert.ok(imagenes.length >= 4, `${nombre}: debería mostrar la foto de cada laburo`);
    for (const etiqueta of imagenes) {
      assert.match(etiqueta, /alt="[^"]+"/, `${nombre}: imagen sin alt`);
      const ruta = etiqueta.match(/src="([^"]+)"/)[1];
      assert.ok(existsSync(join(CARPETA_PROPUESTAS, ruta)), `${nombre}: no existe ${ruta}`);
    }
  }
});

test('no cargan recursos externos salvo Google Fonts', () => {
  for (const { nombre, html } of propuestasObligatorias()) {
    const recursos = [...html.matchAll(/<(?:script|link|img)\b[^>]*(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]);
    for (const url of recursos) {
      assert.match(url, /^https:\/\/fonts\.(googleapis|gstatic)\.com/, `${nombre}: recurso externo ${url}`);
    }
  }
});

test('las 6 propuestas son distintas entre sí (título y estructura)', () => {
  const propuestas = propuestasObligatorias();
  const titulos = propuestas.map(({ html }) => html.match(/<title>([^<]+)<\/title>/)?.[1]);
  assert.equal(new Set(titulos).size, CANTIDAD_DE_PROPUESTAS, 'hay títulos repetidos');
  const ideas = propuestas.map(({ html }) => html.match(/data-idea="([^"]+)"/)?.[1]);
  assert.equal(new Set(ideas).size, CANTIDAD_DE_PROPUESTAS, 'cada propuesta declara su data-idea única');
});

test('el índice lista las 6 propuestas, las abre en un marco de celular y enlaza a cada una', () => {
  const rutaIndice = join(CARPETA_PROPUESTAS, 'index.html');
  assert.ok(existsSync(rutaIndice), 'falta index.html en la carpeta de las propuestas');
  const indice = readFileSync(rutaIndice, 'utf8');
  for (const { nombre } of propuestasObligatorias()) {
    assert.ok(indice.includes(`href="${nombre}"`), `el índice no enlaza a ${nombre}`);
  }
  assert.match(indice, /<iframe[^>]+id="vista-previa"/, 'falta el marco de vista previa');
  assert.match(indice, /<html[^>]*lang="es"/);
  assert.match(indice, /color-scheme:\s*light/);
  assert.match(indice, /@media \(min-width:/);
  assert.doesNotMatch(indice, /@media[^{]*max-width/);
});
