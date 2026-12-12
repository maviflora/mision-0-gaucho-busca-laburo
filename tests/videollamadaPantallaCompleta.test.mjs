// Tests de la videollamada en pantalla completa (ruta /videollamada/). Spec: specs/videollamadaPantallaCompleta.md
// La parte pura (dispositivos, 2 s de Gaucho, pantalla completa, "sin batería") se prueba con dobles de prueba en Node;
// el markup y el CSS se leen desde sus fuentes. Lo que necesita cámara real se prueba a mano (ver "Pendiente" del spec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...partes) => readFileSync(join(RAIZ_DEL_REPO, ...partes), 'utf8');
const existe = (...partes) => existsSync(join(RAIZ_DEL_REPO, ...partes));

const {
  agruparDispositivos, elegirDispositivo, armarRestriccionesDeMedios, describirProblemaDeMedios,
  obtenerInicial, calcularNivelDeMicrofono, crearGestorDeMedios,
} = await import('../src/scripts/dispositivosDeMedios.js');
const {
  MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE, programarEntradaDeGaucho, entrarEnPantallaCompleta, salirDePantallaCompleta,
} = await import('../src/scripts/salaDeVideollamada.js');
const { gauchoPuedeDormirse, crearDetectorDeInactividad } = await import('../src/scripts/logicaDeEasterEggs.js');
const { crearGrabadorDeTurnos } = await import('../src/scripts/grabadorDeTurnos.js');

// ---------------------------------------------------------------------------
// Dispositivos: funciones puras
// ---------------------------------------------------------------------------
const LISTA = [
  { kind: 'videoinput', deviceId: 'cam1', label: 'Cámara integrada' },
  { kind: 'videoinput', deviceId: 'cam2', label: '' },
  { kind: 'audioinput', deviceId: 'mic1', label: 'Micrófono del auricular' },
  { kind: 'audiooutput', deviceId: 'par1', label: 'Parlantes' },
  { kind: 'audioinput', deviceId: '', label: '' },
];

test('agruparDispositivos separa cámaras y micrófonos, ignora parlantes y entradas sin id, y nombra las que no tienen etiqueta', () => {
  const { camaras, microfonos } = agruparDispositivos(LISTA);
  assert.deepEqual(camaras, [{ id: 'cam1', nombre: 'Cámara integrada' }, { id: 'cam2', nombre: 'Cámara 2' }]);
  assert.deepEqual(microfonos, [{ id: 'mic1', nombre: 'Micrófono del auricular' }]);
});

test('elegirDispositivo respeta el preferido si existe; si no, el primero; sin lista da null', () => {
  const { camaras } = agruparDispositivos(LISTA);
  assert.equal(elegirDispositivo(camaras, 'cam2'), 'cam2');
  assert.equal(elegirDispositivo(camaras, 'otro'), 'cam1');
  assert.equal(elegirDispositivo(camaras, null), 'cam1');
  assert.equal(elegirDispositivo([], 'cam1'), null);
});

test('armarRestriccionesDeMedios pide el dispositivo exacto o cualquiera, y nada si no se quiere', () => {
  assert.deepEqual(armarRestriccionesDeMedios({ camaraId: 'cam1', microfonoId: 'mic1' }), {
    video: { deviceId: { exact: 'cam1' } }, audio: { deviceId: { exact: 'mic1' } },
  });
  assert.deepEqual(armarRestriccionesDeMedios({}), { video: true, audio: true });
  assert.deepEqual(armarRestriccionesDeMedios({ camara: false }), { video: false, audio: true });
  assert.equal(armarRestriccionesDeMedios({ camara: false, microfono: false }), null);
});

test('describirProblemaDeMedios da un mensaje amable según el error y el dispositivo', () => {
  const sinPermiso = describirProblemaDeMedios({ name: 'NotAllowedError' }, 'camara');
  assert.match(sinPermiso, /permiso/i);
  assert.match(sinPermiso, /c[aá]mara/i);
  assert.match(describirProblemaDeMedios({ name: 'NotFoundError' }, 'microfono'), /no encontr[eé]/i);
  assert.match(describirProblemaDeMedios({ name: 'NotFoundError' }, 'microfono'), /micr[oó]fono/i);
  assert.match(describirProblemaDeMedios(new Error('x'), 'camara'), /no pude abrir/i);
  for (const dispositivo of ['camara', 'microfono']) assert.match(describirProblemaDeMedios({ name: 'NotAllowedError' }, dispositivo), /igual/i, 'siempre aclara que se puede unir igual');
});

test('obtenerInicial devuelve la primera letra en mayúscula, o ? si no hay nombre', () => {
  assert.equal(obtenerInicial('  mavi'), 'M');
  assert.equal(obtenerInicial('Ana'), 'A');
  assert.equal(obtenerInicial(''), '?');
  assert.equal(obtenerInicial(undefined), '?');
});

test('calcularNivelDeMicrofono: silencio 0, señal fuerte 1, nunca pasa de 1', () => {
  assert.equal(calcularNivelDeMicrofono(new Uint8Array(64).fill(128)), 0);
  const fuerte = new Uint8Array(64).map((_, i) => (i % 2 ? 255 : 0));
  assert.equal(calcularNivelDeMicrofono(fuerte), 1);
  const suave = new Uint8Array(64).map((_, i) => (i % 2 ? 132 : 124));
  const nivel = calcularNivelDeMicrofono(suave);
  assert.ok(nivel > 0 && nivel < 1);
});

// ---------------------------------------------------------------------------
// Gestor de medios (cámara y micrófono) con un navegador de mentira
// ---------------------------------------------------------------------------
/** Pista de prueba: anota si la apagaron con stop(). */
function crearPista(tipo, idDeDispositivo) {
  return { kind: tipo, enabled: true, stopped: false, stop() { this.stopped = true; }, getSettings() { return { deviceId: idDeDispositivo }; } };
}
/** Navegador de prueba: `reglas` decide qué pedidos fallan; guarda cada pedido y las pistas que entregó. */
function crearNavegadorDePrueba({ falla = () => null, dispositivos = LISTA } = {}) {
  const pedidos = [];
  const pistasEntregadas = [];
  const navegador = {
    pedidos, pistasEntregadas,
    mediaDevices: {
      enumerateDevices: async () => dispositivos,
      getUserMedia: async (restricciones) => {
        pedidos.push(restricciones);
        const error = falla(restricciones);
        if (error) throw Object.assign(new Error(error), { name: error });
        const pistas = [];
        if (restricciones.video) pistas.push(crearPista('video', restricciones.video.deviceId?.exact ?? 'cam1'));
        if (restricciones.audio) pistas.push(crearPista('audio', restricciones.audio.deviceId?.exact ?? 'mic1'));
        pistasEntregadas.push(...pistas);
        return { getTracks: () => pistas, getVideoTracks: () => pistas.filter((p) => p.kind === 'video'), getAudioTracks: () => pistas.filter((p) => p.kind === 'audio') };
      },
    },
  };
  return navegador;
}

test('gestor: abre cámara y micrófono en un solo pedido cuando se puede', async () => {
  const navegador = crearNavegadorDePrueba();
  const gestor = crearGestorDeMedios({ navegador });
  const resultado = await gestor.abrir({});
  assert.deepEqual(resultado, { camara: true, microfono: true, avisos: { camara: null, microfono: null } });
  assert.equal(navegador.pedidos.length, 1);
  assert.equal(gestor.pistaDeCamara.kind, 'video');
  assert.equal(gestor.pistaDeMicrofono.kind, 'audio');
  assert.equal(gestor.idDeCamara(), 'cam1');
  assert.equal(gestor.idDeMicrofono(), 'mic1');
});

test('gestor: si niegan la cámara pero el micrófono anda, se une igual con el mic y avisa de la cámara', async () => {
  const navegador = crearNavegadorDePrueba({ falla: (r) => (r.video ? 'NotAllowedError' : null) });
  const gestor = crearGestorDeMedios({ navegador });
  const resultado = await gestor.abrir({});
  assert.equal(resultado.camara, false);
  assert.equal(resultado.microfono, true);
  assert.match(resultado.avisos.camara, /permiso/i);
  assert.equal(resultado.avisos.microfono, null);
  assert.equal(gestor.pistaDeCamara, null);
});

test('gestor: sin cámara ni micrófono no tira: avisa los dos y se puede unir en modo texto', async () => {
  const gestor = crearGestorDeMedios({ navegador: crearNavegadorDePrueba({ falla: () => 'NotFoundError' }) });
  const resultado = await gestor.abrir({});
  assert.equal(resultado.camara, false);
  assert.equal(resultado.microfono, false);
  assert.ok(resultado.avisos.camara && resultado.avisos.microfono);
});

test('gestor: un navegador sin getUserMedia avisa y no tira', async () => {
  const gestor = crearGestorDeMedios({ navegador: {} });
  const resultado = await gestor.abrir({});
  assert.equal(resultado.camara, false);
  assert.equal(resultado.microfono, false);
  assert.ok(resultado.avisos.camara);
});

test('gestor: cambiar de cámara reabre el stream con el dispositivo exacto y apaga la pista vieja', async () => {
  const navegador = crearNavegadorDePrueba();
  const gestor = crearGestorDeMedios({ navegador });
  await gestor.abrir({});
  const pistaVieja = gestor.pistaDeCamara;
  const resultado = await gestor.cambiarCamara('cam2');
  assert.equal(resultado.ok, true);
  assert.deepEqual(navegador.pedidos.at(-1), { video: { deviceId: { exact: 'cam2' } }, audio: false });
  assert.equal(pistaVieja.stopped, true);
  assert.equal(gestor.idDeCamara(), 'cam2');
});

test('gestor: cambiar de micrófono reabre solo el audio; si falla, conserva el que andaba', async () => {
  const navegador = crearNavegadorDePrueba({ falla: (r) => (r.audio?.deviceId?.exact === 'roto' ? 'NotFoundError' : null) });
  const gestor = crearGestorDeMedios({ navegador });
  await gestor.abrir({});
  const bien = await gestor.cambiarMicrofono('mic2');
  assert.equal(bien.ok, true);
  assert.deepEqual(navegador.pedidos.at(-1), { video: false, audio: { deviceId: { exact: 'mic2' } } });
  const mal = await gestor.cambiarMicrofono('roto');
  assert.equal(mal.ok, false);
  assert.ok(mal.aviso);
  assert.equal(gestor.idDeMicrofono(), 'mic2');
});

test('gestor: apagar la cámara la suelta de verdad (stop) y encenderla la vuelve a abrir', async () => {
  const navegador = crearNavegadorDePrueba();
  const gestor = crearGestorDeMedios({ navegador });
  await gestor.abrir({});
  const pista = gestor.pistaDeCamara;
  gestor.apagarCamara();
  assert.equal(pista.stopped, true);
  assert.equal(gestor.pistaDeCamara, null);
  const resultado = await gestor.encenderCamara();
  assert.equal(resultado.ok, true);
  assert.notEqual(gestor.pistaDeCamara, null);
});

test('gestor: alternarMicrofono silencia la pista sin soltarla, y soltarMicrofono / detenerTodo apagan todo (track.stop)', async () => {
  const gestor = crearGestorDeMedios({ navegador: crearNavegadorDePrueba() });
  await gestor.abrir({});
  const [camara, microfono] = [gestor.pistaDeCamara, gestor.pistaDeMicrofono];
  assert.equal(gestor.alternarMicrofono(), false);
  assert.equal(microfono.enabled, false);
  assert.equal(gestor.alternarMicrofono(), true);
  gestor.soltarMicrofono();
  assert.equal(microfono.stopped, true);
  assert.equal(camara.stopped, false);
  gestor.detenerTodo();
  assert.equal(camara.stopped, true);
  assert.equal(gestor.pistaDeCamara, null);
  assert.equal(gestor.alternarMicrofono(), null, 'sin micrófono no hay nada que alternar');
});

test('gestor: abrir de nuevo apaga primero las pistas anteriores (no quedan cámaras prendidas de más)', async () => {
  const navegador = crearNavegadorDePrueba();
  const gestor = crearGestorDeMedios({ navegador });
  await gestor.abrir({});
  await gestor.abrir({});
  const primeras = navegador.pistasEntregadas.slice(0, 2);
  assert.ok(primeras.every((pista) => pista.stopped));
});

test('gestor: listarDispositivos devuelve la lista agrupada', async () => {
  const gestor = crearGestorDeMedios({ navegador: crearNavegadorDePrueba() });
  const { camaras, microfonos } = await gestor.listarDispositivos();
  assert.equal(camaras.length, 2);
  assert.equal(microfonos.length, 1);
});

// ---------------------------------------------------------------------------
// Los 2 segundos de Gaucho (timers falsos)
// ---------------------------------------------------------------------------
test('la constante de espera de Gaucho es de 2000 ms', () => {
  assert.equal(MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE, 2000);
});

test('Gaucho se une a los 2 s exactos: ni a 1999 ms ni antes', (contexto) => {
  contexto.mock.timers.enable({ apis: ['setTimeout'] });
  let entro = false;
  programarEntradaDeGaucho(() => { entro = true; });
  contexto.mock.timers.tick(1999);
  assert.equal(entro, false);
  contexto.mock.timers.tick(1);
  assert.equal(entro, true);
});

test('programarEntradaDeGaucho devuelve cómo cancelarla (si cuelgan antes, Gaucho no entra)', (contexto) => {
  contexto.mock.timers.enable({ apis: ['setTimeout'] });
  let entro = false;
  const cancelar = programarEntradaDeGaucho(() => { entro = true; });
  cancelar();
  contexto.mock.timers.tick(5000);
  assert.equal(entro, false);
});

test('programarEntradaDeGaucho usa el programador inyectado con la constante', () => {
  const llamadas = [];
  programarEntradaDeGaucho(() => {}, { programar: (funcion, ms) => { llamadas.push(ms); return 7; }, cancelar: () => {} });
  assert.deepEqual(llamadas, [MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE]);
});

// ---------------------------------------------------------------------------
// Pantalla completa con fallback
// ---------------------------------------------------------------------------
test('entrarEnPantallaCompleta: true si el navegador lo permite, false (sin tirar) si no existe o falla', async () => {
  let pedida = false;
  assert.equal(await entrarEnPantallaCompleta({ requestFullscreen: async () => { pedida = true; } }), true);
  assert.equal(pedida, true);
  assert.equal(await entrarEnPantallaCompleta({}), false);
  assert.equal(await entrarEnPantallaCompleta(null), false);
  assert.equal(await entrarEnPantallaCompleta({ requestFullscreen: async () => { throw new Error('no'); } }), false);
  assert.equal(await entrarEnPantallaCompleta({ requestFullscreen: () => { throw new Error('síncrono'); } }), false);
});

test('salirDePantallaCompleta: sale solo si está en pantalla completa y nunca tira', async () => {
  let salio = false;
  assert.equal(await salirDePantallaCompleta({ fullscreenElement: {}, exitFullscreen: async () => { salio = true; } }), true);
  assert.equal(salio, true);
  assert.equal(await salirDePantallaCompleta({ fullscreenElement: null, exitFullscreen: async () => { salio = 'mal'; } }), false);
  assert.equal(salio, true);
  assert.equal(await salirDePantallaCompleta({ fullscreenElement: {}, exitFullscreen: async () => { throw new Error('no'); } }), false);
});

// ---------------------------------------------------------------------------
// Gaucho nunca se queda sin batería con la videollamada abierta
// ---------------------------------------------------------------------------
test('gauchoPuedeDormirse: en la previa, conectando y en llamada (normal o con respaldo) nunca se duerme', () => {
  for (const fase of ['lobby', 'conectando', 'enLlamada', 'modoRespaldo']) {
    assert.equal(gauchoPuedeDormirse(fase), false, `se dormiría en ${fase}`);
  }
});

test('gauchoPuedeDormirse: sin sala (página principal) o con la llamada terminada sí puede dormirse', () => {
  assert.equal(gauchoPuedeDormirse(undefined), true);
  assert.equal(gauchoPuedeDormirse('terminada'), true);
});

test('el detector no duerme a Gaucho si puedeDormirse dice que no, y no dispara alDespertar (sin sacudón en plena llamada)', () => {
  const tareas = [];
  const eventos = [];
  let hayLlamada = true;
  const detector = crearDetectorDeInactividad({
    milisegundos: 20000, puedeDormirse: () => !hayLlamada, alDormir: () => eventos.push('dormir'), alDespertar: () => eventos.push('despertar'),
    programar: (funcion) => { tareas.push(funcion); return tareas.length; }, cancelar: () => {},
  });
  detector.huboActividad();
  tareas.shift()(); // pasan los 20 s con la llamada en curso
  assert.deepEqual(eventos, []);
  hayLlamada = false; // la llamada terminó
  tareas.shift()(); // vuelve a contar 20 s más y ahora sí puede dormirse
  assert.deepEqual(eventos, ['dormir']);
});

test('el easter egg de sin batería decide con gauchoPuedeDormirse', () => {
  const fuente = leer('src', 'scripts', 'easterEggs.js');
  assert.match(fuente, /gauchoPuedeDormirse/);
  assert.doesNotMatch(fuente, /FASES_DE_LLAMADA_EN_CURSO\s*=/, 'la lista de fases ya vive en logicaDeEasterEggs.js');
});

test('la ruta /videollamada/ no carga los easter eggs ni tiene la pantalla de sin batería', () => {
  const pagina = leer('src', 'pages', 'videollamada', 'index.astro');
  const sala = leer('src', 'components', 'SalaDeVideollamada.astro');
  const script = leer('src', 'scripts', 'videollamadaPagina.js');
  for (const fuente of [pagina, sala, script]) {
    assert.doesNotMatch(fuente, /easterEggs|EasterEggs|pantalla-sin-bateria/);
  }
});

// ---------------------------------------------------------------------------
// Página principal: solo la invitación
// ---------------------------------------------------------------------------
const invitacion = leer('src', 'components', 'Entrevista.astro');

test('la invitación de #entrevista conserva id, textos y tiene "Llamar ahora" como link a /videollamada/', () => {
  assert.match(invitacion, /id="entrevista"/);
  assert.match(invitacion, /Entrevistame, nomás\./);
  assert.match(invitacion, /Preguntá sin vueltas\./);
  assert.match(invitacion, /Arrimá una silla y largá las preguntas, paisano\./);
  const boton = invitacion.match(/<a\b[^>]*>\s*Llamar ahora\s*<\/a>/)?.[0] ?? '';
  assert.ok(boton, '"Llamar ahora" tiene que ser un <a>');
  assert.match(boton, /href="\/videollamada\/"/);
  assert.match(boton, /aria-label=/);
});

test('la página principal ya no trae la sala: ni el formulario de datos, ni la barra, ni el script de la llamada', () => {
  for (const id of ['sala-videollamada', 'formulario-lobby', 'barra-de-controles', 'panel-chat']) {
    assert.ok(!invitacion.includes(`id="${id}"`), `${id} no debería estar en la página principal`);
  }
  assert.doesNotMatch(invitacion, /scripts\/entrevista\.js|videollamada\.css/);
  // El formulario "Contratame para esto" se mudó a la pantalla de fin de llamada (10/12/2026): acá no va más.
  assert.doesNotMatch(invitacion, /formulario-contratacion|contratacion\.js|<form/);
});

// ---------------------------------------------------------------------------
// Ruta nueva
// ---------------------------------------------------------------------------
test('existe src/pages/videollamada/index.astro: usa Layout, sin barra de navegación', () => {
  assert.ok(existe('src', 'pages', 'videollamada', 'index.astro'));
  const pagina = leer('src', 'pages', 'videollamada', 'index.astro');
  assert.match(pagina, /import Layout from '\.\.\/\.\.\/layouts\/Layout\.astro'/);
  assert.match(pagina, /SalaDeVideollamada/);
  assert.doesNotMatch(pagina, /BarraDeNavegacion/);
});

const sala = leer('src', 'components', 'SalaDeVideollamada.astro');
const css = leer('src', 'styles', 'videollamada.css');

test('la sala tiene la pantalla previa: vistas previas, selectores, mic, cámara, nivel, formulario y Unirse', () => {
  for (const id of ['pagina-videollamada', 'sala-videollamada', 'video-previa', 'selector-camara', 'selector-microfono', 'boton-microfono-previa',
    'boton-camara-previa', 'nivel-del-microfono', 'formulario-lobby', 'boton-unirse', 'aviso-de-medios']) {
    assert.ok(sala.includes(`id="${id}"`), `falta #${id}`);
  }
  for (const nombre of ['nombre', 'email', 'empresa', 'puesto', 'consentimiento']) assert.ok(sala.includes(`name="${nombre}"`), `falta el campo ${nombre}`);
});

test('el consentimiento conserva su texto y suma una línea: la cámara no se envía a ningún servidor', () => {
  const consentimiento = sala.match(/<label class="consentimiento">[\s\S]*?<\/label>/)?.[0] ?? '';
  assert.ok(consentimiento.includes('Acepto que se guarde la transcripción de la charla y estos datos. Tu voz se transcribe en un servidor externo (el del backend de Gaucho) y el audio no se guarda: solo queda el texto. Tu navegador va a pedirte permiso para usar el micrófono. Si no querés hablar, escribime en el chat.'));
  assert.match(consentimiento, /c[aá]mara[^<]*no se env[ií]a/i);
});

test('la sala en llamada: tile de Gaucho, tile del usuario, reloj, personas, barra con flechitas de dispositivo y colgar', () => {
  for (const id of ['video-del-usuario', 'tile-usuario', 'nombre-del-usuario', 'reloj-llamada', 'boton-personas', 'barra-de-controles', 'boton-microfono', 'boton-elegir-microfono',
    'boton-camara', 'boton-elegir-camara', 'boton-compartir', 'boton-chat', 'boton-colgar', 'boton-volver', 'indicador-buscando', 'aviso-de-tiempo', 'subtitulos-en-vivo']) {
    assert.ok(sala.includes(`id="${id}"`), `falta #${id}`);
  }
  // La foto fija (fotoDeLaVideollamada) pasó a ser un catálogo de fondos al azar: ver tests/fondosDeGaucho.test.mjs.
  assert.match(sala, /fondosDeGaucho/);
  assert.match(sala, /Ver mi CV/);
  assert.match(sala, /Cortar/);
  assert.match(sala, /<a\b[^>]*href="\/"[^>]*>/, 'link para volver a la página principal');
});

test('accesibilidad de la sala: todo botón tiene aria-label, hay región de anuncios y foco visible', () => {
  const botones = sala.match(/<button\b[^>]*>/g) ?? [];
  assert.ok(botones.length >= 14);
  assert.deepEqual(botones.filter((boton) => !/aria-label=/.test(boton)), [], 'botones sin aria-label');
  assert.match(sala, /id="anuncio-de-llamada"[^>]*role="status"|role="status"[^>]*id="anuncio-de-llamada"/);
  assert.match(css, /:focus-visible/);
});

test('sin marcas de terceros en la sala y el CSS', () => {
  assert.doesNotMatch(sala + css, /google|meet\./i);
});

test('el CSS: pantalla completa 100svh/100dvw, fondo oscuro, targets de 44 px, reduced motion, mobile first y sin colores sueltos', () => {
  assert.match(css, /\.pagina-videollamada\s*{[^}]*100dvw/);
  assert.match(css, /\.pagina-videollamada\s*{[^}]*100svh/);
  assert.match(css, /\.pagina-videollamada\s*{[^}]*var\(--gaucho-taller\)/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /prefers-reduced-motion/);
  assert.ok(!/@media[^{]*max-width/.test(css), 'usa max-width');
  assert.match(css, /@media \(min-width: 760px\)/);
  assert.match(css, /\.tile-usuario\s*{[^}]*right/, 'el tile del usuario va en la esquina inferior derecha');
  assert.match(css, /scaleX\(-1\)/, 'el video del usuario va espejado');
  assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], []);
  assert.ok(!/rgba?\(/.test(css));
});

// ---------------------------------------------------------------------------
// Cableado en entrevista.js y videollamadaPagina.js (se lee la fuente)
// ---------------------------------------------------------------------------
test('entrevista.js ya no se monta solo y usa la constante de 2 s en vez de la pausa vieja', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  assert.doesNotMatch(fuente, /PAUSA_DE_CONEXION_EN_MS/);
  assert.doesNotMatch(fuente, /^if \(typeof document/m, 'lo monta videollamadaPagina.js');
  assert.match(fuente, /programarEntradaDeGaucho/);
  assert.match(fuente, /integracion/);
});

test('entrevista.js llama a alUnirse dentro del gesto del submit, antes del primer await', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  const submit = fuente.slice(fuente.indexOf("formularioLobby.addEventListener('submit'"));
  assert.ok(submit.includes('integracion.alUnirse'));
  assert.ok(submit.indexOf('integracion.alUnirse') < submit.indexOf('await '), 'alUnirse va antes del primer await (si no, se pierde el gesto del usuario)');
});

test('la página monta la llamada con la integración y apaga los medios al terminar', () => {
  const fuente = leer('src', 'scripts', 'videollamadaPagina.js');
  assert.match(fuente, /montarVideollamada\(/);
  for (const gancho of ['alUnirse', 'alTerminarLaLlamada', 'alVolverALaPrevia', 'obtenerIdDelMicrofono', 'microfonoInicialActivo']) assert.ok(fuente.includes(gancho), `falta ${gancho}`);
  assert.match(fuente, /detenerTodo\(\)/);
  assert.match(fuente, /Escape/);
});

// ---------------------------------------------------------------------------
// Grabador: abre el micrófono elegido
// ---------------------------------------------------------------------------
test('el grabador abre el micrófono elegido (deviceId exacto) y, sin elección, cualquiera', async () => {
  const pedidos = [];
  const navegador = { mediaDevices: { getUserMedia: async (restricciones) => { pedidos.push(restricciones); return { getTracks: () => [] }; } } };
  const contexto = { state: 'running', sampleRate: 16000, createMediaStreamSource: () => ({ connect() {} }), createScriptProcessor: () => ({ connect() {} }), destination: {}, close: async () => {} };
  const conEleccion = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio: () => contexto, obtenerIdDelMicrofono: () => 'mic2' });
  await conEleccion.iniciar();
  assert.deepEqual(pedidos[0].audio.deviceId, { exact: 'mic2' });
  const sinEleccion = crearGrabadorDeTurnos({ navegador, crearContextoDeAudio: () => contexto });
  await sinEleccion.iniciar();
  assert.equal(pedidos[1].audio.deviceId, undefined);
});

test('existe el spec de la pantalla completa', () => {
  assert.ok(existe('specs', 'videollamadaPantallaCompleta.md'));
});

// ---------------------------------------------------------------------------
// Fixes de la sala: encuadre de la foto, drag fantasma y menús que no se cierran
// ---------------------------------------------------------------------------
test('el tile de Gaucho encuadra la foto con --encuadre-del-fondo (por defecto arriba, para no cortar los ojos)', () => {
  const css = leer('src', 'styles', 'videollamada.css');
  assert.match(css, /--encuadre-del-fondo:\s*center 25%/);
  assert.match(css, /\.tile-gaucho img[^{]*\{[^}]*object-position:\s*var\(--encuadre-del-fondo/);
});

test('en celu la foto de Gaucho deja lugar a la barra de dos filas: el escenario reserva --reserva-barra abajo', () => {
  const css = leer('src', 'styles', 'videollamada.css');
  // Altura medida de la barra en celu (375 px de ancho): cápsula de controles en 2 filas (16 + 44 + 8 + 44 = 112 px)
  // + 8 px de separación + cápsula de info y chat (16 + 44 = 60 px) = 180 px
  const alto = css.match(/--alto-barra:\s*(\d+)px/);
  assert.ok(alto && Number(alto[1]) >= 180, 'falta --alto-barra >= 180px (altura real de la barra en celu)');
  // La reserva suma alto + separación del borde (con zona segura) + margen, y los paneles que flotan sobre la barra la usan
  assert.match(css, /--reserva-barra:\s*calc\(var\(--alto-barra\)\s*\+\s*var\(--borde-barra\)\s*\+\s*\d+px\)/);
  assert.match(css, /--borde-barra:\s*calc\(12px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /\.escenario-sala\s*\{[^}]*inset:\s*56px 12px var\(--reserva-barra\)/);
  assert.match(css, /\.barra-de-controles\s*\{[^}]*bottom:\s*var\(--borde-barra\)/);
  assert.match(css, /\.detalles-llamada\s*\{[^}]*bottom:\s*var\(--reserva-barra\)/);
  assert.match(css, /\.panel-chat\s*\{[^}]*inset:\s*12px 12px var\(--reserva-barra\)/);
  // Los subtítulos y el recuadro del usuario se ubican dentro del escenario (área libre), nunca contra el borde de la ventana
  assert.match(css, /\.subtitulos\s*\{[^}]*position:\s*absolute/);
  assert.match(css, /\.tile-usuario\s*\{[^}]*position:\s*absolute/);
});

test('en la pantalla previa el formulario "Antes de entrar" va ANTES que la cámara y el micrófono', () => {
  const sala = leer('src', 'components', 'SalaDeVideollamada.astro');
  const posicionDelFormulario = sala.indexOf('id="formulario-lobby"');
  const posicionDeLosMedios = sala.indexOf('class="previa-medios"');
  assert.ok(posicionDelFormulario > -1 && posicionDeLosMedios > -1);
  assert.ok(posicionDelFormulario < posicionDeLosMedios, 'el formulario tiene que ir primero en el celu');
  // En escritorio sigue en dos columnas: cámara a la izquierda (columna 1), formulario a la derecha (columna 2)
  const css = leer('src', 'styles', 'videollamada.css');
  assert.match(css, /\.previa-medios\s*\{[^}]*grid-column:\s*1/);
  assert.match(css, /#formulario-lobby\s*\{[^}]*grid-column:\s*2/);
});

test('las imágenes de la sala no se pueden arrastrar (sin miniatura fantasma)', () => {
  const sala = leer('src', 'components', 'SalaDeVideollamada.astro');
  const css = leer('src', 'styles', 'videollamada.css');
  const imagenes = sala.match(/<img\b[^>]*>/g) ?? [];
  assert.ok(imagenes.length >= 2);
  for (const imagen of imagenes) assert.match(imagen, /draggable="false"/, `falta draggable=false en ${imagen}`);
  assert.match(css, /-webkit-user-drag:\s*none/);
  assert.match(css, /user-select:\s*none/);
  assert.match(css, /pointer-events:\s*none/);
  assert.match(leer('src', 'scripts', 'videollamadaPagina.js'), /dragstart/);
});

/** Elemento de mentira: "contiene" a sí mismo y a los hijos que se le pasen. */
const elementoDeMentira = (...hijos) => { const el = { hidden: true, contains: (otro) => otro === el || hijos.includes(otro) }; return el; };

test('decidirMenusACerrar: un clic afuera cierra los menús abiertos; adentro o en su flechita no', async () => {
  const { decidirMenusACerrar } = await import('../src/scripts/dispositivosDeMedios.js');
  const selector = {};
  const menu = elementoDeMentira(selector); menu.hidden = false;
  const boton = elementoDeMentira();
  const otroMenu = elementoDeMentira(); // cerrado: nunca se pide cerrarlo
  const otroBoton = elementoDeMentira();
  const menus = [{ id: 'camara', menu, boton }, { id: 'microfono', menu: otroMenu, boton: otroBoton }];
  assert.deepEqual(decidirMenusACerrar({}, menus), ['camara']);
  assert.deepEqual(decidirMenusACerrar(selector, menus), []);
  assert.deepEqual(decidirMenusACerrar(menu, menus), []);
  assert.deepEqual(decidirMenusACerrar(boton, menus), []);
  assert.deepEqual(decidirMenusACerrar(null, menus), ['camara']);
});

test('la página cierra los menús con pointerdown afuera y Escape devuelve el foco a la flechita', () => {
  const fuente = leer('src', 'scripts', 'videollamadaPagina.js');
  assert.match(fuente, /decidirMenusACerrar/);
  assert.match(fuente, /addEventListener\('pointerdown'/);
  assert.match(fuente, /Escape[\s\S]{0,700}botonDelMenuAbierto\.focus\(\)/);
});

test('el ícono de personas y el reloj respetan el margen y las zonas seguras (no quedan cortados)', () => {
  const css = leer('src', 'styles', 'videollamada.css');
  assert.match(css, /\.boton-personas \{[^}]*right:\s*max\([^}]*safe-area-inset-right/);
  assert.match(css, /\.boton-personas \{[^}]*top:\s*max\([^}]*safe-area-inset-top/);
  assert.match(css, /\.encabezado-de-sala \{[^}]*left:\s*max\([^}]*safe-area-inset-left/);
});

test('.boton-icono no le pisa al botón de personas el ocultarse en la previa ni su posición', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/styles/videollamada.css', import.meta.url), 'utf8');
  // Con un selector de dos clases le gana a `.boton-icono`, que se declara más abajo.
  assert.match(css, /\.boton-icono\.boton-personas \{ display: none; position: absolute;/);
});
