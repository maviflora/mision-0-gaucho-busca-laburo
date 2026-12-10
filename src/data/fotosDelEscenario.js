// Fotos de los dos escenarios que se expanden (el hero y la sección oscura de la comunidad):
// una foto central y dos columnas de 2 fotos por lado. Todas son fotos reales de Gaucho (assets/Gaucho/fotitos/).
// `encuadre` (opcional) es el object-position de las fotos de los costados cuyo recorte centrado no sirve.
const foto = (ruta, textoAlternativo, encuadre) => ({ src: `/assets/Gaucho/fotitos/${ruta}`, alt: textoAlternativo, encuadre });

const fotos = {
  // Retrato real y nítido (assets/Gaucho/archivoDeEventos, 03/09/2026): es la foto de la portada.
  retrato: foto('fotos/gaucho_retrato_ojos_encendidos_taller_web.webp', 'Gaucho, el robot Omnibot, de frente, con los ojos rojos encendidos y una camarita entre ellos, delante de plantas de hojas grandes'),
  neon: foto('fotos/gaucho_robot_cartel_neon_paisanos_bandera_web.webp', 'Gaucho, el robot Omnibot, frente al cartel de neón de Paisanos y una bandera argentina'),
  campera: foto('fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png', 'Gaucho con campera de cuero y anteojos oscuros'),
  chinita: foto('fotos/gaucho_y_la_chinita_omnibot_2000.png', 'Gaucho junto a la chinita, otro Omnibot de la época'),
  render: foto('render3d/gaucho_studio_render_3d_sombrero_pajilla_poncho_y_escopeta.png', 'Render 3D de Gaucho con sombrero de paja y poncho'),
  pixel: foto('arte/gaucho_pixel_art_sombrero_y_saco.png', 'Retrato en pixel art de Gaucho con sombrero y saco'),
  merch: foto('arte/merch_oficial_gaucho_omnibot_tomy_1984.png', 'Póster de merch oficial de Gaucho, Omnibot TOMY 1984'),
  juego: foto('juego/gaucho_adventures_juego_sega_gonzalo_martinese.png', 'Portada estilo Sega Genesis de Gaucho Adventures'),
  tele: foto('juego/gaucho_junto_a_tv_gaucho_adventures_press_start.png', 'Gaucho al lado de un televisor con la pantalla PRESS START'),
};

// Fotos de Gaucho con la comunidad (costados de la portada). El encuadre mantiene a Gaucho a la vista en el recorte.
const comunidad = {
  equipoDeHackware: foto('comunidad/gaucho_con_equipo_de_hackware_web.webp', 'Cuatro personas sonríen con muñequitos en la mano detrás de Gaucho, el robot Omnibot'),
  charlaDeReactBa: foto('comunidad/gaucho_en_la_charla_de_react_ba_web.webp', 'Gaucho sobre un banquito junto a quienes dan la charla en la meetup de React BA', '60% 50%'),
  meetupDeOpencode: foto('comunidad/gaucho_con_la_meetup_de_opencode_web.webp', 'Foto grupal de la meetup de opencode en una escalera con mural, con Gaucho vestido con la camiseta rosa', '75% 50%'),
  enBrazos: foto('comunidad/gaucho_en_brazos_en_hackware_web.webp', 'Un grupo abrazado posa sosteniendo a Gaucho en brazos'),
};

/** Hero: el retrato de Gaucho en el centro y 2 fotos por lado. */
export const escenarioDelHero = {
  centro: fotos.retrato,
  izquierda: [comunidad.equipoDeHackware, comunidad.charlaDeReactBa],
  derecha: [comunidad.meetupDeOpencode, comunidad.enBrazos],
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
