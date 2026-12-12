// Spec: specs/cierreYLimitesDeLlamada.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pideCortar } from '../src/scripts/cierreDeLlamada.js';
import { crearEstadoInicial, reducir } from '../src/scripts/estadoLlamada.js';
import { crearGauchoBrain } from '../src/scripts/gauchoBrain.js';
import { construirContextoDeLlamada } from '../src/api/contextoDeLlamada.js';
import { motivoParaNoLlamar } from '../src/api/limiteDeLlamadasPorPersona.js';
import { crearBaseDeDatosNeon } from '../src/api/baseDeDatos.js';
import { crearServicioDeEntrevista } from '../src/api/servicioDeEntrevista.js';
import { MENSAJE_DE_LLAMADA_RECIENTE, MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY } from '../src/compartido/constantesDeLlamada.js';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const enLlamada = () => ['unirse', 'conectado'].reduce((estado, tipo) => reducir(estado, { tipo }), crearEstadoInicial());

test('pideCortar reconoce el pedido de cortar', () => {
  for (const frase of ['cortar', 'Cortá.', 'dale, cortá la llamada', 'Colgá nomás', 'cortemos acá', 'corta']) assert.equal(pideCortar(frase), true, frase);
});

test('pideCortar no se confunde con otras frases', () => {
  for (const frase of ['fue una experiencia corta', 'hola Gaucho', '', 'en este puesto vas a tener que cortar cables todos los días']) {
    assert.equal(pideCortar(frase), false, frase);
  }
});

test('la pantalla de cierre trae el formulario "Contratame para esto", sin importar por qué terminó', () => {
  const sala = leer('src/components/SalaDeVideollamada.astro');
  const capaTerminada = sala.slice(sala.indexOf('class="capa capa-terminada"'), sala.indexOf('class="encabezado-de-sala"'));
  // Va dentro de la capa y sin condiciones: se ve con cualquier motivo de cierre (la capa solo existe en la fase terminada).
  assert.match(capaTerminada, /<FormularioDeContratacion \/>/);
  assert.doesNotMatch(sala, /enlace-laburamos|¿Laburamos juntos\?|#formulario-contratacion/, 'el enlace viejo a la home sobra');
});

test('el formulario de contratación conserva sus textos, ids y script', () => {
  const formulario = leer('src/components/FormularioDeContratacion.astro');
  assert.match(formulario, /id="formulario-contratacion"/);
  assert.match(formulario, /<h3>Contratame para esto<\/h3>/);
  assert.match(formulario, /<label>Empresa<input name="empresa" required autocomplete="organization"><\/label>/);
  assert.match(formulario, /<CampoDeRol \/>/);
  assert.match(leer('src/components/CampoDeRol.astro'), /<label>Rol<select name="rol">/);
  assert.match(leer('src/data/rolesDeContratacion.js'), /\['DevRel', 'Presentador de eventos', 'Anfitrión de comunidad', 'Maker de hardware'\]/);
  assert.match(formulario, /<button class="boton boton-lleno" type="submit">Contratame<\/button>/);
  assert.ok(formulario.includes('Escribí la fecha y queda anotado en mi agenda.'));
  assert.doesNotMatch(formulario, /Demo: se guarda solo en este navegador/);
  assert.match(formulario, /import '\.\.\/scripts\/contratacion\.js'/);
});

test('el contexto le pide a Gaucho venderse e informarse del laburo, sin darle un cuestionario', () => {
  const contexto = construirContextoDeLlamada({ nombre: 'Ana' });
  assert.match(contexto, /vendete/i);
  assert.match(contexto, /modalidad/);
  assert.match(contexto, /no como un cuestionario/);
  assert.doesNotMatch(contexto, /de a una cosa por turno/);
});

const AHORA = Date.parse('2026-12-08T20:00:00Z');
const llamadaHace = (minutos) => ({ inicio: new Date(AHORA - (minutos + 3) * 60_000), fin: new Date(AHORA - minutos * 60_000) });

test('límite: la primera llamada y una posterior a los 5 minutos pasan', () => {
  assert.equal(motivoParaNoLlamar([], AHORA), null);
  assert.equal(motivoParaNoLlamar([llamadaHace(6)], AHORA), null);
});

test('límite: dentro de los 5 minutos pide esperar, también si quedó sin cerrar', () => {
  assert.equal(motivoParaNoLlamar([llamadaHace(4)], AHORA), MENSAJE_DE_LLAMADA_RECIENTE);
  assert.equal(motivoParaNoLlamar([{ inicio: new Date(AHORA - 60_000), fin: null }], AHORA), MENSAJE_DE_LLAMADA_RECIENTE);
});

test('límite: la cuarta llamada del día argentino se frena; las de ayer no cuentan', () => {
  assert.equal(motivoParaNoLlamar([llamadaHace(60), llamadaHace(120), llamadaHace(180)], AHORA), MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY);
  const ayer = llamadaHace(18 * 60); // 23:00 del día anterior en Argentina
  assert.equal(motivoParaNoLlamar([llamadaHace(60), llamadaHace(120), ayer], AHORA), null);
});

test('la base busca las llamadas por email sin distinguir mayúsculas', async () => {
  const consultas = [];
  const sql = { query: async (texto, parametros) => { consultas.push({ texto, parametros }); return [{ inicio: 'i', fin: null }]; } };
  const llamadas = await crearBaseDeDatosNeon('url-falsa', sql).listarLlamadasDelEmail('Ana@x.com', new Date(AHORA));
  assert.deepEqual(llamadas, [{ inicio: 'i', fin: null }]);
  assert.match(consultas[0].texto, /lower\(c\.email\) = lower\(\$1\)/);
});

test('iniciar responde 429 con el cartel y no crea la entrevista', async () => {
  let creadas = 0;
  const servicio = crearServicioDeEntrevista({
    baseDeDatos: { listarLlamadasDelEmail: async () => [llamadaHace(1)], crearEntrevista: async () => { creadas += 1; return 'e1'; } },
    gemini: {}, prompts: {}, ahora: () => AHORA,
    configuracion: { limitarLlamadasPorPersona: true, maximoDeInicioPorVentana: 5, maximoDeMensajesPorVentana: 5, ventanaDeRitmoEnMs: 1000 },
  });
  const datos = { nombre: 'Ana', email: 'ana@x.com', empresa: 'X', puesto: 'Y', consentimiento: true };
  await assert.rejects(servicio.iniciar(datos, 'ip'), { estado: 429, message: MENSAJE_DE_LLAMADA_RECIENTE });
  assert.equal(creadas, 0);
});

test('el navegador muestra el cartel del servidor y no "hay mucha gente"', async () => {
  for (const mensaje of [MENSAJE_DE_LLAMADA_RECIENTE, MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY]) {
    const fetchImpl = async () => ({ ok: false, status: 429, json: async () => ({ error: mensaje }) });
    await assert.rejects(crearGauchoBrain({ fetchImpl }).iniciar({}), { message: mensaje });
  }
});

test('la UI corta recién cuando Gaucho termina de hablar', () => {
  const codigo = leer('src/scripts/entrevista.js');
  assert.match(codigo, /alTerminarTodo: \(\) => terminarElTurnoDeGaucho\(\)/);
  assert.match(codigo, /pideCortar\(/);
});

test('GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA=false apaga también el freno por IP', async () => {
  const { leerConfiguracion } = await import('../src/api/configuracion.js');
  const base = { DATABASE_URL: 'x', GEMINI_API_KEY: 'x' };
  assert.equal(leerConfiguracion(base).maximoDeInicioPorVentana, 5);
  assert.equal(leerConfiguracion({ ...base, GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA: 'false' }).maximoDeInicioPorVentana, Infinity);
});
