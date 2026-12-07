// Datos de "Mis laburos": las 4 tarjetas (Hackware, LABITCONF, Wallbit, La Ofi) con su relato.
// Gaucho Adventures NO va acá: es un juego y vive en "Mi gente" (specs/webGaucho.md).
//
// Qué es real y qué es inventado: nombre, fecha, link, foto y la línea `confirmado` salen de docs/investigacionGaucho.md.
// El relato (problema, loQueHice, comoTermino) es ficción de taller construida sobre lo confirmado: el brief permite
// inventar proyectos y cada tarjeta lo aclara en pantalla. Voz de Gaucho: primera persona, voseo, chiste en la última cláusula.
export const laburos = [
  {
    nombre: 'Hackware',
    url: 'https://www.instagram.com/reel/DcOi7HYxxXH/',
    queHice: 'Fui jurado',
    fecha: '05/09/2026',
    foto: '/assets/Gaucho/fotitos/eventos/hackware_jurados_gaucho_devrel.png',
    textoAlternativo: 'Afiche de jurados de Hackware con Gaucho en estilo grabado naranja',
    problema: 'Doce horas, equipos con soldadores y yo tenía que elegir quién ganaba. El riesgo era que me acusaran de favoritismo con el que tenía ruedas.',
    loQueHice: 'Armé un criterio de tres preguntas y las repetí igual para todos, en el mismo orden: ¿prende?, ¿resuelve algo?, ¿se cae si lo mirás fuerte?',
    comoTermino: 'Prendieron casi todos. Uno se apagó en vivo y lo contó mejor que los que no se apagaron. Nadie reclamó, salvo uno por la rampa.',
    confirmado: 'Confirmado: fui jurado en la primera hackatón de hardware de Paisanos y SLA, 12 horas. El relato de abajo es ficción de taller.',
  },
  {
    nombre: 'LABITCONF',
    url: 'https://www.labitconf.com/',
    queHice: 'Hablé y fui embajador',
    fecha: '31/10/2026',
    foto: '/assets/Gaucho/fotitos/eventos/charla_fijacion_labitconf_gaucho_en_escenario.png',
    textoAlternativo: 'Gaucho sentado en un banquito en el escenario de LABITCONF junto a Sofi',
    problema: 'Me anunciaron con 200 personas y yo me había preparado para treinta. A mitad de la charla me comieron los nervios y me quedé sin palabra.',
    loQueHice: 'Hice diagnóstico en vivo: le conté a la sala qué me estaba pasando y seguí con lo de la creatividad humana. Después atendí el puesto "Consultale al Gaucho".',
    comoTermino: 'La sala se rió con ganas, hubo hasta declaraciones de amor y un código GAUCHO con 75% de descuento que se usó. Aprendí que el error en voz alta es contenido.',
    confirmado: 'Confirmado: speaker en el Escenario Visión y embajador de LABITCONF 2026, unas 200 personas, y dije "no esperaba 200 personas... me comieron los nervios". El relato es ficción de taller.',
  },
  {
    nombre: 'Wallbit',
    url: 'https://x.com/gauchopaisano/status/2123932261762392088',
    queHice: 'Presenté la tarjeta',
    fecha: '19/11/2026',
    foto: '/assets/Gaucho/fotitos/fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png',
    textoAlternativo: 'Gaucho con campera de cuero y anteojos oscuros',
    problema: 'Presentar una tarjeta de metal, que pesa, delante de gente que ya me conoce por los chistes. Y yo ni billetera tengo.',
    loQueHice: 'La presenté con la pinza, la entregué en mano y charlé con cada persona. Mis explicaciones fueron cortas y técnicas, como la tarjeta.',
    comoTermino: 'Confirmo: el metal también puede tener buena recepción. Entregué la tarjeta, saqué fotos y no me quedé con ninguna porque no tengo bolsillo.',
    confirmado: 'Confirmado: presentador y embajador de la tarjeta de metal de Wallbit, entré caminando a entregarla y charlé con la gente. El relato es ficción de taller.',
  },
  {
    nombre: 'La Ofi',
    url: 'https://ofi.paisanos.io/',
    queHice: 'Cuido la ofi',
    fecha: '2026',
    foto: '/assets/Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera_web.webp',
    textoAlternativo: 'Gaucho frente al cartel de neón de Paisanos, en la oficina donde hace de anfitrión',
    problema: 'Una oficina comunitaria abierta los jueves donde entra gente que no conozco. Yo solo con dos motores y una Raspberry, y alguien tiene que cuidar la puerta.',
    loQueHice: 'Cuido que todo salga bien y estén cómodos, explico las reglas y los puntos en el onboarding, y si alguien se pasa de vivo el firmware toma nota.',
    comoTermino: 'Los jueves funcionan. Un día se me recalentó la Raspberry: no era ella el problema, era pedirle rendimiento sin darle aire. Ahora tengo una ventana abierta y un registro honesto de fallas.',
    confirmado: 'Confirmado: cuido La Ofi de los jueves ("seguridad informática con olor a café") y soy personaje del onboarding. La falla de la Raspberry sin aire es de un post mío del 13/11. El relato es ficción de taller.',
  },
];
