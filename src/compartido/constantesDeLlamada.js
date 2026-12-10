// Constantes de la llamada con Gaucho que tienen que valer lo mismo en el servidor y en el navegador.
// Antes cada lado tenía su copia (y el mensaje de "ocupado" difería en un punto final): ahora hay una sola.
// Spec: specs/entrevistaApiGaucho.md (plan de correcciones, fase D)

/** Una llamada dura como máximo 5 minutos (el servidor corta con 410 y el reloj de la sala termina la llamada). */
export const DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS = 5 * 60;

/** Lo que se le muestra al visitante cuando Gaucho está atendiendo a otra persona (423). */
export const MENSAJE_DE_GAUCHO_OCUPADO = 'Gaucho está en otra llamada, probá en unos minutos.';

// Límite de llamadas por persona (specs/cierreYLimitesDeLlamada.md). Textos de Mavi, tal cual.
export const MENSAJE_DE_LLAMADA_RECIENTE = 'recien tuvimos una llamada, che! llamame en 5!';
export const MENSAJE_DE_DEMASIADAS_LLAMADAS_HOY = 'hablamos mañana, boludo, ya te vi mucho hoy';

// Gaucho cuenta como "ocupado" si otra llamada abierta usó su voz hace menos de esto (migración 003).
export const MILISEGUNDOS_DE_VOZ_RECIENTE = 2 * 60 * 1000;

// Lo ve quien intenta llamar durante un turno que reservó otra persona (specs/agendaDeGaucho.md).
export const MENSAJE_DE_GAUCHO_EN_REUNION = 'Estoy en una reunión. Si el turno es tuyo, entrá con el mismo email con el que lo reservaste.';
