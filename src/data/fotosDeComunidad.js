// Fotos de la comunidad que van al final de la galería de "Mi gente" (spec: specs/webGaucho.md).
// Mismo formato que piezasDeArte.js; van aparte porque no son arte de fans ni entran en el mazo de figuritas.
// `url` es opcional (ninguna tiene link). Encuadre en la galería, uno de los dos:
//   encuadre: valor de object-position, para que el recorte no corte caras ni a Gaucho.
//   entera: la foto se muestra completa (es apaisada y recortada perdería a uno de los dos protagonistas).
export const fotosDeComunidad = [
  {
    nombre: 'Me leen en un Kobo', pieTercero: 'De Omnibot Tomy a Gaucho',
    foto: '/assets/Gaucho/fotitos/comunidad/gaucho_portada_de_omnibot_a_gaucho_en_kobo_web.webp',
    textoAlternativo: 'Una mano sostiene un lector Kobo con la portada «De Omnibot Tomy a Gaucho», con la foto de Gaucho',
    encuadre: '50% 60%',
  },
  {
    nombre: 'Mateando con un rover', pieTercero: 'Al lado del fogón',
    foto: '/assets/Gaucho/fotitos/comunidad/gaucho_mate_y_fogon_con_rover_web.webp',
    textoAlternativo: 'Gaucho con sombrero y mate junto a un fogón y un rover que dice LLAM1-RVR, en un desierto rojizo al atardecer',
    entera: true,
  },
  {
    nombre: 'Posando con la banda', pieTercero: 'Y la bandera argentina',
    foto: '/assets/Gaucho/fotitos/comunidad/gaucho_grupo_y_bandera_argentina_web.webp',
    textoAlternativo: 'Cinco personas posan detrás de Gaucho, que está sobre una mesa, junto a otra mesa con la bandera argentina y micrófonos',
    encuadre: '50% 55%',
  },
];
