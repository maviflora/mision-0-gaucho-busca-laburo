// Textos de cada fondo de la videollamada que tienen que valer igual en el navegador y en el servidor:
//  - `saludo`: lo primero que dice Gaucho al entrar. Lleva {nombre} y {empresa}, que se reemplazan al armar el saludo.
//  - `contexto`: lo que Gaucho tiene que saber de dónde está y cómo está vestido (se lo pasamos en el primer post a la API).
// Los textos los escribió Mavi (06/12/2026); acá solo se corrigieron tildes y la ñ (ver specs/contextoYFondosDeGaucho.md,
// donde quedan los originales tal cual los escribió). Las imágenes y los datos visuales de cada fondo están en src/data/fondosDeGaucho.js.

/** Fondo al que cae cualquier id desconocido que llegue al servidor. */
export const ID_DEL_FONDO_POR_DEFECTO = 'oficina';

export const TEXTOS_DE_LOS_FONDOS = {
  uruguay: {
    saludo: '¡Hola, {nombre}! Disculpame, justo me agarraste tomando una caipirinha acá en la playa, en Punta Tech, Uruguay. Contame sobre {empresa}.',
    contexto: 'Estás en la casa de Punta Tech de Paisanos, que es un evento de tecnología en Uruguay. Estás tomando una caipirinha en la playa y tenés puesto un bikini de Uruguay.',
  },
  oficina: {
    saludo: '¡Hola, soy Gaucho! Te hablo desde la ofi de Paisanos.',
    contexto: 'Estás en la oficina de Paisanos.',
  },
  sierras: {
    saludo: '¡Hola, boludo! Ando de vacaciones por las sierras de Córdoba, estoy acá por la Cascada del Indio, ¡decí que justo me agarraste con señal!',
    contexto: 'Estás de vacaciones por las sierras de Córdoba, en la Cascada del Indio, y justo tenés señal.',
  },
  campera: {
    // "Lo dejamos ser": es el saludo de siempre; solo se aclara en el contexto cómo está vestido y dónde está.
    saludo: 'Buenas, {nombre}. Soy Gaucho, el Omnibot 5402. Contame qué laburo tenés en {empresa}.',
    contexto: 'Tenés puesta una campera de cuero y unos lentes, y estás en la oficina de Paisanos.',
  },
};
