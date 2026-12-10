// Tests de los fondos de la videollamada con Gaucho y de sus ojos que titilan.
// Spec: specs/contextoYFondosDeGaucho.md. La parte pura (elegir fondo, mapear coordenadas) se prueba en Node;
// el markup y el CSS se leen desde sus fuentes. Cómo se ven los resplandores se mira a mano en el navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...partes) => readFileSync(join(RAIZ_DEL_REPO, ...partes), 'utf8');

const { fondosDeGaucho } = await import('../src/data/fondosDeGaucho.js');
const { montarFondoDeLaSala } = await import('../src/scripts/fondoDeLaSala.js');
const {
  elegirFondo, calcularPosicionEnElTile, calcularAnchoDeLaImagenEnElTile, CLAVE_DEL_FONDO_ANTERIOR,
  leerIdDelFondoAnterior, guardarIdDelFondo,
} = await import('../src/scripts/fondoDeLaSala.js');

// ---------------------------------------------------------------------------
// Catálogo
// ---------------------------------------------------------------------------
test('el catálogo tiene 4 fondos con id, lugar, src, alt, encuadre y ojos en porcentajes', () => {
  assert.deepEqual(fondosDeGaucho.map((fondo) => fondo.id), ['uruguay', 'oficina', 'sierras', 'campera']);
  for (const fondo of fondosDeGaucho) {
    assert.ok(fondo.lugar.length > 10, `${fondo.id}: falta el lugar`);
    assert.ok(fondo.alt.length > 10, `${fondo.id}: falta el texto alternativo`);
    assert.match(fondo.encuadre, /^\S+ \d+%$/, `${fondo.id}: el encuadre es "x y%" (valor de object-position)`);
    assert.ok(fondo.tamanoDeLaImagen.ancho > 0 && fondo.tamanoDeLaImagen.alto > 0);
    assert.ok(fondo.radioDeLaLuz > 0 && fondo.radioDeLaLuz < 6, `${fondo.id}: radio de la luz (en % del ancho) razonable`);
    for (const ojo of [fondo.ojos.izquierdo, fondo.ojos.derecho]) {
      assert.ok(ojo.x > 0 && ojo.x < 100 && ojo.y > 0 && ojo.y < 100, `${fondo.id}: ojo fuera de la imagen`);
    }
    assert.ok(fondo.ojos.izquierdo.x < fondo.ojos.derecho.x, `${fondo.id}: el ojo izquierdo va a la izquierda del derecho`);
  }
  // Los lugares se alinearon con los textos aprobados (src/compartido/textosDeLosFondos.js): Punta Tech, caipirinha, y la campera está en la oficina (no en un sótano).
  assert.equal(fondosDeGaucho.find((f) => f.id === 'uruguay').lugar, 'en la playa de Punta Tech, Uruguay, tomando una caipirinha');
  assert.equal(fondosDeGaucho.find((f) => f.id === 'oficina').lugar, 'en la oficina de Paisanos');
  assert.equal(fondosDeGaucho.find((f) => f.id === 'sierras').lugar, 'en las sierras de Córdoba, en la Cascada del Indio');
  assert.equal(fondosDeGaucho.find((f) => f.id === 'campera').lugar, 'en la oficina de Paisanos, con campera de cuero y lentes');
});

test('las imágenes del catálogo existen en assets/ (lo que se sirve sale de ahí) y la oficina usa la foto real', () => {
  for (const fondo of fondosDeGaucho) {
    assert.ok(fondo.src.startsWith('/assets/Gaucho/'), `${fondo.id}: se sirve desde /assets/Gaucho/`);
    assert.ok(existsSync(join(RAIZ_DEL_REPO, fondo.src.slice(1))), `${fondo.id}: no existe ${fondo.src}`);
  }
  assert.equal(fondosDeGaucho.find((f) => f.id === 'oficina').src, '/assets/Gaucho/fondosVideollamada/gaucho_fondo_oficina_web.jpg');
  assert.equal(fondosDeGaucho.find((f) => f.id === 'campera').src, '/assets/Gaucho/fotitos/fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png');
});

test('sincronizarAssets publica la carpeta de fondos sin la subcarpeta de referencias', async () => {
  const { sincronizarAssets } = await import(pathToFileURL(join(RAIZ_DEL_REPO, 'scripts', 'sincronizarAssets.mjs')).href);
  sincronizarAssets();
  const publicada = (...partes) => join(RAIZ_DEL_REPO, 'public', 'assets', 'Gaucho', 'fondosVideollamada', ...partes);
  for (const nombre of ['gaucho_fondo_uruguay.png', 'gaucho_fondo_sierras.png']) {
    assert.ok(existsSync(publicada(nombre)), `falta ${nombre} en public/assets`);
  }
  assert.ok(!existsSync(publicada('referencias')), 'las referencias no se publican');
});

// ---------------------------------------------------------------------------
// elegirFondo
// ---------------------------------------------------------------------------
test('elegirFondo elige según el azar inyectado', () => {
  assert.equal(elegirFondo({ fondos: fondosDeGaucho, idAnterior: null, azar: () => 0 }).id, 'uruguay');
  assert.equal(elegirFondo({ fondos: fondosDeGaucho, idAnterior: null, azar: () => 0.99 }).id, 'campera');
});

test('elegirFondo no repite el fondo de la visita anterior, con cualquier valor de azar', () => {
  for (const azar of [0, 0.2, 0.5, 0.7, 0.999]) {
    for (const anterior of fondosDeGaucho) {
      assert.notEqual(elegirFondo({ fondos: fondosDeGaucho, idAnterior: anterior.id, azar: () => azar }).id, anterior.id);
    }
  }
});

test('elegirFondo ignora un id anterior desconocido y repite si hay un solo fondo', () => {
  assert.equal(elegirFondo({ fondos: fondosDeGaucho, idAnterior: 'marte', azar: () => 0 }).id, 'uruguay');
  const unico = [fondosDeGaucho[0]];
  assert.equal(elegirFondo({ fondos: unico, idAnterior: unico[0].id, azar: () => 0.5 }).id, 'uruguay');
});

test('la visita anterior se guarda en localStorage y, si no hay storage, no rompe', () => {
  const guardado = {};
  const almacenamiento = { getItem: (clave) => guardado[clave] ?? null, setItem: (clave, valor) => { guardado[clave] = valor; } };
  guardarIdDelFondo('sierras', almacenamiento);
  assert.equal(guardado[CLAVE_DEL_FONDO_ANTERIOR], 'sierras');
  assert.equal(leerIdDelFondoAnterior(almacenamiento), 'sierras');
  const roto = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); } };
  assert.equal(leerIdDelFondoAnterior(roto), null);
  assert.doesNotThrow(() => guardarIdDelFondo('sierras', roto));
  assert.equal(leerIdDelFondoAnterior(undefined), null);
});

// ---------------------------------------------------------------------------
// Mapeo de coordenadas de la imagen al tile (object-fit: cover + object-position)
// ---------------------------------------------------------------------------
const cerca = (real, esperado) => assert.ok(Math.abs(real - esperado) < 0.01, `${real} no está cerca de ${esperado}`);

test('tile con la misma proporción que la imagen: el punto queda en el mismo porcentaje', () => {
  const posicion = calcularPosicionEnElTile({ imagen: { ancho: 1536, alto: 1024 }, tile: { ancho: 768, alto: 512 }, encuadre: 'center 25%', punto: { x: 45.5, y: 18.7 } });
  cerca(posicion.x, 45.5);
  cerca(posicion.y, 18.7);
});

test('tile más ancho: se recorta arriba y abajo según el encuadre vertical', () => {
  // Imagen 1500x1000 en tile 1500x500: se escala x1, se ven 500 de 1000 px de alto; con 20% el recorte de arriba es 100 px.
  const posicion = calcularPosicionEnElTile({ imagen: { ancho: 1500, alto: 1000 }, tile: { ancho: 1500, alto: 500 }, encuadre: 'center 20%', punto: { x: 50, y: 30 } });
  cerca(posicion.x, 50);
  cerca(posicion.y, (300 - 100) / 500 * 100); // 40%
});

test('tile vertical: se recortan los costados según el encuadre horizontal', () => {
  // Imagen 1500x1000 en tile 500x1000: escala x1, se ven 500 de 1500 px de ancho; centrado, el recorte de la izquierda es 500 px.
  const centrado = calcularPosicionEnElTile({ imagen: { ancho: 1500, alto: 1000 }, tile: { ancho: 500, alto: 1000 }, encuadre: 'center 25%', punto: { x: 50, y: 18 } });
  cerca(centrado.x, 50);
  cerca(centrado.y, 18);
  const aLaIzquierda = calcularPosicionEnElTile({ imagen: { ancho: 1500, alto: 1000 }, tile: { ancho: 500, alto: 1000 }, encuadre: '0% 0%', punto: { x: 10, y: 18 } });
  cerca(aLaIzquierda.x, 150 / 500 * 100); // 30%
});

test('el ancho de la imagen en el tile sirve para dimensionar la luz de cada ojo', () => {
  cerca(calcularAnchoDeLaImagenEnElTile({ imagen: { ancho: 1500, alto: 1000 }, tile: { ancho: 500, alto: 1000 } }), 1500);
  cerca(calcularAnchoDeLaImagenEnElTile({ imagen: { ancho: 1500, alto: 1000 }, tile: { ancho: 1500, alto: 500 } }), 1500);
});

test('los ojos de todos los fondos quedan dentro del tile apaisado, cuadrado y vertical', () => {
  for (const fondo of fondosDeGaucho) {
    for (const tile of [{ ancho: 1200, alto: 500 }, { ancho: 700, alto: 700 }, { ancho: 390, alto: 600 }]) {
      for (const ojo of [fondo.ojos.izquierdo, fondo.ojos.derecho]) {
        const { x, y } = calcularPosicionEnElTile({ imagen: fondo.tamanoDeLaImagen, tile, encuadre: fondo.encuadre, punto: ojo });
        assert.ok(x > 5 && x < 95 && y > 5 && y < 95, `${fondo.id} en tile ${tile.ancho}x${tile.alto}: el ojo cae en ${x.toFixed(1)}%, ${y.toFixed(1)}%`);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Markup y CSS
// ---------------------------------------------------------------------------
const sala = leer('src', 'components', 'SalaDeVideollamada.astro');
const css = leer('src', 'styles', 'videollamada.css');

// Adaptado: antes exigía que entrevista.js NO conociera el fondo (F1). Ahora (F2, lado navegador) entrevista.js manda
// el fondoId al backend y usa el saludo del fondo; lo que se sigue exigiendo es que no importe el catálogo visual.
test('el tile de Gaucho usa el catálogo de fondos y ya no la foto fija; entrevista.js manda solo el id, sin importar el catálogo', () => {
  assert.match(sala, /fondosDeGaucho/);
  assert.doesNotMatch(sala, /fotoDeLaVideollamada/);
  assert.doesNotMatch(leer('src', 'data', 'fotosDelEscenario.js'), /fotoDeLaVideollamada/);
  assert.doesNotMatch(leer('src', 'scripts', 'entrevista.js'), /data\/fondosDeGaucho|fondoDeGaucho/);
});

test('la capa .ojos-de-gaucho está dentro del tile, tiene dos luces y es decorativa', () => {
  const tile = sala.match(/<div class="tile-gaucho">[\s\S]*?<div class="anillo-voz"/)?.[0] ?? '';
  const capa = tile.match(/<div class="ojos-de-gaucho"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.ok(capa, 'falta la capa de ojos entre la imagen y el anillo');
  assert.match(capa, /aria-hidden="true"/);
  assert.match(capa, /class="luz-del-ojo" data-ojo="izquierdo"/);
  assert.match(capa, /class="luz-del-ojo" data-ojo="derecho"/);
  assert.ok(tile.indexOf('<img') < tile.indexOf('ojos-de-gaucho'), 'la capa va sobre la imagen');
});

// Lo único que se sabe del Gaucho real (Mavi, 06/12/2026): sus ojos parpadean cuando está pensando. Nada más se inventa.
// Parpadear = APAGAR el LED un instante: un resplandor no puede apagar el LED de la foto (ya está al máximo), por eso
// cada ojo tiene un halo fijo (::before) y un disco oscuro (::after) que aparece y desaparece solo al pensar.
test('el CSS de los ojos: halo siempre prendido y disco oscuro que parpadea SOLO al pensar', () => {
  assert.match(css, /\.luz-del-ojo::before\s*\{[^}]*var\(--gaucho-rojo-glow\)/, 'halo rojo siempre prendido');
  assert.match(css, /\.luz-del-ojo::after\s*\{[^}]*var\(--gaucho-taller\)[^}]*opacity:\s*0/, 'disco oscuro, invisible por defecto');
  assert.match(css, /@keyframes titilar-pensando[^\n]*opacity:\s*0\.9/, 'el disco llega a tapar casi todo el LED');
  assert.match(css, /data-subestado="pensando"\]\s*\.luz-del-ojo::after\s*\{[^}]*titilar-pensando 1\.2s/);
  // Escuchando y hablando: ojos fijos, sin ninguna animación
  assert.doesNotMatch(css, /titilar-hablando/);
  assert.doesNotMatch(css, /data-subestado="(escuchando|hablando)"\]\s*\.luz-del-ojo[^{]*\{[^}]*animation/);
  assert.equal((css.match(/@keyframes titilar-/g) ?? []).length, 1, 'hay una sola animación de ojos');
});

test('con prefers-reduced-motion los ojos no titilan y fuera de llamada la capa no se ve', () => {
  const reducido = css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*$/)?.[0] ?? '';
  assert.match(reducido, /\.luz-del-ojo::after\s*\{[^}]*animation:\s*none/);
  assert.match(css, /\.sala:not\(\[data-fase="enLlamada"\]\):not\(\[data-fase="modoRespaldo"\]\)\s*\.ojos-de-gaucho\s*\{\s*display:\s*none/);
});

test('el tile reserva el encuadre del fondo (cover + --encuadre-del-fondo)', () => {
  assert.match(css, /\.tile-gaucho img\s*\{[^}]*object-position:\s*var\(--encuadre-del-fondo/);
  assert.match(css, /\.tile-gaucho img, \.tile-cv img\s*\{[^}]*object-fit:\s*cover/);
});

// --- Volver a llamar cambia de lugar ---

/** DOM mínimo de la sala: el tile con su imagen y las dos luces, localStorage y un ResizeObserver que se puede disparar. */
function crearSalaFalsa() {
  const crearLuz = () => ({ style: {} });
  const luces = { izquierdo: crearLuz(), derecho: crearLuz() };
  const capaDeOjos = { querySelector: (selector) => luces[selector.includes('izquierdo') ? 'izquierdo' : 'derecho'] };
  const imagen = {};
  const tile = {
    clientWidth: 800, clientHeight: 600, dataset: {}, style: { setProperty() {} },
    querySelector: (selector) => (selector === 'img' ? imagen : capaDeOjos),
  };
  const observadoresActivos = new Set();
  class ResizeObserver {
    constructor(alCambiar) { this.alCambiar = alCambiar; }
    observe() { observadoresActivos.add(this); }
    disconnect() { observadoresActivos.delete(this); }
  }
  const guardado = new Map();
  const localStorage = { getItem: (clave) => guardado.get(clave) ?? null, setItem: (clave, valor) => guardado.set(clave, valor) };
  const documento = { querySelector: () => tile, defaultView: { localStorage, ResizeObserver } };
  return { documento, tile, observadoresActivos };
}

test('montar de nuevo el fondo (volver a llamar) cambia de lugar', () => {
  const { documento, tile } = crearSalaFalsa();
  const primero = montarFondoDeLaSala({ documento, azar: () => 0 });
  const segundo = montarFondoDeLaSala({ documento, azar: () => 0 });
  assert.notEqual(segundo.id, primero.id);
  assert.equal(tile.dataset.fondo, segundo.id);
});

test('montar de nuevo no deja observadores del fondo anterior moviendo los ojos', () => {
  const { documento, observadoresActivos } = crearSalaFalsa();
  montarFondoDeLaSala({ documento });
  montarFondoDeLaSala({ documento });
  assert.equal(observadoresActivos.size, 1);
});

test('la página elige otro fondo al volver a la previa', () => {
  const codigo = readFileSync(new URL('../src/scripts/videollamadaPagina.js', import.meta.url), 'utf8');
  assert.match(codigo, /alVolverALaPrevia\(\) \{[^}]*montarFondoDeLaSala\(\)/);
});
