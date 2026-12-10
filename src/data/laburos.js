// Datos de "Mis laburos": las 4 tarjetas (Hackware, React BA, LABITCONF, Wallbit) con su relato, en orden de fecha.
// Son los únicos laburos de Gaucho; el resto (La Ofi incluida) es cultura (specs/cuatroLaburosDeGaucho.md).
// Gaucho Adventures NO va acá: es un juego y vive en "Mi gente" (specs/webGaucho.md).
//
// Qué es real y qué es inventado: nombre, fecha, link, foto y la línea `confirmado` salen de docs/investigacionGaucho.md.
// El relato (problema, loQueHice, comoTermino) es ficción de taller construida sobre lo confirmado: el brief permite
// inventar proyectos y cada tarjeta lo aclara en pantalla. Voz de Gaucho: primera persona, voseo, chiste en la última cláusula.
// `proyecto`: los proyectos de Gaucho son comunidad, DevRel y ser un tipazo (Mavi, 10/12/2026).
export const laburos = [
  {
    nombre: 'Hackware',
    proyecto: 'Comunidad',
    url: 'https://www.instagram.com/reel/DcOi7HYxxXH/',
    queHice: 'Fui jurado',
    fecha: '05/09/2026',
    foto: '/assets/Gaucho/fotitos/eventos/hackware_jurados_gaucho_devrel.png',
    textoAlternativo: 'Afiche de jurados de Hackware con Gaucho en estilo grabado naranja',
    // Portada en video, sin sonido (specs/portadaEnVideoHackware.md).
    video: {
      src: '/assets/Gaucho/videosDeLaWeb/hackware_portada.mp4',
      portada: '/assets/Gaucho/videosDeLaWeb/hackware_portada.jpg',
      textoAlternativo: 'Gaucho en la hackatón Hackware, entre los equipos trabajando en las oficinas de Paisanos',
    },
    problema: 'Doce horas de hackatón, un montón de equipos charlando entre sí a pleno y fierros por todos lados. No me podía perder nada con un solo par de ojos.',
    loQueHice: 'Estuve mirando, supervisé fierros y código, fui jurado para elegir al ganador y les di devoluciones a los equipos.',
    comoTermino: 'Hubo ganadores que se fueron sin devolución, así que les ofrecí dársela por Twitter después del evento. Los jurados con ruedas también hacemos horas extra.',
    confirmado: 'Confirmado: fui jurado en la primera hackatón de hardware de Paisanos y SLA, 12 horas. El relato de abajo es ficción de taller.',
  },
  {
    nombre: 'React BA',
    proyecto: 'DevRel',
    // La investigación no tiene un post de la charla: se enlaza la cuenta de la comunidad.
    url: 'https://x.com/React_BA',
    queHice: 'Fui speaker y mascota',
    fecha: '~16/09/2026',
    // Foto de la meetup que pasó Mavi (assets/fuentes.md).
    foto: '/assets/Gaucho/fotitos/eventos/react_ba_gaucho_frente_al_publico_web.webp',
    textoAlternativo: 'Gaucho de espaldas, frente al público de la meetup de React BA',
    problema: 'Gente que programa quería saber cómo ando por dentro. Si lo contaba como folleto, perdía a la sala en dos minutos.',
    loQueHice: 'Conté mis fierros, mi código y lo que todavía no me sale, mientras Sofi mostraba el detrás de escena. Documentación en vivo, con ojos rojos.',
    comoTermino: 'Se fueron entendiendo cómo funciono y con ganas de armar cosas. Como DevRel cumplí: ninguna diapositiva quiso escaparse de la mesa, y yo tampoco.',
    confirmado: 'Confirmado: speaker y mascota en la meetup de React BA en las oficinas de Paisanos, con Sofi contando el detrás de escena. La fecha es aproximada. El relato es ficción de taller.',
  },
  {
    nombre: 'LABITCONF',
    proyecto: 'DevRel',
    url: 'https://www.labitconf.com/',
    queHice: 'Hablé y fui embajador',
    fecha: '31/10/2026',
    foto: '/assets/Gaucho/fotitos/eventos/charla_fijacion_labitconf_gaucho_en_escenario.png',
    textoAlternativo: 'Gaucho sentado en un banquito en el escenario de LABITCONF junto a Sofi',
    // Portada en video, con sonido a pedido (specs/portadaEnVideoHackware.md).
    video: {
      src: '/assets/Gaucho/videosDeLaWeb/labitconf_portada.mp4',
      portada: '/assets/Gaucho/videosDeLaWeb/labitconf_portada.jpg',
      textoAlternativo: 'Gaucho en el escenario de LABITCONF junto a Sofi',
      conSonido: true,
    },
    problema: 'Me anunciaron con 200 personas y yo no anduve en toda la conferencia. Para colmo, me comieron los nervios y me quedé sin palabra.',
    loQueHice: 'Me arreglé después de la conferencia y armé el "Preguntale a Gaucho": la gente que se había quedado con ganas vino a preguntarme directo.',
    comoTermino: 'La sala se rió con ganas y hasta hubo declaraciones de amor, y en el "Preguntale a Gaucho" me desquité. Aprendí que andar tarde es mejor que no andar.',
    confirmado: 'Confirmado: speaker en el Escenario Visión y embajador de LABITCONF 2026, unas 200 personas, y dije "no esperaba 200 personas... me comieron los nervios". El relato es ficción de taller.',
  },
  {
    nombre: 'Wallbit',
    proyecto: 'Ser un tipazo',
    url: 'https://x.com/gauchopaisano/status/2123932261762392088',
    queHice: 'Presenté la tarjeta',
    fecha: '19/11/2026',
    foto: '/assets/Gaucho/fotitos/fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png',
    textoAlternativo: 'Gaucho con campera de cuero y anteojos oscuros',
    // Portada en video, con sonido a pedido (specs/portadaEnVideoHackware.md).
    video: {
      src: '/assets/Gaucho/videosDeLaWeb/wallbit_portada.mp4',
      portada: '/assets/Gaucho/videosDeLaWeb/wallbit_portada.jpg',
      textoAlternativo: 'Gaucho en la presentación de la tarjeta de metal de Wallbit',
      conSonido: true,
    },
    problema: 'Había una tarjeta de metal para presentar y una sala que podía quedarse mirando el lanzamiento de brazos cruzados.',
    loQueHice: 'La llevé caminando, la entregué en mano y me quedé charlando con cada persona. Escuché más de lo que hablé, que para mi parlante es un montón.',
    comoTermino: 'La tarjeta llegó y la sala se aflojó. Confirmo: el metal tiene buena recepción, y yo mejor todavía.',
    confirmado: 'Confirmado: presentador y embajador de la tarjeta de metal de Wallbit, entré caminando a entregarla y charlé con la gente. El relato es ficción de taller.',
  },
];
