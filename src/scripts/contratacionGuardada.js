// Recuerda en este navegador la contratación que la agenda YA confirmó, para mostrarla al volver a la web.
// La fuente de verdad es la base; esto es solo un recordatorio para quien contrató.
const CLAVE_DE_LA_CONTRATACION = 'gaucho-contratacion';

export function leerContratacion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_DE_LA_CONTRATACION) ?? 'null');
  } catch {
    return null; // sin almacenamiento (ventana privada o bloqueado): no se acuerda
  }
}

export function recordarContratacion({ empresa, rol, inicio, fin }) {
  try {
    localStorage.setItem(CLAVE_DE_LA_CONTRATACION, JSON.stringify({ empresa, rol, inicio, fin }));
  } catch {
    // La reserva ya está en la agenda; solo no se va a recordar acá.
  }
}
