// Genera las 6 propuestas de diseño de "Mis laburos" (spec: specs/laburosPropuestas.md).
//
// Uso (desde la raíz del repo):  node docs/designKits/propuestas/laburos/tools/generarPropuestasLaburos.mjs
//
// Los 4 laburos (texto, fotos, preguntas) vienen de datosLaburos.mjs, así el contenido es idéntico
// en las 6 y lo único que cambia es la forma de recorrerlo. Cada propuesta sale como un .html único
// con CSS y JS integrados, en la carpeta que está arriba de tools/.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { laburos, rolesSugeridos } from './datosLaburos.mjs';

const CARPETA_DE_TOOLS = import.meta.dirname;
const CARPETA_DE_SALIDA = join(CARPETA_DE_TOOLS, '..');
const ESTILOS_COMPARTIDOS = readFileSync(join(CARPETA_DE_TOOLS, 'estilosCompartidos.css'), 'utf8');
const SCRIPT_COMPARTIDO = readFileSync(join(CARPETA_DE_TOOLS, 'scriptCompartido.js'), 'utf8');

const ROTULO_PROBLEMA = 'Problema';
const ROTULO_QUE_HICE = 'Lo que hice';
const ROTULO_COMO_TERMINO = 'Cómo terminó';

// ---------------------------------------------------------------------------
// Piezas de HTML que usan varias propuestas
// ---------------------------------------------------------------------------

/** Escapa el texto para meterlo en HTML sin romper atributos ni etiquetas. */
function escapar(texto) {
  return String(texto)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

/** Convierte "La Ofi" en "la-ofi" para usarlo como identificador. */
function identificadorDe(laburo) {
  return laburo.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/** Un bloque de la historia (problema, qué hice o cómo terminó). */
function bloque(rotulo, texto, { mostrarRotulo = true } = {}) {
  const etiqueta = mostrarRotulo ? `<span class="etiqueta">${rotulo}</span>` : '';
  return `<div class="bloque" data-bloque="${rotulo}">${etiqueta}<p>${escapar(texto)}</p></div>`;
}

/** Los tres bloques en orden, para las propuestas que los muestran uno debajo del otro. */
function tresBloques(laburo, opciones) {
  return [
    bloque(ROTULO_PROBLEMA, laburo.problema, opciones),
    bloque(ROTULO_QUE_HICE, laburo.queHice, opciones),
    bloque(ROTULO_COMO_TERMINO, laburo.comoTermino, opciones),
  ].join('\n');
}

function foto(laburo) {
  return `<figure class="foto-laburo"><img src="${laburo.foto}" alt="${escapar(laburo.textoAlternativo)}" loading="lazy"></figure>`;
}

/** Rol, fecha y link al laburo real. */
function lineaDeDatos(laburo) {
  return `<p class="etiqueta">${escapar(laburo.rol)} · ${laburo.fecha} · <a class="enlace" href="${laburo.url}" target="_blank" rel="noopener noreferrer">Ver el original ↗</a></p>`;
}

/** Línea que separa lo confirmado de la ficción de taller. */
function confirmado(laburo) {
  return `<p class="confirmado" data-confirmado>${escapar(laburo.confirmado)}</p>`;
}

/** La pregunta trampa de cada laburo y, adentro de su respuesta, la repregunta. */
function preguntas(laburo) {
  const cajas = laburo.preguntas.map((pregunta, posicion) => {
    const identificador = `${identificadorDe(laburo)}-${posicion}`;
    return `<div class="pregunta-caja">
  <button type="button" class="pregunta" data-pregunta="${identificador}" aria-expanded="false">${escapar(pregunta.texto)}</button>
  <div class="respuesta" hidden>
    <p><b>Yo:</b> ${escapar(pregunta.respuesta)}</p>
    <button type="button" class="pregunta pregunta-segunda" data-repregunta="${identificador}" aria-expanded="false">${escapar(pregunta.repregunta.texto)}</button>
    <div class="respuesta" hidden><p><b>Yo:</b> ${escapar(pregunta.repregunta.respuesta)}</p></div>
  </div>
</div>`;
  }).join('\n');
  return `<div class="preguntas"><p class="etiqueta">Hacéme la pregunta trampa</p>\n${cajas}</div>`;
}

/** Botón que lleva al cierre y deja escrito el rol de este laburo. */
function botonContratar(laburo) {
  return `<a class="boton boton-rojo" href="#contratar" data-contratar-rol="${escapar(laburo.rol)}">Contratame para esto</a>`;
}

/** Cabecera de la sección: lo mismo en las 6. */
function cabecera() {
  return `<header>
  <div class="franja-80s" aria-hidden="true"></div>
  <p class="etiqueta">Mis laburos · Del CV al primer día</p>
  <h1 class="dos-tonos">Mis laburos.<span>Con menos dramatismo y más soldadura.</span></h1>
  <p class="introduccion">Cuatro laburos reales y lo que pasó adentro de cada uno: qué problema encontré, qué hice yo y cómo terminó la historia. Si algo no te cierra, preguntame.</p>
</header>`;
}

/** Cierre de contratación: empresa y rol, que queda guardado y se ve al volver a abrir. */
function cierreDeContratacion() {
  const opcionesDeRol = rolesSugeridos.map((rol) => `<option value="${escapar(rol)}"></option>`).join('');
  return `<section class="contratar" id="contratar" aria-labelledby="contratar-titulo">
  <p class="etiqueta">Si te convencí</p>
  <h2 id="contratar-titulo">Contratame</h2>
  <p class="estado-contratacion" id="estado-contratacion" role="status"></p>
  <form id="formulario-contratacion">
    <label>Empresa<input name="empresa" required autocomplete="organization" placeholder="A nombre de qué empresa"></label>
    <label>Rol<input name="rol" required list="roles-sugeridos" placeholder="En qué rol arranco"></label>
    <datalist id="roles-sugeridos">${opcionesDeRol}</datalist>
    <button class="boton boton-rojo" type="submit">Cerrar el trato</button>
  </form>
  <button class="boton" type="button" id="deshacer-contratacion" hidden>Deshacer (es una demo)</button>
  <p class="etiqueta">Demo local: se guarda en este navegador. El guardado real va con PostgreSQL en Neon.</p>
</section>`;
}

/** Arma el .html completo de una propuesta. */
function pagina({ numero, idea, titulo, estilosPropios, cuerpo, scriptPropio = '' }) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
${ESTILOS_COMPARTIDOS}
/* ---- Estilos propios de esta propuesta ---- */
${estilosPropios}
</style>
</head>
<body data-idea="${idea}">
<main class="pagina">
${cabecera()}
${cuerpo}
${cierreDeContratacion()}
<p class="etiqueta pie-propuesta">Propuesta ${numero} de 6 · ${idea}</p>
</main>
<script>
${SCRIPT_COMPARTIDO}
${scriptPropio}
</script>
</body>
</html>
`;
}

/** Flechas y contador de los carruseles laterales (propuestas 1 y 6). */
function controlesDelCarrusel() {
  return `<div class="controles-carrusel">
  <span class="etiqueta" id="contador" aria-live="polite">1 / ${laburos.length}</span>
  <div>
    <button class="boton-redondo" type="button" data-carrusel-paso="-1" aria-label="Laburo anterior">←</button>
    <button class="boton-redondo" type="button" data-carrusel-paso="1" aria-label="Laburo siguiente">→</button>
  </div>
</div>`;
}

/** CSS del carrusel lateral con snap, que comparten las propuestas 1 y 6. */
const ESTILOS_DE_CARRUSEL = `
.controles-carrusel { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.controles-carrusel div { display: flex; gap: 8px; }
.carrusel {
  display: flex; gap: 12px;
  margin: 0 calc(var(--margen-pagina) * -1);
  padding: 4px var(--margen-pagina) 22px;
  overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: var(--margen-pagina);
  -webkit-overflow-scrolling: touch;
}
.carrusel > * { flex: 0 0 86%; scroll-snap-align: start; }
@media (min-width: 720px) { .carrusel > * { flex-basis: 46%; } }
@media (min-width: 1100px) { .carrusel > * { flex-basis: 31%; } }
`;

// ---------------------------------------------------------------------------
// Propuesta 1: carrusel de casos (swipe lateral + pestañas)
// ---------------------------------------------------------------------------

function propuesta1() {
  const tarjetas = laburos.map((laburo) => `<article class="caso" data-selector="pestanas" aria-label="${escapar(laburo.nombre)}">
  ${foto(laburo)}
  <h2>${escapar(laburo.nombre)}</h2>
  ${lineaDeDatos(laburo)}
  <div class="pestanas" role="group" aria-label="Qué parte de la historia querés ver">
    <button class="boton" type="button" data-opcion="problema" aria-pressed="true">Problema</button>
    <button class="boton" type="button" data-opcion="hice" aria-pressed="false">Qué hice</button>
    <button class="boton" type="button" data-opcion="final" aria-pressed="false">Final</button>
  </div>
  <div class="panel-historia" data-destino="problema">${bloque(ROTULO_PROBLEMA, laburo.problema, { mostrarRotulo: false })}</div>
  <div class="panel-historia" data-destino="hice" hidden>${bloque(ROTULO_QUE_HICE, laburo.queHice, { mostrarRotulo: false })}</div>
  <div class="panel-historia" data-destino="final" hidden>${bloque(ROTULO_COMO_TERMINO, laburo.comoTermino, { mostrarRotulo: false })}</div>
  ${confirmado(laburo)}
  ${preguntas(laburo)}
  ${botonContratar(laburo)}
</article>`).join('\n');

  return pagina({
    numero: 1, idea: 'carruselDeCasos', titulo: 'Laburos: carrusel de casos',
    estilosPropios: `${ESTILOS_DE_CARRUSEL}
.caso {
  padding: 14px; border: 2px solid var(--gaucho-marron-sombrero);
  border-radius: var(--radio-tarjeta); background: var(--superficie-carta);
}
.pestanas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 12px 0; }
.pestanas .boton { padding: 0 6px; font-size: 0.85rem; }
.panel-historia { min-height: 7.5rem; }`,
    cuerpo: `${controlesDelCarrusel()}
<div class="carrusel" id="carrusel" tabindex="0" role="region" aria-label="Mis laburos: deslizá hacia el costado">
${tarjetas}
</div>`,
  });
}

// ---------------------------------------------------------------------------
// Propuesta 2: tira de historieta (cada laburo es una fila de 3 viñetas con swipe)
// ---------------------------------------------------------------------------

function propuesta2() {
  const filas = laburos.map((laburo) => `<article class="fila" aria-label="${escapar(laburo.nombre)}">
  <div class="fila-cabecera"><h2>${escapar(laburo.nombre)}</h2>${lineaDeDatos(laburo)}</div>
  <div class="tira" tabindex="0" role="region" aria-label="Tira de ${escapar(laburo.nombre)}: deslizá hacia el costado">
    <section class="vineta">${foto(laburo)}${bloque(ROTULO_PROBLEMA, laburo.problema)}</section>
    <section class="vineta">${bloque(ROTULO_QUE_HICE, laburo.queHice)}</section>
    <section class="vineta vineta-final">${bloque(ROTULO_COMO_TERMINO, laburo.comoTermino)}<span class="onomatopeya" aria-hidden="true">${laburo.onomatopeya}!</span></section>
  </div>
  <p class="etiqueta">Deslizá para seguir la tira →</p>
  ${confirmado(laburo)}
  ${preguntas(laburo)}
  ${botonContratar(laburo)}
</article>`).join('\n');

  return pagina({
    numero: 2, idea: 'tiraDeHistorieta', titulo: 'Laburos: tira de historieta',
    estilosPropios: `.fila { margin-bottom: 36px; }
.fila-cabecera { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; }
.tira {
  display: flex; gap: 10px;
  margin: 8px calc(var(--margen-pagina) * -1) 6px;
  padding: 4px var(--margen-pagina) 14px;
  overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: var(--margen-pagina);
}
.vineta {
  position: relative; flex: 0 0 82%; scroll-snap-align: start;
  padding: 12px; border: 4px solid var(--gaucho-azul-omnibot); border-radius: 6px;
  background-color: var(--superficie-carta);
  background-image: radial-gradient(var(--puntitos-de-tinta) 1px, transparent 1.4px);
  background-size: 6px 6px;
  box-shadow: 4px 4px 0 var(--gaucho-marron-sombrero);
}
.vineta-final { background-color: color-mix(in srgb, var(--gaucho-sol) 22%, var(--gaucho-crema-tomy)); }
.onomatopeya {
  position: absolute; right: 8px; bottom: 6px; transform: rotate(-7deg);
  padding: 2px 12px; border: 3px solid var(--gaucho-azul-omnibot);
  background: var(--gaucho-sol); color: var(--gaucho-azul-omnibot);
  font: 2rem/1.1 var(--tipografia-condensada); letter-spacing: 0.04em;
}
.vineta-final .bloque { padding-bottom: 44px; }
@media (min-width: 900px) {
  .tira { display: grid; grid-template-columns: repeat(3, 1fr); overflow: visible; margin-inline: 0; padding-inline: 0 6px; }
}`,
    cuerpo: `<div class="filas">\n${filas}\n</div>`,
  });
}

// ---------------------------------------------------------------------------
// Propuesta 3: legajo de taller (acordeón con solapas)
// ---------------------------------------------------------------------------

function propuesta3() {
  const legajos = laburos.map((laburo, posicion) => `<details class="legajo" name="legajos"${posicion === 0 ? ' open' : ''}>
  <summary>
    <span class="legajo-numero">${String(posicion + 1).padStart(2, '0')}</span>
    <span class="legajo-titulo"><b>${escapar(laburo.nombre)}</b><span class="etiqueta">${escapar(laburo.rol)} · ${laburo.fecha}</span></span>
    <span class="sello" aria-hidden="true">Legajo</span>
  </summary>
  <div class="legajo-cuerpo">
    ${foto(laburo)}
    <ol class="pasos">
      <li>${bloque(ROTULO_PROBLEMA, laburo.problema)}</li>
      <li>${bloque(ROTULO_QUE_HICE, laburo.queHice)}</li>
      <li>${bloque(ROTULO_COMO_TERMINO, laburo.comoTermino)}</li>
    </ol>
    ${lineaDeDatos(laburo)}
    ${confirmado(laburo)}
    ${preguntas(laburo)}
    ${botonContratar(laburo)}
  </div>
</details>`).join('\n');

  return pagina({
    numero: 3, idea: 'legajoDeTaller', titulo: 'Laburos: legajo de taller',
    estilosPropios: `.legajo {
  margin-bottom: 12px; border: 2px solid var(--gaucho-marron-sombrero);
  border-radius: 14px; background: var(--superficie-carta); overflow: hidden;
}
.legajo summary {
  display: flex; align-items: center; gap: 12px; min-height: 64px; padding: 8px 14px;
  cursor: pointer; list-style: none; border-bottom: 2px dashed transparent;
}
.legajo summary::-webkit-details-marker { display: none; }
.legajo[open] summary { border-bottom-color: var(--borde-suave); background: color-mix(in srgb, var(--gaucho-sol) 25%, transparent); }
.legajo-numero { font: 2rem/1 var(--tipografia-condensada); color: var(--texto-tenue); }
.legajo-titulo { display: grid; flex: 1; }
.legajo-titulo b { font: 1.5rem/1 var(--tipografia-condensada); text-transform: uppercase; font-weight: 400; }
.sello {
  padding: 2px 10px; transform: rotate(-5deg);
  border: 2px solid var(--gaucho-rojo-ojos); border-radius: 6px;
  font: 0.7rem/1.4 var(--tipografia-mono); letter-spacing: 0.12em; text-transform: uppercase;
  color: var(--gaucho-azul-tinta);
}
.legajo-cuerpo { padding: 14px; }
.pasos { margin: 0 0 12px; padding: 0; list-style: none; counter-reset: paso; }
.pasos li { position: relative; margin-bottom: 8px; padding-left: 40px; counter-increment: paso; }
.pasos li::before {
  content: counter(paso); position: absolute; left: 0; top: 0; width: 30px; height: 30px;
  display: grid; place-items: center; border-radius: 50%;
  background: var(--gaucho-azul-omnibot); color: var(--gaucho-crema-tomy);
  font: 500 0.85rem/1 var(--tipografia-mono);
}
@media (min-width: 900px) {
  .legajo-cuerpo { display: grid; grid-template-columns: 1fr 1.4fr; gap: 0 24px; align-items: start; }
  .legajo-cuerpo > .foto-laburo { grid-row: span 4; }
}`,
    cuerpo: `<div class="legajos">\n${legajos}\n</div>`,
  });
}

// ---------------------------------------------------------------------------
// Propuesta 4: chat primero (Gaucho cuenta de a un mensaje y después se le pregunta)
// ---------------------------------------------------------------------------

function propuesta4() {
  const fichas = laburos.map((laburo, posicion) => `<button class="boton chip" type="button" data-opcion="${identificadorDe(laburo)}" aria-pressed="${posicion === 0}">${escapar(laburo.nombre)}</button>`).join('\n');

  const chats = laburos.map((laburo) => `<article class="chat" data-destino="${identificadorDe(laburo)}">
  <div class="chat-cabecera">
    <img src="${laburo.foto}" alt="${escapar(laburo.textoAlternativo)}" loading="lazy">
    <div><b>${escapar(laburo.nombre)}</b><br><span class="etiqueta">${escapar(laburo.rol)} · ${laburo.fecha} · en línea</span></div>
  </div>
  <ol class="mensajes" aria-live="polite">
    <li class="burbuja"><p>Dale, te cuento lo de ${escapar(laburo.nombre)}.</p></li>
    <li class="burbuja" data-bloque="${ROTULO_PROBLEMA}"><span class="etiqueta">${ROTULO_PROBLEMA}</span><p>${escapar(laburo.problema)}</p></li>
    <li class="burbuja" data-bloque="${ROTULO_QUE_HICE}" hidden><span class="etiqueta">${ROTULO_QUE_HICE}</span><p>${escapar(laburo.queHice)}</p></li>
    <li class="burbuja" data-bloque="${ROTULO_COMO_TERMINO}" hidden><span class="etiqueta">${ROTULO_COMO_TERMINO}</span><p>${escapar(laburo.comoTermino)}</p></li>
    <li class="burbuja burbuja-nota" hidden><p class="confirmado" data-confirmado>${escapar(laburo.confirmado)}</p></li>
  </ol>
  <div class="chat-pie"><button class="boton boton-rojo" type="button" data-seguir>Seguí contando</button></div>
  <div class="chat-preguntas" hidden>
    ${preguntas(laburo)}
    ${lineaDeDatos(laburo)}
    ${botonContratar(laburo)}
  </div>
</article>`).join('\n');

  return pagina({
    numero: 4, idea: 'chatPrimero', titulo: 'Laburos: chat primero',
    estilosPropios: `.chips { display: flex; gap: 8px; margin: 0 calc(var(--margen-pagina) * -1) 12px; padding: 2px var(--margen-pagina); overflow-x: auto; }
.chip { flex: 0 0 auto; }
.chat { border: 2px solid var(--gaucho-marron-sombrero); border-radius: var(--radio-tarjeta); background: var(--superficie-carta); overflow: hidden; }
.chat-cabecera { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-bottom: 2px solid var(--gaucho-marron-sombrero); background: var(--gaucho-azul-omnibot); color: var(--gaucho-crema-tomy); }
.chat-cabecera .etiqueta { color: var(--gaucho-crema-sucio); }
.chat-cabecera img { width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 2px solid var(--gaucho-crema-tomy); }
.mensajes { display: grid; gap: 10px; margin: 0; padding: 14px; list-style: none; }
.burbuja { max-width: 92%; padding: 10px 14px; border-radius: 4px 18px 18px 18px; border: 1.5px solid var(--gaucho-marron-sombrero); background: var(--gaucho-crema-tomy); animation: aparecer 0.25s ease-out; }
.burbuja p { margin: 0; }
.burbuja .etiqueta { display: block; margin-bottom: 2px; }
.burbuja-nota { max-width: 100%; padding: 0; border: 0; background: none; }
.chat-pie { padding: 0 14px 14px; }
.chat-preguntas { padding: 0 14px 14px; }
@keyframes aparecer { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (min-width: 720px) { .chat { max-width: 40rem; } }`,
    cuerpo: `<section data-selector="chats" aria-label="Elegí un laburo para que te cuente">
<div class="chips" role="group" aria-label="Elegí un laburo">
${fichas}
</div>
${chats}
</section>`,
    scriptPropio: `
// ---- Chat: cada toque en "Seguí contando" suelta el próximo mensaje; al final aparecen las preguntas ----
document.querySelectorAll('.chat').forEach((chat) => {
  const botonSeguir = chat.querySelector('[data-seguir]');
  const preguntasFinales = chat.querySelector('.chat-preguntas');
  botonSeguir.addEventListener('click', () => {
    const proximoMensaje = chat.querySelector('.burbuja[hidden]');
    if (proximoMensaje) proximoMensaje.hidden = false;
    if (!chat.querySelector('.burbuja[hidden]')) {
      botonSeguir.parentElement.hidden = true;
      preguntasFinales.hidden = false;
    }
  });
});`,
  });
}

// ---------------------------------------------------------------------------
// Propuesta 5: menú de escenas de DVD de los 2000 (idea de Dieguito, onda Shrek 2)
// ---------------------------------------------------------------------------

function propuesta5() {
  const escenas = laburos.map((laburo, posicion) => `<li><button class="escena-boton" type="button" data-opcion="${identificadorDe(laburo)}" aria-pressed="${posicion === 0}">
  <img src="${laburo.foto}" alt="${escapar(laburo.textoAlternativo)}" loading="lazy">
  <span class="etiqueta">Escena ${posicion + 1}</span>
  <b>${escapar(laburo.nombre)}</b>
</button></li>`).join('\n');

  const detalles = laburos.map((laburo, posicion) => `<article class="escena-detalle" data-destino="${identificadorDe(laburo)}">
  <h3>Escena ${posicion + 1} · ${escapar(laburo.nombre)}</h3>
  ${lineaDeDatos(laburo)}
  <div data-selector="capitulos">
    <div class="capitulos" role="group" aria-label="Capítulos de la escena">
      <button class="boton" type="button" data-opcion="problema">1 · Problema</button>
      <button class="boton" type="button" data-opcion="hice">2 · Qué hice</button>
      <button class="boton" type="button" data-opcion="final">3 · Final</button>
    </div>
    <div data-destino="problema">${bloque(ROTULO_PROBLEMA, laburo.problema, { mostrarRotulo: false })}</div>
    <div data-destino="hice" hidden>${bloque(ROTULO_QUE_HICE, laburo.queHice, { mostrarRotulo: false })}</div>
    <div data-destino="final" hidden>${bloque(ROTULO_COMO_TERMINO, laburo.comoTermino, { mostrarRotulo: false })}</div>
  </div>
  ${confirmado(laburo)}
  ${preguntas(laburo)}
  ${botonContratar(laburo)}
</article>`).join('\n');

  return pagina({
    numero: 5, idea: 'menuDvd2000s', titulo: 'Laburos: menú de DVD',
    estilosPropios: `.dvd { border: 3px solid var(--gaucho-azul-omnibot); border-radius: var(--radio-tarjeta); overflow: hidden; background: var(--superficie-carta); }
.dvd-marco { padding: 14px; background: var(--gaucho-azul-omnibot); color: var(--gaucho-crema-tomy); }
.dvd-marco .etiqueta { color: var(--gaucho-crema-sucio); }
.dvd-marco h2 { color: var(--gaucho-sol); margin-bottom: 0; }
.escenas { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 0; padding: 14px; list-style: none; }
.escena-boton {
  position: relative; display: grid; gap: 2px; width: 100%; min-height: 44px; padding: 6px;
  border: 3px solid var(--gaucho-marron-sombrero); border-radius: 10px;
  background: var(--gaucho-crema-tomy); color: inherit; font: inherit; text-align: left; cursor: pointer;
}
.escena-boton img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 6px; }
.escena-boton b { font: 1.2rem/1.1 var(--tipografia-condensada); font-weight: 400; text-transform: uppercase; }
.escena-boton[aria-pressed="true"] { border-color: var(--gaucho-rojo-ojos); box-shadow: 0 0 0 3px var(--gaucho-sol); }
.escena-boton[aria-pressed="true"] .etiqueta::before { content: "\\25B6  "; }
.escena-detalle { padding: 0 14px 14px; border-top: 3px solid var(--gaucho-azul-omnibot); }
.capitulos { display: grid; gap: 6px; margin: 10px 0; }
.capitulos .boton { justify-content: flex-start; }
@media (min-width: 720px) {
  .escenas { grid-template-columns: repeat(4, 1fr); }
  .capitulos { grid-template-columns: repeat(3, 1fr); }
}`,
    cuerpo: `<section class="dvd" data-selector="escenas" aria-label="Menú de escenas">
<div class="dvd-marco">
  <p class="etiqueta">Disco 1 · Gaucho: los laburos</p>
  <h2>Selección de escenas</h2>
</div>
<ul class="escenas">
${escenas}
</ul>
${detalles}
</section>`,
  });
}

// ---------------------------------------------------------------------------
// Propuesta 6: recibo de papel térmico (Trofeo Manija) en carrusel lateral
// ---------------------------------------------------------------------------

function propuesta6() {
  const recibos = laburos.map((laburo, posicion) => `<article class="recibo" aria-label="Recibo de ${escapar(laburo.nombre)}">
  <p class="recibo-titulo">PAISANOS · TALLER DE GAUCHO</p>
  <p class="recibo-titulo">RECIBO DE LABURO Nº ${String(posicion + 1).padStart(4, '0')}</p>
  <hr>
  ${foto(laburo)}
  <dl class="renglones">
    <div><dt>LABURO</dt><dd>${escapar(laburo.nombre)}</dd></div>
    <div><dt>ROL</dt><dd>${escapar(laburo.rol)}</dd></div>
    <div><dt>FECHA</dt><dd>${laburo.fecha}</dd></div>
  </dl>
  <hr>
  ${tresBloques(laburo)}
  <hr>
  <p class="codigo-de-barras" aria-hidden="true"></p>
  ${lineaDeDatos(laburo)}
  ${confirmado(laburo)}
  ${preguntas(laburo)}
  ${botonContratar(laburo)}
</article>`).join('\n');

  return pagina({
    numero: 6, idea: 'reciboTermico', titulo: 'Laburos: recibo térmico',
    estilosPropios: `${ESTILOS_DE_CARRUSEL}
.recibo {
  position: relative; padding: 16px 16px 20px; margin-bottom: 8px;
  background: var(--papel-claro);
  border: 1px solid var(--borde-suave);
  box-shadow: 0 6px 14px color-mix(in srgb, var(--gaucho-marron-sombrero) 25%, transparent);
  font-family: var(--tipografia-mono); font-size: 0.82rem;
}
/* Borde dentado de papel arrancado */
.recibo::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: -8px; height: 8px;
  background: radial-gradient(circle at 6px -1px, transparent 6px, var(--papel-claro) 6.5px) repeat-x;
  background-size: 12px 8px;
}
.recibo hr { border: 0; border-top: 2px dashed var(--borde-suave); margin: 12px 0; }
.recibo-titulo { margin: 0; text-align: center; letter-spacing: 0.08em; font-weight: 500; }
.recibo .foto-laburo img { filter: grayscale(0.55) contrast(1.1); }
.renglones { margin: 0; }
.renglones div { display: flex; justify-content: space-between; gap: 12px; }
.renglones dt, .renglones dd { margin: 0; }
.renglones dd { font-weight: 500; text-align: right; }
.recibo .bloque .etiqueta { color: var(--gaucho-azul-omnibot); font-weight: 500; }
.recibo .bloque p { font-family: var(--tipografia-texto); font-size: 0.95rem; }
.recibo [data-bloque="Cómo terminó"] { padding: 8px; border: 2px solid var(--gaucho-azul-omnibot); }
.codigo-de-barras {
  height: 36px; margin: 0 0 10px;
  background: repeating-linear-gradient(90deg, var(--gaucho-azul-omnibot) 0 2px, transparent 2px 4px, var(--gaucho-azul-omnibot) 4px 5px, transparent 5px 9px);
}`,
    cuerpo: `${controlesDelCarrusel()}
<div class="carrusel" id="carrusel" tabindex="0" role="region" aria-label="Recibos de mis laburos: deslizá hacia el costado">
${recibos}
</div>`,
  });
}

// ---------------------------------------------------------------------------
// Escritura de los archivos
// ---------------------------------------------------------------------------

const propuestas = [
  ['propuesta1_carruselDeCasos.html', propuesta1],
  ['propuesta2_tiraDeHistorieta.html', propuesta2],
  ['propuesta3_legajoDeTaller.html', propuesta3],
  ['propuesta4_chatPrimero.html', propuesta4],
  ['propuesta5_menuDvd2000s.html', propuesta5],
  ['propuesta6_reciboTermico.html', propuesta6],
];

for (const [nombreDeArchivo, armarPropuesta] of propuestas) {
  writeFileSync(join(CARPETA_DE_SALIDA, nombreDeArchivo), armarPropuesta());
  console.log(`Generada ${nombreDeArchivo}`);
}
