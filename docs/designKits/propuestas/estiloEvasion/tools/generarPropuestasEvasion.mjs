// Genera las 3 propuestas con el estilo de EVASION y su índice (spec: specs/estiloEvasionPropuestas.md).
//
// Uso (desde la raíz del repo):
//   node docs/designKits/propuestas/estiloEvasion/tools/generarPropuestasEvasion.mjs
//
// Copia la estructura Y las mecánicas de scroll de https://v0-evasion-website.vercel.app/ (medidas del 01/12/2026):
//   1. Hero: escenario sticky de 100vh + 200vh de recorrido. La foto empieza a pantalla completa con la palabra gigante;
//      desde el 37 % de una pantalla scrolleada hasta el 188 % se achica (de 100 % a 41 % del ancho), se redondea (0 a 24 px)
//      y entran dos columnas de 2 fotos (de 0 a 21,6 % del ancho cada una) que se deslizan en curva y suben.
//   2. Dos tarjetas que entran desde los costados (a -100 % y +100 % de su ancho) sobre una palabra gigante de 12vw.
//   3. Features: título centrado y grilla de 3 columnas con foto 4/3, etiqueta chiquita y título.
//   4. Sección oscura: el mismo escenario que se expande y, abajo, un párrafo que se prende palabra por palabra.
//   5. Galería: escenario sticky donde una fila de 8 imágenes (45vw x 70vh) avanza hacia el costado 1:1 con el scroll.
//   6. Accesorios: grilla de 3 tarjetas grises (en celu, carrusel con snap al 75vw), datos en fila y foto final que se
//      desvanece contra el fondo, y footer de 4 columnas.
// Los textos salen de la web actual (src/data/) y del relato de los laburos (docs/designKits/propuestas/laburos/tools/).
// Las figuritas NO se usan (pedido de Mavi, 30/11/2026): la comunidad se muestra con imágenes.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAIZ_DEL_REPO = join(import.meta.dirname, '..', '..', '..', '..', '..');
const CARPETA_SALIDA = join(import.meta.dirname, '..');
const PREFIJO_DE_ASSETS = '../../../../assets/'; // las propuestas viven 4 carpetas adentro de la raíz

/** Importa un módulo del repo con una ruta absoluta de Windows o Linux. */
const importarDelRepo = (rutaRelativa) => import(pathToFileURL(join(RAIZ_DEL_REPO, rutaRelativa)).href);

const { laburos, rolesSugeridos } = await importarDelRepo('docs/designKits/propuestas/laburos/tools/datosLaburos.mjs');
const { piezasDeArte } = await importarDelRepo('src/data/piezasDeArte.js');
const { pelisYJuegos } = await importarDelRepo('src/data/pelisYJuegos.js');
const { lineaDeTiempo } = await importarDelRepo('src/data/lineaDeTiempo.js');
const { empresasDelTaller } = await importarDelRepo('src/data/taller.js');
const { linksDelPie } = await importarDelRepo('src/data/linksDelPie.js');
const { canalesDeContacto } = await importarDelRepo('src/data/contacto.js');

/** Las fotos de src/data empiezan con "/assets/": acá se escriben relativas a la carpeta de las propuestas. */
const relativa = (ruta) => ruta.replace(/^\/assets\//, PREFIJO_DE_ASSETS);
const escapar = (texto) => String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Fotos reales de Gaucho (ruta dentro de assets/ y texto alternativo). */
const FOTOS = {
  neon: ['Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera.png', 'Gaucho, el robot Omnibot, frente al cartel de neón de Paisanos y una bandera argentina'],
  campera: ['Gaucho/fotitos/fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png', 'Gaucho con campera de cuero y anteojos oscuros'],
  chinita: ['Gaucho/fotitos/fotos/gaucho_y_la_chinita_omnibot_2000.png', 'Gaucho junto a la chinita, otro Omnibot de la época'],
  labitconf: ['Gaucho/fotitos/eventos/charla_fijacion_labitconf_gaucho_en_escenario.png', 'Gaucho en el escenario de LABITCONF'],
  hackware: ['Gaucho/fotitos/eventos/hackware_jurados_gaucho_devrel.png', 'Afiche de jurados de Hackware con Gaucho en estilo grabado naranja'],
  render: ['Gaucho/fotitos/render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png', 'Render 3D de Gaucho con sombrero de paja y poncho'],
  pixel: ['Gaucho/fotitos/arte/gaucho_pixel_art_sombrero_y_saco.png', 'Retrato en pixel art de Gaucho con sombrero y saco'],
  merch: ['Gaucho/fotitos/arte/merch_oficial_gaucho_omnibot_tomy_1984.png', 'Póster de merch oficial de Gaucho, Omnibot TOMY 1984'],
  juego: ['Gaucho/fotitos/juego/gaucho_adventures_juego_sega_gonzalo_martinese.png', 'Portada estilo Sega Genesis de Gaucho Adventures'],
  tele: ['Gaucho/fotitos/juego/gaucho_junto_a_tv_gaucho_adventures_press_start.png', 'Gaucho al lado de un televisor con la pantalla PRESS START'],
  cv: ['Gaucho/cvFalso/gaucho_bikini_cv_falso.png', 'Currículum falso de Gaucho que aparece al compartir pantalla'],
};
const foto = (clave) => ({ src: PREFIJO_DE_ASSETS + FOTOS[clave][0], alt: FOTOS[clave][1] });

const SECCIONES_DE_LA_NAV = [['perfil', 'Quién soy'], ['cinta', 'Mis laburos'], ['comunidad', 'Mi gente'], ['taller', 'Mi taller'], ['entrevista', 'Charlemos']];

/* ------------------------------------------------------------------ */
/* Estilos                                                            */
/* ------------------------------------------------------------------ */

/** Paleta de Gaucho (docs/designKits/paletas.md). La lima queda afuera a propósito. */
const TOKENS_DE_PALETA = `
  --gaucho-taller: #0B0F14;
  --gaucho-azul-omnibot: #0A2B46;
  --gaucho-azul-tinta: #133A51;
  --gaucho-crema-tomy: #F4E2C4;
  --gaucho-crema-sucio: #E8C69D;
  --gaucho-rojo-ojos: #F3462E;
  --gaucho-rojo-glow: #FF6A55;
  --gaucho-sol: #EAA540;
  --gaucho-celeste: #74ACDF;
  --gaucho-naranja-sunset: #F28409;
  --gaucho-marron-sombrero: #523823;`;

/** Roles de color: la estructura es la misma, cambia quién es fondo, quién es oscuro y quién es texto. */
const ROLES_CREMA = `
  --fondo: var(--gaucho-crema-tomy);
  --texto: var(--gaucho-taller);
  --tenue: var(--gaucho-marron-sombrero);
  --superficie: color-mix(in srgb, var(--gaucho-crema-sucio) 45%, var(--gaucho-crema-tomy));
  --borde: color-mix(in srgb, var(--gaucho-marron-sombrero) 30%, transparent);
  --oscuro: var(--gaucho-taller);
  --texto-oscuro: var(--gaucho-crema-tomy);`;

const ROLES_AZUL = `
  --fondo: var(--gaucho-crema-tomy);
  --texto: var(--gaucho-azul-omnibot);
  --tenue: var(--gaucho-azul-tinta);
  --superficie: color-mix(in srgb, var(--gaucho-celeste) 22%, var(--gaucho-crema-tomy));
  --borde: color-mix(in srgb, var(--gaucho-azul-omnibot) 28%, transparent);
  --oscuro: var(--gaucho-azul-omnibot);
  --texto-oscuro: var(--gaucho-crema-tomy);`;

const ROLES_NOCTURNOS = `
  --fondo: var(--gaucho-taller);
  --texto: var(--gaucho-crema-tomy);
  --tenue: color-mix(in srgb, var(--gaucho-crema-tomy) 62%, var(--gaucho-taller));
  --superficie: color-mix(in srgb, var(--gaucho-crema-tomy) 9%, var(--gaucho-taller));
  --borde: color-mix(in srgb, var(--gaucho-crema-tomy) 22%, transparent);
  --oscuro: var(--gaucho-azul-omnibot);
  --texto-oscuro: var(--gaucho-crema-tomy);`;

/** CSS común a las 3: mobile first (solo @media min-width). Es la estructura y las mecánicas de EVASION. */
const ESTILOS_BASE = `
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--fondo); color: var(--texto); font-family: "Inter", Arial, sans-serif; font-size: 16px; line-height: 1.45; letter-spacing: -0.01em; -webkit-font-smoothing: antialiased; }
img { display: block; width: 100%; height: 100%; object-fit: cover; }
a { color: inherit; text-decoration: none; }
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--gaucho-celeste); outline-offset: 3px; }
h1, h2, h3, h4, p, ul, dl, dd, figure { margin: 0; }
ul { padding: 0; list-style: none; }
.etiqueta { font-size: 11px; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; color: var(--tenue); }
.pad { padding-inline: 24px; }
.subrayado { text-decoration: underline; text-decoration-color: var(--gaucho-rojo-ojos); text-decoration-thickness: 2px; text-underline-offset: 4px; }

/* Botones */
.boton { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border-radius: 999px; border: 1px solid var(--texto); background: transparent; font-size: 14px; font-weight: 500; }
.boton-lleno { background: var(--texto); color: var(--fondo); }
.boton:disabled { opacity: 0.45; cursor: not-allowed; }
.boton:not(:disabled):hover { background: var(--gaucho-sol); color: var(--gaucho-taller); border-color: var(--gaucho-sol); }

/* Nav en píldora flotante: transparente con letras claras sobre la foto, y después blanca (como EVASION) */
.nav-pildora { position: fixed; z-index: 50; top: 16px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; justify-content: space-between; gap: 4px 24px; width: 90%; max-width: 768px; padding: 8px 8px 8px 20px; border-radius: 999px; background: color-mix(in srgb, var(--fondo) 78%, transparent); color: var(--texto); backdrop-filter: blur(14px); border: 1px solid var(--borde); transition: background 0.3s ease, color 0.3s ease, border-color 0.3s ease; }
.nav-pildora.sobre-foto { background: transparent; color: var(--gaucho-crema-tomy); border-color: transparent; backdrop-filter: none; }
.nav-pildora .logo { font-weight: 500; font-size: 18px; letter-spacing: -0.03em; min-height: 44px; display: inline-flex; align-items: center; }
.nav-links { display: none; gap: 2px; }
.nav-links a { font-size: 14px; opacity: 0.7; min-height: 44px; display: inline-flex; align-items: center; padding: 0 10px; border-radius: 999px; }
.nav-links a:hover { opacity: 1; }
.nav-pildora .boton { background: var(--gaucho-crema-tomy); color: var(--gaucho-taller); border-color: var(--gaucho-crema-tomy); }
.nav-pildora:not(.sobre-foto) .boton { background: var(--texto); color: var(--fondo); border-color: var(--texto); }

/* ESCENARIO QUE SE EXPANDE (hero y sección oscura): sticky de 100svh + 200svh de recorrido */
.expande { position: relative; background: var(--fondo); }
.expande--oscuro { background: var(--oscuro); color: var(--texto-oscuro); }
.expande-escenario { position: sticky; top: 0; height: 100svh; overflow: hidden; }
.expande-fila { height: 100%; display: flex; align-items: center; justify-content: center; }
.expande-lado { flex: none; width: 0; height: 100%; display: flex; flex-direction: column; gap: 16px; opacity: 0; will-change: transform; }
.expande-lado figure { flex: 1; min-height: 0; border-radius: 16px; overflow: hidden; background: var(--superficie); }
.expande-centro { position: relative; flex: none; width: 100vw; height: 100%; overflow: hidden; background: var(--superficie); will-change: transform; }
.expande-centro > img { position: absolute; inset: 0; object-position: 40% 50%; }
.expande-centro::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to bottom, color-mix(in srgb, var(--gaucho-taller) 30%, transparent), transparent 30%, color-mix(in srgb, var(--gaucho-taller) 55%, transparent)); }
.expande-espacio { height: 200svh; }
.marca-gigante { position: absolute; z-index: 1; left: 12px; bottom: -0.04em; margin: 0; font-size: 21vw; line-height: 0.82; font-weight: 500; letter-spacing: -0.05em; white-space: nowrap; color: var(--gaucho-crema-tomy); }
.hero-sub { position: absolute; z-index: 1; left: 16px; bottom: 22vw; right: 16px; font-size: 12px; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gaucho-crema-tomy); }
.centro-etiqueta { position: absolute; z-index: 1; left: 16px; bottom: 16px; padding: 8px 16px; border-radius: 999px; background: color-mix(in srgb, var(--gaucho-taller) 55%, transparent); color: var(--gaucho-crema-tomy); font-size: 13px; font-weight: 500; backdrop-filter: blur(8px); }

/* Frase que se prende palabra por palabra */
.frase { max-width: 672px; margin-inline: auto; text-align: center; font-size: 24px; line-height: 1.5; font-weight: 400; }
.frase--grande { max-width: 896px; text-align: left; font-size: clamp(28px, 4.4vw, 40px); font-weight: 600; line-height: 1.25; letter-spacing: -0.02em; }
.palabra { opacity: 0.22; }
.palabra.prendida { opacity: 1; }
.bloque-texto { padding: 128px 24px 112px; }
.bloque-texto .etiqueta { display: block; text-align: center; margin-bottom: 28px; }
.perfil-pildoras { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 36px; }

/* DOS TARJETAS QUE ENTRAN DESDE LOS COSTADOS sobre una palabra gigante */
.cartas-pista { position: relative; height: 260svh; }
.cartas-escenario { position: sticky; top: 0; height: 100svh; display: flex; align-items: center; overflow: hidden; }
.cartas-caja { position: relative; width: 100%; }
.palabra-detras { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; margin: 0; font-size: 21vw; font-weight: 500; letter-spacing: -0.05em; line-height: 0.95; color: color-mix(in srgb, var(--texto) 9%, transparent); text-align: center; }
.cartas-grilla { position: relative; z-index: 1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; padding-inline: 12px; }
.carta { position: relative; aspect-ratio: 3 / 4; border-radius: 16px; overflow: hidden; background: var(--superficie); will-change: transform; }

/* Pildora de texto sobre una foto (como el precio de EVASION) */
.pildora-foto { position: absolute; left: 12px; bottom: 12px; z-index: 1; padding: 7px 14px; border-radius: 999px; background: color-mix(in srgb, var(--gaucho-taller) 55%, transparent); color: var(--gaucho-crema-tomy); backdrop-filter: blur(8px); font-size: 13px; font-weight: 500; }

/* Features: título centrado y grilla de tarjetas (foto 4/3, etiqueta chiquita y título) */
.encabezado-centrado { padding: 80px 24px 56px; text-align: center; }
.titulo-grande { font-size: clamp(30px, 6vw, 60px); font-weight: 500; letter-spacing: -0.04em; line-height: 1.05; }
.titulo-grande span { display: block; color: var(--tenue); }
.encabezado-centrado p { max-width: 448px; margin: 24px auto 0; font-size: 14px; color: var(--tenue); }
.features { display: grid; gap: 16px; padding: 0 24px 80px; }
.feature-foto { position: relative; aspect-ratio: 4 / 3; border-radius: 16px; overflow: hidden; background: var(--superficie); }
.feature-foto img { transition: transform 0.6s ease; }
.feature:hover .feature-foto img { transform: scale(1.04); }
.feature-texto { padding: 20px 0 0; }
.feature-texto h3 { font-size: 18px; font-weight: 600; letter-spacing: -0.02em; margin-top: 4px; }
.feature-texto .meta { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
.feature-texto a.ver { display: inline-flex; align-items: center; min-height: 44px; font-size: 14px; }
.relato { border-top: 1px solid var(--borde); margin-top: 4px; }
.relato summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 500; font-size: 14px; }
.relato dl { display: grid; gap: 14px; padding-bottom: 8px; }
.relato h4 { font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--tenue); margin-bottom: 2px; }
.relato dd { font-size: 14px; }
.confirmado { font-size: 12px; color: var(--tenue); }

/* Comunidad: bloque de texto sobre fondo claro, historia y pelis */
.comunidad-texto { position: relative; background: var(--fondo); padding: 96px 24px; }
.comunidad-texto .frase--grande { margin-inline: auto; }
.subtitulo { font-size: 24px; font-weight: 500; letter-spacing: -0.03em; margin: 0 0 20px; }
.contenedor { width: 100%; max-width: 1200px; margin-inline: auto; padding-inline: 24px; }
.historia { display: grid; margin-bottom: 72px; }
.historia li { display: grid; gap: 4px; padding: 18px 0; border-top: 1px solid var(--borde); }
.historia a { font-weight: 600; min-height: 24px; }
.historia p { font-size: 15px; color: var(--tenue); }
.pelis { display: grid; gap: 16px; }
.peli { display: flex; flex-direction: column; gap: 8px; min-height: 240px; padding: 22px; border-radius: 16px; background: var(--superficie); }
.peli .palabra-grande { margin-top: auto; font-size: 56px; font-weight: 600; letter-spacing: -0.05em; line-height: 1; }
.peli a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }
.peli p:not(.etiqueta) { font-size: 15px; color: var(--tenue); }

/* GALERÍA HORIZONTAL: la fila avanza hacia el costado mientras se baja (1 px de scroll = 1 px de fila) */
.galeria { position: relative; background: var(--fondo); }
.galeria-escenario { position: sticky; top: 0; height: 100svh; overflow: hidden; display: flex; flex-direction: column; justify-content: center; gap: 24px; }
.galeria-titulo { padding-inline: 24px; }
.galeria-fila { display: flex; gap: 24px; padding-inline: 24px; will-change: transform; }
.galeria-item { position: relative; flex: none; width: 78vw; height: 62svh; border-radius: 16px; overflow: hidden; background: var(--superficie); }

/* Accesorios (el taller): carrusel con snap en celu, grilla de 3 tarjetas grises en pantalla ancha */
.accesorios { padding: 80px 0 96px; }
.accesorios h2 { padding-inline: 24px; margin-bottom: 40px; }
.accesorios-lista { display: flex; gap: 24px; overflow-x: auto; scroll-snap-type: x mandatory; padding: 0 24px 16px; scrollbar-width: none; }
.accesorios-lista::-webkit-scrollbar { display: none; }
.accesorio { flex: 0 0 75vw; scroll-snap-align: center; }
.accesorio-caja { display: flex; align-items: center; justify-content: center; aspect-ratio: 4 / 5; border-radius: 16px; background: var(--superficie); }
.accesorio-caja .numero { font-size: 40vw; font-weight: 500; letter-spacing: -0.06em; line-height: 1; color: color-mix(in srgb, var(--texto) 14%, transparent); }
.accesorio h3 { margin-top: 16px; font-size: 16px; font-weight: 600; }
.accesorio p { margin-top: 4px; font-size: 14px; color: var(--tenue); }
.accesorio .etiqueta { display: block; margin-top: 14px; }
.nota { padding: 8px 24px 0; font-size: 13px; color: var(--tenue); }

/* Datos en fila */
.datos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 40px 16px; padding: 72px 24px 48px; border-top: 1px solid var(--borde); }
.dato { text-align: center; }
.dato .etiqueta { display: block; margin-bottom: 8px; }
.dato strong { font-size: clamp(32px, 7vw, 56px); font-weight: 500; letter-spacing: -0.04em; line-height: 1; }
.datos-texto { max-width: 672px; margin: 0 auto; padding: 0 24px 96px; text-align: center; color: var(--tenue); font-size: 17px; }

/* Entrevista y contratación sobre la foto final que se desvanece contra el fondo */
.final { position: relative; overflow: hidden; padding: 96px 24px 72px; }
.final-foto { position: absolute; inset: 0 0 auto 0; height: 80%; z-index: 0; opacity: 0.55; -webkit-mask-image: linear-gradient(to bottom, black 20%, transparent); mask-image: linear-gradient(to bottom, black 20%, transparent); }
.final-grilla { position: relative; z-index: 1; display: grid; gap: 32px; max-width: 1200px; margin-inline: auto; }
.pantalla { position: relative; aspect-ratio: 16 / 11; border-radius: 16px; overflow: hidden; background: var(--superficie); }
.pantalla.compartida img { object-fit: contain; background: var(--gaucho-crema-tomy); }
.pantalla[hidden] { display: none; }
.acciones { display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0 12px; }
.estado { font-size: 13px; color: var(--tenue); min-height: 1.4em; }
.contratar { display: grid; gap: 10px; margin-top: 28px; padding: 20px; border-radius: 16px; background: var(--superficie); }
.contratar label { display: grid; gap: 4px; font-size: 13px; font-weight: 500; }
.contratar input, .contratar select { min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--borde); background: var(--fondo); }
.contacto { padding: 64px 24px 72px; }
.contacto-links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
.contacto-links .boton { min-height: 52px; padding: 0 26px; font-size: 16px; }

/* Footer de 4 columnas */
.pie { border-top: 1px solid var(--borde); padding: 56px 24px 24px; }
.pie-grilla { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px 16px; max-width: 1200px; margin-inline: auto; }
.columna-pie h3 { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.columna-pie p { font-size: 14px; color: var(--tenue); max-width: 30ch; }
.columna-pie a { display: flex; align-items: center; min-height: 44px; font-size: 14px; color: var(--tenue); }
.columna-pie a:hover { color: var(--texto); }
.pie-final { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; max-width: 1200px; margin: 32px auto 0; padding-top: 20px; border-top: 1px solid var(--borde); font-size: 13px; color: var(--tenue); }

@media (min-width: 760px) {
  .nav-links { display: flex; }
  .marca-gigante { font-size: 22.17vw; left: 1vw; }
  .hero-sub { bottom: 20vw; left: 24px; }
  .bloque-texto { padding: 192px 48px 144px; }
  .frase { font-size: 24px; }
  .cartas-grilla { gap: 16px; padding-inline: 24px; }
  .carta { aspect-ratio: 4 / 3; }
  .palabra-detras { font-size: 12vw; }
  .features { grid-template-columns: repeat(3, 1fr); padding-inline: 48px; }
  .encabezado-centrado { padding: 112px 48px 72px; }
  .comunidad-texto { padding: 128px 48px; }
  .contenedor { padding-inline: 48px; }
  .historia li { grid-template-columns: 140px 1fr 1.4fr; gap: 24px; align-items: baseline; }
  .pelis { grid-template-columns: repeat(3, 1fr); }
  .galeria-titulo { padding-inline: 48px; }
  .galeria-fila { padding-inline: 24px; }
  .galeria-item { width: 45vw; height: 70svh; }
  .accesorios h2 { padding-inline: 48px; }
  .accesorios-lista { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; overflow: visible; padding-inline: 48px; }
  .accesorio { flex: initial; }
  .accesorio-caja { aspect-ratio: 3 / 4; }
  .accesorio-caja .numero { font-size: 16vw; }
  .datos { grid-template-columns: repeat(4, 1fr); padding-inline: 48px; }
  .final { padding: 144px 48px 96px; }
  .final-grilla { grid-template-columns: 1.2fr 1fr; gap: 56px; align-items: start; }
  .contacto { padding-inline: 48px; }
  .pie { padding-inline: 48px; }
  .pie-grilla { grid-template-columns: 1.6fr 1fr 1fr 1fr; gap: 32px; }
}

@media (prefers-reduced-motion: no-preference) {
  .boton { transition: background 0.2s ease, color 0.2s ease; }
  .palabra { transition: opacity 0.25s ease; }
}
/* Movimiento reducido: sin escenarios sticky, sin tarjetas que viajan y con la galería scrolleable a mano */
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  * { transition: none !important; }
  .palabra { opacity: 1; }
  .expande-escenario { position: relative; height: auto; }
  .expande-fila { flex-direction: column; height: auto; gap: 8px; padding: 8px; }
  .expande-lado { width: 100%; height: auto; opacity: 1; flex-direction: row; }
  .expande-lado figure { aspect-ratio: 4 / 5; }
  .expande-centro { width: 100%; height: 100svh; border-radius: 24px; }
  .expande-espacio { height: 0; }
  .cartas-pista { height: auto; }
  .cartas-escenario { position: relative; height: auto; padding-block: 64px; }
  .galeria-escenario { position: relative; height: auto; padding-block: 64px; }
  .galeria-fila { overflow-x: auto; scroll-snap-type: x mandatory; }
  .galeria-item { scroll-snap-align: center; }
}
`;

/** Extras de cada propuesta: lo que cambia de una a otra sin tocar las mecánicas. */
const ESTILOS_DE_LA_PROPUESTA = {
  crema: ``,
  azul: `
/* Azul: los laburos en celu son un carrusel con snap, como los accesorios de EVASION */
.features--carrusel { display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 24px; scrollbar-width: none; }
.features--carrusel::-webkit-scrollbar { display: none; }
.features--carrusel .feature { flex: 0 0 82%; scroll-snap-align: center; min-width: 0; }
.nav-pildora:not(.sobre-foto) { background: var(--oscuro); color: var(--texto-oscuro); border-color: var(--oscuro); }
.nav-pildora:not(.sobre-foto) .boton { background: var(--gaucho-sol); color: var(--gaucho-taller); border-color: var(--gaucho-sol); }
@media (min-width: 760px) { .features--carrusel { display: grid; overflow: visible; padding-bottom: 80px; } .features--carrusel .feature { flex: initial; } }`,
  nocturno: `
/* Nocturno: todo el fondo es oscuro; la sección de comunidad queda en un panel claro invertido */
.comunidad-texto { background: var(--gaucho-crema-tomy); color: var(--gaucho-taller); --tenue: var(--gaucho-marron-sombrero); --borde: color-mix(in srgb, var(--gaucho-marron-sombrero) 30%, transparent); --superficie: color-mix(in srgb, var(--gaucho-crema-sucio) 45%, var(--gaucho-crema-tomy)); }
.boton:not(:disabled):hover { background: var(--gaucho-sol); }`,
};

/* ------------------------------------------------------------------ */
/* Piezas de HTML                                                     */
/* ------------------------------------------------------------------ */

const FUENTES = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">';

const imagen = ({ src, alt }, carga = 'lazy') => `<img src="${src}" alt="${escapar(alt)}" loading="${carga}">`;

const barraDeNavegacion = () => `
<nav class="nav-pildora sobre-foto" aria-label="Secciones">
  <a class="logo" href="#inicio" aria-label="Gaucho, inicio">GAUCHO</a>
  <div class="nav-links">${SECCIONES_DE_LA_NAV.map(([id, texto]) => `<a href="#${id}">${texto}</a>`).join('')}</div>
  <a class="boton" href="#entrevista">Contratame</a>
</nav>`;

/** Escenario que se expande: foto central y dos columnas de 2 fotos por lado. `contenidoDelCentro` va encima de la foto. */
const escenarioQueSeExpande = ({ centro, izquierda, derecha, contenidoDelCentro, oscuro, id }) => `
<section class="expande${oscuro ? ' expande--oscuro' : ''}"${id ? ` id="${id}"` : ''} data-expande>
  <div class="expande-escenario">
    <div class="expande-fila">
      <div class="expande-lado izq">${izquierda.map((f) => `<figure>${imagen(f)}</figure>`).join('')}</div>
      <div class="expande-centro">${imagen(centro, 'eager')}${contenidoDelCentro}</div>
      <div class="expande-lado der">${derecha.map((f) => `<figure>${imagen(f)}</figure>`).join('')}</div>
    </div>
  </div>
  <div class="expande-espacio" aria-hidden="true"></div>
</section>`;

const hero = (fotos) => escenarioQueSeExpande({
  ...fotos.hero,
  id: 'inicio',
  contenidoDelCentro: `<p class="hero-sub">Omnibot 5402 · TOMY · 1984 · Busco laburo</p><h1 class="marca-gigante">Gaucho</h1>`,
});

const perfil = () => `
<section class="bloque-texto" id="perfil" aria-labelledby="perfil-titulo">
  <span class="etiqueta">Quién soy</span>
  <h2 class="frase" id="perfil-titulo" data-prende>Confirmo: soy un Omnibot del 84 que revivieron en Misión Despertar, y hoy hago DevRel y contenido en Paisanos. Si hay fierros con propósito y me dejan meter una Raspberry, negocio cerrado.</h2>
  <div class="perfil-pildoras">
    <span class="boton">Busco laburo</span>
    <span class="boton">DevRel en Paisanos</span>
    <a class="boton boton-lleno" href="#cinta">Mirá mis laburos</a>
  </div>
</section>`;

/** Una tarjeta de laburo para la grilla de features: foto 4/3, rol en etiqueta, nombre, link y relato desplegable. */
const featureDeLaburo = (laburo) => `
<article class="feature">
  <div class="feature-foto"><img src="${laburo.foto}" alt="${escapar(laburo.textoAlternativo)}" loading="lazy"><span class="pildora-foto">${escapar(laburo.fecha)}</span></div>
  <div class="feature-texto">
    <p class="etiqueta">${escapar(laburo.rol)}</p>
    <div class="meta"><h3>${escapar(laburo.nombre)}</h3><a class="ver subrayado" href="${laburo.url}" target="_blank" rel="noopener noreferrer">Ver el laburo ↗</a></div>
    <details class="relato">
      <summary>Cómo fue</summary>
      <dl>
        <div><h4>Problema</h4><dd>${escapar(laburo.problema)}</dd></div>
        <div><h4>Qué hice</h4><dd>${escapar(laburo.queHice)}</dd></div>
        <div><h4>Cómo terminó</h4><dd>${escapar(laburo.comoTermino)}</dd></div>
      </dl>
      <p class="confirmado">${escapar(laburo.confirmado)}</p>
    </details>
  </div>
</article>`;

/** Laburos: dos tarjetas que entran desde los costados sobre una palabra gigante + título + grilla con los 4 y su relato. */
const seccionDeLaburos = ({ claseDeLaGrilla }) => {
  const [primero, segundo] = laburos;
  const tarjetaLateral = (laburo, lado) => `<figure class="carta" data-lado="${lado}"><img src="${laburo.foto}" alt="${escapar(laburo.textoAlternativo)}" loading="lazy"><figcaption class="pildora-foto">${escapar(laburo.nombre)} · ${escapar(laburo.rol)}</figcaption></figure>`;
  return `
<section id="cinta" aria-labelledby="cinta-titulo" data-tarjetas-laterales>
  <div class="cartas-pista">
    <div class="cartas-escenario"><div class="cartas-caja">
      <p class="palabra-detras" aria-hidden="true">Laburos</p>
      <div class="cartas-grilla">${tarjetaLateral(primero, 'izq')}${tarjetaLateral(segundo, 'der')}</div>
    </div></div>
  </div>
  <div class="encabezado-centrado">
    <p class="etiqueta">Mis laburos</p>
    <h2 class="titulo-grande" id="cinta-titulo" style="margin-top:20px">Mis laburos.<span>Con menos dramatismo y más soldadura.</span></h2>
    <p>Jurado, speaker, presentador y anfitrión. Tocá "Cómo fue" y te cuento el problema, qué hice y cómo terminó.</p>
  </div>
  <div class="${claseDeLaGrilla}">${laburos.map(featureDeLaburo).join('')}</div>
</section>`;
};

/** Comunidad: escenario oscuro que se expande + párrafo que se prende + historia + pelis + galería horizontal. */
const seccionDeLaComunidad = (fotos) => {
  const galeria = [
    { ...foto('chinita'), pie: 'Gaucho y la chinita' },
    ...piezasDeArte.map((pieza) => ({ src: relativa(pieza.foto), alt: pieza.textoAlternativo, pie: pieza.nombre })),
  ].slice(0, 8);
  return `
${escenarioQueSeExpande({
    ...fotos.oscuro,
    oscuro: true,
    id: 'comunidad',
    contenidoDelCentro: `<span class="centro-etiqueta">Comunidad e historia</span>`,
  })}
<section class="comunidad-texto" aria-labelledby="comunidad-titulo">
  <div class="contenedor" style="padding-inline:0">
    <h2 class="frase frase--grande" id="comunidad-titulo" data-prende>Lo que se armó alrededor de un robot chiquito: una peli, un documental, un juego de Sega y un montón de dibujos, renders y estampitas que me hicieron.</h2>
  </div>
  <div class="contenedor" style="margin-top:96px">
    <h3 class="subtitulo">Mi historia, versión corta</h3>
    <ul class="historia">${lineaDeTiempo.map((hito) => `
      <li><time class="etiqueta" datetime="${hito.fechaIso}">${hito.fechaVisible}</time><a class="subrayado" href="${hito.url}" target="_blank" rel="noopener noreferrer">${escapar(hito.titulo)}</a><p>${escapar(hito.texto)}</p></li>`).join('')}
    </ul>
    <h3 class="subtitulo">Mis pelis y mis juegos</h3>
    <div class="pelis">${pelisYJuegos.map((peli) => `
      <article class="peli"><p class="etiqueta">${escapar(peli.etiqueta)}</p><a class="subrayado" href="${peli.url}" target="_blank" rel="noopener noreferrer">${escapar(peli.titulo)} ↗</a><p>${escapar(peli.texto)}</p><span class="palabra-grande" aria-hidden="true">${escapar(peli.palabraGrande)}</span></article>`).join('')}
    </div>
  </div>
</section>
<section class="galeria" aria-labelledby="galeria-titulo" data-galeria-horizontal>
  <div class="galeria-escenario">
    <h3 class="titulo-grande galeria-titulo" id="galeria-titulo" style="font-size:clamp(24px,4vw,40px)">Lo que me dibujaron, renderizaron y estamparon.</h3>
    <div class="galeria-fila">${galeria.map(({ src, alt, pie }) => `<figure class="galeria-item"><img src="${src}" alt="${escapar(alt)}" loading="lazy"><figcaption class="pildora-foto">${escapar(pie)}</figcaption></figure>`).join('')}</div>
  </div>
</section>`;
};

/** Taller = los accesorios de EVASION: tarjetas grises con un número grande en lugar del precio. */
const seccionDelTaller = () => `
<section class="accesorios" id="taller" aria-labelledby="taller-titulo">
  <h2 class="titulo-grande" id="taller-titulo" style="font-size:clamp(26px,4vw,40px)">Dónde me gustaría laburar.</h2>
  <div class="accesorios-lista">${empresasDelTaller.map((empresa) => `
    <article class="accesorio">
      <div class="accesorio-caja" aria-hidden="true"><span class="numero">${escapar(empresa.numero)}</span></div>
      <p class="etiqueta">${escapar(empresa.etiqueta)}</p>
      <h3>${escapar(empresa.nombre)}</h3>
      <p>${escapar(empresa.texto)}</p>
    </article>`).join('')}
  </div>
  <p class="nota">Son ideas mías, ojo: contactos y logos los tengo que confirmar todavía.</p>
</section>
<section aria-label="Gaucho en datos">
  <div class="datos">
    <div class="dato"><span class="etiqueta">Modelo</span><strong>5402</strong></div>
    <div class="dato"><span class="etiqueta">Año de fábrica</span><strong>1984</strong></div>
    <div class="dato"><span class="etiqueta">Laburos</span><strong>${laburos.length}</strong></div>
    <div class="dato"><span class="etiqueta">Despierto desde</span><strong>Ago 2026</strong></div>
  </div>
  <p class="datos-texto">Un Omnibot de 1984 con soldadura fresca, revivido en Misión Despertar: listo para laburar con fierros que tengan propósito.</p>
</section>`;

const seccionDeLaEntrevista = (fotos) => `
<section class="final" id="entrevista" aria-labelledby="entrevista-titulo">
  <div class="final-foto" aria-hidden="true">${imagen(fotos.hero.centro)}</div>
  <div class="final-grilla">
    <div>
      <div class="pantalla" id="pantalla-gaucho">${imagen(fotos.hero.centro)}<span class="pildora-foto">Yo · <span id="estado-conexion">Esperando</span></span></div>
      <div class="pantalla compartida" id="pantalla-compartida" hidden style="margin-top:8px">${imagen(foto('cv'))}<span class="pildora-foto">Mi pantalla</span></div>
    </div>
    <div>
      <p class="etiqueta">Charlemos · Demo local, de acá no sale nada</p>
      <h2 class="titulo-grande" id="entrevista-titulo" style="margin-top:12px">Te entrevisto yo.<span>Vos traé el proyecto.</span></h2>
      <p style="margin-top:20px">Yo me encargo de las preguntas. Prometo no entrar en protección térmica.</p>
      <div class="acciones">
        <button class="boton boton-lleno" type="button" id="boton-llamar">Llamame</button>
        <button class="boton" type="button" id="boton-compartir" disabled>Ver mi CV</button>
        <button class="boton" type="button" id="boton-colgar" disabled>Cortar</button>
      </div>
      <p class="estado" id="estado-llamada" role="status">Maqueta local: no se manda nada y arranco en silencio, tranqui.</p>
      <form class="contratar" id="formulario-contratacion">
        <h3 class="subtitulo" style="margin:0;font-size:20px">Contratame para esto</h3>
        <label>Empresa<input name="empresa" required autocomplete="organization"></label>
        <label>Rol<select name="rol">${rolesSugeridos.map((rol) => `<option>${escapar(rol)}</option>`).join('')}</select></label>
        <button class="boton boton-lleno" type="submit">Contratar a Gaucho</button>
        <p class="estado" id="estado-contratacion" role="status">Demo: se guarda solo en este navegador. El guardado real va con PostgreSQL en Neon (todavía no).</p>
      </form>
    </div>
  </div>
</section>`;

const seccionDeContacto = () => {
  const canales = canalesDeContacto.map(({ nombre, detalle, url }) => `<a class="boton ${nombre === 'X' ? 'boton-lleno' : ''}" href="${url}" target="_blank" rel="noopener noreferrer">${escapar(nombre)} · ${escapar(detalle)} ↗</a>`).join('');
  const columnaDeExplorar = SECCIONES_DE_LA_NAV.map(([id, texto]) => `<a href="#${id}">${texto}</a>`).join('');
  const columnaDeLinks = linksDelPie.slice(0, 5).map(({ nombre, url }) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapar(nombre)}</a>`).join('');
  const seccion = `
<section class="contacto" id="contacto" aria-labelledby="contacto-titulo">
  <h2 class="titulo-grande" id="contacto-titulo">Contactame.<span>Respondo apenas se enfríe el soldador.</span></h2>
  <div class="contacto-links" style="margin-top:28px">${canales}</div>
</section>`;
  const pie = `
<footer class="pie">
  <div class="pie-grilla">
    <div class="columna-pie"><h3>GAUCHO</h3><p>Omnibot 5402 de 1984. DevRel en Paisanos. Hecho con fierros, mate y una Raspberry bien ventilada.</p></div>
    <div class="columna-pie"><h3>Explorar</h3>${columnaDeExplorar}</div>
    <div class="columna-pie"><h3>Dónde encontrarme</h3>${columnaDeLinks}</div>
    <div class="columna-pie"><h3>Contacto</h3>${canalesDeContacto.map(({ nombre, url }) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapar(nombre)}</a>`).join('')}<a href="#entrevista">Entrevistame</a></div>
  </div>
  <div class="pie-final"><span>2026 Gaucho. Todos los derechos reservados (por el robot).</span><span>Omnibot 5402 · TOMY 1984</span></div>
</footer>`;
  return { seccion, pie };
};

/* ------------------------------------------------------------------ */
/* JavaScript de las mecánicas de scroll (el mismo en las 3)          */
/* ------------------------------------------------------------------ */

const SCRIPT = `
(function () {
  var respetaMovimientoReducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var limitar = function (valor) { return Math.max(0, Math.min(1, valor)); };
  var mezclar = function (desde, hasta, avance) { return desde + (hasta - desde) * avance; };
  var suavizar = function (avance) { return avance * avance * (3 - 2 * avance); }; // smoothstep
  var scrolleadoEnLaSeccion = function (seccion) { return -seccion.getBoundingClientRect().top; };

  // Nav: transparente con letras claras mientras está sobre la foto del hero, y después blanca.
  var nav = document.querySelector('.nav-pildora');
  function actualizarNav() { nav.classList.toggle('sobre-foto', scrollY < innerHeight * 0.45); }

  // Hero y sección oscura: la foto central se achica y entran 2 columnas de fotos por lado (medidas de EVASION).
  var escenarios = [].slice.call(document.querySelectorAll('.expande'));
  function actualizarEscenarios() {
    if (respetaMovimientoReducido) return;
    var ancho = innerWidth, esAncha = ancho >= 760;
    var anchoFinalDelLado = ancho * (esAncha ? 0.216 : 0.2), anchoFinalDelCentro = ancho * (esAncha ? 0.413 : 0.5);
    escenarios.forEach(function (escenario) {
      var alto = innerHeight;
      var avance = limitar((scrolleadoEnLaSeccion(escenario) - alto * 0.375) / (alto * 1.5)); // empieza al 37 % de una pantalla y termina al 188 %
      var centro = escenario.querySelector('.expande-centro');
      var lados = escenario.querySelectorAll('.expande-lado');
      var fila = escenario.querySelector('.expande-fila');
      centro.style.width = mezclar(ancho, anchoFinalDelCentro, avance) + 'px';
      centro.style.height = mezclar(100, 57, avance) + '%';
      centro.style.borderRadius = mezclar(0, 24, avance) + 'px';
      fila.style.gap = mezclar(0, esAncha ? 16 : 8, avance) + 'px';
      var curva = Math.sin(Math.PI * avance); // se deslizan en curva: salen, llegan al máximo a la mitad y se acomodan
      lados.forEach(function (lado, i) {
        var signo = i === 0 ? -1 : 1;
        lado.style.width = anchoFinalDelLado * avance + 'px';
        lado.style.height = mezclar(100, 82, avance) + '%';
        lado.style.opacity = avance;
        lado.style.transform = 'translate(' + signo * curva * ancho * 0.055 + 'px,' + (-alto * 0.124 * avance) + 'px)';
      });
      var texto = centro.querySelectorAll('.marca-gigante, .hero-sub');
      texto.forEach(function (t) { t.style.opacity = 1 - limitar(avance * 2.5); }); // la palabra gigante se va antes de que se achique demasiado
    });
  }

  // Dos tarjetas que entran desde los costados (de -100 % y +100 % de su ancho a su lugar).
  var tarjetas = document.querySelector('[data-tarjetas-laterales]');
  function actualizarTarjetasLaterales() {
    if (respetaMovimientoReducido || !tarjetas) return;
    var pista = tarjetas.querySelector('.cartas-pista');
    var avance = suavizar(limitar(-pista.getBoundingClientRect().top / (innerHeight * 0.8)));
    tarjetas.querySelectorAll('.carta').forEach(function (carta) {
      var signo = carta.getAttribute('data-lado') === 'izq' ? -1 : 1;
      carta.style.transform = 'translateX(' + signo * (1 - avance) * 100 + '%)';
    });
  }

  // Galería: la fila avanza hacia el costado 1 a 1 con el scroll mientras el escenario queda fijo.
  var galeria = document.querySelector('[data-galeria-horizontal]');
  var filaDeLaGaleria = galeria.querySelector('.galeria-fila');
  function medirGaleria() {
    if (respetaMovimientoReducido) return;
    galeria.style.height = (filaDeLaGaleria.scrollWidth - innerWidth + innerHeight) + 'px';
  }
  function actualizarGaleria() {
    if (respetaMovimientoReducido) return;
    var recorrido = filaDeLaGaleria.scrollWidth - innerWidth;
    filaDeLaGaleria.style.transform = 'translateX(' + (-Math.max(0, Math.min(recorrido, scrolleadoEnLaSeccion(galeria)))) + 'px)';
  }

  // Texto que se prende palabra por palabra mientras se scrollea.
  var frases = [].slice.call(document.querySelectorAll('[data-prende]')).map(function (frase) {
    var palabras = frase.textContent.trim().split(/\\s+/);
    frase.setAttribute('aria-label', frase.textContent.trim());
    frase.innerHTML = palabras.map(function (p) { return '<span class="palabra" aria-hidden="true">' + p + '</span>'; }).join(' ');
    return { frase: frase, palabras: frase.querySelectorAll('.palabra') };
  });
  function actualizarFrases() {
    frases.forEach(function (item) {
      var caja = item.frase.getBoundingClientRect();
      var avance = limitar((innerHeight * 0.85 - caja.top) / (caja.height + innerHeight * 0.3));
      var prendidas = respetaMovimientoReducido ? item.palabras.length : Math.round(avance * item.palabras.length);
      item.palabras.forEach(function (palabra, i) { palabra.classList.toggle('prendida', i < prendidas); });
    });
  }

  function actualizarTodo() { actualizarNav(); actualizarEscenarios(); actualizarTarjetasLaterales(); actualizarGaleria(); actualizarFrases(); }
  addEventListener('scroll', actualizarTodo, { passive: true });
  addEventListener('resize', function () { medirGaleria(); actualizarTodo(); });
  addEventListener('load', function () { medirGaleria(); actualizarTodo(); });
  medirGaleria(); actualizarTodo();

  // Entrevista simulada: nada sale de la página.
  var estadoConexion = document.getElementById('estado-conexion');
  var estadoLlamada = document.getElementById('estado-llamada');
  var botonLlamar = document.getElementById('boton-llamar');
  var botonCompartir = document.getElementById('boton-compartir');
  var botonColgar = document.getElementById('boton-colgar');
  var pantallaCompartida = document.getElementById('pantalla-compartida');
  function ponerEstado(conexion, mensaje, enLlamada) {
    estadoConexion.textContent = conexion; estadoLlamada.textContent = mensaje;
    botonLlamar.disabled = enLlamada; botonCompartir.disabled = !enLlamada; botonColgar.disabled = !enLlamada;
  }
  botonLlamar.addEventListener('click', function () { ponerEstado('En llamada', 'Conectado. Arranco en silencio, tranqui.', true); });
  botonCompartir.addEventListener('click', function () { pantallaCompartida.hidden = false; estadoLlamada.textContent = 'Te muestro mi CV. Ojo con el bikini.'; });
  botonColgar.addEventListener('click', function () { pantallaCompartida.hidden = true; ponerEstado('Esperando', 'Corté. Maqueta local: no se manda nada.', false); });

  // Contratación: se guarda en este navegador (demo; el guardado real va con PostgreSQL en Neon).
  var CLAVE = 'gaucho-contratacion';
  var formulario = document.getElementById('formulario-contratacion');
  var estadoContratacion = document.getElementById('estado-contratacion');
  function mostrarContratacion(datos) { estadoContratacion.textContent = 'Arranco en ' + datos.empresa + ' como ' + datos.rol + '. Ya me estoy engrasando.'; }
  try { var guardado = JSON.parse(localStorage.getItem(CLAVE) || 'null'); if (guardado) mostrarContratacion(guardado); } catch (e) { /* sin almacenamiento: la demo igual funciona */ }
  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    var datos = { empresa: formulario.empresa.value.trim(), rol: formulario.rol.value };
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* idem */ }
    mostrarContratacion(datos);
  });
})();
`;

/* ------------------------------------------------------------------ */
/* Armado de cada propuesta                                           */
/* ------------------------------------------------------------------ */

const pagina = ({ titulo, descripcion, roles, extras, cuerpo }) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${escapar(descripcion)}">
${FUENTES}
<style>
:root {${TOKENS_DE_PALETA}${roles}
  color-scheme: ${roles === ROLES_NOCTURNOS ? 'dark' : 'light'};
}
${ESTILOS_BASE}${extras}
</style>
</head>
<body>
${cuerpo}
<script>${SCRIPT}</script>
</body>
</html>
`;

/** Nav, <main> con todas las secciones y el pie de 4 columnas afuera del <main>. */
const armarCuerpo = ({ fotos, claseDeLaGrilla }) => {
  const { seccion: contacto, pie } = seccionDeContacto();
  return [
    barraDeNavegacion(), '<main>',
    hero(fotos), perfil(), seccionDeLaburos({ claseDeLaGrilla }), seccionDeLaComunidad(fotos),
    seccionDelTaller(), seccionDeLaEntrevista(fotos), contacto,
    '</main>', pie,
  ].join('\n');
};

const PROPUESTAS = [
  {
    archivo: 'propuesta1_evasionCrema.html',
    nombre: 'Evasión crema',
    idea: 'EVASION calcado en claro: fondo crema TOMY y secciones oscuras en negro taller. Foto del cartel de neón en el hero, laburos en grilla de 3 columnas.',
    roles: ROLES_CREMA,
    extras: ESTILOS_DE_LA_PROPUESTA.crema,
    claseDeLaGrilla: 'features',
    fotos: {
      hero: { centro: foto('neon'), izquierda: [foto('campera'), foto('hackware')], derecha: [foto('labitconf'), foto('render')] },
      oscuro: { centro: foto('tele'), izquierda: [foto('pixel'), foto('merch')], derecha: [foto('juego'), foto('chinita')] },
    },
  },
  {
    archivo: 'propuesta2_evasionAzul.html',
    nombre: 'Evasión azul',
    idea: 'La misma estructura con el azul Omnibot: secciones oscuras en azul, nav azul después del hero y laburos en carrusel con snap en el celu. Hero con la foto de la campera de cuero.',
    roles: ROLES_AZUL,
    extras: ESTILOS_DE_LA_PROPUESTA.azul,
    claseDeLaGrilla: 'features features--carrusel',
    fotos: {
      hero: { centro: foto('campera'), izquierda: [foto('neon'), foto('pixel')], derecha: [foto('hackware'), foto('merch')] },
      oscuro: { centro: foto('render'), izquierda: [foto('chinita'), foto('tele')], derecha: [foto('labitconf'), foto('juego')] },
    },
  },
  {
    archivo: 'propuesta3_evasionNocturno.html',
    nombre: 'Evasión nocturno',
    idea: 'La misma estructura en modo oscuro: fondo negro taller, secciones oscuras en azul y la comunidad en un panel crema invertido. Hero con la foto del escenario de LABITCONF.',
    roles: ROLES_NOCTURNOS,
    extras: ESTILOS_DE_LA_PROPUESTA.nocturno,
    claseDeLaGrilla: 'features',
    fotos: {
      hero: { centro: foto('labitconf'), izquierda: [foto('neon'), foto('render')], derecha: [foto('campera'), foto('pixel')] },
      oscuro: { centro: foto('chinita'), izquierda: [foto('hackware'), foto('juego')], derecha: [foto('merch'), foto('tele')] },
    },
  },
];

for (const propuesta of PROPUESTAS) {
  const html = pagina({
    titulo: `Gaucho busca laburo · ${propuesta.nombre}`,
    descripcion: propuesta.idea,
    roles: propuesta.roles,
    extras: propuesta.extras,
    cuerpo: armarCuerpo({ fotos: propuesta.fotos, claseDeLaGrilla: propuesta.claseDeLaGrilla }),
  });
  writeFileSync(join(CARPETA_SALIDA, propuesta.archivo), html, 'utf8');
}

/* Índice: lista las propuestas para elegir. */
const indice = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gaucho · 3 propuestas estilo EVASION</title>
${FUENTES}
<style>
:root {${TOKENS_DE_PALETA}${ROLES_CREMA}
  color-scheme: light;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--fondo); color: var(--texto); font-family: "Inter", Arial, sans-serif; padding: 24px 16px 64px; }
main { max-width: 760px; margin-inline: auto; }
h1 { font-size: clamp(30px, 8vw, 52px); font-weight: 500; letter-spacing: -0.04em; line-height: 1.02; margin: 24px 0 12px; }
p { color: var(--tenue); }
ol { list-style: none; padding: 0; display: grid; gap: 12px; margin: 32px 0; }
a.propuesta { display: block; min-height: 44px; padding: 22px; border-radius: 16px; background: var(--superficie); color: var(--texto); text-decoration: none; }
a.propuesta strong { display: block; font-size: 22px; letter-spacing: -0.02em; margin-bottom: 6px; }
a.propuesta:hover { background: var(--gaucho-sol); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
</style>
</head>
<body>
<main>
  <p>01/12/2026 · copia de v0-evasion-website.vercel.app (estructura y mecánicas de scroll)</p>
  <h1>Gaucho busca laburo: 3 propuestas con el estilo de EVASION</h1>
  <p>Las 3 tienen las mismas mecánicas que EVASION (hero que se expande, tarjetas laterales, sección oscura, galería horizontal, texto que se prende). Cambian la paleta, las fotos y cómo se ven los laburos. Sin figuritas. Ninguna está elegida.</p>
  <ol>
${PROPUESTAS.map((p, i) => `    <li><a class="propuesta" href="${p.archivo}"><strong>${i + 1}. ${p.nombre}</strong>${escapar(p.idea)}</a></li>`).join('\n')}
  </ol>
</main>
</body>
</html>
`;
writeFileSync(join(CARPETA_SALIDA, 'index.html'), indice, 'utf8');
console.log(`Listo: ${PROPUESTAS.length} propuestas e índice en ${CARPETA_SALIDA}`);
