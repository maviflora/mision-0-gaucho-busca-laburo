// Rate limit simple por clave (la IP) con ventana deslizante, en memoria.
// Aviso: en Vercel cada instancia serverless tiene su propia memoria, así que es una defensa
// "de mejor esfuerzo"; el tope diario guardado en la base es el freno que sí es global.

/**
 * @param {{maximo: number, ventanaMs: number, ahora?: () => number}} opciones
 * @returns {{intentar: (clave: string) => boolean}} `intentar` devuelve true si el pedido entra en el límite.
 */
export function crearLimitadorDeRitmo({ maximo, ventanaMs, ahora = Date.now }) {
  const instantesPorClave = new Map();

  return {
    intentar(clave) {
      const ahoraEnMs = ahora();
      const recientes = (instantesPorClave.get(clave) ?? []).filter((instante) => ahoraEnMs - instante < ventanaMs);
      if (recientes.length >= maximo) {
        instantesPorClave.set(clave, recientes);
        return false;
      }
      recientes.push(ahoraEnMs);
      instantesPorClave.set(clave, recientes);
      return true;
    },
  };
}
