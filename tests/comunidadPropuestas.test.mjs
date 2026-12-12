// Tests de las 3 propuestas de diseño para "Comunidad e historia" (spec: specs/comunidadPropuestas.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const CARPETA_DE_PROPUESTAS = join(RAIZ_DEL_REPO, 'docs', 'designKits', 'propuestas', 'comunidad');

// Hex de docs/designKits/paletas.md (la lima queda afuera a propósito).
const HEX_DE_LA_PALETA = [
  '#0B0F14', '#0A2B46', '#133A51', '#F4E2C4', '#E8C69D', '#F3462E', '#FF6A55',
  '#EAA540', '#74ACDF', '#F28409', '#523823', '#000320',
];

const PROPUESTAS = [
  { archivo: 'propuesta1_menuDvd.html', pidePorRegla: /dvd/i, descripcion: 'menú de DVD' },
  { archivo: 'propuesta2_carruselLateral.html', pidePorRegla: /scroll-snap/i, descripcion: 'carrusel lateral' },
  { archivo: 'propuesta3_mesaDeTaller.html', pidePorRegla: /pointerdown|pointermove/i, descripcion: 'mesa de taller arrastrable' },
  // Segunda ronda (28/11/2026): pensadas desde el celular y con más movimiento
  { archivo: 'propuesta4_dvdPorPantallas.html', pidePorRegla: /data-ir=/i, descripcion: 'DVD con una pantalla por vez' },
  { archivo: 'propuesta5_estanteriaDvd.html', pidePorRegla: /perspective/i, descripcion: 'estantería de cajas de DVD en 3D' },
  { archivo: 'propuesta6_figuritas.html', pidePorRegla: /preserve-3d/i, descripcion: 'mazo de figuritas que se dan vuelta' },
];

/** Carga los datos reales de la web (src/data/*.js) para comprobar que las propuestas no inventan ni pierden contenido. */
async function cargarDatosDeLaWeb() {
  const importar = (nombre) => import(pathToFileURL(join(RAIZ_DEL_REPO, 'src', 'data', `${nombre}.js`)).href);
  const { lineaDeTiempo } = await importar('lineaDeTiempo');
  const { pelisYJuegos } = await importar('pelisYJuegos');
  const { piezasDeArte } = await importar('piezasDeArte');
  return { lineaDeTiempo, pelisYJuegos, piezasDeArte };
}

const leerPropuesta = (archivo) => {
  const ruta = join(CARPETA_DE_PROPUESTAS, archivo);
  return existsSync(ruta) ? readFileSync(ruta, 'utf8') : '';
};

test('existen las 6 propuestas y la guía', () => {
  for (const { archivo } of PROPUESTAS) {
    assert.ok(existsSync(join(CARPETA_DE_PROPUESTAS, archivo)), `falta ${archivo}`);
  }
  assert.ok(existsSync(join(CARPETA_DE_PROPUESTAS, 'guiaDeComunidad.md')), 'falta guiaDeComunidad.md');
});

for (const { archivo, pidePorRegla, descripcion } of PROPUESTAS) {
  test(`${archivo}: es una página autocontenida, accesible y en modo claro (${descripcion})`, () => {
    const html = leerPropuesta(archivo);
    assert.ok(html.length > 0, `falta ${archivo}`);
    assert.match(html, /<html[^>]*lang="es"/);
    assert.match(html, /<meta[^>]+viewport/);
    assert.match(html, /prefers-reduced-motion/, 'tiene que respetar el movimiento reducido');
    assert.match(html, /<style>[\s\S]*<\/style>/, 'el CSS va integrado');
    assert.match(html, /<script>[\s\S]*<\/script>/, 'el JS va integrado (la propuesta es dinámica)');
    assert.match(html, pidePorRegla, `no se nota la idea de la propuesta (${descripcion})`);
    assert.match(html, /id="comunidad"/, 'tiene que ser la sección #comunidad');
    assert.match(html, /Comunidad e historia/);
  });

  test(`${archivo}: no carga recursos externos (salvo Google Fonts) ni usa colores fuera de la paleta`, () => {
    const html = leerPropuesta(archivo);
    const externos = html.match(/<(?:link|script|img|video|source|iframe)\b[^>]*(?:src|href)="https?:\/\/[^"]+"/g) ?? [];
    assert.deepEqual(externos.filter((etiqueta) => !/fonts\.(googleapis|gstatic)\.com/.test(etiqueta)), []);
    const hexUsados = [...new Set((html.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((hex) => hex.toUpperCase()))];
    assert.deepEqual(hexUsados.filter((hex) => !HEX_DE_LA_PALETA.includes(hex)), [], 'colores que no están en paletas.md');
    assert.doesNotMatch(html, /--gaucho-lima/, 'la lima no es de la paleta');
    assert.doesNotMatch(html, /shrek|dreamworks/i, 'no se copian marcas de Shrek ni DreamWorks');
  });

  test(`${archivo}: conserva todo el contenido real de Comunidad e historia`, async () => {
    const html = leerPropuesta(archivo);
    const { lineaDeTiempo, pelisYJuegos, piezasDeArte } = await cargarDatosDeLaWeb();
    for (const hito of lineaDeTiempo) {
      assert.ok(html.includes(hito.fechaVisible), `falta la fecha del hito ${hito.fechaVisible}`);
      assert.ok(html.includes(hito.texto), `falta el texto del hito: ${hito.titulo}`);
    }
    for (const obra of pelisYJuegos) {
      assert.ok(html.includes(obra.texto), `falta el texto de la obra: ${obra.titulo}`);
    }
    for (const pieza of piezasDeArte) {
      const nombreDelArchivo = pieza.foto.split('/').pop();
      assert.ok(html.includes(nombreDelArchivo), `falta la foto ${nombreDelArchivo}`);
      assert.ok(html.includes(pieza.textoAlternativo), `falta el alt de ${pieza.nombre}`);
      assert.ok(html.includes(pieza.pieTercero), `falta el pie de ${pieza.nombre}`);
    }
    for (const subtitulo of ['Mi historia, versión corta', 'Mis pelis y mis juegos', 'Lo que me dibujaron, renderizaron y estamparon']) {
      assert.ok(html.includes(subtitulo), `falta el subtítulo "${subtitulo}"`);
    }
  });

  test(`${archivo}: links externos seguros, imágenes existentes con alt y la chinita como lugar reservado`, async () => {
    const html = leerPropuesta(archivo);
    const { lineaDeTiempo, pelisYJuegos } = await cargarDatosDeLaWeb();
    const linksExternos = html.match(/<a\b[^>]*href="https?:\/\/[^"]+"[^>]*>/g) ?? [];
    assert.ok(linksExternos.length >= 8, `se esperaban al menos 8 links externos, hay ${linksExternos.length}`);
    for (const etiqueta of linksExternos) {
      assert.match(etiqueta, /rel="noopener noreferrer"/, `link sin rel seguro: ${etiqueta}`);
      assert.match(etiqueta, /target="_blank"/, `link sin target: ${etiqueta}`);
    }
    const urlsReales = [...lineaDeTiempo, ...pelisYJuegos].map(({ url }) => url.replaceAll('&', '&amp;'));
    const urlsSinEscapar = [...lineaDeTiempo, ...pelisYJuegos].map(({ url }) => url);
    urlsReales.forEach((urlEscapada, i) => {
      assert.ok(html.includes(urlEscapada) || html.includes(urlsSinEscapar[i]), `falta el link ${urlsSinEscapar[i]}`);
    });
    const imagenes = html.match(/<img\b[^>]*>/g) ?? [];
    assert.ok(imagenes.length >= 8, `se esperaban las 8 fotos de arte, hay ${imagenes.length}`);
    for (const etiqueta of imagenes) {
      assert.match(etiqueta, /alt="[^"]+"/, `imagen sin alt: ${etiqueta}`);
      const ruta = etiqueta.match(/src="([^"]+)"/)?.[1];
      if (ruta && !ruta.startsWith('data:')) {
        assert.ok(existsSync(join(dirname(join(CARPETA_DE_PROPUESTAS, archivo)), ruta)), `no existe la imagen ${ruta}`);
      }
    }
    assert.match(html, /foto-pendiente/, 'falta el lugar reservado de la chinita (clase foto-pendiente)');
    assert.ok(html.includes('Mavi y la chinita'), 'falta "Mavi y la chinita"');
    assert.doesNotMatch(html, /<img[^>]+chinita/i, 'no hay foto real de la chinita todavía');
  });

  test(`${archivo}: voz de Gaucho, sin emojis`, () => {
    const html = leerPropuesta(archivo);
    const visible = html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
    assert.doesNotMatch(visible, /[\u{1F300}-\u{1FAFF}]/u, 'Gaucho casi no usa emojis');
    for (const terceraPersona of ['Contratar a Gaucho', 'Llamar a Gaucho', 'sobre su vida']) {
      assert.ok(!visible.includes(terceraPersona), `habla de Gaucho en tercera persona: "${terceraPersona}"`);
    }
  });
}
