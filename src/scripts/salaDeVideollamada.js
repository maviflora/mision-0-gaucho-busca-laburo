// Decisiones de la sala de videollamada que no dependen del DOM: cuándo "entra" Gaucho y la pantalla completa.
// Spec: specs/videollamadaPantallaCompleta.md (tests: tests/videollamadaPantallaCompleta.test.mjs)

/** Cuánto tiempo está la persona sola en la sala antes de que Gaucho "se una" (aparezca su tile). */
export const MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE = 2000;

/**
 * Programa la entrada de Gaucho a la sala. Devuelve una función para cancelarla (si cuelgan antes de que entre).
 * `programar` y `cancelar` se pueden inyectar para probar con timers falsos.
 */
export function programarEntradaDeGaucho(alEntrar, { programar = setTimeout, cancelar = clearTimeout } = {}) {
  const identificador = programar(alEntrar, MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE);
  return () => cancelar(identificador);
}

/**
 * Pide pantalla completa para el elemento. Devuelve true si el navegador la dio y false si no existe o falló:
 * en ese caso la sala igual ocupa toda la ventana por CSS, así que nunca tira.
 */
export async function entrarEnPantallaCompleta(elemento) {
  const pedir = elemento?.requestFullscreen ?? elemento?.webkitRequestFullscreen;
  if (!pedir) return false;
  try {
    await pedir.call(elemento);
    return true;
  } catch {
    return false;
  }
}

/** Sale de pantalla completa si estaba en ella. Devuelve true si salió; nunca tira. */
export async function salirDePantallaCompleta(documento) {
  if (!documento?.fullscreenElement) return false;
  try {
    await documento.exitFullscreen();
    return true;
  } catch {
    return false;
  }
}
