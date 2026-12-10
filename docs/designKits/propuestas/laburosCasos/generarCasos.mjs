// Genera las 3 maquetas de "Mis laburos" como casos (specs/maquetasCasosDeLaburo.md).
// Uso, desde la raíz del repo: node docs/designKits/propuestas/laburosCasos/generarCasos.mjs
// Nombre, fecha, link, foto y `confirmado` salen de la web real; el relato de abajo es ficción de taller.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { laburos } from '../../../../src/data/laburos.js';

const relatos = {
  'Hackware': {
    titular: 'Doce horas, un ganador y yo bajo sospecha.',
    problema: 'Tenía que elegir un proyecto entre equipos con soldadores. Y había uno con ruedas: todos esperaban que lo favoreciera.',
    hice: 'Escribí tres preguntas antes de ver nada y se las hice a todos en el mismo orden: ¿prende?, ¿resuelve algo?, ¿aguanta si lo mirás fuerte?',
    termino: 'El de ruedas no ganó. Se me escapó decir que me caía bien y tuve que repetir su ronda. Ahora anoto antes de opinar.',
    ysi: '¿Y si empataban?', respuesta: 'Ganaba el que me explicara su fierro sin decir "es plug and play".',
    ysi2: '¿Y si empataban igual?', respuesta2: 'Lo desenchufaba y lo volvíamos a prender. El empate suele durar menos que la batería.',
  },
  'React BA': {
    titular: 'Había que explicar cómo ando sin que me desarmaran.',
    problema: 'Gente que programa quería saber qué tengo adentro. Si exageraba, me abrían la tapa para revisar.',
    hice: 'Conté los componentes uno por uno y marqué lo que todavía no me sale, mientras Sofi contaba el detrás de escena.',
    termino: 'Preguntaron más por las fallas que por los logros. Hice un ruido de módem viejo que no estaba en el guion y quedó.',
    ysi: '¿Y si te preguntan algo que no sabés?', respuesta: 'Digo que no sé. Con dos motores no da para actuar de enciclopedia.',
    ysi2: '¿Y después qué hacés?', respuesta2: 'Lo anoto, lo pregunto en el taller y vuelvo con la respuesta. Tarde, pero vuelvo.',
  },
  'LABITCONF': {
    titular: 'Me preparé para treinta y vinieron doscientos.',
    problema: 'A mitad de la charla me comieron los nervios y me quedé sin palabra, en un escenario y sin botón de pausa.',
    hice: 'Hice diagnóstico en vivo: le conté a la sala qué me estaba pasando y retomé por la parte de creatividad humana.',
    termino: 'La sala se rió conmigo y la charla terminó. Los nervios no los arreglé: ahora tengo un plan para cuando vuelvan.',
    ysi: '¿Y si te vuelve a pasar en mi empresa?', respuesta: 'Aviso, respiro por la ventilación y sigo desde el último punto. Ya lo probé con público.',
    ysi2: '¿Y si no volvés?', respuesta2: 'Pido un meet and greet de cinco personas y lo termino ahí. Con cupos reducidos funciono mejor.',
  },
  'Wallbit': {
    titular: 'Una tarjeta de metal, una pinza y cero bolsillos.',
    problema: 'Tenía que llevar una tarjeta de metal caminando hasta quien la esperaba. Mi pinza no fue diseñada para finanzas.',
    hice: 'Ensayé el agarre, entré despacio y la entregué en mano. Después charlé con cada persona sin vender chamuyo.',
    termino: 'La tarjeta llegó. Yo llegué más lento que lo anunciado, así que aprendí a pedir pista libre antes de salir.',
    ysi: '¿Y si se te caía?', respuesta: 'La levantaba otra persona y lo decía yo primero. Agacharme no está en mi firmware.',
    ysi2: '¿Y si se cortaba la luz?', respuesta2: 'Ando a batería: entrego igual. Lo que se apaga es el aplauso, y eso lo repetimos.',
  },
};

const casos = laburos.map((laburo, indice) => ({
  ...laburo, ...relatos[laburo.nombre], numero: indice + 1,
  id: laburo.nombre.toLowerCase().replace(/\W+/g, '-'),
  foto: '../../../..' + laburo.foto,
}));

const foto = (caso) => `<img src="${caso.foto}" alt="${caso.textoAlternativo}">`;
const datos = (caso) => `<p class="datos">${caso.nombre} · ${caso.queHice} · ${caso.fecha} · <a href="${caso.url}" target="_blank" rel="noopener noreferrer">Ver el original</a></p>`;
const pasos = (caso) => `<ol class="pasos">
<li><h3>Problema</h3><p>${caso.problema}</p></li>
<li><h3>Qué hice</h3><p>${caso.hice}</p></li>
<li><h3>Cómo terminó</h3><p>${caso.termino}</p></li></ol>`;
// Dos niveles: la segunda repregunta aparece recién cuando se abre la primera.
const repreguntas = (caso) => `<details class="repregunta"><summary>${caso.ysi}</summary><p class="globo">${caso.respuesta}</p>
<details class="repregunta"><summary>${caso.ysi2}</summary><p class="globo">${caso.respuesta2}</p></details></details>`;
const cierre = (caso) => `<p class="confirmado">${caso.confirmado.replace(/ El relato.*$/, '')} El relato es ficción de taller.</p>
<a class="boton" href="#">Preguntame más sobre esto</a>`;
const cuerpo = (caso) => pasos(caso) + repreguntas(caso) + cierre(caso);

const ESTILOS = `
:root { --taller:#0B0F14; --azul:#0A2B46; --crema:#F4E2C4; --crema-sucio:#E8C69D; --rojo:#F3462E; --sol:#EAA540; --marron:#523823; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: var(--crema); color: var(--taller); font: 16px/1.5 Inter, Arial, sans-serif; }
header, main { max-width: 720px; margin: 0 auto; padding: 24px 16px; }
h1 { font-size: 28px; line-height: 1.15; letter-spacing: -0.02em; }
.titular { font-size: 26px; line-height: 1.15; letter-spacing: -0.02em; }
img { display: block; width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 16px; }
img[alt^="Afiche"] { object-fit: contain; background: #fff; }
.datos, .confirmado { font-size: 13px; color: var(--marron); margin: 10px 0; }
a { color: inherit; }
.pasos { list-style: none; margin: 16px 0; border-left: 3px solid var(--rojo); }
.pasos li { padding: 0 0 14px 14px; }
.pasos h3 { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--marron); }
summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 600; padding: 8px 14px; border: 2px solid var(--taller); border-radius: 999px; margin-top: 8px; }
.globo { background: var(--azul); color: var(--crema); border-radius: 4px 16px 16px 16px; padding: 12px 14px; margin-top: 8px; }
.boton { display: flex; align-items: center; justify-content: center; min-height: 48px; border-radius: 999px; background: var(--rojo); color: var(--taller); font-weight: 700; text-decoration: none; margin-top: 12px; }`;

const pagina = (titulo, estilos, contenido, script = '') => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title><style>${ESTILOS}${estilos}</style></head><body>
<header><h1>Cuatro quilombos y cómo salieron.</h1><p class="datos">Maqueta: ${titulo}</p></header>
<main>${contenido}</main>${script}</body></html>
`;
const guardar = (archivo, html) => writeFileSync(join(import.meta.dirname, archivo), html);

guardar('casoA_titulares.html', pagina('A · Titulares',
  `article { padding: 32px 0; border-top: 2px solid var(--taller); } .titular { margin: 14px 0 0; }`,
  casos.map((c) => `<article>${foto(c)}<h2 class="titular">${c.titular}</h2>${datos(c)}${cuerpo(c)}</article>`).join('\n')));

// B: índice de problemas; sin JavaScript se ven todos los casos, con JavaScript uno por vez.
guardar('casoB_elegiElQuilombo.html', pagina('B · Elegí el quilombo',
  `nav { display: grid; gap: 10px; } nav a { display: flex; gap: 12px; align-items: center; min-height: 72px; padding: 12px 16px; background: var(--azul); color: var(--crema); border-radius: 16px; text-decoration: none; font-weight: 600; line-height: 1.25; }
nav b { font-size: 28px; color: var(--sol); } nav a[aria-current="true"] { background: var(--taller); outline: 3px solid var(--rojo); }
article { padding-top: 32px; scroll-margin-top: 8px; } .titular { margin: 14px 0 0; } .con-js article:not(.abierto) { display: none; }`,
  `<nav aria-label="Elegí un caso">${casos.map((c) => `<a href="#${c.id}"><b>${c.numero}</b><span>${c.titular}</span></a>`).join('')}</nav>
${casos.map((c) => `<article id="${c.id}">${foto(c)}<h2 class="titular">${c.titular}</h2>${datos(c)}${cuerpo(c)}</article>`).join('\n')}`,
  `<script>
document.body.classList.add('con-js');
const enlaces = [...document.querySelectorAll('nav a')];
function abrir(enlace) {
  document.querySelectorAll('article').forEach((caso) => caso.classList.toggle('abierto', '#' + caso.id === enlace.hash));
  enlaces.forEach((otro) => otro.setAttribute('aria-current', String(otro === enlace)));
}
enlaces.forEach((enlace) => enlace.addEventListener('click', () => abrir(enlace)));
abrir(enlaces.find((enlace) => enlace.hash === location.hash) ?? enlaces[0]);
</script>`));

guardar('casoC_antesDurante.html', pagina('C · Fichas de taller (deslizá)',
  `.carril { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; align-items: flex-start; padding-bottom: 12px; }
article { flex: 0 0 88%; scroll-snap-align: center; background: var(--crema-sucio); border: 2px solid var(--taller); border-radius: 20px; padding: 14px; }
.sello { display: inline-block; margin: 14px 0 8px; border: 2px dashed var(--marron); padding: 2px 10px; font: 700 12px/1.6 monospace; text-transform: uppercase; color: var(--marron); }
@media (min-width: 700px) { article { flex-basis: 360px; } }`,
  `<div class="carril">${casos.map((c) => `<article>${foto(c)}<p class="sello">Caso ${c.numero} de 4 · cerrado</p><h2 class="titular">${c.titular}</h2>${datos(c)}${cuerpo(c)}</article>`).join('\n')}</div>`));
