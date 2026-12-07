// Catálogo de fondos de la videollamada: en cada llamada Gaucho aparece en uno elegido al azar (ver elegirFondo en
// src/scripts/fondoDeLaSala.js). Spec: specs/contextoYFondosDeGaucho.md
//
// Cada fondo trae:
//  - id: nombre corto y estable (se guarda en localStorage para no repetir el de la visita anterior).
//  - lugar: frase descriptiva, coherente con el contexto de src/compartido/textosDeLosFondos.js. Al backend solo viaja el `id`
//    (fondoId); el servidor arma el contexto con los textos compartidos.
//  - src / alt: la imagen y su texto alternativo.
//  - tamanoDeLaImagen: ancho y alto en píxeles, para calcular dónde caen los ojos dentro del tile.
//  - encuadre: valor de object-position (variable CSS --encuadre-del-fondo). Mantiene la cara visible cuando
//    el tile es apaisado (se recorta arriba/abajo) o vertical, en celu (se recortan los costados).
//  - ojos: centro de cada ojo en porcentaje de la imagen (x desde la izquierda, y desde arriba).
//  - radioDeLaLuz: radio del resplandor, en porcentaje del ancho de la imagen. En la campera es más chico:
//    los ojos están detrás de lentes oscuros y la luz no puede desbordar el vidrio.
// Saludo y contexto de cada fondo: fuente única en src/compartido/textosDeLosFondos.js (no se duplican acá).
// Se re-exportan para que quien tenga el catálogo llegue a los textos con el mismo id.
export { TEXTOS_DE_LOS_FONDOS, ID_DEL_FONDO_POR_DEFECTO } from '../compartido/textosDeLosFondos.js';

export const fondosDeGaucho = [
  {
    id: 'uruguay',
    lugar: 'en la playa de Punta Tech, Uruguay, tomando una caipirinha',
    src: '/assets/Gaucho/fondosVideollamada/gaucho_fondo_uruguay.png',
    alt: 'Gaucho en bikini uruguaya en una playa con faro, tomando una caipiriña',
    tamanoDeLaImagen: { ancho: 1536, alto: 1024 },
    encuadre: 'center 15%',
    ojos: { izquierdo: { x: 45.5, y: 18.7 }, derecho: { x: 54.6, y: 18.8 } },
    radioDeLaLuz: 3,
  },
  {
    // La foto real de Gaucho frente al cartel de neón de Paisanos. Se sirve una copia liviana de 1600 px (208 KB) con la
    // misma proporción que el original (7424x6552, ~62 MB, upscale intencional), así que los % de los ojos no cambian.
    // Se regenera con: python scripts/generarCopiasLivianas.py
    id: 'oficina',
    lugar: 'en la oficina de Paisanos',
    src: '/assets/Gaucho/fondosVideollamada/gaucho_fondo_oficina_web.jpg',
    alt: 'Gaucho, el robot Omnibot, frente al cartel de neón de Paisanos y una bandera argentina',
    tamanoDeLaImagen: { ancho: 1600, alto: 1412 },
    encuadre: '45% 35%',
    ojos: { izquierdo: { x: 38.8, y: 40.7 }, derecho: { x: 49.7, y: 40.7 } },
    radioDeLaLuz: 3.3,
  },
  {
    id: 'sierras',
    lugar: 'en las sierras de Córdoba, en la Cascada del Indio',
    src: '/assets/Gaucho/fondosVideollamada/gaucho_fondo_sierras.png',
    alt: 'Gaucho junto a una cascada y una laguna en las sierras de Córdoba',
    tamanoDeLaImagen: { ancho: 1536, alto: 1024 },
    encuadre: 'center 25%',
    ojos: { izquierdo: { x: 45.3, y: 24.0 }, derecho: { x: 54.1, y: 24.0 } },
    radioDeLaLuz: 2.7,
  },
  {
    id: 'campera',
    lugar: 'en la oficina de Paisanos, con campera de cuero y lentes',
    src: '/assets/Gaucho/fotitos/fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png',
    alt: 'Gaucho con campera de cuero y anteojos oscuros',
    tamanoDeLaImagen: { ancho: 895, alto: 889 },
    encuadre: 'center 15%',
    ojos: { izquierdo: { x: 41.9, y: 18.5 }, derecho: { x: 56.2, y: 18.0 } },
    radioDeLaLuz: 3.2,
  },
];
