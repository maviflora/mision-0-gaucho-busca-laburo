// Constantes de la llamada con Gaucho que tienen que valer lo mismo en el servidor y en el navegador.
// Antes cada lado tenía su copia (y el mensaje de "ocupado" difería en un punto final): ahora hay una sola.
// Spec: specs/entrevistaApiGaucho.md (plan de correcciones, fase D)

/** Una llamada dura como máximo 5 minutos (el servidor corta con 410 y el reloj de la sala termina la llamada). */
export const DURACION_MAXIMA_DE_LLAMADA_EN_SEGUNDOS = 5 * 60;

/** Lo que se le muestra al visitante cuando Gaucho está atendiendo a otra persona (423). */
export const MENSAJE_DE_GAUCHO_OCUPADO = 'Gaucho está en otra llamada, probá en unos minutos.';
