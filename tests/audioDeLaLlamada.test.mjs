// Tests de src/scripts/audioDeLaLlamada.js: el audio de la voz de Gaucho en Safari/iOS (desbloqueo con el gesto del
// usuario, un único <audio> reutilizado y aviso "Activar sonido" si el navegador bloquea la reproducción).
// Todo se prueba con dobles inyectados: no hace falta navegador. Correr con: node --test tests/audioDeLaLlamada.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { crearAudioDeLaLlamada, formatearDiagnosticoDeAudio } from '../src/scripts/audioDeLaLlamada.js';

/** <audio> falso: guarda qué se le pidió y deja decidir si play() se acepta o se rechaza. */
function crearAudioFalso({ rechazos = [] } = {}) {
  const escuchas = {};
  const audio = {
    src: '', pausado: false, llamadasAPlay: [],
    addEventListener: (tipo, funcion) => { escuchas[tipo] = funcion; },
    removeEventListener: (tipo) => { delete escuchas[tipo]; },
    pause() { audio.pausado = true; },
    setAttribute() {},
    play() {
      audio.llamadasAPlay.push(audio.src);
      const rechazo = rechazos.shift();
      return rechazo ? Promise.reject(rechazo) : Promise.resolve();
    },
    disparar: (tipo) => escuchas[tipo]?.(),
    escuchas,
  };
  return audio;
}

/** Contexto de Web Audio falso, con el estado inicial que se quiera ('suspended' es el de Safari/iOS). */
function crearContextoFalso(estado = 'suspended') {
  const contexto = { state: estado, reanudado: 0, resume: async () => { contexto.reanudado += 1; contexto.state = 'running'; } };
  return contexto;
}

function armar({ audio = crearAudioFalso(), contexto = crearContextoFalso(), avisos = [] } = {}) {
  const urlsRevocadas = [];
  let contadorDeUrls = 0;
  const audioDeLaLlamada = crearAudioDeLaLlamada({
    crearElementoDeAudio: () => audio,
    crearContextoDeAudio: () => contexto,
    crearUrl: () => `blob:falso-${++contadorDeUrls}`,
    revocarUrl: (url) => urlsRevocadas.push(url),
    armarSilencio: () => new Blob(['silencio'], { type: 'audio/wav' }),
    alNecesitarActivarElSonido: (reintentar) => avisos.push(reintentar),
  });
  return { audioDeLaLlamada, audio, contexto, avisos, urlsRevocadas };
}

test('desbloquear: reanuda el contexto de Web Audio suspendido y hace sonar un silencio en el <audio>', () => {
  const { audioDeLaLlamada, audio, contexto } = armar();
  audioDeLaLlamada.desbloquear();
  assert.equal(contexto.reanudado, 1, 'el AudioContext suspendido se reanuda dentro del gesto');
  assert.equal(audio.llamadasAPlay.length, 1, 'el silencio se reproduce una vez');
  assert.match(audio.llamadasAPlay[0], /^blob:falso-/);
});

test('desbloquear: si el contexto ya está andando no lo reanuda, y si no hay contexto igual desbloquea el <audio>', () => {
  const corriendo = armar({ contexto: crearContextoFalso('running') });
  corriendo.audioDeLaLlamada.desbloquear();
  assert.equal(corriendo.contexto.reanudado, 0);

  const audio = crearAudioFalso();
  const sinContexto = crearAudioDeLaLlamada({
    crearElementoDeAudio: () => audio,
    crearContextoDeAudio: () => { throw new Error('Este navegador no tiene Web Audio'); },
    crearUrl: () => 'blob:x', revocarUrl() {}, armarSilencio: () => new Blob(['s']),
  });
  assert.doesNotThrow(() => sinContexto.desbloquear());
  assert.equal(audio.llamadasAPlay.length, 1);
});

test('desbloquear: un silencio rechazado por el navegador no rompe nada ni deja una promesa sin atrapar', async () => {
  const audio = crearAudioFalso({ rechazos: [new Error('NotAllowedError')] });
  const { audioDeLaLlamada } = armar({ audio });
  assert.doesNotThrow(() => audioDeLaLlamada.desbloquear());
  await new Promise((resolver) => setImmediate(resolver)); // si hubiera rechazo sin atrapar, node lo reportaría acá
});

test('reproducir: usa el mismo <audio> del desbloqueo, termina con "ended" y libera la URL', async () => {
  const { audioDeLaLlamada, audio, urlsRevocadas } = armar();
  audioDeLaLlamada.desbloquear();
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz'], { type: 'audio/wav' }));
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(audio.llamadasAPlay.length, 2, 'silencio + oración, siempre por el mismo elemento');
  audio.disparar('ended');
  await terminado;
  assert.ok(urlsRevocadas.length >= 1, 'la URL temporal de la oración se libera');
});

test('reproducir: si el <audio> da error, la oración falla con un mensaje claro', async () => {
  const { audioDeLaLlamada, audio } = armar();
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz']));
  await new Promise((resolver) => setImmediate(resolver));
  audio.disparar('error');
  await assert.rejects(terminado, /No se pudo reproducir el audio/);
});

test('reproducir: si el navegador bloquea play() (NotAllowedError) avisa "Activar sonido" y espera; al activar, suena', async () => {
  const bloqueo = Object.assign(new Error('bloqueado'), { name: 'NotAllowedError' });
  const audio = crearAudioFalso({ rechazos: [bloqueo] });
  const { audioDeLaLlamada, avisos } = armar({ audio });
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz']));
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(avisos.length, 1, 'se mostró el aviso con el botón');
  assert.equal(audio.llamadasAPlay.length, 1, 'todavía no se reintentó');

  avisos[0](); // el visitante toca "Activar sonido": ese toque es el gesto que iOS necesita
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(audio.llamadasAPlay.length, 2, 'se reintenta la misma oración');
  audio.disparar('ended');
  await terminado; // se resuelve normalmente: Gaucho pudo hablar
});

test('reproducir: si el reintento también falla, la oración falla (y no queda colgada)', async () => {
  const bloqueo = Object.assign(new Error('bloqueado'), { name: 'NotAllowedError' });
  const audio = crearAudioFalso({ rechazos: [bloqueo, new Error('sigue bloqueado')] });
  const { audioDeLaLlamada, avisos } = armar({ audio });
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz']));
  const verificacion = assert.rejects(terminado);
  await new Promise((resolver) => setImmediate(resolver));
  avisos[0]();
  await verificacion;
});

test('reproducir: un error que no es de permisos (por ejemplo formato no soportado) falla directo, sin aviso', async () => {
  const audio = crearAudioFalso({ rechazos: [Object.assign(new Error('formato'), { name: 'NotSupportedError' })] });
  const { audioDeLaLlamada, avisos } = armar({ audio });
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz']));
  await assert.rejects(terminado, /formato/);
  assert.equal(avisos.length, 0);
});

test('detener: pausa el <audio> y deja terminar la espera sin error', async () => {
  const { audioDeLaLlamada, audio } = armar();
  const { terminado, detener } = audioDeLaLlamada.reproducir(new Blob(['voz']));
  detener();
  await terminado;
  assert.equal(audio.pausado, true);
});

// ---------------------------------------------------------------------------
// Ruteo de audio en iOS (audioSession) y diagnóstico visible del motivo del fallo
// ---------------------------------------------------------------------------

/** Arma el audio de la llamada con una sesión de audio falsa (navigator.audioSession) y un registro de diagnósticos. */
function armarConSesionYDiagnostico({ audio = crearAudioFalso() } = {}) {
  const sesionDeAudio = { type: 'play-and-record' };
  const diagnosticos = [];
  const audioDeLaLlamada = crearAudioDeLaLlamada({
    crearElementoDeAudio: () => audio,
    crearContextoDeAudio: () => crearContextoFalso('running'),
    crearUrl: () => 'blob:falso', revocarUrl() {},
    armarSilencio: () => new Blob(['s'], { type: 'audio/wav' }),
    sesionDeAudio,
    alDiagnosticar: (datos) => diagnosticos.push(datos),
  });
  return { audioDeLaLlamada, audio, sesionDeAudio, diagnosticos };
}

test('el <audio> queda listo para iOS: volumen 1, sin silenciar, en línea y con precarga', () => {
  const { audioDeLaLlamada, audio } = armarConSesionYDiagnostico();
  audioDeLaLlamada.desbloquear();
  assert.equal(audio.volume, 1);
  assert.equal(audio.muted, false);
  assert.equal(audio.playsInline, true);
  assert.equal(audio.preload, 'auto');
});

test('reproducir: mientras suena la voz la sesión de audio pasa a "playback" (altavoz) y al terminar vuelve a "play-and-record"', async () => {
  const { audioDeLaLlamada, audio, sesionDeAudio } = armarConSesionYDiagnostico();
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz'], { type: 'audio/wav' }));
  assert.equal(sesionDeAudio.type, 'playback');
  await new Promise((resolver) => setImmediate(resolver));
  audio.disparar('ended');
  await terminado;
  assert.equal(sesionDeAudio.type, 'play-and-record');
});

test('reproducir: si el navegador no tiene audioSession no pasa nada', async () => {
  const audio = crearAudioFalso();
  const sinSesion = crearAudioDeLaLlamada({
    crearElementoDeAudio: () => audio, crearContextoDeAudio: () => crearContextoFalso('running'),
    crearUrl: () => 'blob:x', revocarUrl() {}, sesionDeAudio: undefined,
  });
  const { terminado } = sinSesion.reproducir(new Blob(['voz']));
  await new Promise((resolver) => setImmediate(resolver));
  audio.disparar('ended');
  await terminado;
});

test('diagnóstico: un play() rechazado informa nombre, mensaje, bytes y tipo del audio', async () => {
  const audio = crearAudioFalso({ rechazos: [Object.assign(new Error('no se banca el formato'), { name: 'NotSupportedError' })] });
  const { audioDeLaLlamada, diagnosticos } = armarConSesionYDiagnostico({ audio });
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['12345'], { type: 'audio/wav' }));
  await assert.rejects(terminado);
  const falla = diagnosticos.find((datos) => datos.resultado === 'error');
  assert.equal(falla.nombre, 'NotSupportedError');
  assert.equal(falla.mensaje, 'no se banca el formato');
  assert.equal(falla.bytes, 5);
  assert.equal(falla.tipo, 'audio/wav');
});

test('diagnóstico: el evento "error" del <audio> informa el código de audio.error', async () => {
  const { audioDeLaLlamada, audio, diagnosticos } = armarConSesionYDiagnostico();
  audio.error = { code: 4 }; // MEDIA_ERR_SRC_NOT_SUPPORTED
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz'], { type: 'audio/wav' }));
  await new Promise((resolver) => setImmediate(resolver));
  audio.disparar('error');
  await assert.rejects(terminado);
  assert.equal(diagnosticos.find((datos) => datos.resultado === 'error').codigoDeError, 4);
});

test('diagnóstico: una oración que suena bien también se informa (para el modo ?debug=1)', async () => {
  const { audioDeLaLlamada, audio, diagnosticos } = armarConSesionYDiagnostico();
  audio.duration = 1.5;
  const { terminado } = audioDeLaLlamada.reproducir(new Blob(['voz'], { type: 'audio/wav' }));
  await new Promise((resolver) => setImmediate(resolver));
  audio.disparar('ended');
  await terminado;
  const bien = diagnosticos.find((datos) => datos.resultado === 'ok');
  assert.equal(bien.duracion, 1.5);
});

test('diagnóstico: un silencio de desbloqueo rechazado también se informa', async () => {
  const audio = crearAudioFalso({ rechazos: [Object.assign(new Error('bloqueado'), { name: 'NotAllowedError' })] });
  const { audioDeLaLlamada, diagnosticos } = armarConSesionYDiagnostico({ audio });
  audioDeLaLlamada.desbloquear();
  await new Promise((resolver) => setImmediate(resolver));
  assert.equal(diagnosticos[0].etapa, 'desbloqueo');
  assert.equal(diagnosticos[0].nombre, 'NotAllowedError');
});

test('formatearDiagnosticoDeAudio: arma una línea legible con el motivo exacto, sin datos personales', () => {
  const texto = formatearDiagnosticoDeAudio({
    etapa: 'reproduccion', resultado: 'error', nombre: 'NotSupportedError', mensaje: 'formato', codigoDeError: 4,
    bytes: 1234, tipo: 'audio/wav', duracion: null, sesion: 'playback',
  });
  assert.match(texto, /Audio reproduccion: error/);
  assert.match(texto, /NotSupportedError/);
  assert.match(texto, /code 4/);
  assert.match(texto, /1234 bytes/);
  assert.match(texto, /audio\/wav/);
  assert.match(texto, /sesion playback/);
});

test('formatearDiagnosticoDeAudio: los datos que faltan se muestran como "-"', () => {
  assert.match(formatearDiagnosticoDeAudio({ etapa: 'desbloqueo', resultado: 'ok' }), /- bytes .*tipo -/);
});
