// Mantiene la pantalla del celular prendida mientras dura la llamada (Screen Wake Lock API).
// Todo es opcional: si el navegador no lo soporta o el pedido falla, la llamada sigue normal (sin errores).
// Las dependencias (navegador y documento) se inyectan para poder probar esto en Node sin DOM.
// Spec: specs/videollamadaPantallaCompleta.md

/** Fases de la sala en las que la llamada está en curso y la pantalla no debe apagarse. */
const FASES_CON_LLAMADA_EN_CURSO = ['conectando', 'enLlamada', 'modoRespaldo'];

/** Dice si, en esa fase de la sala, hay que mantener la pantalla prendida. */
export function faseNecesitaPantallaPrendida(fase) {
  return FASES_CON_LLAMADA_EN_CURSO.includes(fase);
}

/**
 * Crea el control de la pantalla prendida.
 * - mantener(): pide el lock y lo vuelve a pedir si la pestaña vuelve a ser visible. Devuelve true si quedó pedido.
 * - soltar(): libera el lock y deja de escuchar la visibilidad de la pestaña.
 * - estaPrendida(): true si hay un lock vigente.
 */
export function crearPantallaPrendida({ navegador = globalThis.navigator, documento = globalThis.document } = {}) {
  let llamadaActiva = false; // true entre mantener() y soltar()
  let sentinel = null; // el lock vigente que devolvió el navegador
  let pedidoEnVuelo = null; // promesa del pedido en curso, para no duplicar pedidos

  const hayLockVigente = () => Boolean(sentinel) && sentinel.released !== true;

  /** Pide el lock si hace falta. Nunca lanza: ante cualquier falla devuelve false. */
  function pedirElLock() {
    if (!navegador?.wakeLock?.request) return Promise.resolve(false); // el navegador no lo soporta
    if (hayLockVigente()) return Promise.resolve(true);
    if (pedidoEnVuelo) return pedidoEnVuelo; // ya hay un pedido en curso: se comparte
    pedidoEnVuelo = navegador.wakeLock.request('screen')
      .then(async (nuevoSentinel) => {
        if (!llamadaActiva) { // soltaron mientras el pedido viajaba: se libera de inmediato
          try { await nuevoSentinel.release?.(); } catch { /* ya estaba liberado */ }
          return false;
        }
        sentinel = nuevoSentinel;
        return true;
      })
      .catch(() => false) // NotAllowedError, batería baja, pestaña oculta...: la llamada sigue igual
      .finally(() => { pedidoEnVuelo = null; });
    return pedidoEnVuelo;
  }

  /** El navegador suelta el lock solo cuando la pestaña pasa a segundo plano: al volver, se pide de nuevo. */
  function alCambiarLaVisibilidad() {
    if (llamadaActiva && documento?.visibilityState === 'visible') pedirElLock();
  }

  async function mantener() {
    if (!llamadaActiva) {
      llamadaActiva = true;
      documento?.addEventListener?.('visibilitychange', alCambiarLaVisibilidad);
    }
    return pedirElLock();
  }

  async function soltar() {
    llamadaActiva = false;
    documento?.removeEventListener?.('visibilitychange', alCambiarLaVisibilidad);
    const lockASoltar = sentinel;
    sentinel = null;
    try {
      await lockASoltar?.release?.();
    } catch {
      // ya estaba liberado: no importa
    }
  }

  return { mantener, soltar, estaPrendida: () => llamadaActiva && hayLockVigente() };
}
