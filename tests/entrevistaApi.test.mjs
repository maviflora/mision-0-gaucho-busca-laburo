// Tests del backend de la entrevista (lógica pura en src/api/, con base de datos y Gemini falsos).
// Correr con: node --test tests/entrevistaApi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import { crearServicioDeEntrevista, ErrorDeApi } from '../src/api/servicioDeEntrevista.js';
import { crearLimitadorDeRitmo } from '../src/api/limitadorDeRitmo.js';
import { leerConfiguracion, ErrorDeConfiguracion } from '../src/api/configuracion.js';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const CLAVE_SECRETA_DE_PRUEBA = 'CLAVE-SECRETA-NO-DEBE-SALIR';

// ---------------------------------------------------------------------------
// Dobles de prueba
// ---------------------------------------------------------------------------

/** Base de datos en memoria con la misma interfaz que src/api/baseDeDatos.js. */
function crearBaseFalsa() {
  const datos = { contratantes: [], entrevistas: [], mensajes: [], ofertas: [], usoDiario: {} };
  return {
    datos,
    async crearEntrevista({ contratante, inicio, fondoId = 'oficina' }) {
      datos.contratantes.push({ ...contratante });
      const entrevista = { id: `e${datos.entrevistas.length + 1}`, contratante: { ...contratante }, fondoId, inicio, fin: null, modoRespaldo: false };
      datos.entrevistas.push(entrevista);
      return entrevista.id;
    },
    async obtenerEntrevista(id) {
      return datos.entrevistas.find((e) => e.id === id) ?? null;
    },
    async listarMensajes(id) {
      return datos.mensajes.filter((m) => m.entrevistaId === id).sort((a, b) => a.orden - b.orden);
    },
    async guardarMensaje({ entrevistaId, autor, texto }) {
      const orden = datos.mensajes.filter((m) => m.entrevistaId === entrevistaId).length + 1;
      datos.mensajes.push({ entrevistaId, autor, texto, orden });
    },
    async marcarModoRespaldo(id) {
      (await this.obtenerEntrevista(id)).modoRespaldo = true;
    },
    async cerrarEntrevista(id, fin) {
      (await this.obtenerEntrevista(id)).fin = fin;
    },
    async guardarOferta({ entrevistaId, oferta }) {
      datos.ofertas.push({ entrevistaId, ...oferta });
    },
    async leerPedidosDeGeminiDelDia(fecha) {
      return datos.usoDiario[fecha] ?? 0;
    },
    async sumarPedidoDeGemini(fecha) {
      datos.usoDiario[fecha] = (datos.usoDiario[fecha] ?? 0) + 1;
    },
  };
}

/** Gemini falso: responde lo que le indiquen y recuerda cada llamada. */
function crearGeminiFalso({ respuestas = [], falla = false } = {}) {
  const llamadas = [];
  return {
    llamadas,
    async generar(pedido) {
      llamadas.push(pedido);
      // Un error real podría arrastrar la clave en su mensaje: el servicio no debe exponerlo.
      if (falla) throw new Error(`Gemini rechazó la clave ${CLAVE_SECRETA_DE_PRUEBA}`);
      return respuestas.shift() ?? 'Dale, contame más, mi estimado.';
    },
  };
}

const datosValidos = {
  nombre: 'Ana Reclutadora',
  email: 'ana@empresa.com',
  empresa: 'Empresa SA',
  puesto: 'Operario de fierros',
  consentimiento: true,
};

/** Arma el servicio con todo inyectado. `reloj` permite adelantar la hora. */
function armarServicio({ gemini = crearGeminiFalso(), configuracion = {}, base = crearBaseFalsa() } = {}) {
  const reloj = { ahoraEnMs: Date.UTC(2026, 11, 1, 12, 0, 0) };
  const servicio = crearServicioDeEntrevista({
    baseDeDatos: base,
    gemini,
    prompts: { promptDeGaucho: 'PROMPT-GAUCHO-DE-PRUEBA', promptDeExtraccion: 'PROMPT-EXTRACCION-DE-PRUEBA' },
    configuracion: {
      limiteDiarioDeGemini: 100,
      duracionMaximaDeLlamadaEnMs: 5 * 60 * 1000,
      maximoDeInicioPorVentana: 3,
      maximoDeMensajesPorVentana: 50,
      ventanaDeRitmoEnMs: 60 * 1000,
      ...configuracion,
    },
    ahora: () => reloj.ahoraEnMs,
  });
  return { servicio, base, gemini, reloj };
}

async function iniciarLlamada(servicio, datos = datosValidos, ip = '1.1.1.1') {
  const { entrevistaId } = await servicio.iniciar(datos, ip);
  return entrevistaId;
}

async function esperarError(promesa, estadoEsperado) {
  await assert.rejects(promesa, (error) => {
    assert.ok(error instanceof ErrorDeApi, `se esperaba ErrorDeApi y fue ${error}`);
    assert.equal(error.estado, estadoEsperado);
    return true;
  });
}

// ---------------------------------------------------------------------------
// Validaciones
// ---------------------------------------------------------------------------

test('iniciar rechaza datos inválidos con 400', async () => {
  const { servicio } = armarServicio({ configuracion: { maximoDeInicioPorVentana: 100 } });
  const casosInvalidos = [
    { ...datosValidos, consentimiento: false },
    { ...datosValidos, consentimiento: 'true' },
    { ...datosValidos, email: 'esto-no-es-un-mail' },
    { ...datosValidos, nombre: '' },
    { ...datosValidos, nombre: 'x'.repeat(200) },
    { ...datosValidos, empresa: 'x'.repeat(300) },
    { ...datosValidos, puesto: '   ' },
    { ...datosValidos, email: undefined },
    null,
  ];
  for (const caso of casosInvalidos) {
    await esperarError(servicio.iniciar(caso, '9.9.9.9'), 400);
  }
});

test('iniciar guarda al contratante normalizado (sin espacios sobrantes) y devuelve entrevistaId', async () => {
  const { servicio, base } = armarServicio();
  const id = await iniciarLlamada(servicio, { ...datosValidos, nombre: '  Ana  ', email: ' Ana@Empresa.com ' });
  assert.ok(id);
  assert.equal(base.datos.contratantes[0].nombre, 'Ana');
  assert.equal(base.datos.contratantes[0].email, 'ana@empresa.com');
  assert.equal(base.datos.contratantes[0].consentimiento, true);
});

test('campo trampa (honeypot) lleno: responde como si nada pero no guarda nada', async () => {
  const { servicio, base } = armarServicio();
  const respuesta = await servicio.iniciar({ ...datosValidos, sitioWeb: 'http://spam.com' }, '2.2.2.2');
  assert.ok(respuesta.entrevistaId);
  assert.equal(base.datos.contratantes.length, 0);
  assert.equal(base.datos.entrevistas.length, 0);
});

test('mensaje: valida entrevistaId, texto vacío y texto demasiado largo', async () => {
  const { servicio } = armarServicio();
  const id = await iniciarLlamada(servicio);
  await esperarError(servicio.enviarMensaje({ entrevistaId: id, texto: '   ' }, '1.1.1.1'), 400);
  await esperarError(servicio.enviarMensaje({ entrevistaId: id, texto: 'a'.repeat(2000) }, '1.1.1.1'), 400);
  await esperarError(servicio.enviarMensaje({ entrevistaId: 'no-existe', texto: 'hola' }, '1.1.1.1'), 404);
  await esperarError(servicio.enviarMensaje({ texto: 'hola' }, '1.1.1.1'), 400);
});

// ---------------------------------------------------------------------------
// Flujo completo
// ---------------------------------------------------------------------------

test('flujo iniciar -> mensaje -> finalizar guarda todo y extrae la oferta', async () => {
  const oferta = { puesto: 'Gaucho de planta', empresa: 'Empresa SA', sueldo: 'USD 2000', modalidad: 'presencial', resumen: 'Le ofrecen el puesto.' };
  const gemini = crearGeminiFalso({ respuestas: ['Buenas, ¿cómo andamos?', '```json\n' + JSON.stringify(oferta) + '\n```'] });
  const { servicio, base } = armarServicio({ gemini });

  const id = await iniciarLlamada(servicio);
  const respuesta = await servicio.enviarMensaje({ entrevistaId: id, texto: 'Hola Gaucho, te ofrezco un puesto' }, '1.1.1.1');
  assert.deepEqual(respuesta, { respuesta: 'Buenas, ¿cómo andamos?', modoRespaldo: false });

  // Se guardan los dos mensajes, en orden y con su autor.
  assert.deepEqual(
    base.datos.mensajes.map((m) => [m.autor, m.orden]),
    [['contratante', 1], ['gaucho', 2]],
  );
  // Gemini recibió el prompt del personaje y el historial.
  // C3: el prompt de Gaucho lleva al final el contexto de la llamada (nombre, empresa, puesto y fondo).
  assert.ok(gemini.llamadas[0].instruccionDeSistema.startsWith('PROMPT-GAUCHO-DE-PRUEBA'));
  assert.match(gemini.llamadas[0].instruccionDeSistema, /Ana Reclutadora/);
  assert.equal(gemini.llamadas[0].historial.at(-1).texto, 'Hola Gaucho, te ofrezco un puesto');

  const cierre = await servicio.finalizar({ entrevistaId: id });
  assert.equal(cierre.ok, true);
  assert.equal(cierre.oferta.sueldo, 'USD 2000');
  assert.equal(base.datos.ofertas.length, 1);
  assert.equal(base.datos.ofertas[0].estado, 'extraida');
  assert.ok(base.datos.entrevistas[0].fin, 'la entrevista queda cerrada');
  assert.equal(gemini.llamadas[1].instruccionDeSistema, 'PROMPT-EXTRACCION-DE-PRUEBA');
});

test('finalizar: si Gemini devuelve algo que no es JSON, guarda la oferta del formulario', async () => {
  const gemini = crearGeminiFalso({ respuestas: ['Buenas', 'esto no es json'] });
  const { servicio, base } = armarServicio({ gemini });
  const id = await iniciarLlamada(servicio);
  await servicio.enviarMensaje({ entrevistaId: id, texto: 'hola' }, '1.1.1.1');
  const cierre = await servicio.finalizar({ entrevistaId: id });
  assert.equal(cierre.ok, true);
  assert.equal(cierre.oferta.puesto, datosValidos.puesto);
  assert.equal(cierre.oferta.empresa, datosValidos.empresa);
  assert.equal(base.datos.ofertas[0].estado, 'del_formulario');
});

test('finalizar: si Gemini falla, guarda la oferta del formulario sin tirar error', async () => {
  const { servicio, base } = armarServicio({ gemini: crearGeminiFalso({ falla: true }) });
  const id = await iniciarLlamada(servicio);
  const cierre = await servicio.finalizar({ entrevistaId: id });
  assert.equal(cierre.ok, true);
  assert.equal(base.datos.ofertas[0].estado, 'del_formulario');
});

test('finalizar dos veces: la segunda da 409', async () => {
  const { servicio } = armarServicio();
  const id = await iniciarLlamada(servicio);
  await servicio.finalizar({ entrevistaId: id });
  await esperarError(servicio.finalizar({ entrevistaId: id }), 409);
});

// ---------------------------------------------------------------------------
// Límites y modo respaldo
// ---------------------------------------------------------------------------

test('modo respaldo: si Gemini falla responde la excusa del personaje, la guarda y no tira error', async () => {
  const { servicio, base } = armarServicio({ gemini: crearGeminiFalso({ falla: true }) });
  const id = await iniciarLlamada(servicio);
  const respuesta = await servicio.enviarMensaje({ entrevistaId: id, texto: 'hola' }, '1.1.1.1');
  assert.equal(respuesta.modoRespaldo, true);
  assert.match(respuesta.respuesta, /señal/i);
  assert.match(respuesta.respuesta, /mail/i);
  assert.equal(base.datos.mensajes.length, 2, 'se guardan el mensaje de la persona y la excusa de Gaucho');
  assert.equal(base.datos.entrevistas[0].modoRespaldo, true);
});

test('modo respaldo: una vez activado no vuelve a llamar a Gemini en esa entrevista', async () => {
  const gemini = crearGeminiFalso({ falla: true });
  const { servicio } = armarServicio({ gemini });
  const id = await iniciarLlamada(servicio);
  await servicio.enviarMensaje({ entrevistaId: id, texto: 'hola' }, '1.1.1.1');
  await servicio.enviarMensaje({ entrevistaId: id, texto: 'hola otra vez' }, '1.1.1.1');
  assert.equal(gemini.llamadas.length, 1);
});

test('tope diario: con el cupo agotado responde en modo respaldo sin llamar a Gemini', async () => {
  const gemini = crearGeminiFalso();
  const { servicio, base } = armarServicio({ gemini, configuracion: { limiteDiarioDeGemini: 2 } });
  base.datos.usoDiario['2026-12-01'] = 2;
  const id = await iniciarLlamada(servicio);
  const respuesta = await servicio.enviarMensaje({ entrevistaId: id, texto: 'hola' }, '1.1.1.1');
  assert.equal(respuesta.modoRespaldo, true);
  assert.equal(gemini.llamadas.length, 0);
});

test('tope diario: cada pedido a Gemini suma al contador del día', async () => {
  const { servicio, base } = armarServicio();
  const id = await iniciarLlamada(servicio);
  await servicio.enviarMensaje({ entrevistaId: id, texto: 'uno' }, '1.1.1.1');
  await servicio.enviarMensaje({ entrevistaId: id, texto: 'dos' }, '1.1.1.1');
  assert.equal(base.datos.usoDiario['2026-12-01'], 2);
});

test('límite de 5 minutos: pasado el límite se rechaza el mensaje con 410 y no se guarda', async () => {
  const { servicio, base, reloj } = armarServicio();
  const id = await iniciarLlamada(servicio);
  reloj.ahoraEnMs += 5 * 60 * 1000 + 1;
  await esperarError(servicio.enviarMensaje({ entrevistaId: id, texto: 'tarde' }, '1.1.1.1'), 410);
  assert.equal(base.datos.mensajes.length, 0);
});

test('mensaje sobre una entrevista ya finalizada da 409', async () => {
  const { servicio } = armarServicio();
  const id = await iniciarLlamada(servicio);
  await servicio.finalizar({ entrevistaId: id });
  await esperarError(servicio.enviarMensaje({ entrevistaId: id, texto: 'hola' }, '1.1.1.1'), 409);
});

test('rate limit por IP: la IP que se pasa de iniciar llamadas recibe 429, otra IP no', async () => {
  const { servicio } = armarServicio({ configuracion: { maximoDeInicioPorVentana: 2 } });
  await iniciarLlamada(servicio, datosValidos, '5.5.5.5');
  await iniciarLlamada(servicio, datosValidos, '5.5.5.5');
  await esperarError(servicio.iniciar(datosValidos, '5.5.5.5'), 429);
  await iniciarLlamada(servicio, datosValidos, '6.6.6.6');
});

test('rate limit por IP: también aplica a los mensajes', async () => {
  const { servicio } = armarServicio({ configuracion: { maximoDeMensajesPorVentana: 1 } });
  const id = await iniciarLlamada(servicio);
  await servicio.enviarMensaje({ entrevistaId: id, texto: 'uno' }, '7.7.7.7');
  await esperarError(servicio.enviarMensaje({ entrevistaId: id, texto: 'dos' }, '7.7.7.7'), 429);
});

test('limitador de ritmo: la ventana se libera con el tiempo', () => {
  let ahoraEnMs = 0;
  const limitador = crearLimitadorDeRitmo({ maximo: 2, ventanaMs: 1000, ahora: () => ahoraEnMs });
  assert.equal(limitador.intentar('ip'), true);
  assert.equal(limitador.intentar('ip'), true);
  assert.equal(limitador.intentar('ip'), false);
  ahoraEnMs = 1001;
  assert.equal(limitador.intentar('ip'), true);
});

// ---------------------------------------------------------------------------
// Secretos y configuración
// ---------------------------------------------------------------------------

test('la clave de Gemini no aparece en ninguna respuesta ni en los errores', async () => {
  const { servicio } = armarServicio({ gemini: crearGeminiFalso({ falla: true }) });
  const id = await iniciarLlamada(servicio);
  const respuestas = [
    await servicio.enviarMensaje({ entrevistaId: id, texto: 'hola' }, '1.1.1.1'),
    await servicio.finalizar({ entrevistaId: id }),
  ];
  assert.ok(!JSON.stringify(respuestas).includes(CLAVE_SECRETA_DE_PRUEBA));
});

test('configuración: si faltan DATABASE_URL y GEMINI_API_KEY hay un error claro con los nombres', () => {
  assert.throws(() => leerConfiguracion({}), (error) => {
    assert.ok(error instanceof ErrorDeConfiguracion);
    assert.match(error.message, /DATABASE_URL/);
    assert.match(error.message, /GEMINI_API_KEY/);
    return true;
  });
});

test('configuración: valores por defecto conservadores y modelo configurable', () => {
  const porDefecto = leerConfiguracion({ DATABASE_URL: 'x', GEMINI_API_KEY: 'y' });
  assert.ok(porDefecto.limiteDiarioDeGemini > 0 && porDefecto.limiteDiarioDeGemini <= 200);
  assert.match(porDefecto.modeloDeGemini, /flash/i);
  assert.equal(porDefecto.duracionMaximaDeLlamadaEnMs, 5 * 60 * 1000);
  const personalizada = leerConfiguracion({ DATABASE_URL: 'x', GEMINI_API_KEY: 'y', GEMINI_MODEL: 'otro-modelo', GEMINI_DAILY_LIMIT: '10' });
  assert.equal(personalizada.modeloDeGemini, 'otro-modelo');
  assert.equal(personalizada.limiteDiarioDeGemini, 10);
});

// ---------------------------------------------------------------------------
// Estructura del repo (migración, rutas, .env)
// ---------------------------------------------------------------------------

test('existen la migración SQL con las 5 tablas, el script de migrar y .env.example sin valores', () => {
  const sql = readFileSync(join(RAIZ_DEL_REPO, 'db/migraciones/001_entrevista.sql'), 'utf8');
  for (const tabla of ['contratantes', 'entrevistas', 'mensajes', 'ofertas_laburo', 'uso_diario']) {
    assert.match(sql, new RegExp(`CREATE TABLE IF NOT EXISTS ${tabla}`), `falta la tabla ${tabla}`);
  }
  assert.ok(existsSync(join(RAIZ_DEL_REPO, 'scripts/migrar.mjs')));
  const ejemplo = readFileSync(join(RAIZ_DEL_REPO, '.env.example'), 'utf8');
  assert.match(ejemplo, /^DATABASE_URL=$/m);
  assert.match(ejemplo, /^GEMINI_API_KEY=$/m);
  assert.match(readFileSync(join(RAIZ_DEL_REPO, '.gitignore'), 'utf8'), /^\.env$/m);
});

test('las tres rutas de API existen y son server-side (prerender = false)', () => {
  for (const ruta of ['iniciar', 'mensaje', 'finalizar']) {
    const archivo = join(RAIZ_DEL_REPO, `src/pages/api/entrevista/${ruta}.js`);
    assert.ok(existsSync(archivo), `falta ${ruta}.js`);
    assert.match(readFileSync(archivo, 'utf8'), /export const prerender = false/);
  }
});
