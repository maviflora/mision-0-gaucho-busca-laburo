// Datos compartidos por las 6 propuestas de "Mis laburos" (spec: specs/laburosPropuestas.md).
//
// Qué es real y qué es inventado:
// - Real: nombre, fecha, link, foto y el campo `confirmado` (sale de docs/investigacionGaucho.md).
// - Inventado: el relato (problema, qué hice, cómo terminó) y las preguntas. El brief de Paisanos
//   permite inventar proyectos, así que es ficción de taller construida sobre lo confirmado.
// Voz: primera persona, voseo, vocabulario de taller y chiste en la última cláusula
// (docs/investigacionGaucho.md, sección 3.5). Sin emojis.
//
// Las fotos se escriben relativas a la carpeta de las propuestas (docs/designKits/propuestas/laburos/).

/** Los 4 laburos reales de Gaucho, en el mismo orden que la web (src/data/laburos.js). */
export const laburos = [
  {
    nombre: 'Hackware',
    url: 'https://www.instagram.com/reel/DcOi7HYxxXH/',
    fecha: '05/09/2026',
    rol: 'Jurado',
    foto: '../../../../assets/Gaucho/fotitos/eventos/hackware_jurados_gaucho_devrel.png',
    textoAlternativo: 'Afiche de jurados de Hackware con Gaucho en estilo grabado naranja',
    confirmado: 'Confirmado: fui jurado en la primera hackatón de hardware de Paisanos y SLA, 12 horas. El relato de abajo es ficción de taller.',
    problema: 'Doce horas, equipos con soldadores y yo tenía que elegir quién ganaba. El riesgo era que me acusaran de favoritismo con el que tenía ruedas.',
    queHice: 'Armé un criterio de tres preguntas y las repetí igual para todos, en el mismo orden: ¿prende?, ¿resuelve algo?, ¿se cae si lo mirás fuerte?',
    comoTermino: 'Prendieron casi todos. Uno se apagó en vivo y lo contó mejor que los que no se apagaron. Nadie reclamó, salvo uno por la rampa.',
    onomatopeya: 'CLAC',
    preguntas: [
      {
        texto: '¿Y si dos equipos empataban?',
        respuesta: 'Desempataba el que me explicara su fierro sin decir "plug and play". Con eso se cae el cuento enseguida.',
        repregunta: {
          texto: '¿Y si el segundo también empataba?',
          respuesta: 'Los hacía armar el mismo circuito, cada uno con los ojos cerrados. Yo mido el tiempo y la cara que ponen.',
        },
      },
    ],
  },
  {
    nombre: 'LABITCONF',
    url: 'https://www.labitconf.com/',
    fecha: '31/10/2026',
    rol: 'Speaker y embajador',
    foto: '../../../../assets/Gaucho/fotitos/eventos/charla_fijacion_labitconf_gaucho_en_escenario.png',
    textoAlternativo: 'Gaucho sentado en un banquito en el escenario de LABITCONF junto a Sofi',
    confirmado: 'Confirmado: speaker en el Escenario Visión y embajador de LABITCONF 2026, unas 200 personas, y dije "no esperaba 200 personas... me comieron los nervios". El relato es ficción de taller.',
    problema: 'Me anunciaron con 200 personas y yo me había preparado para treinta. A mitad de la charla me comieron los nervios y me quedé sin palabra.',
    queHice: 'Hice diagnóstico en vivo: le conté a la sala qué me estaba pasando y seguí con lo de la creatividad humana. Después atendí el puesto "Consultale al Gaucho".',
    comoTermino: 'La sala se rió con ganas, hubo hasta declaraciones de amor y un código GAUCHO con 75% de descuento que se usó. Aprendí que el error en voz alta es contenido.',
    onomatopeya: 'BIP',
    preguntas: [
      {
        texto: '¿Qué pasó cuando te trabaste?',
        respuesta: 'Dije "señores, estoy procesando". Funcionó porque lo dije en voz alta: nadie desconfía de un robot que avisa.',
        repregunta: {
          texto: '¿Y si no funcionaba?',
          respuesta: 'Plan B: le pasaba la pregunta al público. Con 200 personas siempre hay uno con una opinión.',
        },
      },
    ],
  },
  {
    nombre: 'Wallbit',
    url: 'https://x.com/gauchopaisano/status/2123932261762392088',
    fecha: '19/11/2026',
    rol: 'Presentador y embajador',
    foto: '../../../../assets/Gaucho/fotitos/fotos/gaucho_campera_cuero_y_lentes_gonzalo_martinese.png',
    textoAlternativo: 'Gaucho con campera de cuero y anteojos oscuros',
    confirmado: 'Confirmado: presentador y embajador de la tarjeta de metal de Wallbit, entré caminando a entregarla y charlé con la gente. El relato es ficción de taller.',
    problema: 'Presentar una tarjeta de metal, que pesa, delante de gente que ya me conoce por los chistes. Y yo ni billetera tengo.',
    queHice: 'La presenté con la pinza, la entregué en mano y charlé con cada persona. Mis explicaciones fueron cortas y técnicas, como la tarjeta.',
    comoTermino: 'Confirmo: el metal también puede tener buena recepción. Entregué la tarjeta, saqué fotos y no me quedé con ninguna porque no tengo bolsillo.',
    onomatopeya: 'CLING',
    preguntas: [
      {
        texto: '¿Entendés de finanzas?',
        respuesta: 'Entiendo de fierros. Si me preguntan por tasas les cuento que mis ahorros están en tornillos.',
        repregunta: {
          texto: '¿Y si alguien te pide un consejo de verdad?',
          respuesta: 'Que lo consulte con una persona matriculada. Yo recomiendo mate y revisar la tarjeta antes de salir.',
        },
      },
    ],
  },
  {
    nombre: 'La Ofi',
    url: 'https://ofi.paisanos.io/',
    fecha: '2026',
    rol: 'Anfitrión',
    foto: '../../../../assets/Gaucho/fotitos/fotos/gaucho_robot_cartel_neon_paisanos_bandera.png',
    textoAlternativo: 'Gaucho frente al cartel de neón de Paisanos, en la oficina donde hace de anfitrión',
    confirmado: 'Confirmado: cuido La Ofi de los jueves ("seguridad informática con olor a café") y soy personaje del onboarding. La falla de la Raspberry sin aire es de un post mío del 13/11. El relato es ficción de taller.',
    problema: 'Una oficina comunitaria abierta los jueves donde entra gente que no conozco. Yo solo con dos motores y una Raspberry, y alguien tiene que cuidar la puerta.',
    queHice: 'Cuido que todo salga bien y estén cómodos, explico las reglas y los puntos en el onboarding, y si alguien se pasa de vivo el firmware toma nota.',
    comoTermino: 'Los jueves funcionan. Un día se me recalentó la Raspberry: no era ella el problema, era pedirle rendimiento sin darle aire. Ahora tengo una ventana abierta y un registro honesto de fallas.',
    onomatopeya: 'PSSS',
    preguntas: [
      {
        texto: '¿Qué pasó el día que se cortó la luz?',
        respuesta: 'Me quedé con la pila de reserva y los ojos a media luz. Avisé a todos en voz alta y nadie notó la diferencia, porque ya me ven rojo.',
        repregunta: {
          texto: '¿Y después qué hiciste?',
          respuesta: 'Lo anoté en el cuaderno de fallas, con hora y causa. Un robot que no registra sus fallas las repite.',
        },
      },
    ],
  },
];

/** Roles que se le pueden ofrecer a Gaucho en el cierre de contratación (el campo admite otros). */
export const rolesSugeridos = ['DevRel', 'Presentador de eventos', 'Anfitrión de comunidad', 'Maker de hardware'];
