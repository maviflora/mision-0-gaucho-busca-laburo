// Tests de la videollamada con Gaucho (UI estilo sala de videollamada; desde el 06/12/2026 vive en /videollamada/, ver specs/videollamadaPantallaCompleta.md).
// Spec: specs/videollamadaGaucho.md (y la sección "Videollamada con Gaucho" de specs/webGaucho.md)
// La lógica pura (estados, formulario, brain, voz) se prueba importando los módulos con dobles de prueba;
// el markup y el CSS se leen desde sus fuentes (no hace falta construir la web).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const leer = (...partes) => readFileSync(join(RAIZ_DEL_REPO, ...partes), 'utf8');

const {
  crearEstadoInicial, reducir, validarFormularioDelLobby,
  DURACION_MAXIMA_EN_SEGUNDOS, SEGUNDOS_RESTANTES_PARA_AVISAR, formatearTiempo,
} = await import('../src/scripts/estadoLlamada.js');
const { crearGauchoBrain } = await import('../src/scripts/gauchoBrain.js');
const { crearVoz } = await import('../src/scripts/voz.js');

/** Aplica una lista de eventos en orden y devuelve el estado final. */
const aplicar = (estado, ...eventos) => eventos.reduce(reducir, estado);
/** Estado ya dentro de la llamada (lobby -> conectando -> en llamada). */
const enLlamada = () => aplicar(crearEstadoInicial(), { tipo: 'unirse' }, { tipo: 'conectado' });

// ---------------------------------------------------------------------------
// Máquina de estados
// ---------------------------------------------------------------------------
test('arranca en el lobby, con el mic prendido y sin mensajes', () => {
  const estado = crearEstadoInicial();
  assert.equal(estado.fase, 'lobby');
  assert.equal(estado.microfonoActivo, true);
  assert.deepEqual(estado.mensajes, []);
  assert.equal(estado.segundosTranscurridos, 0);
});

test('lobby -> conectando -> en llamada escuchando', () => {
  const conectando = aplicar(crearEstadoInicial(), { tipo: 'unirse' });
  assert.equal(conectando.fase, 'conectando');
  const dentro = reducir(conectando, { tipo: 'conectado' });
  assert.equal(dentro.fase, 'enLlamada');
  assert.equal(dentro.subestado, 'escuchando');
});

test('si falla la conexión vuelve al lobby con un error amable', () => {
  const estado = aplicar(crearEstadoInicial(), { tipo: 'unirse' }, { tipo: 'falloConexion', mensaje: 'No pude conectar' });
  assert.equal(estado.fase, 'lobby');
  assert.equal(estado.error, 'No pude conectar');
});

test('subestados: escuchando -> pensando -> hablando -> escuchando', () => {
  let estado = enLlamada();
  estado = reducir(estado, { tipo: 'pensando' });
  assert.equal(estado.subestado, 'pensando');
  estado = reducir(estado, { tipo: 'hablando' });
  assert.equal(estado.subestado, 'hablando');
  estado = reducir(estado, { tipo: 'escuchando' });
  assert.equal(estado.subestado, 'escuchando');
});

test('los eventos fuera de lugar se ignoran', () => {
  const lobby = crearEstadoInicial();
  assert.equal(reducir(lobby, { tipo: 'hablando' }), lobby);
  assert.equal(reducir(lobby, { tipo: 'conectado' }), lobby, 'no se puede conectar sin haber tocado Unirme');
  assert.equal(reducir(lobby, { tipo: 'evento-inventado' }), lobby);
});

test('el modo respaldo se activa dentro de la llamada y conserva el subestado', () => {
  const estado = aplicar(enLlamada(), { tipo: 'pensando' }, { tipo: 'modoRespaldo' });
  assert.equal(estado.fase, 'modoRespaldo');
  assert.equal(estado.subestado, 'pensando');
  assert.equal(reducir(estado, { tipo: 'hablando' }).subestado, 'hablando');
});

test('colgar termina la llamada con motivo "colgo" y volver reinicia al lobby', () => {
  const terminada = reducir(enLlamada(), { tipo: 'colgar' });
  assert.equal(terminada.fase, 'terminada');
  assert.equal(terminada.motivoDeCierre, 'colgo');
  const lobby = reducir(terminada, { tipo: 'volverAlLobby' });
  assert.equal(lobby.fase, 'lobby');
  assert.deepEqual(lobby.mensajes, []);
  assert.equal(lobby.segundosTranscurridos, 0);
});

test('timer: cuenta de a un segundo y corta a los 5 minutos', () => {
  assert.equal(DURACION_MAXIMA_EN_SEGUNDOS, 300);
  assert.equal(SEGUNDOS_RESTANTES_PARA_AVISAR, 30);
  let estado = reducir(enLlamada(), { tipo: 'tick' });
  assert.equal(estado.segundosTranscurridos, 1);
  assert.equal(estado.segundosRestantes, 299);
  estado = { ...estado, segundosTranscurridos: 299, segundosRestantes: 1 };
  estado = reducir(estado, { tipo: 'tick' });
  assert.equal(estado.fase, 'terminada');
  assert.equal(estado.motivoDeCierre, 'tiempo');
});

test('timer: avisa a los 30 segundos restantes, ni un segundo antes', () => {
  const antes = { ...enLlamada(), segundosTranscurridos: 268, segundosRestantes: 32 };
  assert.equal(reducir(antes, { tipo: 'tick' }).avisoDeTiempo, false);
  assert.equal(aplicar(antes, { tipo: 'tick' }, { tipo: 'tick' }).avisoDeTiempo, true);
});

test('el timer solo corre en llamada o en modo respaldo', () => {
  const lobby = crearEstadoInicial();
  assert.equal(reducir(lobby, { tipo: 'tick' }), lobby);
  const respaldo = aplicar(enLlamada(), { tipo: 'modoRespaldo' }, { tipo: 'tick' });
  assert.equal(respaldo.segundosTranscurridos, 1);
});

test('mic y subtítulos se alternan; los mensajes se acumulan con autor y origen', () => {
  let estado = enLlamada();
  estado = reducir(estado, { tipo: 'alternarMicrofono' });
  assert.equal(estado.microfonoActivo, false);
  estado = reducir(estado, { tipo: 'alternarSubtitulos' });
  assert.equal(estado.subtitulosActivos, true);
  estado = reducir(estado, { tipo: 'mensaje', autor: 'visitante', texto: 'Hola', origen: 'voz' });
  estado = reducir(estado, { tipo: 'mensaje', autor: 'gaucho', texto: 'Qué hacés', origen: 'texto' });
  assert.equal(estado.mensajes.length, 2);
  assert.deepEqual(estado.mensajes[0], { autor: 'visitante', texto: 'Hola', origen: 'voz' });
});

test('el reducer es puro: no muta el estado anterior', () => {
  const antes = enLlamada();
  const copia = structuredClone(antes);
  reducir(antes, { tipo: 'tick' });
  reducir(antes, { tipo: 'mensaje', autor: 'visitante', texto: 'x', origen: 'texto' });
  assert.deepEqual(antes, copia);
});

test('formatearTiempo muestra minutos:segundos', () => {
  assert.equal(formatearTiempo(0), '0:00');
  assert.equal(formatearTiempo(65), '1:05');
  assert.equal(formatearTiempo(300), '5:00');
});

// ---------------------------------------------------------------------------
// Formulario del lobby
// ---------------------------------------------------------------------------
const datosValidos = { nombre: 'Ana', email: 'ana@empresa.com', empresa: 'Empresa SA', puesto: 'Dev', consentimiento: true };

test('el formulario del lobby acepta datos completos', () => {
  const resultado = validarFormularioDelLobby(datosValidos);
  assert.equal(resultado.valido, true);
  assert.deepEqual(resultado.errores, {});
});

test('el formulario pide nombre, email válido, empresa, puesto y consentimiento', () => {
  const vacio = validarFormularioDelLobby({ nombre: ' ', email: 'no-es-mail', empresa: '', puesto: '', consentimiento: false });
  assert.equal(vacio.valido, false);
  for (const campo of ['nombre', 'email', 'empresa', 'puesto', 'consentimiento']) {
    assert.ok(vacio.errores[campo], `falta el error de ${campo}`);
  }
});

// ---------------------------------------------------------------------------
// GauchoBrain (fetch inyectado)
// ---------------------------------------------------------------------------
/** fetch de mentira: guarda los pedidos y responde lo que le pidan. */
function crearFetchDePrueba(respuestas) {
  const pedidos = [];
  const fetchDePrueba = async (url, opciones) => {
    pedidos.push({ url, cuerpo: JSON.parse(opciones.body), metodo: opciones.method });
    const respuesta = respuestas.shift();
    if (respuesta instanceof Error) throw respuesta;
    return { ok: respuesta.ok ?? true, status: respuesta.status ?? 200, json: async () => respuesta.cuerpo };
  };
  return { fetchDePrueba, pedidos };
}

test('el brain inicia, manda mensajes y finaliza contra los endpoints de /api/entrevista', async () => {
  const { fetchDePrueba, pedidos } = crearFetchDePrueba([
    { cuerpo: { entrevistaId: 'e1' } },
    { cuerpo: { respuesta: 'Buenas', modoRespaldo: false } },
    { cuerpo: {} },
  ]);
  const brain = crearGauchoBrain({ fetchImpl: fetchDePrueba });
  await brain.iniciar(datosValidos);
  const respuesta = await brain.enviarMensaje('Hola');
  await brain.finalizar();
  assert.deepEqual(respuesta, { respuesta: 'Buenas', modoRespaldo: false });
  assert.deepEqual(pedidos.map((pedido) => pedido.url), ['/api/entrevista/iniciar', '/api/entrevista/mensaje', '/api/entrevista/finalizar']);
  assert.ok(pedidos.every((pedido) => pedido.metodo === 'POST'));
  assert.deepEqual(pedidos[1].cuerpo, { entrevistaId: 'e1', texto: 'Hola' });
  assert.deepEqual(pedidos[2].cuerpo, { entrevistaId: 'e1' });
});

test('el brain tira un error amable si /api falla o no hay red', async () => {
  const sinRed = crearGauchoBrain({ fetchImpl: crearFetchDePrueba([new Error('red caída')]).fetchDePrueba });
  await assert.rejects(sinRed.iniciar(datosValidos), /Se me cortó|todavía/i);
  const conError = crearGauchoBrain({ fetchImpl: crearFetchDePrueba([{ ok: false, status: 404, cuerpo: {} }]).fetchDePrueba });
  await assert.rejects(conError.iniciar(datosValidos), /Se me cortó|todavía/i);
});

test('el brain no deja mandar mensajes sin haber iniciado', async () => {
  const brain = crearGauchoBrain({ fetchImpl: async () => { throw new Error('no debería llamarse'); } });
  await assert.rejects(brain.enviarMensaje('Hola'), /iniciar/i);
});

// ---------------------------------------------------------------------------
// Voz (dobles de SpeechRecognition y speechSynthesis)
// ---------------------------------------------------------------------------
test('sin Web Speech API la voz avisa que no soporta y no rompe', () => {
  const voz = crearVoz({ ventana: {} });
  assert.equal(voz.puedeEscuchar, false);
  assert.equal(voz.puedeHablar, false);
  assert.doesNotThrow(() => voz.dejarDeEscuchar());
  assert.doesNotThrow(() => voz.callar());
});

test('escucha en es-AR y entrega el texto final reconocido', () => {
  let instancia;
  class ReconocimientoFalso {
    constructor() { instancia = this; }
    start() { this.iniciado = true; }
    stop() { this.detenido = true; }
  }
  const voz = crearVoz({ ventana: { SpeechRecognition: ReconocimientoFalso } });
  const textos = [];
  voz.escuchar({ alTextoFinal: (texto) => textos.push(texto) });
  assert.equal(instancia.lang, 'es-AR');
  assert.equal(instancia.iniciado, true);
  instancia.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: ' Hola Gaucho ' }], { isFinal: true })] });
  assert.deepEqual(textos, ['Hola Gaucho']);
  voz.dejarDeEscuchar();
  assert.equal(instancia.detenido, true);
});

test('habla con speechSynthesis en es-AR y avisa al empezar y al terminar', () => {
  const hablado = [];
  class DeclaracionFalsa { constructor(texto) { this.text = texto; } }
  const sintesisFalsa = {
    speak: (declaracion) => { hablado.push(declaracion); declaracion.onstart(); declaracion.onend(); },
    cancel() {},
  };
  const voz = crearVoz({ ventana: { speechSynthesis: sintesisFalsa, SpeechSynthesisUtterance: DeclaracionFalsa } });
  const eventos = [];
  voz.hablar('Buenas', { alEmpezar: () => eventos.push('empezo'), alTerminar: () => eventos.push('termino') });
  assert.equal(hablado[0].lang, 'es-AR');
  assert.deepEqual(eventos, ['empezo', 'termino']);
});

// ---------------------------------------------------------------------------
// Markup, accesibilidad y responsive
// ---------------------------------------------------------------------------
// La sala se mudó de Entrevista.astro (ahora solo la invitación) a SalaDeVideollamada.astro.
const componente = leer('src', 'components', 'SalaDeVideollamada.astro');
const invitacion = leer('src', 'components', 'Entrevista.astro');
const cssVideollamada = leer('src', 'styles', 'videollamada.css');

test('la sala de videollamada tiene: tile con un fondo del catálogo, nombre y barra de controles', () => {
  assert.match(componente, /id="sala-videollamada"/);
  // Antes era una foto fija (fotoDeLaVideollamada, la campera); ahora el tile usa el catálogo de fondos (tests/fondosDeGaucho.test.mjs).
  assert.match(componente, /fondosDeGaucho/);
  assert.match(componente, /class="nombre-participante"/);
  assert.match(componente, /id="barra-de-controles"/);
  assert.match(componente, /id="reloj-llamada"/);
  assert.match(componente, /5402/, 'el código de sala es el modelo del Omnibot');
});

test('tiene los controles: mic, cámara, subtítulos, ver mi CV, cortar, info, personas y chat', () => {
  for (const id of ['boton-microfono', 'boton-camara', 'boton-subtitulos', 'boton-compartir', 'boton-colgar', 'boton-info', 'boton-personas', 'boton-chat']) {
    assert.ok(componente.includes(`id="${id}"`), `falta el botón ${id}`);
  }
  assert.ok(componente.includes('Ver mi CV') && componente.includes('Cortar'));
  assert.ok(invitacion.includes('Llamar ahora'), '"Llamar ahora" sigue en la invitación de la página principal');
});

test('la pantalla previa tiene el formulario completo y el aviso de que se guarda la transcripción', () => {
  for (const nombre of ['nombre', 'email', 'empresa', 'puesto', 'consentimiento']) {
    assert.ok(componente.includes(`name="${nombre}"`), `falta el campo ${nombre}`);
  }
  assert.match(componente, /type="checkbox"[^>]*name="consentimiento"|name="consentimiento"[^>]*type="checkbox"/);
  assert.match(componente, /transcripci[oó]n/i);
  assert.match(componente, /Unirme/);
});

test('hay panel de chat con transcripción en vivo, campo para escribir y botón de enviar', () => {
  assert.match(componente, /id="panel-chat"/);
  assert.match(componente, /Mensajes en la llamada/);
  assert.match(componente, /id="lista-mensajes"[^>]*aria-live/);
  assert.match(componente, /id="campo-mensaje"/);
  assert.match(componente, /id="boton-enviar"/);
});

test('no usa marcas ni logos de terceros', () => {
  assert.doesNotMatch(componente + cssVideollamada, /google|meet\./i);
});

test('accesibilidad: todo botón tiene aria-label y los estados se anuncian', () => {
  // Toda la sala (el formulario "Contratame" vive en FormularioDeContratacion.astro y su botón tiene texto visible).
  const botones = componente.match(/<button\b[^>]*>/g) ?? [];
  assert.ok(botones.length >= 10);
  const sinNombre = botones.filter((boton) => !/aria-label=/.test(boton));
  assert.deepEqual(sinNombre, [], 'botones sin aria-label');
  assert.match(componente, /id="estado-llamada"[^>]*role="status"|role="status"[^>]*id="estado-llamada"/);
  assert.match(componente, /aria-pressed/);
  assert.match(cssVideollamada, /:focus-visible/);
});

test('el módulo del navegador maneja el foco al cambiar de estado', () => {
  assert.match(leer('src', 'scripts', 'entrevista.js'), /\.focus\(\)/);
});

test('responsive mobile first: reglas de celu en base, chat como hoja y ajustes desde 760 px', () => {
  assert.ok(!/@media[^{]*max-width/.test(cssVideollamada), 'usa max-width');
  assert.match(cssVideollamada, /@media \(min-width: 760px\)/);
  assert.match(cssVideollamada, /\.panel-chat\s*{[^}]*position:\s*fixed/, 'en celu el chat es una hoja que cubre la sala');
  assert.match(cssVideollamada, /min-height:\s*44px|min-width:\s*44px/);
  assert.match(cssVideollamada, /prefers-reduced-motion/);
});

test('sin hex ni rgb sueltos en el CSS de la videollamada (todo sale de la paleta)', () => {
  assert.deepEqual(cssVideollamada.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], []);
  assert.ok(!/rgba?\(/.test(cssVideollamada));
});

test('existen los archivos de la integración y el spec', () => {
  for (const ruta of [['src', 'scripts', 'estadoLlamada.js'], ['src', 'scripts', 'gauchoBrain.js'], ['src', 'scripts', 'voz.js'], ['specs', 'videollamadaGaucho.md']]) {
    assert.ok(existsSync(join(RAIZ_DEL_REPO, ...ruta)), `falta ${ruta.join('/')}`);
  }
});

// ---------------------------------------------------------------------------
// A2 (specs/entrevistaApiGaucho.md): quién escucha al visitante en cada momento
// ---------------------------------------------------------------------------
const { decidirSiHayQueEscuchar, hayLlamadaActiva } = await import('../src/scripts/estadoLlamada.js');

/** Estado de una llamada en curso, escuchando, con el micrófono abierto. */
const estadoEscuchando = () => reducir(reducir(reducir(crearEstadoInicial(), { tipo: 'unirse' }), { tipo: 'conectado' }), { tipo: 'escuchando' });

test('A2: con el grabador activo escucha el grabador, nunca el reconocimiento del navegador', () => {
  const quien = decidirSiHayQueEscuchar({ estado: estadoEscuchando(), grabadorActivo: true, vozPorApi: true, reconocimientoDisponible: true });
  assert.equal(quien, 'grabador');
});

test('A2: con voz por API y sin permiso de micrófono no escucha nadie (se sigue por texto)', () => {
  const quien = decidirSiHayQueEscuchar({ estado: estadoEscuchando(), grabadorActivo: false, vozPorApi: true, reconocimientoDisponible: true });
  assert.equal(quien, null);
});

test('A2: sin voz por API escucha el reconocimiento del navegador, si existe', () => {
  const datos = { estado: estadoEscuchando(), grabadorActivo: false, vozPorApi: false };
  assert.equal(decidirSiHayQueEscuchar({ ...datos, reconocimientoDisponible: true }), 'reconocimiento');
  assert.equal(decidirSiHayQueEscuchar({ ...datos, reconocimientoDisponible: false }), null);
});

test('A2: no escucha nadie si Gaucho piensa o habla, si el micrófono está silenciado o si no hay llamada', () => {
  const base = { grabadorActivo: true, vozPorApi: true, reconocimientoDisponible: true };
  assert.equal(decidirSiHayQueEscuchar({ ...base, estado: reducir(estadoEscuchando(), { tipo: 'pensando' }) }), null);
  assert.equal(decidirSiHayQueEscuchar({ ...base, estado: reducir(estadoEscuchando(), { tipo: 'hablando' }) }), null);
  assert.equal(decidirSiHayQueEscuchar({ ...base, estado: reducir(estadoEscuchando(), { tipo: 'alternarMicrofono' }) }), null);
  assert.equal(decidirSiHayQueEscuchar({ ...base, estado: crearEstadoInicial() }), null);
  assert.equal(hayLlamadaActiva(estadoEscuchando()), true);
});

// ---------------------------------------------------------------------------
// B8: región accesible que anuncia el estado y la última frase de Gaucho
// ---------------------------------------------------------------------------
const { ultimaFraseDeGaucho } = await import('../src/scripts/estadoLlamada.js');

test('B8: ultimaFraseDeGaucho devuelve lo último que dijo Gaucho (ni lo del visitante ni avisos del sistema)', () => {
  assert.equal(ultimaFraseDeGaucho(crearEstadoInicial()), '');
  let estado = estadoEscuchando();
  estado = reducir(estado, { tipo: 'mensaje', autor: 'gaucho', texto: 'Buenas.' });
  estado = reducir(estado, { tipo: 'mensaje', autor: 'visitante', texto: 'Hola' });
  estado = reducir(estado, { tipo: 'mensaje', autor: 'sistema', texto: 'Aviso' });
  assert.equal(ultimaFraseDeGaucho(estado), 'Buenas.');
});

test('B8: el componente tiene una región role="status" para anunciar el estado y la última frase', () => {
  const componente = leer('src', 'components', 'SalaDeVideollamada.astro');
  const region = componente.match(/<[^>]*id="anuncio-de-llamada"[^>]*>/)?.[0] ?? '';
  assert.ok(region, 'falta #anuncio-de-llamada');
  assert.match(region, /role="status"/);
  assert.match(componente, /id="anuncio-estado"/);
  assert.match(componente, /id="anuncio-ultima-frase"/);
});

// ---------------------------------------------------------------------------
// B1, B3, B4 y B6: cableado en entrevista.js (se lee la fuente, como el resto de los tests de la UI)
// ---------------------------------------------------------------------------
test('B1: el chat solo baja al fondo cuando hubo mensajes nuevos', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  assert.match(fuente, /if \(hayMensajesNuevos\)[\s\S]{0,80}scrollTop/);
});

test('B3: toda oración que llega se parte antes de pedir su voz (el servidor acepta hasta 500 caracteres)', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  assert.doesNotMatch(fuente, /reproductor\.agregarOracion\(texto\)/, 'ninguna oración entra sin partir');
  assert.match(fuente, /function ponerEnLaColaDeVoz/);
});

test('B4: volver a llamar espera a que termine el finalizar de la llamada anterior', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  assert.match(fuente, /finalizacionPendiente\s*=\s*brain\.finalizar\(\)/);
  assert.match(fuente, /await finalizacionPendiente/);
});

test('B6: el audio se desbloquea dentro del submit del lobby (gesto del usuario), antes de cualquier await', () => {
  const fuente = leer('src', 'scripts', 'entrevista.js');
  const submit = fuente.slice(fuente.indexOf("formularioLobby.addEventListener('submit'"));
  assert.ok(submit.indexOf('desbloquearAudio()') > -1, 'falta desbloquearAudio() en el submit');
  assert.ok(submit.indexOf('desbloquearAudio()') < submit.indexOf('await '), 'desbloquearAudio() tiene que ir antes del primer await');
});
