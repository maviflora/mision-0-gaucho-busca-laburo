// Cómo se cierra una llamada: cuándo Gaucho tiene que cortar. Funciones puras.
// Spec: specs/cierreYLimitesDeLlamada.md

// Con frases largas "cortar" suele ser otra cosa ("vas a tener que cortar cables"), por eso solo vale en pedidos cortos.
const MAXIMO_DE_PALABRAS_DE_UN_PEDIDO_DE_CORTE = 6;
const PALABRAS_QUE_PIDEN_CORTAR = new Set(['cortar', 'cortá', 'cortemos', 'cortame', 'cortala', 'colgar', 'colgá', 'colgame', 'colgamos']);

/** True si lo que dijo o escribió la persona es un pedido de cortar la llamada. */
export function pideCortar(texto) {
  const palabras = String(texto ?? '').toLowerCase().match(/\p{L}+/gu) ?? [];
  if (palabras.length > MAXIMO_DE_PALABRAS_DE_UN_PEDIDO_DE_CORTE) return false;
  // "corta" sin tilde (así puede llegar la transcripción) solo vale si es lo único que se dijo.
  if (palabras.length === 1 && palabras[0] === 'corta') return true;
  return palabras.some((palabra) => PALABRAS_QUE_PIDEN_CORTAR.has(palabra));
}
