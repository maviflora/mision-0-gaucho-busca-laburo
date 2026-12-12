// Tests de la web de Gaucho (estructura, mecánicas de scroll, paleta, textos y fotos).
// El HTML se prueba ya construido (dist/index.html, lo genera `npm run build`), el CSS desde su fuente (src/styles/global.css)
// y la lógica de scroll desde src/scripts/.
// Specs: specs/webGaucho.md y specs/migracionAstro.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..');
const RUTA_PAGINA = join(RAIZ_DEL_REPO, 'dist', 'index.html');
const RUTA_CSS = join(RAIZ_DEL_REPO, 'src', 'styles', 'global.css');
const CARPETA_SCRIPTS = join(RAIZ_DEL_REPO, 'src', 'scripts');
const CARPETA_PUBLIC = join(RAIZ_DEL_REPO, 'public');
// Orden de la página: hero, tarjetas laterales (laburos), sección oscura (comunidad), galería, accesorios (taller),
// datos y entrevista, texto final (contacto).
const IDS_DE_SECCION_EN_ORDEN = ['inicio', 'perfil', 'cinta', 'comunidad', 'taller', 'entrevista', 'contacto'];
const MINIMO_TOKENS_DE_PALETA = 8;
// Hex de docs/designKits/paletas.md (la lima queda afuera a propósito).
const HEX_DE_LA_PALETA = [
  '#0B0F14', '#0A2B46', '#133A51', '#F4E2C4', '#E8C69D', '#F3462E', '#FF6A55',
  '#EAA540', '#74ACDF', '#F28409', '#523823', '#000320',
];

const html = existsSync(RUTA_PAGINA) ? readFileSync(RUTA_PAGINA, 'utf8') : '';
const css = existsSync(RUTA_CSS) ? readFileSync(RUTA_CSS, 'utf8') : '';
/** Todo el JS del navegador junto: la lógica de scroll vive en src/scripts/. */
const scripts = readdirSync(CARPETA_SCRIPTS).filter((nombre) => nombre.endsWith('.js'))
  .map((nombre) => readFileSync(join(CARPETA_SCRIPTS, nombre), 'utf8')).join('\n');
/** El CSS que corresponde a un ancho: lo que está adentro de cada @media (min-width: X) y lo que está afuera (mobile first). */
const cssBase = css.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, '');

test('la página existe', () => {
  assert.ok(html.length > 0, 'falta dist/index.html: correr `npm run build` antes de los tests');
  assert.ok(css.length > 0, 'falta src/styles/global.css');
});

test('es accesible: idioma, viewport y movimiento reducido', () => {
  assert.match(html, /<html[^>]*lang="es"/);
  assert.match(html, /<meta[^>]+viewport/);
  assert.match(css, /prefers-reduced-motion/);
});

test('tiene todas las secciones del portfolio, con id y en orden', () => {
  let ultima = -1;
  for (const id of IDS_DE_SECCION_EN_ORDEN) {
    const posicion = html.indexOf(`id="${id}"`);
    assert.ok(posicion > ultima, `la sección "${id}" falta o está fuera de orden`);
    ultima = posicion;
  }
  assert.ok(html.indexOf('<footer') > ultima, 'el footer va al final');
});

// ---------------------------------------------------------------------------
// Estilo y mecánicas de scroll
// ---------------------------------------------------------------------------
test('usa Inter desde Google Fonts', () => {
  assert.match(html, /fonts\.googleapis\.com[^"]*family=Inter/);
  assert.match(css, /font-family:\s*"Inter"/);
});

test('hero y sección oscura son escenarios que se expanden con la fórmula exacta', () => {
  assert.equal((html.match(/data-expande/g) ?? []).length, 2, 'hay 2 escenarios que se expanden: el hero y la comunidad');
  for (const escenario of html.match(/<section[^>]*data-expande[\s\S]*?<\/section>/g)) {
    assert.equal((escenario.match(/class="expande-lado/g) ?? []).length, 2, 'faltan las 2 columnas laterales');
    assert.equal((escenario.match(/<figure/g) ?? []).length, 4, 'cada columna lleva 2 fotos');
  }
  assert.match(css, /\.expande-escenario\s*{[^}]*position:\s*sticky/);
  assert.match(css, /\.expande-espacio\s*{[^}]*height:\s*200svh/);
  // Recorrido de 2 pantallas; el texto se va primero (0 a 20 %) y la imagen se transforma de 20 a 100 %.
  assert.match(scripts, /innerHeight\s*\*\s*2/, 'el recorrido tiene que ser de 2 pantallas');
  assert.match(scripts, /\/\s*0\.2\)|0\.2\)\s*\/\s*0\.8/, 'el texto se desvanece en el primer 20 %');
  // Las medidas finales de la foto central y las columnas: 100 a 42 %, 100 a 70 %, lados de 0 a 22 %, radio 24, gap 16, subida -15 %.
  for (const [constante, descripcion] of [['58', 'ancho del centro (100 a 42 %)'], ['30', 'alto del centro (100 a 70 %)'], ['22', 'ancho de los lados'], ['24', 'radio'], ['16', 'gap y padding'], ['15', 'subida de los lados']]) {
    assert.match(scripts, new RegExp(`progresoDeLaImagen\\s*\\*\\s*${constante}\\b`), `falta la medida: ${descripcion}`);
  }
  assert.match(scripts, /60\s*\+\s*progresoDeLaImagen\s*\*\s*40/, 'el hero deja 60 a 100 px abajo');
});

test('el hero tiene la palabra GAUCHO gigante (22vw) que sube letra por letra', () => {
  assert.match(html, /<h1[^>]*class="marca-gigante"[^>]*>/);
  assert.match(css, /\.marca-gigante\s*{[^}]*font-size:\s*22vw/);
  assert.match(css, /@keyframes\s+slideUp/);
  const letras = html.match(/<h1[^>]*class="marca-gigante"[^>]*>([\s\S]*?)<\/h1>/)[1].match(/<span[^>]*class="letra"/g) ?? [];
  assert.equal(letras.length, 6, 'GAUCHO son 6 letras animadas una por una');
});

test('las 2 tarjetas laterales entran desde los costados con su recorrido y se apilan en celu', () => {
  assert.match(html, /data-tarjetas-laterales/);
  assert.equal((html.match(/data-lado="(izq|der)"/g) ?? []).length, 2);
  assert.match(html, /class="palabra-detras"/);
  assert.match(scripts, /-100/, 'la tarjeta de la izquierda arranca a -100 %');
  assert.match(scripts, /translate3d/, 'las tarjetas se mueven con translate3d');
  assert.match(scripts, /offsetHeight\s*-\s*innerHeight/, 'el progreso se mide sobre alto de la sección menos una pantalla');
  // En celu las tarjetas van una abajo de la otra (1 columna); desde 760 px, lado a lado.
  assert.match(cssBase, /\.cartas-grilla\s*{[^}]*grid-template-columns:\s*1fr\b/, 'en celu las tarjetas van en 1 columna');
  assert.match(css, /@media \(min-width: 760px\)[\s\S]*\.cartas-grilla\s*{[^}]*repeat\(2,\s*1fr\)/, 'desde 760 px van en 2 columnas');
});

test('el texto se prende palabra por palabra con su rango (de 90 % a 10 % de la pantalla)', () => {
  assert.ok((html.match(/data-prende/g) ?? []).length >= 1);
  assert.match(scripts, /innerHeight\s*\*\s*0\.9/);
  assert.match(scripts, /innerHeight\s*\*\s*0\.1/);
});

test('la galería avanza hacia el costado 1 a 1 con el scroll y las imágenes cambian de tamaño según el ancho', () => {
  assert.match(html, /data-galeria-horizontal/);
  assert.ok((html.match(/class="galeria-item"/g) ?? []).length >= 8);
  assert.match(scripts, /scrollWidth/);
  assert.match(cssBase, /\.galeria-item\s*{[^}]*width:\s*85vw/, 'en celu cada imagen mide 85vw');
  assert.match(css, /@media \(min-width: 760px\)[\s\S]*\.galeria-item\s*{[^}]*width:\s*60vw/, 'desde 760 px mide 60vw');
  assert.match(css, /@media \(min-width: 1024px\)[\s\S]*\.galeria-item\s*{[^}]*width:\s*45vw/, 'desde 1024 px mide 45vw');
  assert.match(css, /\.galeria-item\s*{[^}]*height:\s*70svh/);
});

test('el taller es una sola tarjeta de tweet, centrada y con ancho máximo', () => {
  assert.match(cssBase, /\.tuit\s*{[^}]*max-width:\s*\d+px[^}]*margin:\s*0 auto/);
});

test('la nav es una píldora flotante: transparente sobre la foto, sólida al pasar 50 px, y con menú hamburguesa en celu', () => {
  assert.match(html, /class="nav-pildora[^"]*"/);
  assert.match(scripts, /scrollY\s*>\s*50/, 'la nav cambia al pasar 50 px de scroll');
  assert.match(css, /\.nav-pildora\.sobre-foto/);
  assert.match(html, /<button[^>]*class="nav-menu-boton"[^>]*aria-expanded="false"[^>]*aria-controls="nav-menu"/, 'falta el botón de menú de celu');
  assert.match(html, /id="nav-menu"[^>]*hidden/, 'el menú de celu arranca cerrado');
  assert.match(cssBase, /\.nav-links\s*{[^}]*display:\s*none/, 'los links de escritorio no se ven en celu');
  assert.match(css, /@media \(min-width: 760px\)[\s\S]*\.nav-menu-boton\s*{[^}]*display:\s*none/, 'el hamburguesa se esconde en escritorio');
  assert.match(html, /<a[^>]+href="#entrevista"[^>]*>Contratame</, 'falta el botón Contratame');
});

test('con movimiento reducido no hay escenarios sticky ni galería que se mueve sola, y el texto queda prendido', () => {
  const reducido = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reducido, /\.expande-escenario\s*{[^}]*position:\s*relative/);
  assert.match(reducido, /\.expande-espacio\s*{[^}]*height:\s*0/);
  assert.match(reducido, /\.galeria-fila\s*{[^}]*overflow-x:\s*auto/);
  assert.match(scripts, /prefers-reduced-motion: reduce/);
});

test('es mobile first: sin @media max-width y con targets de 44 px', () => {
  assert.ok(!/@media[^{]*max-width/.test(css), 'usa @media max-width');
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /Inter/);
});

// ---------------------------------------------------------------------------
// Contenido: portfolio laboral de Gaucho
// ---------------------------------------------------------------------------
test('incluye el contenido real de Gaucho', () => {
  for (const dato of ['Omnibot', 'Paisanos', 'Hackware', 'LABITCONF', 'Wallbit', 'La Ofi']) {
    assert.ok(html.includes(dato), `falta: ${dato}`);
  }
});

test('el CV falso de Gaucho (Ver mi CV) está en la sala de /videollamada/, no en la página principal', () => {
  const rutaDeLaSala = join(RAIZ_DEL_REPO, 'dist', 'videollamada', 'index.html');
  const sala = existsSync(rutaDeLaSala) ? readFileSync(rutaDeLaSala, 'utf8') : '';
  assert.ok(sala.includes('cvFalso'), 'falta el CV falso en /videollamada/');
});

test('los 4 laburos muestran rol, fecha, link y el relato: problema, qué hice y cómo terminó', () => {
  const laburos = html.slice(html.indexOf('id="cinta"'), html.indexOf('id="comunidad"'));
  assert.ok((laburos.match(/<h4>Problema<\/h4>/g) ?? []).length === 4);
  assert.ok((laburos.match(/<h4>Qué hice<\/h4>/g) ?? []).length === 4);
  assert.ok((laburos.match(/<h4>Cómo terminó<\/h4>/g) ?? []).length === 4);
  assert.ok((laburos.match(/Confirmado:/g) ?? []).length === 4, 'cada laburo aclara qué es real y qué es ficción de taller');
  for (const fecha of ['05/09/2026', '~16/09/2026', '31/10/2026', '19/11/2026']) assert.ok(laburos.includes(fecha), `falta la fecha ${fecha}`);
});

// Spec: specs/cuatroLaburosDeGaucho.md
test('los laburos son exactamente Hackware, React BA, LABITCONF y Wallbit, en ese orden (La Ofi es cultura)', () => {
  const laburos = html.slice(html.indexOf('id="cinta"'), html.indexOf('id="comunidad"'));
  const nombres = [...laburos.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((coincidencia) => coincidencia[1].trim());
  assert.deepEqual(nombres, ['Hackware', 'React BA', 'LABITCONF', 'Wallbit']);
  assert.doesNotMatch(laburos, /La Ofi|anfitri/i, 'La Ofi y el rol de anfitrión no son laburo');
});

test('las dos tarjetas laterales siguen siendo Hackware y LABITCONF (las que tienen foto propia del evento)', () => {
  const laburos = html.slice(html.indexOf('id="cinta"'), html.indexOf('id="comunidad"'));
  const pies = [...laburos.matchAll(/<figcaption[^>]*>([^<]+)<\/figcaption>/g)].map((coincidencia) => coincidencia[1].split('·')[0].trim());
  assert.deepEqual(pies, ['Hackware', 'LABITCONF']);
});

test('los laburos y la comunidad están separados', () => {
  const laburos = html.slice(html.indexOf('id="cinta"'), html.indexOf('id="comunidad"'));
  for (const dato of ['Gaucho Adventures', 'San Gaucho', 'Gauchomentary']) {
    assert.ok(!laburos.includes(dato), `${dato} es comunidad, no un laburo`);
  }
});

test('la comunidad tiene el arte de fans en imágenes, con Gaucho y la chinita', () => {
  const comunidad = html.slice(html.indexOf('id="comunidad"'), html.indexOf('id="taller"'));
  for (const dato of ['San Gaucho', 'Facundo Burgos', 'GauchoStudio', 'Gaucho y la chinita']) {
    assert.ok(comunidad.includes(dato), `falta en comunidad: ${dato}`);
  }
  assert.ok(!html.includes('Mavi y la chinita'), 'siempre fue "Gaucho y la chinita"');
  assert.ok(existsSync(join(RAIZ_DEL_REPO, 'assets', 'Gaucho', 'fotitos', 'fotos', 'gaucho_y_la_chinita_omnibot_2000.png')));
});

test('por ahora la web no usa las figuritas, pero no se borraron (pedido de Mavi, 01/12/2026)', () => {
  assert.ok(!/figurita/i.test(html), 'la página todavía muestra figuritas');
  assert.ok(!/class="mazo/.test(html), 'la página todavía muestra el mazo');
  assert.ok(!/\.mazo\s*{/.test(css), 'quedó el CSS del mazo en el CSS activo');
  // Quedan guardadas para usarlas después.
  assert.ok(existsSync(join(RAIZ_DEL_REPO, 'src', 'data', 'figuritas.js')), 'falta src/data/figuritas.js');
  assert.ok(existsSync(join(RAIZ_DEL_REPO, 'src', 'scripts', 'figuritas.js')) || existsSync(join(RAIZ_DEL_REPO, 'docs', 'designKits', 'archivo', 'webAnterior', 'scripts', 'figuritas.js')));
  assert.ok(readdirSync(join(RAIZ_DEL_REPO, 'public', 'figuritas')).length >= 11, 'faltan las imágenes de las figuritas en public/figuritas/');
});

// Texto exacto del hilo de X (pedido de Mavi): no se corrige ortografía ni voseo.
const PREGUNTA_DEL_TALLER = '@gauchopaisano estando en paisanos, con que otras empresas te gustaria a vos trabajar o hacer colaboraciones?';
const RESPUESTA_DEL_TALLER = 'Me gustaría trabajar con empresas que fabriquen cosas de verdad: autos, herramientas, sensores, fierros con propósito. Si además me dejan meter una Raspberry, negocio cerrado.';
const URL_DEL_TUIT_DEL_TALLER = 'https://x.com/mavifloraa/status/2124664399986298912';

test('el taller muestra el tweet de Gaucho, sin las empresas inventadas', () => {
  const taller = html.slice(html.indexOf('id="taller"'), html.indexOf('id="entrevista"'));
  assert.match(taller, /Dónde me gustaría laburar\./);
  for (const dato of [PREGUNTA_DEL_TALLER, RESPUESTA_DEL_TALLER, '@mavifloraa', '@gauchopaisano', 'datetime="2026-11-22"', `href="${URL_DEL_TUIT_DEL_TALLER}"`]) {
    assert.ok(taller.includes(dato), `falta ${dato}`);
  }
  for (const viejo of ['Toyota', 'Bosch', 'Arbit', 'Son ideas mías']) assert.ok(!html.includes(viejo), `quedó ${viejo}`);
  assert.doesNotMatch(taller, /<(?:script|iframe)\b/, 'la tarjeta es HTML estático, sin embeds de X');
});

test('la entrevista es una invitación a /videollamada/ y la contratación (en la sala) usa la agenda y se recuerda en el navegador', () => {
  const entrevista = html.slice(html.indexOf('id="entrevista"'), html.indexOf('id="contacto"'));
  assert.ok(entrevista.includes('Llamar ahora'), 'falta Llamar ahora');
  assert.match(entrevista, /<a[^>]*href="\/videollamada\/"[^>]*>\s*Llamar ahora/, 'Llamar ahora es un link a la ruta nueva');
  // El formulario de contratación se mudó a /videollamada/ (aparece al terminar la llamada): se mueve, no se duplica.
  assert.doesNotMatch(html, /formulario-contratacion|Contratame para esto/);
  const rutaDeLaSala = join(RAIZ_DEL_REPO, 'dist', 'videollamada', 'index.html');
  const sala = existsSync(rutaDeLaSala) ? readFileSync(rutaDeLaSala, 'utf8') : '';
  assert.equal((sala.match(/id="formulario-contratacion"/g) ?? []).length, 1, 'falta el formulario en /videollamada/');
  assert.ok(sala.includes('Contratame para esto'));
  assert.match(scripts, /gaucho-contratacion/);
  assert.match(scripts, /localStorage/);
  // La sala (Ver mi CV, Cortar, el CV falso) ya no está en la página principal: vive en /videollamada/.
  for (const noDeberia of ['Ver mi CV', 'Cortar', 'sala-videollamada']) assert.ok(!entrevista.includes(noDeberia), `${noDeberia} no va en la página principal`);
});

test('abajo de todo hay "Contactame" con links reales, y un footer de 4 columnas', () => {
  const posicionContacto = html.indexOf('id="contacto"');
  const contacto = html.slice(posicionContacto);
  assert.match(contacto, /Contactame/);
  assert.match(contacto, /href="https:\/\/x\.com\/gauchopaisano"/);
  assert.match(contacto, /href="https:\/\/www\.linkedin\.com\/in\/gaucho-paisano\/"/);
  assert.equal((contacto.match(/class="columna-pie"/g) ?? []).length, 4);
});

test('el texto habla como Gaucho: primera persona, microcopy de taller y sin emojis', () => {
  // Guía de voz: docs/investigacionGaucho.md sección 3.5 (primera persona, honesto con su cuerpo, vocabulario de taller).
  const visible = html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  const terceraPersona = ['Contratar a Gaucho', 'Llamar a Gaucho', 'el CV de Gaucho', 'sobre su vida', 'terminó siendo Gaucho'];
  for (const frase of terceraPersona) assert.ok(!visible.includes(frase), `habla de Gaucho en tercera persona: "${frase}"`);
  const microcopyNeutro = ['Ver todos', 'Compartir pantalla', '>Colgar<', '>Jurado<', '>Presentador<', '>Anfitrión<', 'Speaker y embajador', 'Demostración local', 'Mirá lo demás', 'Buy the product'];
  for (const frase of microcopyNeutro) assert.ok(!html.includes(frase), `microcopy neutro o copiado, falta pasarlo a voz de Gaucho: "${frase}"`);
  for (const propia of ['Contratame', 'Charlemos', 'Mi gente', 'Raspberry', 'soldadura', 'robot chiquito']) {
    assert.ok(html.includes(propia), `falta una frase propia de Gaucho: "${propia}"`);
  }
  // La pregunta citada del taller la escribió Mavi y va textual (con sus ojitos): es lo único que se descuenta.
  assert.doesNotMatch(visible.replace(PREGUNTA_DEL_TALLER, ''), /\p{Emoji_Presentation}/u, 'Gaucho casi no usa emojis');
});

test('no queda contenido ni marca de terceros', () => {
  assert.doesNotMatch(html, /Alpine|Forest \$|Black Friday|Bailey Hart|Mockup Gem|Get All Access|\$\d+/);
});

// ---------------------------------------------------------------------------
// Paleta, recursos, links e imágenes
// ---------------------------------------------------------------------------
test('usa los tokens principales de la paleta de Gaucho', () => {
  const tokensUsados = new Set(css.match(/--gaucho-[a-z-]+/g) ?? []);
  assert.ok(tokensUsados.size >= MINIMO_TOKENS_DE_PALETA, 'pocos tokens --gaucho-*');
  for (const token of ['--gaucho-taller', '--gaucho-azul-omnibot', '--gaucho-crema-tomy', '--gaucho-rojo-ojos']) {
    assert.ok(tokensUsados.has(token), `falta ${token}`);
  }
});

test('todos los colores salen de la paleta de Gaucho (sin hex ni rgb sueltos y sin lima)', () => {
  const bloqueRaiz = css.match(/:root\s*{([\s\S]*?)}/)[1];
  const estilosSinRaiz = css.replace(bloqueRaiz, '');
  assert.deepEqual(estilosSinRaiz.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [], [], 'hex suelto fuera de :root');
  assert.ok(!/rgba?\(/.test(estilosSinRaiz), 'rgb() suelto fuera de :root');
  const hexDefinidos = (bloqueRaiz.match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((hex) => hex.toUpperCase());
  assert.deepEqual(hexDefinidos.filter((hex) => !HEX_DE_LA_PALETA.includes(hex)), [], 'hex que no está en docs/designKits/paletas.md');
  assert.doesNotMatch(html + css, /--gaucho-lima/);
});

test('es clara como el CV real: papel crema TOMY con el texto en negro taller', () => {
  const reglaDelBody = css.match(/\n\s*body\s*{([\s\S]*?)}/)[1];
  assert.match(css, /color-scheme:\s*light/);
  assert.match(reglaDelBody, /background:\s*var\(--fondo\)/);
  assert.match(css, /--fondo:\s*var\(--gaucho-crema-tomy\)/);
  assert.match(css, /--texto:\s*var\(--gaucho-taller\)/);
});

test('no carga recursos externos salvo Google Fonts (los links <a> sí pueden ser externos)', () => {
  const recursosExternos = html.match(/<(?:link|script|img|video|source|iframe)\b[^>]*(?:src|href)="https?:\/\/[^"]+"/g) ?? [];
  const noPermitidos = recursosExternos.filter((etiqueta) => !/fonts\.(googleapis|gstatic)\.com/.test(etiqueta));
  assert.deepEqual(noPermitidos, []);
});

test('hay links a lo que hizo Gaucho, todos con URLs de la investigación y abiertos de forma segura', () => {
  const linksExternos = html.match(/<a\b[^>]*href="https?:\/\/[^"]+"[^>]*>/g) ?? [];
  assert.ok(linksExternos.length >= 12, `se esperaban al menos 12 links externos, hay ${linksExternos.length}`);
  for (const etiqueta of linksExternos) {
    assert.match(etiqueta, /rel="noopener noreferrer"/, `link externo sin rel seguro: ${etiqueta}`);
    assert.match(etiqueta, /target="_blank"/, `link externo sin target: ${etiqueta}`);
  }
  // URLs sacadas de docs/investigacionGaucho.md y assets/fuentes.md (no se inventa ninguna)
  const urlsConocidas = [
    'https://www.linkedin.com/in/gaucho-paisano/',
    'https://x.com/gauchopaisano',
    'https://www.youtube.com/watch?v=jlnoMtGMSz4',
    'https://x.com/nays1_/status/2089479891246813296',
    'https://gaucho-studio.vercel.app',
    'https://ofi.paisanos.io/',
    'https://www.labitconf.com/',
    'https://www.paisanos.io/',
    'https://x.com/gauchopaisano/status/2123932261762392088',
    'https://www.instagram.com/reel/DcOi7HYxxXH/',
    'https://x.com/React_BA',
  ];
  for (const url of urlsConocidas) assert.ok(html.includes(`href="${url}"`), `falta el link a ${url}`);
});

test('todas las imágenes locales existen en disco y tienen texto alternativo', () => {
  // En la página las fotos se piden como /assets/Gaucho/...; los originales viven en assets/Gaucho/... (en la raíz del repo)
  const rutas = [...html.matchAll(/src="\/(assets\/[^"]+)"/g)].map((coincidencia) => coincidencia[1]);
  assert.ok(rutas.length >= 15, 'se esperaban al menos 15 imágenes');
  for (const ruta of rutas) assert.ok(existsSync(join(RAIZ_DEL_REPO, ruta)), `no existe: ${ruta}`);
  for (const etiqueta of html.match(/<img\b[^>]*>/g) ?? []) assert.match(etiqueta, /alt="[^"]+"/, `imagen sin alt: ${etiqueta}`);
});

// ---------------------------------------------------------------------------
// Favicon (logo elegido por Mavi: opción 1 "Frente", ver docs/logo/guiaDelLogo.md)
// ---------------------------------------------------------------------------
// Cada ícono que el <head> debe declarar: etiqueta esperada, archivo y medida en píxeles.
const ICONOS_PNG_ESPERADOS = [
  { archivo: 'favicon-32.png', medida: 32, etiqueta: /<link[^>]+rel="icon"[^>]+type="image\/png"[^>]+sizes="32x32"[^>]+href="\/favicon-32\.png"/ },
  { archivo: 'favicon-16.png', medida: 16, etiqueta: /<link[^>]+rel="icon"[^>]+type="image\/png"[^>]+sizes="16x16"[^>]+href="\/favicon-16\.png"/ },
  { archivo: 'apple-touch-icon.png', medida: 180, etiqueta: /<link[^>]+rel="apple-touch-icon"[^>]+href="\/apple-touch-icon\.png"/ },
];

// Lee ancho y alto del bloque IHDR de un PNG (bytes 16-19 y 20-23, big endian).
function leerMedidasDelPng(rutaDelArchivo) {
  const bytes = readFileSync(rutaDelArchivo);
  return { ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) };
}

test('el <head> declara los favicon PNG y el apple-touch-icon con rutas absolutas desde la raíz', () => {
  const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  for (const { archivo, etiqueta } of ICONOS_PNG_ESPERADOS) {
    assert.match(head, etiqueta, `el <head> no declara ${archivo} como corresponde`);
  }
});

test('el <head> declara favicon.ico', () => {
  const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  assert.match(head, /<link[^>]+rel="shortcut icon"[^>]+href="\/favicon\.ico"/);
});

test('los PNG del favicon existen y miden lo que declaran', () => {
  for (const { archivo, medida } of ICONOS_PNG_ESPERADOS) {
    const ruta = join(CARPETA_PUBLIC, archivo);
    assert.ok(existsSync(ruta), `falta public/${archivo}`);
    assert.deepEqual(leerMedidasDelPng(ruta), { ancho: medida, alto: medida }, `${archivo} no mide ${medida}x${medida}`);
  }
});

test('favicon.ico es un ICO válido con las medidas 16 y 32', () => {
  const ruta = join(CARPETA_PUBLIC, 'favicon.ico');
  assert.ok(existsSync(ruta), 'falta public/favicon.ico');
  const bytes = readFileSync(ruta);
  // Cabecera ICONDIR: reservado (0), tipo (1 = ícono) y cantidad de imágenes.
  assert.equal(bytes.readUInt16LE(0), 0, 'el campo reservado debe ser 0');
  assert.equal(bytes.readUInt16LE(2), 1, 'el tipo debe ser 1 (ícono)');
  const cantidadDeImagenes = bytes.readUInt16LE(4);
  assert.equal(cantidadDeImagenes, 2);
  // Cada ICONDIRENTRY mide 16 bytes; el primer byte es el ancho.
  const medidasEnElIco = [];
  for (let i = 0; i < cantidadDeImagenes; i++) medidasEnElIco.push(bytes.readUInt8(6 + i * 16));
  assert.deepEqual(medidasEnElIco.sort((a, b) => a - b), [16, 32]);
});

// Spec: specs/cuatroLaburosDeGaucho.md (sus proyectos: comunidad, DevRel y ser un tipazo)
test('cada laburo dice a qué proyecto de Gaucho pertenece', () => {
  const seccion = html.slice(html.indexOf('id="cinta"'), html.indexOf('id="comunidad"'));
  for (const proyecto of ['Comunidad', 'DevRel', 'Ser un tipazo']) {
    assert.ok(seccion.includes(`Proyecto: ${proyecto}`), `falta el proyecto ${proyecto}`);
  }
  assert.equal((seccion.match(/Proyecto: /g) ?? []).length, 4);
});

// iOS Safari: con aspect-ratio + max-height la imagen (height: 100%) se calcula con el alto sin recortar y se sale de la caja.
// Por eso la foto de la tarjeta de llamada va anclada a la caja (absolute + inset 0), sin depender del alto del padre.
test('la foto de la tarjeta de llamada de la portada se ancla a su caja (glitch en iOS)', () => {
  const regla = css.match(/\.llamada-pantalla-atajo\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(regla, /position:\s*absolute/, 'el atajo con la foto tiene que ser absolute');
  assert.match(regla, /inset:\s*0/, 'el atajo tiene que ocupar toda la caja (inset: 0)');
  const reglaDeLaFoto = css.match(/\.llamada-pantalla-atajo img\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.match(reglaDeLaFoto, /object-fit:\s*cover/, 'la foto se recorta con object-fit: cover');
});
