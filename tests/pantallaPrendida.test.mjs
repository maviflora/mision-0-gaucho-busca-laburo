// Tests de la pantalla prendida durante la llamada (Screen Wake Lock). Corren en Node, sin DOM:
// el navegador y el documento son falsos y se inyectan en la fábrica.
// Spec: specs/videollamadaPantallaCompleta.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearPantallaPrendida, faseNecesitaPantallaPrendida } from '../src/scripts/pantallaPrendida.js';

/** Un documento falso con visibilityState y listeners que se pueden disparar a mano. */
function crearDocumentoFalso() {
  const escuchas = new Map();
  return {
    visibilityState: 'visible',
    addEventListener: (tipo, funcion) => escuchas.set(tipo, funcion),
    removeEventListener: (tipo, funcion) => { if (escuchas.get(tipo) === funcion) escuchas.delete(tipo); },
    hayEscuchaDe: (tipo) => escuchas.has(tipo),
    disparar: (tipo) => escuchas.get(tipo)?.(),
  };
}

/** Un navegador falso con wakeLock. `fallar` hace que cada pedido sea rechazado. */
function crearNavegadorFalso({ fallar = false } = {}) {
  const navegador = { pedidos: 0, sentinelas: [] };
  navegador.wakeLock = {
    request: async (tipo) => {
      navegador.pedidos += 1;
      assert.equal(tipo, 'screen');
      if (fallar) throw new DOMException('no permitido', 'NotAllowedError');
      const sentinel = { released: false, release: async () => { sentinel.released = true; } };
      navegador.sentinelas.push(sentinel);
      return sentinel;
    },
  };
  return navegador;
}

test('sin soporte de wakeLock no rompe y devuelve false', async () => {
  const pantalla = crearPantallaPrendida({ navegador: {}, documento: crearDocumentoFalso() });
  assert.equal(await pantalla.mantener(), false);
  await pantalla.soltar(); // tampoco rompe
});

test('sin navegador ni documento tampoco rompe', async () => {
  const pantalla = crearPantallaPrendida({});
  assert.equal(await pantalla.mantener(), false);
  await pantalla.soltar();
});

test('si el pedido sale bien devuelve true y guarda el sentinel', async () => {
  const navegador = crearNavegadorFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento: crearDocumentoFalso() });
  assert.equal(await pantalla.mantener(), true);
  assert.equal(navegador.pedidos, 1);
  assert.equal(pantalla.estaPrendida(), true);
});

test('si el pedido falla devuelve false sin lanzar', async () => {
  const pantalla = crearPantallaPrendida({ navegador: crearNavegadorFalso({ fallar: true }), documento: crearDocumentoFalso() });
  assert.equal(await pantalla.mantener(), false);
  assert.equal(pantalla.estaPrendida(), false);
});

test('soltar libera el sentinel y quita el listener de visibilitychange', async () => {
  const navegador = crearNavegadorFalso();
  const documento = crearDocumentoFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento });
  await pantalla.mantener();
  assert.equal(documento.hayEscuchaDe('visibilitychange'), true);
  await pantalla.soltar();
  assert.equal(navegador.sentinelas[0].released, true);
  assert.equal(documento.hayEscuchaDe('visibilitychange'), false);
  assert.equal(pantalla.estaPrendida(), false);
});

test('al volver la pestaña a ser visible re-pide el lock si la llamada sigue', async () => {
  const navegador = crearNavegadorFalso();
  const documento = crearDocumentoFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento });
  await pantalla.mantener();
  // El navegador libera el lock solo al pasar a segundo plano.
  navegador.sentinelas[0].released = true;
  documento.visibilityState = 'hidden';
  documento.disparar('visibilitychange');
  documento.visibilityState = 'visible';
  documento.disparar('visibilitychange');
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(navegador.pedidos, 2);
});

test('con la pestaña oculta no pide el lock', async () => {
  const navegador = crearNavegadorFalso();
  const documento = crearDocumentoFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento });
  await pantalla.mantener();
  navegador.sentinelas[0].released = true;
  documento.visibilityState = 'hidden';
  documento.disparar('visibilitychange');
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(navegador.pedidos, 1);
});

test('no duplica pedidos: mantener repetido o visibilitychange con el lock vigente no vuelve a pedir', async () => {
  const navegador = crearNavegadorFalso();
  const documento = crearDocumentoFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento });
  await Promise.all([pantalla.mantener(), pantalla.mantener()]); // dos a la vez
  await pantalla.mantener();
  documento.disparar('visibilitychange'); // el lock sigue vigente
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(navegador.pedidos, 1);
});

test('después de soltar, volver a ser visible no pide el lock', async () => {
  const navegador = crearNavegadorFalso();
  const documento = crearDocumentoFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento });
  await pantalla.mantener();
  await pantalla.soltar();
  documento.disparar('visibilitychange'); // ya no hay escucha: no pasa nada
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(navegador.pedidos, 1);
});

test('soltar mientras el pedido está en vuelo libera el lock apenas llega', async () => {
  const navegador = crearNavegadorFalso();
  const pantalla = crearPantallaPrendida({ navegador, documento: crearDocumentoFalso() });
  const pedido = pantalla.mantener();
  await pantalla.soltar();
  await pedido;
  assert.equal(navegador.sentinelas[0].released, true);
  assert.equal(pantalla.estaPrendida(), false);
});

test('faseNecesitaPantallaPrendida: solo las fases con la llamada en curso', () => {
  for (const fase of ['conectando', 'enLlamada', 'modoRespaldo']) assert.equal(faseNecesitaPantallaPrendida(fase), true, fase);
  for (const fase of ['lobby', 'terminada', undefined, '']) assert.equal(faseNecesitaPantallaPrendida(fase), false, String(fase));
});

test('videollamadaPagina.js importa y usa el módulo de pantalla prendida', () => {
  const codigo = readFileSync(new URL('../src/scripts/videollamadaPagina.js', import.meta.url), 'utf8');
  assert.match(codigo, /from '\.\/pantallaPrendida\.js'/);
  assert.match(codigo, /crearPantallaPrendida\(/);
  assert.match(codigo, /faseNecesitaPantallaPrendida\(/);
  assert.match(codigo, /pantallaPrendida\.soltar\(/);
});
