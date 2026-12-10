// Momentos del carrusel "Chusmeate quién soy", en orden cronológico (spec: specs/chusmeaQuienSoy.md).
// Cada momento es una `foto` o un `video` (con `poster`); `pie` es la frase de Gaucho, solo con hechos confirmados
// (docs/investigacionGaucho.md). Opcionales: `url` (publicación original), `encuadre` (object-position) y
// `entera: true` (se muestra completa, sin recorte).
// Las copias historia_* y fotitos/historia/ salen de scripts/generarMediosDeLaHistoria.py.
const fotos = '/assets/Gaucho/fotitos/historia';
const videos = '/assets/Gaucho/videosDeLaWeb';

export const historiaDeGaucho = [
  {
    tipo: 'foto',
    src: `${fotos}/gaucho_desarmado_en_la_restauracion_web.webp`,
    textoAlternativo: 'Las carcasas de Gaucho desarmadas sobre una mesa del taller, mientras dos personas trabajan en sus computadoras',
    pie: 'Antes de volver a rodar, pasé un rato desarmado arriba de la mesa.',
    fecha: '31/07/2026',
    url: 'https://x.com/nays1_/status/2083007759574773766',
    encuadre: '40% 65%',
  },
  {
    tipo: 'foto',
    src: `${fotos}/gaucho_en_el_sla_live_web.webp`,
    textoAlternativo: 'Gaucho de perfil en el piso de un salón a media luz, mientras una mano sostiene un control remoto',
    pie: 'En el SLA Live contamos con Sofi cómo y por qué me recuperaron.',
    fecha: '12/08/2026',
    url: 'https://youtu.be/I_LroDFQREU?t=5007',
    encuadre: '50% 70%',
  },
  {
    tipo: 'video',
    src: `${videos}/historia_precuela_el_origen.mp4`,
    poster: `${videos}/historia_precuela_el_origen.jpg`,
    textoAlternativo: 'Video: la precuela oficial de Gaucho, con Gaucho de sombrero y un casete que dice Paisanos',
    pie: 'Antes del estreno salió mi precuela. Dale play y subí el volumen.',
    fecha: '17/08/2026',
    url: 'https://x.com/nays1_/status/2089479891246813296',
    entera: true,
  },
  {
    tipo: 'video',
    src: `${videos}/historia_el_origen.mp4`,
    poster: `${videos}/historia_el_origen.jpg`,
    textoAlternativo: 'Video «Gaucho: El Origen»: Gaucho de frente, delante de una pared iluminada de violeta',
    pie: 'Mirá mi historia oficial: así llegué a la oficina.',
    fecha: '18/08/2026',
    url: 'https://x.com/nays1_/status/2089865919849812091',
    entera: true,
  },
  {
    tipo: 'foto',
    src: `${fotos}/gaucho_con_la_camiseta_con_su_nombre_web.webp`,
    textoAlternativo: 'Gaucho de espaldas con una camiseta rosa que lleva su nombre',
    pie: 'En la primera meetup de opencode me regalaron la camiseta del Inter Miami.',
    fecha: '28/09/2026',
    url: 'https://x.com/gauchopaisano/status/2104680952039419930',
    encuadre: '50% 65%',
  },
  {
    tipo: 'foto',
    src: `${fotos}/gaucho_documental_el_robot_que_cobro_vida_web.webp`,
    textoAlternativo: 'Primer plano de los ojos rojos de Gaucho y su camarita, en el documental «El robot de los 80s que cobró vida»',
    pie: 'Hasta documental tengo. Mirá cómo volví a la vida.',
    fecha: '30/10/2026',
    url: 'https://www.youtube.com/watch?v=jlnoMtGMSz4',
  },
];
