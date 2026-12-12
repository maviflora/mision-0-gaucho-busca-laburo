// Tests de src/scripts/audioDeLaLlamada.js: el audio de la voz de Gaucho en Safari/iOS (desbloqueo con el gesto del
// usuario, un único <audio> reutilizado y aviso "Activar sonido" si el navegador bloquea la reproducción).
// Todo se prueba con dobles inyectados: no hace falta navegador. Correr con: node --test tests/audioDeLaLlamada.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { crearAudioDeLaLlamada } from '../src/scripts/audioDeLaLlamada.js';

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
