// Error "esperado" de la API: lleva el código HTTP que la ruta debe devolver.

export class ErrorDeApi extends Error {
  /**
   * @param {number} estado código HTTP (400 input inválido, 404 no existe, 409 estado incorrecto, 410 se acabó el tiempo, 429 demasiados pedidos)
   * @param {string} mensaje texto seguro para mostrar al navegador (nunca incluir secretos)
   */
  constructor(estado, mensaje) {
    super(mensaje);
    this.name = 'ErrorDeApi';
    this.estado = estado;
  }
}
