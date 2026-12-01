// Fotos de los dos escenarios que se expanden (el hero y la sección oscura de la comunidad):
// una foto central y dos columnas de 2 fotos por lado. Todas son fotos reales de Gaucho (assets/Gaucho/fotitos/).
const foto = (ruta, textoAlternativo) => ({ src: `/assets/Gaucho/fotitos/${ruta}`, alt: textoAlternativo });

const fotos = {
  neon: foto('fotos/gaucho_robot_cartel_neon_paisanos_bandera.png', 'Gaucho, el robot Omnibot, frente al cartel de neón de Paisanos y una bandera argentina'),
  campera: foto('fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png', 'Gaucho con campera de cuero y anteojos oscuros'),
  chinita: foto('fotos/gaucho_y_la_chinita_omnibot_2000.png', 'Gaucho junto a la chinita, otro Omnibot de la época'),
  labitconf: foto('eventos/charla_fijacion_labitconf_gaucho_en_escenario.png', 'Gaucho sentado en un banquito en el escenario de LABITCONF'),
  hackware: foto('eventos/hackware_jurados_gaucho_devrel.png', 'Afiche de jurados de Hackware con Gaucho en estilo grabado naranja'),
  render: foto('render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png', 'Render 3D de Gaucho con sombrero de paja y poncho'),
  pixel: foto('arte/gaucho_pixel_art_sombrero_y_saco.png', 'Retrato en pixel art de Gaucho con sombrero y saco'),
  merch: foto('arte/merch_oficial_gaucho_omnibot_tomy_1984.png', 'Póster de merch oficial de Gaucho, Omnibot TOMY 1984'),
  juego: foto('juego/gaucho_adventures_juego_sega_gonzalo_martinese.png', 'Portada estilo Sega Genesis de Gaucho Adventures'),
  tele: foto('juego/gaucho_junto_a_tv_gaucho_adventures_press_start.png', 'Gaucho al lado de un televisor con la pantalla PRESS START'),
};

/** Hero: el cartel de neón en el centro y 2 fotos por lado. */
export const escenarioDelHero = {
  centro: fotos.neon,
  izquierda: [fotos.campera, fotos.hackware],
  derecha: [fotos.labitconf, fotos.render],
};

/** Sección oscura de la comunidad: Gaucho junto a la tele del juego en el centro. */
export const escenarioDeLaComunidad = {
  centro: fotos.tele,
  izquierda: [fotos.pixel, fotos.merch],
  derecha: [fotos.juego, fotos.chinita],
};

/** La foto de Gaucho y la chinita también va en la galería de arte (ver Comunidad.astro). */
export const fotoDeLaChinita = fotos.chinita;
/** Foto que se desvanece al final de la página (Contactame). */
export const fotoDelContacto = fotos.render;
/** Foto de la llamada de la entrevista. */
export const fotoDeLaLlamada = fotos.neon;
/** Foto de Gaucho que ocupa todo el tile de la videollamada de la entrevista (la de la campera de cuero). */
export const fotoDeLaVideollamada = fotos.campera;
