// Test del margen superior del collage del hero (spec: specs/webGaucho.md, mecánica 1).
// Corre src/scripts/escenarios.js con una página de mentira, scrolleada hasta el final del recorrido,
// y calcula dónde queda el borde de arriba de las columnas y de la foto central.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const ALTO_DE_PANTALLA = 950;
const BORDE_INFERIOR_DE_LA_NAV = 16 + 60; // la píldora está a 16 px de arriba y mide 60 px
const AIRE_MINIMO_BAJO_LA_NAV = 16;

/** Hero de mentira: solo lo que el script lee y escribe, ya scrolleado las 2 pantallas del recorrido. */
function crearHeroDeMentira() {
  const elemento = () => ({ style: {}, querySelectorAll: () => [] });
  const fila = elemento();
  const centro = elemento();
  const lados = [elemento(), elemento()];
  const hero = {
    dataset: { escenario: 'hero' },
    getBoundingClientRect: () => ({ top: -ALTO_DE_PANTALLA * 2 }),
    querySelector: (selector) => ({ '.expande-fila': fila, '.expande-centro': centro })[selector] ?? null,
    querySelectorAll: (selector) => (selector === '.expande-lado' ? lados : []),
  };
  return { hero, fila, lados };
}

test('al final del scroll, las columnas y la foto central del hero quedan enteras, con aire bajo la nav', async () => {
  const { hero, fila, lados } = crearHeroDeMentira();
  globalThis.innerHeight = ALTO_DE_PANTALLA;
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.addEventListener = () => {};
  globalThis.document = { querySelectorAll: () => [hero] };
  await import('../src/scripts/escenarios.js');

  const margenSuperior = parseFloat(fila.style.paddingTop ?? fila.style.padding);
  assert.ok(
    margenSuperior >= BORDE_INFERIOR_DE_LA_NAV + AIRE_MINIMO_BAJO_LA_NAV,
    `la foto central arranca a ${margenSuperior} px: queda tapada por la nav`,
  );

  // Las columnas suben con translateY(%) sobre su propio alto: se calcula dónde termina su borde de arriba.
  const altoDelContenido = ALTO_DE_PANTALLA - margenSuperior - parseFloat(fila.style.paddingBottom);
  for (const lado of lados) {
    const altoDelLado = lado.style.height ? altoDelContenido * parseFloat(lado.style.height) / 100 : altoDelContenido;
    const huecoArriba = lado.style.alignSelf === 'flex-end' ? altoDelContenido - altoDelLado : 0;
    const subida = parseFloat(lado.style.transform.match(/translateY\((-?[\d.]+)%\)/)[1]) / 100;
    const bordeSuperior = margenSuperior + huecoArriba + subida * altoDelLado;
    assert.ok(Math.abs(bordeSuperior - margenSuperior) < 1, `la columna arranca en ${Math.round(bordeSuperior)} px en vez de ${margenSuperior} px`);
  }
});
