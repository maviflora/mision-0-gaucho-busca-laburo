// Tests del cableado de la videollamada con la API de Gaucho (fase 3 de specs/entrevistaApiGaucho.md).
// Cubre lo que se puede probar sin navegador: el despachador de eventos del turno y los textos del componente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { procesarEventosDelTurno, partirLetraEnOraciones, decidirCierreDelTurno, conRespaldoDeVozDelNavegador } from '../src/scripts/despachadorDeTurno.js';

/** Convierte una lista de eventos en un async iterable, como lo entrega brain.enviarTurnoDeVoz. */
async function* comoStream(eventos) {
  for (const evento of eventos) yield evento;
}

/** Manejadores de prueba: anotan en orden todo lo que se les avisa. */
function crearManejadoresDePrueba() {
  const llamadas = [];
  const anotar = (nombre) => (...argumentos) => llamadas.push([nombre, ...argumentos]);
  return {
    llamadas,
    manejadores: {
      alTranscript: anotar('transcript'),
      alOracion: anotar('oracion'),
      alCanto: anotar('canto'),
      alBuscando: anotar('buscando'),
      alRespaldo: anotar('respaldo'),
      alErrorDeApi: anotar('error'),
      alTerminar: anotar('terminar'),
      alCorte: anotar('corte'),
    },
  };
}

test('un turno normal avisa transcript, oraciones en orden y done', async () => {
  const { llamadas, manejadores } = crearManejadoresDePrueba();
  const resultado = await procesarEventosDelTurno(comoStream([
    { evento: 'transcript', datos: { text: 'hola gaucho' } },
    { evento: 'sentence', datos: { text: 'Buenas.', index: 0 } },
    { evento: 'sentence', datos: { text: 'Contame.', index: 1 } },
    { evento: 'done', datos: { full: 'Buenas. Contame.' } },
  ]), manejadores);
  assert.deepEqual(llamadas, [
    ['transcript', 'hola gaucho'],
    ['oracion', 'Buenas.', 0],
    ['oracion', 'Contame.', 1],
    ['terminar', { full: 'Buenas. Contame.' }],
  ]);
  assert.deepEqual(resultado, { termino: 'done', huboAudioParaDecir: true });
});

test('tool_start avisa que está buscando y sing manda la letra', async () => {
  const { llamadas, manejadores } = crearManejadoresDePrueba();
  await procesarEventosDelTurno(comoStream([
    { evento: 'tool_start', datos: { nombre: 'buscar' } },
    { evento: 'sing', datos: { lyrics: 'la la la' } },
    { evento: 'done', datos: { full: '' } },
  ]), manejadores);
  assert.deepEqual(llamadas.slice(0, 2), [['buscando'], ['canto', 'la la la']]);
});

test('un evento respaldo avisa el motivo y la excusa, y corta el turno', async () => {
  const { llamadas, manejadores } = crearManejadoresDePrueba();
  const resultado = await procesarEventosDelTurno(comoStream([
    { evento: 'respaldo', datos: { motivo: 'sin_creditos', excusa: 'Se cortó la señal.' } },
    { evento: 'sentence', datos: { text: 'esto ya no debería procesarse', index: 0 } },
  ]), manejadores);
  assert.deepEqual(llamadas, [['respaldo', { motivo: 'sin_creditos', excusa: 'Se cortó la señal.' }]]);
  assert.equal(resultado.termino, 'respaldo');
});

test('un evento error de la API avisa el mensaje y termina el turno', async () => {
  const { llamadas, manejadores } = crearManejadoresDePrueba();
  const resultado = await procesarEventosDelTurno(comoStream([
    { evento: 'error', datos: { message: 'No entendí el audio' } },
  ]), manejadores);
  assert.deepEqual(llamadas, [['error', 'No entendí el audio']]);
  assert.equal(resultado.termino, 'error');
});

test('si el stream se corta sin done, respaldo ni error, avisa el corte', async () => {
  const { llamadas, manejadores } = crearManejadoresDePrueba();
  const resultado = await procesarEventosDelTurno(comoStream([
    { evento: 'sentence', datos: { text: 'Buenas.', index: 0 } },
  ]), manejadores);
  assert.deepEqual(llamadas.at(-1), ['corte']);
  assert.deepEqual(resultado, { termino: 'corte', huboAudioParaDecir: true });
});

test('ignora eventos desconocidos y datos mal formados sin romperse', async () => {
  const { llamadas, manejadores } = crearManejadoresDePrueba();
  await procesarEventosDelTurno(comoStream([
    { evento: 'evento_raro', datos: { x: 1 } },
    { evento: 'transcript', datos: null },
    { evento: 'sentence', datos: { text: '   ', index: 0 } },
    { evento: 'done', datos: {} },
  ]), manejadores);
  assert.deepEqual(llamadas, [['terminar', {}]]);
});

test('si falta un manejador no se rompe (todos son opcionales)', async () => {
  const resultado = await procesarEventosDelTurno(comoStream([
    { evento: 'sentence', datos: { text: 'Buenas.', index: 0 } },
    { evento: 'done', datos: {} },
  ]), {});
  assert.equal(resultado.termino, 'done');
});

test('partirLetraEnOraciones respeta el máximo de caracteres y no pierde texto', () => {
  const renglones = Array.from({ length: 40 }, (_, numero) => `Renglón número ${numero} de la letra`);
  const oraciones = partirLetraEnOraciones(renglones.join('\n'), 200);
  assert.ok(oraciones.length > 1);
  for (const oracion of oraciones) assert.ok(oracion.length <= 200, `se pasó de largo: ${oracion.length}`);
  assert.equal(oraciones.join(' ').replace(/\s+/g, ' '), renglones.join(' ').replace(/\s+/g, ' '));
});

test('partirLetraEnOraciones corta un renglón gigante y devuelve [] si no hay letra', () => {
  const largo = 'palabra '.repeat(100).trim();
  const oraciones = partirLetraEnOraciones(largo, 120);
  assert.ok(oraciones.every((oracion) => oracion.length <= 120));
  assert.deepEqual(partirLetraEnOraciones('   '), []);
  assert.deepEqual(partirLetraEnOraciones(undefined), []);
});

// ---------- Textos del componente (src/components/SalaDeVideollamada.astro; antes estaba en Entrevista.astro) ----------

const componente = readFileSync(new URL('../src/components/SalaDeVideollamada.astro', import.meta.url), 'utf8');

test('el aviso del lobby dice que la voz se transcribe en un servidor externo y que no se guarda el audio (F1)', () => {
  const aviso = componente.match(/<label class="consentimiento">[\s\S]*?<\/label>/)?.[0] ?? '';
  assert.match(aviso, /servidor/i);
  assert.match(aviso, /audio/i);
  assert.match(aviso, /transcripci/i);
});

test('el aviso ya no dice que la voz la reconoce el navegador', () => {
  assert.doesNotMatch(componente, /La voz la reconoce tu navegador/);
});

test('hay un indicador accesible de "Gaucho está buscando algo" que arranca oculto (E5)', () => {
  const indicador = componente.match(/<[^>]*id="indicador-buscando"[^>]*>/)?.[0] ?? '';
  assert.ok(indicador, 'falta el elemento #indicador-buscando');
  assert.match(indicador, /hidden/);
  assert.match(componente, /buscando algo/i);
});

// ---------------------------------------------------------------------------
// Fase A del plan de correcciones (specs/entrevistaApiGaucho.md): A1, A3 y A4
// ---------------------------------------------------------------------------
test('A1: un turno con canto y sin oraciones cuenta como audio para decir', async () => {
  const { manejadores } = crearManejadoresDePrueba();
  const resultado = await procesarEventosDelTurno(comoStream([
    { evento: 'sing', datos: { lyrics: 'Cielito lindo' } },
    { evento: 'done', datos: {} },
  ]), manejadores);
  assert.deepEqual(resultado, { termino: 'done', huboAudioParaDecir: true });
});

test('A1: un turno sin oraciones ni canto no tiene audio para decir', async () => {
  const { manejadores } = crearManejadoresDePrueba();
  const resultado = await procesarEventosDelTurno(comoStream([{ evento: 'done', datos: {} }]), manejadores);
  assert.deepEqual(resultado, { termino: 'done', huboAudioParaDecir: false });
});

test('A3/A4: un turno sin error siempre se cierra con marcarFin (con o sin audio en cola)', () => {
  assert.deepEqual(decidirCierreDelTurno({}), { marcarFin: true, desactivarVozPorApi: false, mensajeParaElChat: null });
});

test('A3: un corte de red cierra con marcarFin y avisa el error en el chat', () => {
  const cierre = decidirCierreDelTurno({ error: Object.assign(new Error('Se cortó la conexión.'), { status: 0 }) });
  assert.deepEqual(cierre, { marcarFin: true, desactivarVozPorApi: false, mensajeParaElChat: 'Se cortó la conexión.' });
});

test('A3: si el servidor dice que no hay voz (503), se desactiva la voz por API sin mensaje del error', () => {
  const cierre = decidirCierreDelTurno({ error: Object.assign(new Error('sin voz'), { status: 503 }) });
  assert.equal(cierre.marcarFin, true);
  assert.equal(cierre.desactivarVozPorApi, true);
  assert.equal(cierre.mensajeParaElChat, null);
});

test('A3: un error sin texto usa el mensaje por defecto', () => {
  const cierre = decidirCierreDelTurno({ error: new Error('') });
  assert.match(cierre.mensajeParaElChat, /no pude procesar/i);
});

// ---------------------------------------------------------------------------
// Fase B del plan de correcciones: B2 (respaldo con la voz del navegador)
// ---------------------------------------------------------------------------
/** Voz del navegador de prueba: anota qué dijo y deja terminar a mano. */
function crearVozDePrueba({ puedeHablar = true } = {}) {
  const voz = { puedeHablar, dichos: [], callada: 0, terminarElUltimo: null };
  voz.hablar = (texto, { alTerminar }) => { voz.dichos.push(texto); voz.terminarElUltimo = alTerminar; };
  voz.callar = () => { voz.callada += 1; };
  return voz;
}
const errorConEstatus = (status) => Object.assign(new Error(`error ${status}`), { status });

for (const estatus of [502, 503]) {
  test(`B2: si /voz da ${estatus}, la oración se dice con la voz del navegador, en orden`, async () => {
    const voz = crearVozDePrueba();
    const reproducidos = [];
    const { obtenerAudio, reproducir } = conRespaldoDeVozDelNavegador({
      obtenerAudio: async () => { throw errorConEstatus(estatus); },
      reproducir: (audio) => { reproducidos.push(audio); return { terminado: Promise.resolve(), detener() {} }; },
      voz,
    });
    const audio = await obtenerAudio('Buenas, che.');
    const reproduccion = reproducir(audio);
    assert.deepEqual(voz.dichos, ['Buenas, che.']);
    assert.equal(reproducidos.length, 0, 'no se usa el reproductor de audios');
    let termino = false;
    reproduccion.terminado.then(() => { termino = true; });
    await Promise.resolve();
    assert.equal(termino, false, 'sigue hablando hasta que la voz avise');
    voz.terminarElUltimo();
    await reproduccion.terminado;
  });
}

test('B2: detener una oración dicha por el navegador calla la voz y termina la espera', async () => {
  const voz = crearVozDePrueba();
  const { obtenerAudio, reproducir } = conRespaldoDeVozDelNavegador({ obtenerAudio: async () => { throw errorConEstatus(503); }, reproducir: () => {}, voz });
  const reproduccion = reproducir(await obtenerAudio('Hola'));
  reproduccion.detener();
  await reproduccion.terminado;
  assert.equal(voz.callada, 1);
});

test('B2: un audio que sí llegó se reproduce normal, sin tocar la voz del navegador', async () => {
  const voz = crearVozDePrueba();
  const reproducidos = [];
  const { obtenerAudio, reproducir } = conRespaldoDeVozDelNavegador({
    obtenerAudio: async () => 'WAV',
    reproducir: (audio) => { reproducidos.push(audio); return { terminado: Promise.resolve(), detener() {} }; },
    voz,
  });
  reproducir(await obtenerAudio('Hola'));
  assert.deepEqual(reproducidos, ['WAV']);
  assert.deepEqual(voz.dichos, []);
});

test('B2: otros errores (o un navegador sin voz) siguen fallando como antes', async () => {
  const conError = (status, voz) => conRespaldoDeVozDelNavegador({ obtenerAudio: async () => { throw errorConEstatus(status); }, reproducir: () => {}, voz }).obtenerAudio('x');
  await assert.rejects(() => conError(423, crearVozDePrueba()), /423/);
  await assert.rejects(() => conError(503, crearVozDePrueba({ puedeHablar: false })), /503/);
});
