// Datos del mazo de figuritas de "Comunidad e historia" (spec: specs/figuritasComunidad.md).
// Los textos y links salen de los datos que ya existían (no se retipea nada); acá solo se
// suman la figurita de Gaucho y la chinita y la de Wallbit.
import { lineaDeTiempo } from './lineaDeTiempo.js';
import { pelisYJuegos } from './pelisYJuegos.js';
import { piezasDeArte } from './piezasDeArte.js';

/**
 * Piezas que Mavi decidió NO poner en el mazo (30/11/2026): sus datos siguen existiendo, pero no se hace figurita.
 * Se las identifica por título porque "Gaucho Adventures" aparece en las tres listas.
 */
const hitosFueraDelMazo = ['Gaucho: El Origen.', 'Gaucho Adventures', 'Misión Despertar.'];
const obrasFueraDelMazo = ['Gauchomentary'];
const piezasDeArteFueraDelMazo = ['Gaucho Adventures', 'Press start'];

/** Descripción de lo que muestra cada figurita, en el mismo orden del mazo (para el texto alternativo). */
const descripcionesDeLasImagenes = [
  'Captura del stream en una mesa con Gaucho y los conductores, en un marco dorado',
  'El título Gauchomentary con Gaucho, en un marco circular de lente',
  'Fotograma de Gaucho con campera y lentes, a pantalla completa con borde dorado',
  'Portada del juego para Sega Megadrive, en un marco de caja de cartucho',
  'Estampita de San Gaucho con la bandera argentina, en un marco de vitral',
  'Dibujo a birome de Gaucho, en un marco de hoja de cuaderno',
  'Render 3D de Gaucho con sombrero de paja y poncho, en un marco rústico de estilo chaqueño',
  'Póster de merch oficial Omnibot TOMY 1984, en un marco de casete',
  'Retrato en pixel art de Gaucho con sombrero y saco, en un marco que se deshace en píxeles',
  'Foto de Gaucho y la chinita, el Omnibot 2000, uno al lado del otro sobre una mesa de madera, en un marco de foil negro y oro',
  'Gaucho sosteniendo una tarjeta de metal de Wallbit, en un marco de titanio negro',
];

/** Nombre de cada grupo, tal como se muestra en el dorso de la figurita. */
export const nombresDeLosGrupos = {
  historia: 'Mi historia, versión corta',
  pelis: 'Mis pelis y mis juegos',
  arte: 'Lo que me dibujaron, renderizaron y estamparon',
};

const figuritasSinNumerar = [
  ...lineaDeTiempo.filter((hito) => !hitosFueraDelMazo.includes(hito.titulo)).map((hito) => ({
    grupo: 'historia', titulo: hito.titulo, linea: hito.fechaVisible, fechaIso: hito.fechaIso, texto: hito.texto, url: hito.url,
  })),
  ...pelisYJuegos.filter((obra) => !obrasFueraDelMazo.includes(obra.titulo)).map((obra) => ({
    grupo: 'pelis', titulo: obra.titulo, linea: obra.etiqueta, texto: obra.texto, url: obra.url,
  })),
  ...piezasDeArte.filter((pieza) => !piezasDeArteFueraDelMazo.includes(pieza.nombre)).map((pieza) => ({
    grupo: 'arte', titulo: pieza.nombre, linea: `${pieza.pieSegundo} · ${pieza.pieTercero}`, texto: '', url: pieza.url,
  })),
  // La chinita es el Omnibot 2000 que está al lado de Gaucho en la foto (assets/Gaucho/fotitos/fotos/gaucho_y_la_chinita_omnibot_2000.png)
  {
    grupo: 'arte', titulo: 'Gaucho y la chinita', linea: 'Omnibot 2000', texto: '',
  },
  {
    grupo: 'historia', titulo: 'Wallbit', linea: '24/11/2026', fechaIso: '2026-11-24',
    texto: 'El cariño es mutuo. La tarjeta quedó en buenas manos y yo, como siempre, haciendo delivery de alto voltaje.',
    url: 'https://x.com/wallbit_app/status/2125209070684565757',
  },
];

export const cantidadDeFiguritas = figuritasSinNumerar.length;

/** Las figuritas ya numeradas, con la ruta de su imagen y su texto alternativo. */
export const figuritas = figuritasSinNumerar.map((figurita, indice) => {
  const numero = indice + 1;
  const numeroConCeros = String(numero).padStart(2, '0');
  return {
    ...figurita,
    numero,
    imagen: `/figuritas/figurita${numeroConCeros}.webp`,
    textoAlternativo: `Figurita ${numero} de ${cantidadDeFiguritas}, ${figurita.titulo}: ${descripcionesDeLasImagenes[indice]}`,
  };
});
