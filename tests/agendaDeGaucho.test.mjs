// Tests de la agenda de Gaucho (spec: specs/agendaDeGaucho.md): calendario, servicio, SQL, rutas,
// permiso para llamar durante un turno y pantalla. La base es siempre un doble: no se toca Neon.
// Correr con: node --test tests/agendaDeGaucho.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import {
  turnosPosibles,
  turnosLibres,
  textoDelTurno,
} from '../src/compartido/calendarioDeGaucho.js';
import { MENSAJE_DE_GAUCHO_EN_REUNION } from '../src/compartido/constantesDeLlamada.js';
import { crearServicioDeAgenda } from '../src/api/servicioDeAgenda.js';
import { crearBaseDeAgendaNeon } from '../src/api/baseDeAgenda.js';
import { crearServicioDeEntrevista } from '../src/api/servicioDeEntrevista.js';
import { responderConServicio, responderConsulta } from '../src/api/respuestasHttp.js';
import { crearGauchoBrain } from '../src/scripts/gauchoBrain.js';
import {
  crearClienteDeAgenda,
  textoDeConfirmacion,
  textoDeContratacionGuardada,
  aplicarDisponibilidad,
  MENSAJE_DE_AGENDA_CAIDA,
} from '../src/scripts/clienteDeAgenda.js';
import { conectarFormularioDeAgenda } from '../src/scripts/formularioDeAgenda.js';
import { agruparPorDia } from '../src/scripts/turnosPorDia.js';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

// Jueves 10/12/2026 a las 09:00 de Argentina (UTC-3).
const AHORA = Date.parse('2026-12-10T12:00:00Z');
const enArgentina = (fechaYHora) => new Date(`${fechaYHora}:00-03:00`).toISOString();

// ---------------------------------------------------------------------------
// Dobles de prueba
// ---------------------------------------------------------------------------

/** Agenda en memoria con la misma interfaz que src/api/baseDeAgenda.js (también rechaza superposiciones). */
function crearAgendaFalsa({ reservas = [], hayLlamada = false } = {}) {
  const seSuperponen = (a, b) => Date.parse(a.inicio) < Date.parse(b.fin) && Date.parse(a.fin) > Date.parse(b.inicio);
  return {
    reservas,
    async listarReservasEntre(desde, hasta) {
      return reservas.filter((r) => seSuperponen(r, { inicio: desde.toISOString(), fin: hasta.toISOString() }));
    },
    async obtenerReservaEnCurso(instante) {
      const ms = instante.getTime();
      return reservas.find((r) => Date.parse(r.inicio) <= ms && ms < Date.parse(r.fin)) ?? null;
    },
    async hayLlamadaEnCurso() {
      return hayLlamada;
    },
    async crearReserva({ reserva, ahora, maximoDeReservasFuturas }) {
      const futuras = reservas.filter((r) => r.email === reserva.email && Date.parse(r.fin) > ahora.getTime());
      if (futuras.length >= maximoDeReservasFuturas) return { rechazo: 'tope' };
      if (reservas.some((r) => seSuperponen(r, reserva))) return { rechazo: 'ocupado' };
      reservas.push({ ...reserva });
      return { reserva: { ...reserva } };
    },
  };
}

const pedidoDeReunion = {
  tipo: 'reunion',
  inicio: enArgentina('2026-12-11T10:00'),
  nombre: 'Ana',
  email: 'ana@empresa.com',
  empresa: 'Empresa SA',
  consentimiento: true,
};
const pedidoDeContratacion = { ...pedidoDeReunion, tipo: 'contratacion', rol: 'DevRel' };

function armarAgenda(opciones = {}) {
  const base = crearAgendaFalsa(opciones);
  const reloj = { ahoraEnMs: opciones.ahora ?? AHORA };
  const servicio = crearServicioDeAgenda({ baseDeAgenda: base, ahora: () => reloj.ahoraEnMs });
  return { servicio, base, reloj };
}

const conEstado = (estado) => (error) => {
  assert.equal(error.estado, estado, error.message);
  return true;
};

// ---------------------------------------------------------------------------
// Calendario (hora de Argentina)
// ---------------------------------------------------------------------------
test('reunión: turnos de 15 minutos de 10 a 18 (hora Argentina), solo días hábiles, 30 días y sin pasado', () => {
  const turnos = turnosPosibles('reunion', AHORA);
  assert.equal(turnos[0].inicio, '2026-12-10T13:00:00.000Z'); // hoy 10:00 ARG
  assert.equal(turnos[0].fin, '2026-12-10T13:15:00.000Z');
  assert.equal(turnos.filter((t) => t.inicio.startsWith('2026-12-10')).length, 32);
  assert.equal(turnos.at(-1).fin, enArgentina('2027-01-08T18:00')); // el día 30 (contando hoy) es viernes 08/01
  for (const { inicio } of turnos) {
    const dia = new Date(Date.parse(inicio) - 3 * 3600_000).getUTCDay();
    assert.ok(dia >= 1 && dia <= 5, `fin de semana: ${inicio}`);
  }
});

test('reunión: los turnos de hoy que ya empezaron no se ofrecen', () => {
  const alMediodia = Date.parse('2026-12-10T15:10:00Z'); // 12:10 ARG
  assert.equal(turnosPosibles('reunion', alMediodia)[0].inicio, enArgentina('2026-12-10T12:15'));
});

test('contratación: ocupa de 10 a 18 y el día en curso ya empezado no se ofrece', () => {
  assert.deepEqual(turnosPosibles('contratacion', AHORA)[0], {
    inicio: enArgentina('2026-12-10T10:00'),
    fin: enArgentina('2026-12-10T18:00'),
  });
  assert.equal(turnosPosibles('contratacion', Date.parse('2026-12-10T14:00:00Z'))[0].inicio, enArgentina('2026-12-11T10:00'));
});

test('un tipo desconocido no tiene turnos', () => {
  assert.deepEqual(turnosPosibles('asado', AHORA), []);
});

test('un día con reunión no se puede contratar y un día contratado no tiene turnos', () => {
  const reunion = { inicio: enArgentina('2026-12-11T10:00'), fin: enArgentina('2026-12-11T10:15') };
  const dias = turnosLibres('contratacion', AHORA, [reunion]).map((t) => t.inicio);
  assert.ok(!dias.includes(enArgentina('2026-12-11T10:00')));
  const contrato = { inicio: enArgentina('2026-12-14T10:00'), fin: enArgentina('2026-12-14T18:00') };
  assert.ok(!turnosLibres('reunion', AHORA, [contrato]).some((t) => t.inicio.startsWith('2026-12-14')));
});

test('el texto del turno dice día y hora de Argentina', () => {
  const texto = textoDelTurno('reunion', '2026-12-11T13:00:00.000Z');
  assert.match(texto, /viernes/);
  assert.match(texto, /11 de diciembre/);
  assert.match(texto, /10:00/);
  assert.doesNotMatch(textoDelTurno('contratacion', '2026-12-11T13:00:00.000Z'), /10:00/);
});

// ---------------------------------------------------------------------------
// Servicio
// ---------------------------------------------------------------------------
test('estado: libre, en reunión según la agenda, o en otra llamada', async () => {
  assert.deepEqual(await armarAgenda().servicio.estado('ip'), { disponibleAhora: true, motivo: null });

  const enTurno = armarAgenda({
    reservas: [{ inicio: enArgentina('2026-12-10T09:00'), fin: enArgentina('2026-12-10T09:30'), email: 'x@x.com' }],
  });
  assert.deepEqual(await enTurno.servicio.estado('ip'), { disponibleAhora: false, motivo: 'reunion' });

  const hablando = armarAgenda({ hayLlamada: true });
  assert.deepEqual(await hablando.servicio.estado('ip'), { disponibleAhora: false, motivo: 'llamada' });
});

test('libres: no ofrece lo reservado y rechaza un tipo inválido con 400', async () => {
  const { servicio } = armarAgenda();
  await servicio.reservar(pedidoDeReunion, 'ip');
  const { libres } = await servicio.libres('reunion', 'ip');
  assert.ok(libres.length > 0);
  assert.ok(!libres.some((t) => t.inicio === pedidoDeReunion.inicio));
  await assert.rejects(servicio.libres('asado', 'ip'), conEstado(400));
});

test('reservar guarda los datos normalizados y calcula el fin en el servidor', async () => {
  const { servicio, base } = armarAgenda();
  const reserva = await servicio.reservar({ ...pedidoDeReunion, email: ' Ana@Empresa.com ', fin: 'cualquier cosa', rol: 'sobra' }, 'ip');
  assert.deepEqual(reserva, {
    tipo: 'reunion',
    inicio: pedidoDeReunion.inicio,
    fin: enArgentina('2026-12-11T10:15'),
    nombre: 'Ana',
    email: 'ana@empresa.com',
    empresa: 'Empresa SA',
    rol: null,
    consentimiento: true,
  });
  assert.equal(base.reservas.length, 1);
});

test('reservar valida los datos: 400 y no guarda nada', async () => {
  const { servicio, base } = armarAgenda();
  const casos = [
    null,
    { ...pedidoDeReunion, tipo: 'asado' },
    { ...pedidoDeReunion, consentimiento: false },
    { ...pedidoDeReunion, email: 'no-es-un-mail' },
    { ...pedidoDeReunion, nombre: '' },
    { ...pedidoDeReunion, empresa: 'x'.repeat(300) },
    { ...pedidoDeContratacion, rol: '' },
    { ...pedidoDeReunion, inicio: enArgentina('2026-12-11T10:10') }, // fuera de la grilla
    { ...pedidoDeReunion, inicio: enArgentina('2026-12-12T10:00') }, // sábado
    { ...pedidoDeReunion, inicio: enArgentina('2026-12-09T10:00') }, // pasado
    { ...pedidoDeReunion, inicio: 'mañana' },
  ];
  for (const [indice, caso] of casos.entries()) {
    await assert.rejects(servicio.reservar(caso, `ip-${indice}`), conEstado(400));
  }
  assert.equal(base.reservas.length, 0);
});

test('reservar un horario tomado da 409 y pasar de 2 reservas futuras da 429', async () => {
  const { servicio } = armarAgenda();
  await servicio.reservar(pedidoDeReunion, 'ip');
  await assert.rejects(servicio.reservar({ ...pedidoDeContratacion, email: 'otra@x.com' }, 'ip'), conEstado(409));
  await servicio.reservar({ ...pedidoDeReunion, inicio: enArgentina('2026-12-11T10:30') }, 'ip');
  await assert.rejects(servicio.reservar({ ...pedidoDeReunion, inicio: enArgentina('2026-12-11T11:00') }, 'ip'), conEstado(429));
});

test('reservar tiene límite de ritmo por IP y campo trampa', async () => {
  const { servicio, base } = armarAgenda();
  // Nunca se contesta "Listo" sin haber guardado: si un autocompletado llena la trampa, la persona se entera
  await assert.rejects(servicio.reservar({ ...pedidoDeReunion, sitioWeb: 'http://spam.com' }, 'bot'), (error) => {
    conEstado(400)(error);
    assert.doesNotMatch(error.message, /spam|trampa|sitio/i);
    return true;
  });
  assert.equal(base.reservas.length, 0);
  for (let intento = 0; intento < 10; intento += 1) {
    await servicio.reservar({ ...pedidoDeReunion, consentimiento: false }, 'ip').catch(() => {});
  }
  await assert.rejects(servicio.reservar(pedidoDeReunion, 'ip'), conEstado(429));
});

// ---------------------------------------------------------------------------
// Llamar durante un turno (validado en el servidor al iniciar)
// ---------------------------------------------------------------------------
const visitante = { nombre: 'Ana', email: 'ana@empresa.com', empresa: 'Empresa SA', puesto: 'DevRel', consentimiento: true };

function armarEntrevista({ agenda, llamadasAnteriores = [] }) {
  const creadas = [];
  const baseDeDatos = {
    async crearEntrevista(datos) {
      creadas.push(datos);
      return `e${creadas.length}`;
    },
    async listarLlamadasDelEmail() {
      return llamadasAnteriores;
    },
  };
  const avisos = [];
  const servicio = crearServicioDeEntrevista({
    baseDeDatos,
    gemini: { generar: async () => 'hola' },
    prompts: {},
    configuracion: { maximoDeInicioPorVentana: 100, ventanaDeRitmoEnMs: 1000, limitarLlamadasPorPersona: true },
    agenda,
    ahora: () => AHORA,
    registrarAviso: (aviso) => avisos.push(aviso),
  });
  return { servicio, creadas, avisos };
}

const reservaDeAhora = { tipo: 'reunion', inicio: enArgentina('2026-12-10T09:00'), fin: enArgentina('2026-12-10T09:30'), email: 'ana@empresa.com' };

test('durante un turno solo puede iniciar la llamada quien lo reservó (mismo email)', async () => {
  const { servicio, creadas } = armarEntrevista({ agenda: crearAgendaFalsa({ reservas: [reservaDeAhora] }) });
  await assert.rejects(servicio.iniciar({ ...visitante, email: 'otro@x.com' }, 'ip'), (error) => {
    assert.equal(error.estado, 423);
    assert.equal(error.message, MENSAJE_DE_GAUCHO_EN_REUNION);
    return true;
  });
  assert.equal(creadas.length, 0);
  assert.ok((await servicio.iniciar({ ...visitante, email: ' ANA@empresa.com ' }, 'ip')).entrevistaId);
});

test('el email de la reserva se compara sin distinguir mayúsculas, de los dos lados', async () => {
  const guardadaConMayusculas = { ...reservaDeAhora, email: 'Ana@Empresa.com' };
  const { servicio } = armarEntrevista({ agenda: crearAgendaFalsa({ reservas: [guardadaConMayusculas] }) });
  assert.ok((await servicio.iniciar({ ...visitante, email: 'ANA@EMPRESA.COM' }, 'ip')).entrevistaId);
});

test('fuera de un turno llama cualquiera, y el límite por persona vale también para quien reservó', async () => {
  const libre = armarEntrevista({ agenda: crearAgendaFalsa() });
  assert.ok((await libre.servicio.iniciar(visitante, 'ip')).entrevistaId);

  const reciente = [{ inicio: new Date(AHORA - 60_000), fin: new Date(AHORA - 30_000) }];
  const conLimite = armarEntrevista({ agenda: crearAgendaFalsa({ reservas: [reservaDeAhora] }), llamadasAnteriores: reciente });
  await assert.rejects(conLimite.servicio.iniciar(visitante, 'ip'), conEstado(429));
});

test('si la agenda falla, la llamada se puede iniciar igual y queda un aviso sin datos personales', async () => {
  const agendaRota = { obtenerReservaEnCurso: async () => { throw new Error(`boom ${visitante.email}`); } };
  const { servicio, avisos } = armarEntrevista({ agenda: agendaRota });
  assert.ok((await servicio.iniciar(visitante, 'ip')).entrevistaId);
  assert.equal(avisos.length, 1);
  assert.doesNotMatch(avisos[0], /ana@/);
});

test('las dependencias reales le dan la agenda al servicio de la entrevista', () => {
  assert.match(leer('src/api/dependenciasReales.js'), /agenda: crearBaseDeAgendaNeon\(/);
});

test('el navegador muestra tal cual el cartel de "en una reunión"', async () => {
  const brain = crearGauchoBrain({
    fetchImpl: async () => ({ ok: false, status: 423, json: async () => ({ error: MENSAJE_DE_GAUCHO_EN_REUNION }) }),
  });
  await assert.rejects(brain.iniciar(visitante), { message: MENSAJE_DE_GAUCHO_EN_REUNION, status: 423 });
});

// ---------------------------------------------------------------------------
// SQL (cliente falso) y migración
// ---------------------------------------------------------------------------
function crearSqlFalso({ filas = [], error = null } = {}) {
  const consultas = [];
  return {
    consultas,
    query(texto, parametros) {
      consultas.push({ texto, parametros });
      return { texto };
    },
    async transaction(pedidos) {
      if (error) throw error;
      return pedidos.map((_, indice) => (indice === pedidos.length - 1 ? filas : []));
    },
  };
}
const reservaCompleta = { ...pedidoDeReunion, fin: enArgentina('2026-12-11T10:15'), rol: null };

test('crearReserva traba por email y controla el tope en la misma transacción', async () => {
  const sql = crearSqlFalso({ filas: [{ id: '1' }] });
  const base = crearBaseDeAgendaNeon('url', sql);
  const resultado = await base.crearReserva({ reserva: reservaCompleta, ahora: new Date(AHORA), maximoDeReservasFuturas: 2 });
  assert.deepEqual(resultado, { reserva: reservaCompleta });
  assert.match(sql.consultas[0].texto, /pg_advisory_xact_lock\(hashtext\(lower\(\$1\)\)\)/);
  assert.match(sql.consultas[1].texto, /INSERT INTO reservas[\s\S]*count\(\*\)/i);
});

test('crearReserva: sin fila es tope; la restricción de exclusión (23P01) es horario ocupado', async () => {
  const pedido = { reserva: reservaCompleta, ahora: new Date(AHORA), maximoDeReservasFuturas: 2 };
  assert.deepEqual(await crearBaseDeAgendaNeon('url', crearSqlFalso()).crearReserva(pedido), { rechazo: 'tope' });
  const choque = Object.assign(new Error('conflicting key'), { code: '23P01' });
  assert.deepEqual(await crearBaseDeAgendaNeon('url', crearSqlFalso({ error: choque })).crearReserva(pedido), { rechazo: 'ocupado' });
  await assert.rejects(crearBaseDeAgendaNeon('url', crearSqlFalso({ error: new Error('sin red') })).crearReserva(pedido), /sin red/);
});

test('la migración 005 crea la tabla con la restricción de exclusión, sin bloques que rompan migrar.mjs', () => {
  const sql = leer('db/migraciones/005_agenda.sql').replace(/--.*$/gm, '');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS reservas/);
  assert.match(sql, /EXCLUDE USING gist \(tstzrange\(inicio, fin\) WITH &&\)/);
  assert.doesNotMatch(sql, /\$\$/);
});

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------
test('POST responde 201 y GET responde con los errores en JSON', async () => {
  const { servicio } = armarAgenda();
  const pedido = new Request('http://x/api/agenda/reservas', { method: 'POST', body: JSON.stringify(pedidoDeReunion) });
  const creada = await responderConServicio(pedido, (s, cuerpo, ip) => s.reservar(cuerpo, ip), () => servicio, 201);
  assert.equal(creada.status, 201);

  const consulta = new Request('http://x/api/agenda/libres?tipo=asado');
  const respuesta = await responderConsulta(consulta, (s, ip) => s.libres('asado', ip), () => servicio);
  assert.equal(respuesta.status, 400);
  assert.ok((await respuesta.json()).error);
});

test('existen las tres rutas, sin prerender', () => {
  for (const ruta of ['estado', 'libres', 'reservas']) {
    assert.match(leer(`src/pages/api/agenda/${ruta}.js`), /export const prerender = false/);
  }
});

// ---------------------------------------------------------------------------
// Navegador
// ---------------------------------------------------------------------------
const respuestaJson = (status, cuerpo) => async () => ({ ok: status < 300, status, json: async () => cuerpo });

test('el cliente nunca simula que se guardó: red caída o 500 dan el mensaje de agenda caída', async () => {
  const sinRed = crearClienteDeAgenda({ fetchImpl: async () => { throw new Error('offline'); } });
  await assert.rejects(sinRed.reservar(pedidoDeReunion), { message: MENSAJE_DE_AGENDA_CAIDA });
  await assert.rejects(sinRed.listarLibres('reunion'), { message: MENSAJE_DE_AGENDA_CAIDA });
  const rota = crearClienteDeAgenda({ fetchImpl: respuestaJson(500, { error: 'x' }) });
  await assert.rejects(rota.reservar(pedidoDeReunion), { message: MENSAJE_DE_AGENDA_CAIDA });
});

test('el cliente: 409 y 429 tienen mensaje propio y el estado caído deja "Llamar ahora" habilitado', async () => {
  const con = (status) => crearClienteDeAgenda({ fetchImpl: respuestaJson(status, { error: 'detalle' }) });
  await assert.rejects(con(409).reservar(pedidoDeReunion), { status: 409 });
  await assert.rejects(con(429).reservar(pedidoDeReunion), { message: 'detalle', status: 429 });
  assert.deepEqual(await con(500).consultarEstado(), { disponibleAhora: true, motivo: null });
});

function crearElementoFalso(atributos = {}) {
  const guardados = new Map(Object.entries(atributos));
  return {
    textContent: '',
    hidden: false,
    getAttribute: (nombre) => guardados.get(nombre) ?? null,
    setAttribute: (nombre, valor) => guardados.set(nombre, String(valor)),
    removeAttribute: (nombre) => guardados.delete(nombre),
  };
}

test('ocupado: "Llamar ahora" se deshabilita, dice que está en reunión y ofrece entrar a quien tiene turno', () => {
  const elementos = {
    botonLlamar: crearElementoFalso({ href: '/videollamada/' }),
    estado: crearElementoFalso(),
    enlaceConTurno: crearElementoFalso(),
  };
  aplicarDisponibilidad(elementos, { disponibleAhora: false, motivo: 'reunion' });
  assert.equal(elementos.botonLlamar.getAttribute('href'), null);
  assert.equal(elementos.botonLlamar.getAttribute('aria-disabled'), 'true');
  assert.match(elementos.estado.textContent, /Estoy en una reunión/);
  assert.match(elementos.estado.textContent, /[Pp]rogram/);
  assert.equal(elementos.enlaceConTurno.hidden, false);

  aplicarDisponibilidad(elementos, { disponibleAhora: true, motivo: null });
  assert.equal(elementos.botonLlamar.getAttribute('href'), '/videollamada/');
  assert.equal(elementos.botonLlamar.getAttribute('aria-disabled'), null);
  assert.equal(elementos.enlaceConTurno.hidden, true);
});

test('en otra llamada (sin reunión agendada) no se ofrece "¿Tenés turno ahora?"', () => {
  const elementos = { botonLlamar: crearElementoFalso(), estado: crearElementoFalso(), enlaceConTurno: crearElementoFalso() };
  aplicarDisponibilidad(elementos, { disponibleAhora: false, motivo: 'llamada' });
  assert.equal(elementos.enlaceConTurno.hidden, true);
});

test('la confirmación de una reunión dice día, hora de Argentina y cómo entrar, sin prometer mails', () => {
  const texto = textoDeConfirmacion({ ...reservaCompleta });
  for (const dato of [/viernes/, /11 de diciembre/, /10:00/, /Argentina/, /videollamada/i, /ana@empresa\.com/]) assert.match(texto, dato);
  assert.doesNotMatch(texto, /te (mando|llega|envi)/i);
});

test('al volver se ve la empresa, el rol y el día en que arranca (solo si se guardó con fecha y no pasó)', () => {
  const guardada = { empresa: 'Empresa SA', rol: 'DevRel', inicio: enArgentina('2026-12-11T10:00'), fin: enArgentina('2026-12-11T18:00') };
  const texto = textoDeContratacionGuardada(guardada, AHORA);
  for (const dato of ['Empresa SA', 'DevRel', '11 de diciembre']) assert.ok(texto.includes(dato), dato);
  assert.equal(textoDeContratacionGuardada({ empresa: 'Demo', rol: 'DevRel' }, AHORA), null);
  assert.equal(textoDeContratacionGuardada(guardada, Date.parse('2027-01-01T00:00:00Z')), null);
});

// ---------------------------------------------------------------------------
// Pantalla
// ---------------------------------------------------------------------------
test('#entrevista: textos nuevos y tres botones', () => {
  const invitacion = leer('src/components/Entrevista.astro');
  assert.match(invitacion, /Entrevistame, nomás\.<span>Preguntá sin vueltas\.<\/span>/);
  assert.ok(invitacion.includes('Arrimá una silla y largá las preguntas, paisano. Yo contesto la posta, aunque se me caliente la Raspberry.'));
  for (const boton of ['Llamar ahora', 'Programar reunión', 'Contratar']) assert.match(invitacion, new RegExp(`>\\s*${boton}\\s*<`), boton);
  assert.doesNotMatch(invitacion, /Te entrevisto/);
});

// La tarjeta de "videollamada entrante" (specs/agendaDeGaucho.md)
function crearElementosDeLaTarjeta() {
  return {
    botonLlamar: crearElementoFalso({ href: '/videollamada/' }),
    estado: crearElementoFalso(),
    enlaceConTurno: crearElementoFalso(),
    pantallaAtajo: crearElementoFalso({ href: '/videollamada/' }),
    indicador: { ...crearElementoFalso(), hidden: true, dataset: {} },
  };
}

test('indicador: "En línea" o "En reunión" según la agenda, y la pantalla solo lleva a la llamada si está disponible', () => {
  const elementos = crearElementosDeLaTarjeta();
  aplicarDisponibilidad(elementos, { disponibleAhora: false, motivo: 'agenda' });
  assert.equal(elementos.indicador.hidden, false);
  assert.equal(elementos.indicador.textContent, 'En reunión');
  assert.equal(elementos.indicador.dataset.estado, 'en-reunion');
  assert.equal(elementos.pantallaAtajo.getAttribute('href'), null);

  aplicarDisponibilidad(elementos, { disponibleAhora: true, motivo: null });
  assert.equal(elementos.indicador.textContent, 'En línea');
  assert.equal(elementos.indicador.dataset.estado, 'en-linea');
  assert.equal(elementos.pantallaAtajo.getAttribute('href'), '/videollamada/');
});

test('indicador: si la agenda no responde, no afirma "En línea" (pero deja llamar)', async () => {
  const elementos = crearElementosDeLaTarjeta();
  const caida = crearClienteDeAgenda({ fetchImpl: respuestaJson(500, { error: 'detalle' }) });
  aplicarDisponibilidad(elementos, { disponibleAhora: true, motivo: null });
  aplicarDisponibilidad(elementos, await caida.consultarEstado());
  assert.equal(elementos.indicador.hidden, true);
  assert.equal(elementos.indicador.textContent, '');
  assert.equal(elementos.botonLlamar.getAttribute('href'), '/videollamada/');
});

test('#entrevista: la tarjeta tiene pinta de videollamada entrante', () => {
  const invitacion = leer('src/components/Entrevista.astro');
  assert.match(invitacion, /class="llamada-entrante"/);
  assert.match(invitacion, />Videollamada · 5 min</);
  assert.match(invitacion, />Gaucho</);
  assert.match(invitacion, /fotoDeLaLlamada/);
  // Arranca sin afirmar nada hasta que la agenda conteste
  assert.match(invitacion, /id="indicador-de-gaucho"[^>]*\shidden/);
  // La pantalla es un atajo para el dedo: no se repite en el teclado ni en el lector de pantalla
  assert.match(invitacion, /<a\b[^>]*id="pantalla-llamar"[^>]*href="\/videollamada\/"[^>]*tabindex="-1"[^>]*aria-hidden="true"/);

  const portada = leer('src/scripts/agendaEnLaPortada.js');
  assert.match(portada, /#indicador-de-gaucho/);
  assert.match(portada, /#pantalla-llamar/);
});

test('#entrevista: botón principal grande con cámara SVG y latido solo si se permite el movimiento', () => {
  const css = leer('src/styles/global.css');
  assert.match(css, /\.llamada-entrante \.boton-llamar-grande \{[^}]*min-height: 56px/);
  assert.match(css, /\.llamada-controles \.con-turno a \{[^}]*min-height: 44px/);
  assert.match(css, /\.boton-llamar-grande::before \{[^}]*mask:[^}]*data:image\/svg\+xml/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.llamada-indicador::before \{ animation: latido-de-llamada/);
});

test('los diálogos aclaran que la reunión es una videollamada y piden consentimiento', () => {
  assert.ok(existsSync(new URL('../src/components/DialogoDeAgenda.astro', import.meta.url)));
  assert.match(leer('src/components/DialogoDeAgenda.astro'), /videollamada conmigo/);
  const campos = leer('src/components/CamposDeReserva.astro');
  for (const nombre of ['nombre', 'email', 'consentimiento']) assert.ok(campos.includes(`name="${nombre}"`), nombre);
});

test('el formulario del fin de la llamada usa la misma agenda', () => {
  assert.match(leer('src/components/FormularioDeContratacion.astro'), /<CamposDeReserva tipo="contratacion"/);
  assert.match(leer('src/scripts/contratacion.js'), /conectarFormularioDeAgenda/);
});

// ---------------------------------------------------------------------------
// Selector de turnos: primero el día (botones) y, en una reunión, después el horario
// ---------------------------------------------------------------------------
const turno = (fechaYHora) => ({ inicio: enArgentina(fechaYHora) });

test('agruparPorDia junta los horarios de cada día, en hora de Argentina', () => {
  const dias = agruparPorDia([turno('2026-12-10T10:00'), turno('2026-12-10T17:45'), turno('2026-12-11T10:15')]);
  assert.deepEqual(dias.map(({ clave, etiqueta }) => [clave, etiqueta]), [['2026-12-10', 'Jue 10 dic'], ['2026-12-11', 'Vie 11 dic']]);
  assert.deepEqual(dias[0].turnos, [
    { inicio: enArgentina('2026-12-10T10:00'), hora: '10:00' },
    { inicio: enArgentina('2026-12-10T17:45'), hora: '17:45' },
  ]);
  // Las 23:00 de Argentina ya son el día siguiente en UTC: se agrupa por el día de acá
  assert.equal(agruparPorDia([turno('2026-12-10T23:00')])[0].clave, '2026-12-10');
  assert.deepEqual(agruparPorDia([]), []);
});

test('el selector son radios (sin <select>), con resumen, scroll horizontal y zonas de 44 px', () => {
  const campos = leer('src/components/CamposDeReserva.astro');
  assert.doesNotMatch(campos, /<select/);
  for (const marca of ['data-dias', 'data-horarios', 'data-elegido', '<fieldset', '<legend']) assert.ok(campos.includes(marca), marca);
  const css = leer('src/styles/global.css');
  assert.match(css, /\.selector-de-turno \{[^}]*min-width: 0/);
  assert.match(css, /\.dias \{[^}]*overflow-x: auto/);
  assert.match(css, /\.opcion-de-turno span \{[^}]*min-height: 44px/);
  assert.match(css, /\.opcion-de-turno input:focus-visible \+ span/);
});

test('apenas se conecta, el formulario no deja enviar (todavía no hay turno elegido)', () => {
  const formulario = crearFormularioFalso(valoresDelFormulario);
  formulario.campos['button[type="submit"]'].disabled = false; // así viene "Contratame" en el HTML
  conectarFormularioDeAgenda(formulario, { tipo: 'contratacion', cliente: {} });
  assert.equal(botonDe(formulario).disabled, true);
});

// ---------------------------------------------------------------------------
// Formulario (con un doble mínimo del DOM)
// ---------------------------------------------------------------------------
function crearElementoDeDom() {
  return {
    hijos: [],
    textContent: '',
    hidden: false,
    append(...nuevos) { this.hijos.push(...nuevos); },
    replaceChildren(...nuevos) { this.hijos = nuevos; },
  };
}

function crearFormularioFalso(valores) {
  const campos = Object.fromEntries(Object.entries(valores).map(([nombre, value]) => [
    `[name="${nombre}"]`, { value, checked: value === true },
  ]));
  for (const marca of ['[data-dias]', '[data-horarios]', '[data-campo-horarios]', '[data-elegido]', '[data-estado]']) campos[marca] = crearElementoDeDom();
  campos['button[type="submit"]'] = { disabled: true };
  campos['[data-fecha]'] = { value: '' };
  const oyentes = {};
  return {
    campos,
    oyentes,
    ownerDocument: { createElement: crearElementoDeDom },
    querySelector: (selector) => campos[selector] ?? null,
    addEventListener: (tipo, funcion) => { oyentes[tipo] = funcion; },
    reportValidity: () => true,
  };
}
const valoresDelFormulario = { nombre: 'Ana', email: 'ana@empresa.com', empresa: 'Empresa SA', rol: 'DevRel', consentimiento: true };
const turnoDePrueba = { inicio: reservaCompleta.inicio, fin: reservaCompleta.fin };
const segundoTurno = turno('2026-12-11T10:15');
const enviarFormulario = (formulario) => formulario.oyentes.submit({ preventDefault() {} });
/** Lo que hace la persona al tocar un radio. */
const elegir = (formulario, name, value) => formulario.oyentes.change({ target: { name, value } });
const radios = (formulario, marca) => formulario.campos[marca].hijos.map((etiqueta) => etiqueta.hijos[0]);
const botonDe = (formulario) => formulario.campos['button[type="submit"]'];
const resumenDe = (formulario) => formulario.campos['[data-elegido]'].textContent;

/** Arma el formulario ya cargado, con un cliente falso que anota lo que le piden. */
async function armarFormulario({ tipo = 'reunion', libres = [turnoDePrueba, segundoTurno], reservar } = {}) {
  const formulario = crearFormularioFalso(valoresDelFormulario);
  const registro = { libres, pedidos: [], guardadas: [] };
  const cliente = {
    listarLibres: async () => registro.libres,
    reservar: async (pedido) => {
      registro.pedidos.push(pedido);
      return reservar ? reservar(pedido, registro) : { ...pedido, fin: turnoDePrueba.fin };
    },
  };
  const { cargarTurnos } = conectarFormularioDeAgenda(formulario, { tipo, cliente, alReservar: (r) => registro.guardadas.push(r) });
  await cargarTurnos();
  return { formulario, registro, cargarTurnos };
}

test('el formulario ofrece los días libres sin preseleccionar nada y no deja enviar a ciegas', async () => {
  const { formulario, registro } = await armarFormulario();
  assert.deepEqual(radios(formulario, '[data-dias]').map((radio) => [radio.type, radio.name, radio.checked]), [['radio', 'dia', false]]);
  assert.equal(formulario.campos['[data-campo-horarios]'].hidden, true);
  assert.equal(botonDe(formulario).disabled, true);
  assert.match(resumenDe(formulario), /Todavía no elegiste/);
  await enviarFormulario(formulario);
  assert.equal(registro.pedidos.length, 0);
});

test('reunión: al elegir el día aparecen los horarios, y recién con horario se puede reservar', async () => {
  const { formulario } = await armarFormulario();
  elegir(formulario, 'dia', '2026-12-11');
  assert.equal(formulario.campos['[data-campo-horarios]'].hidden, false);
  assert.deepEqual(radios(formulario, '[data-horarios]').map((radio) => radio.value), [turnoDePrueba.inicio, segundoTurno.inicio]);
  assert.equal(botonDe(formulario).disabled, true);
  elegir(formulario, 'inicio', segundoTurno.inicio);
  assert.equal(botonDe(formulario).disabled, false);
  assert.equal(resumenDe(formulario), 'Elegiste: viernes, 11 de diciembre a las 10:15');
});

test('contratación: se elige solo el día, reserva, confirma y queda deshabilitado hasta elegir otro', async () => {
  const { formulario, registro } = await armarFormulario({ tipo: 'contratacion', libres: [turnoDePrueba] });
  elegir(formulario, 'fecha', '11/12/2026');
  assert.equal(resumenDe(formulario), 'Elegiste: viernes, 11 de diciembre de 2026');
  await enviarFormulario(formulario);
  assert.deepEqual(registro.pedidos[0], {
    tipo: 'contratacion', inicio: turnoDePrueba.inicio, nombre: 'Ana', email: 'ana@empresa.com', empresa: 'Empresa SA',
    rol: 'DevRel', consentimiento: true, sitioWeb: '',
  });
  assert.equal(registro.guardadas.length, 1);
  assert.match(formulario.campos['[data-estado]'].textContent, /11 de diciembre/);
  assert.equal(botonDe(formulario).disabled, true);
  await enviarFormulario(formulario);
  assert.equal(registro.pedidos.length, 1);
});

test('contratación: la fecha se escribe a mano y un día que no está libre no se puede reservar', async () => {
  const { formulario, registro } = await armarFormulario({ tipo: 'contratacion', libres: [turnoDePrueba] });
  elegir(formulario, 'fecha', '12/12/2026'); // sábado
  assert.match(resumenDe(formulario), /no lo tengo libre/);
  assert.equal(botonDe(formulario).disabled, true);
  await enviarFormulario(formulario);
  assert.equal(registro.pedidos.length, 0);
});

test('contratación: se puede escribir un rol que no está en la lista', async () => {
  const { formulario, registro } = await armarFormulario({ tipo: 'contratacion', libres: [turnoDePrueba] });
  formulario.campos['[name="rol"]'].value = 'otro';
  formulario.campos['[name="otroRol"]'] = { value: ' Cebador de mates ' };
  elegir(formulario, 'fecha', '11/12/2026');
  await enviarFormulario(formulario);
  assert.equal(registro.pedidos[0].rol, 'Cebador de mates');
});

test('para contratar se puede anotar una fecha de acá a un año; las reuniones siguen a 30 días', () => {
  const ultimo = (tipo) => Date.parse(turnosPosibles(tipo, AHORA).at(-1).inicio) - AHORA;
  const unDia = 24 * 60 * 60 * 1000;
  assert.ok(ultimo('contratacion') > 360 * unDia);
  assert.ok(ultimo('reunion') < 31 * unDia);
});

test('al recargar los turnos se conserva la elección si sigue libre, y se suelta si ya no está', async () => {
  const { formulario, registro, cargarTurnos } = await armarFormulario();
  elegir(formulario, 'dia', '2026-12-11');
  elegir(formulario, 'inicio', segundoTurno.inicio);
  await cargarTurnos();
  assert.deepEqual(radios(formulario, '[data-horarios]').map((radio) => radio.checked), [false, true]);
  assert.equal(botonDe(formulario).disabled, false);

  registro.libres = [turnoDePrueba];
  await cargarTurnos();
  assert.deepEqual(radios(formulario, '[data-horarios]').map((radio) => radio.checked), [false]);
  assert.equal(botonDe(formulario).disabled, true);
  assert.doesNotMatch(resumenDe(formulario), /^Elegiste/);
});

test('si otro ganó el horario (409), avisa y no deja enviar con el inicio vacío', async () => {
  const { formulario, registro } = await armarFormulario({
    reservar: (pedido, estado) => {
      estado.libres = [turnoDePrueba];
      throw Object.assign(new Error('Uh, ganado'), { status: 409 });
    },
  });
  elegir(formulario, 'dia', '2026-12-11');
  elegir(formulario, 'inicio', segundoTurno.inicio);
  await enviarFormulario(formulario);
  assert.equal(formulario.campos['[data-estado]'].textContent, 'Uh, ganado');
  assert.equal(botonDe(formulario).disabled, true);
  await enviarFormulario(formulario);
  assert.equal(registro.pedidos.length, 1);
});

test('si la base falla, el formulario avisa, no da nada por guardado y conserva la elección', async () => {
  const { formulario, registro } = await armarFormulario({
    reservar: () => { throw new Error(MENSAJE_DE_AGENDA_CAIDA); },
  });
  elegir(formulario, 'dia', '2026-12-11');
  elegir(formulario, 'inicio', turnoDePrueba.inicio);
  await enviarFormulario(formulario);
  assert.equal(formulario.campos['[data-estado]'].textContent, MENSAJE_DE_AGENDA_CAIDA);
  assert.equal(registro.guardadas.length, 0);
  assert.equal(botonDe(formulario).disabled, false);
});

test('si no se pueden traer los turnos, no queda nada para elegir ni para enviar', async () => {
  const formulario = crearFormularioFalso(valoresDelFormulario);
  const cliente = { listarLibres: async () => { throw new Error(MENSAJE_DE_AGENDA_CAIDA); }, reservar: async () => assert.fail('no debe reservar') };
  await conectarFormularioDeAgenda(formulario, { tipo: 'reunion', cliente }).cargarTurnos();
  assert.deepEqual(radios(formulario, '[data-dias]'), []);
  assert.equal(botonDe(formulario).disabled, true);
  assert.equal(formulario.campos['[data-estado]'].textContent, MENSAJE_DE_AGENDA_CAIDA);
  await enviarFormulario(formulario);
});
