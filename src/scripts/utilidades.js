// Utilidades compartidas por las mecánicas de scroll (la lógica sale del template de EVASION, 01/12/2026).

/** Mantiene un número entre 0 y 1 (en EVASION: Math.max(0, Math.min(1, x))). */
export function limitar(numero) {
  return Math.max(0, Math.min(1, numero));
}

/** True si la persona pidió menos movimiento: en ese caso el CSS deja todo estático y el JS no anima nada. */
export function pidioMovimientoReducido() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Ejecuta `actualizar` al empezar, al scrollear y al cambiar el tamaño de la ventana.
 * Igual que el hero de EVASION, actualiza directo en el evento de scroll (pasivo): son pocos elementos y así
 * el efecto sigue al dedo sin esperar al siguiente cuadro.
 */
export function alScrollear(actualizar) {
  addEventListener('scroll', actualizar, { passive: true });
  addEventListener('resize', actualizar);
  actualizar();
}
