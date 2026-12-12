// Tests de la parte del NAVEGADOR de la entrevista por voz con la API de Gaucho (Fase 2 de specs/entrevistaApiGaucho.md).
// Todo corre en node, sin navegador ni audio real: micrófono, reproducción y fetch son dobles de prueba.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const {
  calcularEnergia, remuestrear, codificarWavMono16, crearDetectorDeSilencio, crearGrabadorDeTurnos,
} = await import('../src/scripts/grabadorDeTurnos.js');
const { crearReproductorDeOraciones } = await import('../src/scripts/reproductorDeOraciones.js');
const { crearGauchoBrain, ErrorDelBrain } = await import('../src/scripts/gauchoBrain.js');
const { crearEstadoInicial, reducir } = await import('../src/scripts/estadoLlamada.js');

// ---------------------------------------------------------------------------
// Ayudantes de prueba
// ---------------------------------------------------------------------------
const FRECUENCIA = 16000;
/** Frame de `segundos` de duración con amplitud constante (0 = silencio). */
const frameConAmplitud = (amplitud, segundos = 0.1, frecuencia = FRECUENCIA) =>
  new Float32Array(Math.round(segundos * frecuencia)).fill(amplitud);
const esperarUnTick = () => new Promise((resolver) => setImmediate(resolver));

// ---------------------------------------------------------------------------
// Detector de silencio y codificador WAV (puros)
// ---------------------------------------------------------------------------
test('calcularEnergia: silencio da 0 y una señal constante da su amplitud', () => {
  assert.equal(calcularEnergia(frameConAmplitud(0)), 0);
  assert.ok(Math.abs(calcularEnergia(frameConAmplitud(0.5)) - 0.5) < 1e-6);
  assert.equal(calcularEnergia(new Float32Array(0)), 0);
});

test('detector: sin voz nunca cierra el turno', () => {
  const detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: FRECUENCIA });
  for (let i = 0; i < 100; i += 1) assert.equal(detector.procesarFrame(frameConAmplitud(0.001)), 'esperando');
});

test('detector: voz suficiente seguida de silencio final cierra el turno', () => {
  const detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: FRECUENCIA, umbral: 0.02, segundosMinimosDeVoz: 0.3, segundosDeSilencioFinal: 1 });
  assert.equal(detector.procesarFrame(frameConAmplitud(0.2)), 'hablando');
  for (let i = 0; i < 3; i += 1) detector.procesarFrame(frameConAmplitud(0.2));
  const estados = [];
  for (let i = 0; i < 10; i += 1) estados.push(detector.procesarFrame(frameConAmplitud(0)));
  assert.equal(estados.at(-1), 'terminado');
  assert.ok(estados.slice(0, -1).every((estado) => estado === 'hablando'), 'mientras el silencio no llega al mínimo sigue "hablando"');
});

test('detector: una pausa corta entre palabras no cierra el turno', () => {
  const detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: FRECUENCIA, segundosMinimosDeVoz: 0.3, segundosDeSilencioFinal: 1 });
  for (let i = 0; i < 5; i += 1) detector.procesarFrame(frameConAmplitud(0.2));
  for (let i = 0; i < 5; i += 1) assert.equal(detector.procesarFrame(frameConAmplitud(0)), 'hablando');
  assert.equal(detector.procesarFrame(frameConAmplitud(0.2)), 'hablando');
});

test('detector: un ruido más corto que el mínimo de voz se descarta y no cierra turno', () => {
  const detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: FRECUENCIA, segundosMinimosDeVoz: 0.3, segundosDeSilencioFinal: 1 });
  detector.procesarFrame(frameConAmplitud(0.2)); // 0,1 s de voz: menos que el mínimo
  const estados = [];
  for (let i = 0; i < 15; i += 1) estados.push(detector.procesarFrame(frameConAmplitud(0)));
  assert.ok(!estados.includes('terminado'));
  assert.equal(estados.at(-1), 'esperando');
});

test('detector: un turno nunca pasa de 15 segundos', () => {
  const detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: FRECUENCIA, segundosMaximos: 15 });
  let ultimoEstado;
  let frames = 0;
  while (ultimoEstado !== 'maximo' && frames < 1000) {
    ultimoEstado = detector.procesarFrame(frameConAmplitud(0.3));
    frames += 1;
  }
  assert.equal(ultimoEstado, 'maximo');
  assert.equal(frames, 150, '150 frames de 0,1 s = 15 s');
});

test('detector: reiniciar vuelve a esperar voz desde cero', () => {
  const detector = crearDetectorDeSilencio({ frecuenciaDeMuestreo: FRECUENCIA });
  detector.procesarFrame(frameConAmplitud(0.3));
  detector.reiniciar();
  assert.equal(detector.procesarFrame(frameConAmplitud(0)), 'esperando');
});

test('remuestrear: de 48 kHz a 16 kHz deja un tercio de las muestras', () => {
  const origen = new Float32Array(4800).fill(0.5);
  const destino = remuestrear(origen, 48000, 16000);
  assert.equal(destino.length, 1600);
  assert.ok(Math.abs(destino[10] - 0.5) < 1e-6);
});

test('remuestrear: si la frecuencia ya es la pedida devuelve lo mismo', () => {
  const origen = new Float32Array([0.1, 0.2, 0.3]);
  assert.deepEqual(Array.from(remuestrear(origen, 16000, 16000)), Array.from(origen));
});

test('codificarWavMono16: cabecera RIFF/WAVE, mono, 16 kHz, 16 bits y datos correctos', () => {
  const muestras = new Float32Array([0, 1, -1, 0.5]);
  const bytes = codificarWavMono16(muestras, 16000);
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const texto = (inicio) => String.fromCharCode(...bytes.slice(inicio, inicio + 4));
  assert.equal(bytes.length, 44 + muestras.length * 2);
  assert.equal(texto(0), 'RIFF');
  assert.equal(vista.getUint32(4, true), bytes.length - 8);
  assert.equal(texto(8), 'WAVE');
  assert.equal(texto(12), 'fmt ');
  assert.equal(vista.getUint32(16, true), 16);
  assert.equal(vista.getUint16(20, true), 1, 'PCM');
  assert.equal(vista.getUint16(22, true), 1, 'mono');
  assert.equal(vista.getUint32(24, true), 16000);
  assert.equal(vista.getUint32(28, true), 32000, 'bytes por segundo');
  assert.equal(vista.getUint16(32, true), 2, 'alineación de bloque');
  assert.equal(vista.getUint16(34, true), 16);
  assert.equal(texto(36), 'data');
  assert.equal(vista.getUint32(40, true), 8);
  assert.equal(vista.getInt16(44, true), 0);
  assert.equal(vista.getInt16(46, true), 32767);
  assert.equal(vista.getInt16(48, true), -32768);
  assert.ok(Math.abs(vista.getInt16(50, true) - 16384) <= 1);
});

test('codificarWavMono16: recorta lo que se pasa de rango sin desbordar', () => {
  const vista = new DataView(codificarWavMono16(new Float32Array([5, -5]), 16000).buffer);
  assert.equal(vista.getInt16(44, true), 32767);
  assert.equal(vista.getInt16(46, true), -32768);
});

// ---------------------------------------------------------------------------
// Grabador de turnos (con micrófono y contexto de audio de prueba)
// ---------------------------------------------------------------------------
/** Arma un navegador falso: getUserMedia configurable y un contexto de audio que deja "enchufar" frames a mano. */
function crearEntornoDeAudioDePrueba({ permitir = true } = {}) {
  const entorno = { pistasDetenidas: 0, procesador: null, contextoCerrado: false, pedidosDeMicrofono: 0 };
  const flujo = { getTracks: () => [{ stop: () => { entorno.pistasDetenidas += 1; } }] };
  const navegador = permitir
    ? { mediaDevices: { getUserMedia: async () => { entorno.pedidosDeMicrofono += 1; return flujo; } } }
    : { mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error('negado'), { name: 'NotAllowedError' }); } } };
  const crearContextoDeAudio = () => ({
    sampleRate: FRECUENCIA,
    destination: {},
    createMediaStreamSource: () => ({ connect() {}, disconnect() {} }),
    createScriptProcessor: () => {
      entorno.procesador = { connect() {}, disconnect() {}, onaudioprocess: null };
      return entorno.procesador;
    },
    close: async () => { entorno.contextoCerrado = true; },
  });
  /** Simula que el micrófono entrega un frame de audio. */
  entorno.entregarFrame = (muestras) => entorno.procesador.onaudioprocess({ inputBuffer: { getChannelData: () => muestras } });
  return { navegador, crearContextoDeAudio, entorno };
}

const OPCIONES_RAPIDAS = { umbral: 0.02, segundosMinimosDeVoz: 0.3, segundosDeSilencioFinal: 0.5 };

test('grabador: sin getUserMedia queda no disponible con un error claro', async () => {
  const grabador = crearGrabadorDeTurnos({ navegador: {}, crearContextoDeAudio: () => ({}) });
  assert.equal(grabador.disponible, false);
  assert.match(grabador.motivoDeNoDisponible, /micr[óo]fono/i);
  await assert.rejects(() => grabador.iniciar());
});

test('grabador: si se niega el permiso avisa, pero no queda bloqueado para siempre (B5)', async () => {
  const { navegador, crearContextoDeAudio } = crearEntornoDeAudioDePrueba({ permitir: false });
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio });
  await assert.rejects(() => grabador.iniciar(), /permiso/i);
  assert.equal(grabador.disponible, true, 'el navegador sí puede grabar: solo falta el permiso');
});

test('grabador: si después se da el permiso, el siguiente iniciar funciona (B5)', async () => {
  const entorno = { intentos: 0 };
  const flujo = { getTracks: () => [{ stop() {} }] };
  const navegador = { mediaDevices: { getUserMedia: async () => {
    entorno.intentos += 1;
    if (entorno.intentos === 1) throw Object.assign(new Error('negado'), { name: 'NotAllowedError' });
    return flujo;
  } } };
  const { crearContextoDeAudio } = crearEntornoDeAudioDePrueba();
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, ...OPCIONES_RAPIDAS });
  await assert.rejects(() => grabador.iniciar());
  await grabador.iniciar(); // no tira
  assert.equal(entorno.intentos, 2);
});

test('grabador: distingue "sin permiso", "sin micrófono" y otros errores por error.name (B5)', async () => {
  const mensajeParaError = async (nombre) => {
    const navegador = { mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error('x'), { name: nombre }); } } };
    const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio: () => ({}) });
    return grabador.iniciar().then(() => null, (error) => error.message);
  };
  assert.match(await mensajeParaError('NotAllowedError'), /permiso/i);
  assert.match(await mensajeParaError('NotFoundError'), /no encontr[ée]|no hay/i);
  assert.match(await mensajeParaError('NotReadableError'), /no pude abrir|ocupado|otra app/i);
});

test('grabador: si el contexto de audio arranca suspendido (Safari/iOS) lo reanuda (B6)', async () => {
  const { navegador, entorno } = crearEntornoDeAudioDePrueba();
  let reanudado = 0;
  const crearContextoDeAudio = () => ({
    state: 'suspended', sampleRate: FRECUENCIA, destination: {},
    resume: async () => { reanudado += 1; },
    createMediaStreamSource: () => ({ connect() {} }),
    createScriptProcessor: () => { entorno.procesador = { connect() {}, onaudioprocess: null }; return entorno.procesador; },
    close: async () => {},
  });
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  assert.equal(reanudado, 1);
});

test('grabador: un turno de voz entrega un WAV mono 16 kHz y una sola vez', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const turnos = [];
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, alTerminarTurno: (wav) => turnos.push(wav), ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  for (let i = 0; i < 5; i += 1) entorno.entregarFrame(frameConAmplitud(0.3));
  for (let i = 0; i < 8; i += 1) entorno.entregarFrame(frameConAmplitud(0));
  assert.equal(turnos.length, 1);
  assert.equal(turnos[0].type, 'audio/wav');
  const bytes = new Uint8Array(await turnos[0].arrayBuffer());
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'RIFF');
  assert.equal(new DataView(bytes.buffer).getUint32(24, true), 16000);
  assert.ok(bytes.length > 44 + 0.5 * 16000 * 2, 'incluye al menos la voz (0,5 s)');
});

test('grabador: un turno que quedó con menos de 0,3 s de audio no se entrega (el servidor lo rechazaría y gastaría el intento)', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const turnos = [];
  const opcionesPermisivas = { umbral: 0.02, segundosMinimosDeVoz: 0.05, segundosDeSilencioFinal: 0.05, framesDeColchon: 0 };
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, alTerminarTurno: (wav) => turnos.push(wav), ...opcionesPermisivas });
  await grabador.iniciar();
  entorno.entregarFrame(frameConAmplitud(0.3, 0.06)); // 60 ms de voz
  entorno.entregarFrame(frameConAmplitud(0, 0.06)); // y silencio que cierra el turno
  assert.equal(turnos.length, 0);
});

test('grabador: si no se detecta voz no entrega nada', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const turnos = [];
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, alTerminarTurno: (wav) => turnos.push(wav), ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  for (let i = 0; i < 100; i += 1) entorno.entregarFrame(frameConAmplitud(0.001));
  assert.equal(turnos.length, 0);
});

test('grabador: pausado (Gaucho hablando) ignora lo que entra; al reanudar vuelve a escuchar', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const turnos = [];
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, alTerminarTurno: (wav) => turnos.push(wav), ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  grabador.pausar();
  for (let i = 0; i < 5; i += 1) entorno.entregarFrame(frameConAmplitud(0.3));
  for (let i = 0; i < 8; i += 1) entorno.entregarFrame(frameConAmplitud(0));
  assert.equal(turnos.length, 0, 'pausado no graba');
  grabador.reanudar();
  for (let i = 0; i < 5; i += 1) entorno.entregarFrame(frameConAmplitud(0.3));
  for (let i = 0; i < 8; i += 1) entorno.entregarFrame(frameConAmplitud(0));
  assert.equal(turnos.length, 1);
});

test('grabador: pausar a mitad de una frase descarta lo grabado', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const turnos = [];
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, alTerminarTurno: (wav) => turnos.push(wav), ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  for (let i = 0; i < 5; i += 1) entorno.entregarFrame(frameConAmplitud(0.3));
  grabador.pausar();
  grabador.reanudar();
  for (let i = 0; i < 8; i += 1) entorno.entregarFrame(frameConAmplitud(0));
  assert.equal(turnos.length, 0);
});

test('grabador: detener libera el micrófono y el contexto de audio', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  await grabador.detener();
  assert.equal(entorno.pistasDetenidas, 1);
  assert.equal(entorno.contextoCerrado, true);
});

// Lector de eventos SSE: tiene su propio archivo de tests, tests/eventosSse.test.mjs (módulo compartido src/compartido/eventosSse.js).

// ---------------------------------------------------------------------------
// Reproductor de oraciones
// ---------------------------------------------------------------------------
/** Doble de reproducción: registra qué sonó y deja terminar cada audio a mano. */
function crearReproduccionDePrueba() {
  const registro = { sonaron: [], pendientes: [], detenidos: 0 };
  const reproducir = (audio) => {
    registro.sonaron.push(audio);
    let terminar;
    const terminado = new Promise((resolver) => { terminar = resolver; });
    registro.pendientes.push(terminar);
    return { terminado, detener: () => { registro.detenidos += 1; terminar(); } };
  };
  /** Termina de sonar el audio actual. */
  registro.terminarActual = () => registro.pendientes.shift()?.();
  return { registro, reproducir };
}

/** Doble de descarga: cada texto queda "pendiente" hasta que el test lo resuelva (así se fuerza el desorden). */
function crearDescargasDePrueba() {
  const pedidos = new Map();
  const obtenerAudio = (texto) => new Promise((resolver, rechazar) => { pedidos.set(texto, { resolver, rechazar }); });
  return { pedidos, obtenerAudio };
}

test('reproductor: reproduce en orden aunque las descargas lleguen desordenadas', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  const { pedidos, obtenerAudio } = crearDescargasDePrueba();
  const reproductor = crearReproductorDeOraciones({ obtenerAudio, reproducir });
  reproductor.agregarOracion('uno');
  reproductor.agregarOracion('dos');
  assert.deepEqual([...pedidos.keys()], ['uno', 'dos'], 'pide el audio apenas llega cada oración (prefetch)');
  pedidos.get('dos').resolver('audio-dos');
  await esperarUnTick();
  assert.deepEqual(registro.sonaron, [], 'no suena "dos" antes que "uno"');
  pedidos.get('uno').resolver('audio-uno');
  await esperarUnTick();
  assert.deepEqual(registro.sonaron, ['audio-uno']);
  registro.terminarActual();
  await esperarUnTick();
  assert.deepEqual(registro.sonaron, ['audio-uno', 'audio-dos']);
});

test('reproductor: avisa alTerminarTodo solo con la cola vacía y el fin marcado', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  let terminoTodo = 0;
  const reproductor = crearReproductorDeOraciones({ obtenerAudio: async (texto) => `audio-${texto}`, reproducir, alTerminarTodo: () => { terminoTodo += 1; } });
  reproductor.agregarOracion('uno');
  await esperarUnTick();
  registro.terminarActual();
  await esperarUnTick();
  assert.equal(terminoTodo, 0, 'sin marcar el fin todavía puede llegar otra oración');
  reproductor.marcarFin();
  await esperarUnTick();
  assert.equal(terminoTodo, 1);
});

test('reproductor: si el fin se marca con una oración sonando, avisa al terminar de sonar', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  let terminoTodo = 0;
  const reproductor = crearReproductorDeOraciones({ obtenerAudio: async () => 'a', reproducir, alTerminarTodo: () => { terminoTodo += 1; } });
  reproductor.agregarOracion('uno');
  reproductor.marcarFin();
  await esperarUnTick();
  assert.equal(terminoTodo, 0);
  registro.terminarActual();
  await esperarUnTick();
  assert.equal(terminoTodo, 1);
});

test('reproductor: marcar el fin sin ninguna oración avisa enseguida', async () => {
  let terminoTodo = 0;
  const reproductor = crearReproductorDeOraciones({ obtenerAudio: async () => 'a', reproducir: () => { throw new Error('no debería sonar'); }, alTerminarTodo: () => { terminoTodo += 1; } });
  reproductor.marcarFin();
  await esperarUnTick();
  assert.equal(terminoTodo, 1);
});

test('reproductor: avisa alEmpezarAHablar una sola vez por tanda', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  let empezo = 0;
  const reproductor = crearReproductorDeOraciones({ obtenerAudio: async () => 'a', reproducir, alEmpezarAHablar: () => { empezo += 1; } });
  reproductor.agregarOracion('uno');
  reproductor.agregarOracion('dos');
  await esperarUnTick();
  registro.terminarActual();
  await esperarUnTick();
  assert.equal(empezo, 1);
});

test('reproductor: si falla el audio de una oración sigue con la siguiente y avisa', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  const fallos = [];
  const obtenerAudio = async (texto) => { if (texto === 'rota') throw new Error('sin voz'); return `audio-${texto}`; };
  const reproductor = crearReproductorDeOraciones({ obtenerAudio, reproducir, alFallarOracion: (texto) => fallos.push(texto) });
  reproductor.agregarOracion('rota');
  reproductor.agregarOracion('sana');
  await esperarUnTick();
  assert.deepEqual(fallos, ['rota']);
  assert.deepEqual(registro.sonaron, ['audio-sana']);
});

test('reproductor: callar corta lo que suena, vacía la cola y no avisa que terminó', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  let terminoTodo = 0;
  const reproductor = crearReproductorDeOraciones({ obtenerAudio: async (texto) => `audio-${texto}`, reproducir, alTerminarTodo: () => { terminoTodo += 1; } });
  reproductor.agregarOracion('uno');
  reproductor.agregarOracion('dos');
  await esperarUnTick();
  reproductor.callar();
  await esperarUnTick();
  assert.equal(registro.detenidos, 1);
  assert.deepEqual(registro.sonaron, ['audio-uno'], '"dos" no llega a sonar');
  assert.equal(terminoTodo, 0);
});

test('reproductor: después de callar se puede usar de nuevo', async () => {
  const { registro, reproducir } = crearReproduccionDePrueba();
  const reproductor = crearReproductorDeOraciones({ obtenerAudio: async (texto) => `audio-${texto}`, reproducir });
  reproductor.agregarOracion('uno');
  await esperarUnTick();
  reproductor.callar();
  reproductor.agregarOracion('nueva');
  await esperarUnTick();
  assert.deepEqual(registro.sonaron, ['audio-uno', 'audio-nueva']);
});

// ---------------------------------------------------------------------------
// gauchoBrain: turno de voz y voz de oración
// ---------------------------------------------------------------------------
/** fetch de prueba que anota los pedidos y contesta según la ruta. */
function crearFetchDeVozDePrueba(respuestasPorRuta) {
  const pedidos = [];
  const fetchDePrueba = async (ruta, opciones) => {
    pedidos.push({ ruta, opciones });
    const respuesta = respuestasPorRuta[ruta];
    return typeof respuesta === 'function' ? respuesta(opciones) : respuesta;
  };
  return { pedidos, fetchDePrueba };
}
const respuestaJson = (status, cuerpo) => ({ ok: status >= 200 && status < 300, status, json: async () => cuerpo });
const respuestaSse = (texto) => ({
  ok: true,
  status: 200,
  headers: { get: () => 'text/event-stream' },
  body: new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(texto)); c.close(); } }),
});
async function brainIniciado(respuestasPorRuta) {
  const { pedidos, fetchDePrueba } = crearFetchDeVozDePrueba({ '/api/entrevista/iniciar': respuestaJson(200, { entrevistaId: 'e1' }), ...respuestasPorRuta });
  const brain = crearGauchoBrain({ fetchImpl: fetchDePrueba });
  await brain.iniciar({ nombre: 'Ana', email: 'a@b.co', empresa: 'X', puesto: 'Y', consentimiento: true });
  return { brain, pedidos };
}

test('brain: enviarTurnoDeVoz manda multipart con entrevistaId y file, y devuelve los eventos', async () => {
  const { brain, pedidos } = await brainIniciado({
    '/api/entrevista/turno': respuestaSse('event: transcript\ndata: {"text":"hola"}\n\nevent: done\ndata: {"full":"chau"}\n\n'),
  });
  const eventos = [];
  for await (const evento of await brain.enviarTurnoDeVoz(new Blob(['wav'], { type: 'audio/wav' }))) eventos.push(evento);
  assert.deepEqual(eventos, [{ evento: 'transcript', datos: { text: 'hola' } }, { evento: 'done', datos: { full: 'chau' } }]);
  const pedido = pedidos.find((p) => p.ruta === '/api/entrevista/turno');
  assert.equal(pedido.opciones.method, 'POST');
  assert.ok(pedido.opciones.body instanceof FormData);
  assert.equal(pedido.opciones.body.get('entrevistaId'), 'e1');
  assert.ok(pedido.opciones.body.get('file') instanceof Blob);
  assert.equal(pedido.opciones.headers?.['Content-Type'], undefined, 'el navegador arma el boundary del multipart');
});

test('brain: enviarTurnoDeVoz sin iniciar tira un error amable', async () => {
  const brain = crearGauchoBrain({ fetchImpl: async () => { throw new Error('no debería llamar'); } });
  await assert.rejects(() => brain.enviarTurnoDeVoz(new Blob(['x'])), ErrorDelBrain);
});

test('brain: enviarTurnoDeVoz traduce el 423 a "ocupado" con el status expuesto', async () => {
  const { brain } = await brainIniciado({ '/api/entrevista/turno': respuestaJson(423, { error: 'ocupado' }) });
  await assert.rejects(() => brain.enviarTurnoDeVoz(new Blob(['x'])), (error) => {
    assert.ok(error instanceof ErrorDelBrain);
    assert.equal(error.status, 423);
    assert.match(error.message, /otra llamada/i);
    return true;
  });
});

test('brain: enviarTurnoDeVoz expone el status de los otros errores previos', async () => {
  for (const status of [400, 404, 409, 410, 429, 503]) {
    const { brain } = await brainIniciado({ '/api/entrevista/turno': respuestaJson(status, { error: 'x' }) });
    await assert.rejects(() => brain.enviarTurnoDeVoz(new Blob(['x'])), (error) => error instanceof ErrorDelBrain && error.status === status && error.message.length > 0);
  }
});

test('brain: enviarTurnoDeVoz con la red caída tira un error amable', async () => {
  const { brain } = await brainIniciado({ '/api/entrevista/turno': () => { throw new Error('sin red'); } });
  await assert.rejects(() => brain.enviarTurnoDeVoz(new Blob(['x'])), ErrorDelBrain);
});

test('brain: obtenerVozDeOracion pide el wav y devuelve el Blob', async () => {
  const { brain, pedidos } = await brainIniciado({
    '/api/entrevista/voz': { ok: true, status: 200, blob: async () => new Blob(['wav'], { type: 'audio/wav' }) },
  });
  const audio = await brain.obtenerVozDeOracion('Buenas.');
  assert.ok(audio instanceof Blob);
  const pedido = pedidos.find((p) => p.ruta === '/api/entrevista/voz');
  assert.deepEqual(JSON.parse(pedido.opciones.body), { entrevistaId: 'e1', texto: 'Buenas.' });
});

test('brain: obtenerVozDeOracion con error del servidor tira ErrorDelBrain', async () => {
  const { brain } = await brainIniciado({ '/api/entrevista/voz': respuestaJson(503, { error: 'falta config' }) });
  await assert.rejects(() => brain.obtenerVozDeOracion('Hola'), ErrorDelBrain);
});

test('brain: iniciar devuelve modoRespaldo si el servidor lo trae y expone el 423 de lobby', async () => {
  const { pedidos, fetchDePrueba } = crearFetchDeVozDePrueba({ '/api/entrevista/iniciar': respuestaJson(200, { entrevistaId: 'e9', modoRespaldo: true }) });
  const brain = crearGauchoBrain({ fetchImpl: fetchDePrueba });
  const resultado = await brain.iniciar({ nombre: 'A', email: 'a@b.co', empresa: 'X', puesto: 'Y', consentimiento: true });
  assert.deepEqual(resultado, { modoRespaldo: true });
  assert.equal(pedidos.length, 1);
  const ocupado = crearGauchoBrain({ fetchImpl: crearFetchDeVozDePrueba({ '/api/entrevista/iniciar': respuestaJson(423, { error: 'ocupado' }) }).fetchDePrueba });
  await assert.rejects(() => ocupado.iniciar({}), (error) => error.status === 423 && /otra llamada/i.test(error.message));
});

// ---------------------------------------------------------------------------
// Estado de la llamada: "buscando" y "ocupado"
// ---------------------------------------------------------------------------
const enLlamada = () => [{ tipo: 'unirse' }, { tipo: 'conectado' }].reduce(reducir, crearEstadoInicial());

test('estado: buscando marca el indicador sin cambiar fase ni subestado', () => {
  const pensando = reducir(enLlamada(), { tipo: 'pensando' });
  const buscando = reducir(pensando, { tipo: 'buscando' });
  assert.equal(buscando.buscando, true);
  assert.equal(buscando.fase, 'enLlamada');
  assert.equal(buscando.subestado, 'pensando');
});

test('estado: el indicador de buscando se apaga al hablar, al escuchar o con dejoDeBuscar', () => {
  const buscando = reducir(enLlamada(), { tipo: 'buscando' });
  assert.equal(reducir(buscando, { tipo: 'hablando' }).buscando, false);
  assert.equal(reducir(buscando, { tipo: 'escuchando' }).buscando, false);
  assert.equal(reducir(buscando, { tipo: 'dejoDeBuscar' }).buscando, false);
});

test('estado: buscando se ignora fuera de una llamada', () => {
  assert.equal(reducir(crearEstadoInicial(), { tipo: 'buscando' }).buscando, false);
});

test('estado: un fallo de conexión por "ocupado" vuelve al lobby marcando ocupado', () => {
  const conectando = reducir(crearEstadoInicial(), { tipo: 'unirse' });
  const lobby = reducir(conectando, { tipo: 'falloConexion', mensaje: 'Gaucho está en otra llamada', ocupado: true });
  assert.equal(lobby.fase, 'lobby');
  assert.equal(lobby.ocupado, true);
  assert.equal(reducir(lobby, { tipo: 'unirse' }).ocupado, false, 'al reintentar se limpia');
});

// ---------------------------------------------------------------------------
// A5 (specs/entrevistaApiGaucho.md): cortar mientras sale el permiso del micrófono
// ---------------------------------------------------------------------------
test('A5: si se detiene mientras se espera el permiso, el micrófono se libera apenas llega y no queda abierto', async () => {
  const entorno = { pistasDetenidas: 0, contextosCreados: 0 };
  let darPermiso;
  const flujo = { getTracks: () => [{ stop: () => { entorno.pistasDetenidas += 1; } }] };
  const navegador = { mediaDevices: { getUserMedia: () => new Promise((resolver) => { darPermiso = () => resolver(flujo); }) } };
  const crearContextoDeAudio = () => { entorno.contextosCreados += 1; return {}; };
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, ...OPCIONES_RAPIDAS });

  const inicio = grabador.iniciar();
  const rechazo = assert.rejects(inicio, /cancel/i);
  await grabador.detener(); // cuelgan mientras el navegador todavía muestra el cartel de permiso
  darPermiso(); // el visitante acepta tarde
  await rechazo;

  assert.equal(entorno.pistasDetenidas, 1, 'la pista del micrófono se detiene');
  assert.equal(entorno.contextosCreados, 0, 'no se llega a armar el contexto de audio');
});

test('A5: después de detener se puede volver a iniciar (otra llamada)', async () => {
  const { navegador, crearContextoDeAudio, entorno } = crearEntornoDeAudioDePrueba();
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio, ...OPCIONES_RAPIDAS });
  await grabador.iniciar();
  await grabador.detener();
  await grabador.iniciar();
  assert.equal(entorno.pedidosDeMicrofono, 2);
  assert.ok(entorno.procesador.onaudioprocess, 'el segundo inicio vuelve a escuchar');
});

test('A5: si falla armar el contexto de audio, el micrófono se libera', async () => {
  const entorno = { pistasDetenidas: 0 };
  const flujo = { getTracks: () => [{ stop: () => { entorno.pistasDetenidas += 1; } }] };
  const navegador = { mediaDevices: { getUserMedia: async () => flujo } };
  const grabador = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio: () => { throw new Error('sin audio'); }, ...OPCIONES_RAPIDAS });
  await assert.rejects(() => grabador.iniciar());
  assert.equal(entorno.pistasDetenidas, 1);
});
