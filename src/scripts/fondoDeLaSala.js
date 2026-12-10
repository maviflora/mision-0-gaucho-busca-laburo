// Fondo de Gaucho en la sala de videollamada: elegir uno al azar (sin repetir el de la visita anterior),
// ponerlo en el tile y ubicar las luces de los ojos sobre la imagen. Spec: specs/contextoYFondosDeGaucho.md
// Lo puro (elegirFondo, calcularPosicionEnElTile) se prueba en Node; montarFondoDeLaSala toca el DOM.
import { fondosDeGaucho } from '../data/fondosDeGaucho.js';

/** Clave de localStorage donde se guarda el id del fondo de la visita anterior. */
export const CLAVE_DEL_FONDO_ANTERIOR = 'gaucho:fondoDeLaVisitaAnterior';

/**
 * Elige un fondo al azar. Si hay más de uno, nunca devuelve el de la visita anterior.
 * Un `idAnterior` que no está en el catálogo se ignora. `azar` es inyectable (devuelve un número en [0, 1)).
 */
export function elegirFondo({ fondos, idAnterior, azar = Math.random }) {
  const candidatos = fondos.length > 1 ? fondos.filter((fondo) => fondo.id !== idAnterior) : fondos;
  const posicion = Math.min(candidatos.length - 1, Math.floor(azar() * candidatos.length));
  return candidatos[posicion];
}

/** Lee el id del fondo de la visita anterior; si no hay storage o falla, devuelve null. */
export function leerIdDelFondoAnterior(almacenamiento) {
  try {
    return almacenamiento?.getItem(CLAVE_DEL_FONDO_ANTERIOR) ?? null;
  } catch {
    return null;
  }
}

/** Guarda el id del fondo elegido; si no hay storage o falla, no hace nada. */
export function guardarIdDelFondo(idDelFondo, almacenamiento) {
  try {
    almacenamiento?.setItem(CLAVE_DEL_FONDO_ANTERIOR, idDelFondo);
  } catch {
    // Sin storage (modo privado, bloqueado): solo se pierde la memoria de la visita anterior.
  }
}

/** Convierte un valor de object-position ("center 25%", "45% 35%", "0% 0%") en fracciones 0..1 de cada eje. */
function leerEncuadre(encuadre) {
  const [horizontal = 'center', vertical = 'center'] = encuadre.trim().split(/\s+/);
  const aFraccion = (valor) => (valor === 'center' ? 0.5 : valor === 'left' || valor === 'top' ? 0 : valor === 'right' || valor === 'bottom' ? 1 : parseFloat(valor) / 100);
  return { horizontal: aFraccion(horizontal), vertical: aFraccion(vertical) };
}

/** Con object-fit: cover la imagen se escala hasta tapar todo el tile (la escala es la mayor de las dos proporciones). */
function calcularEscalaCover({ imagen, tile }) {
  return Math.max(tile.ancho / imagen.ancho, tile.alto / imagen.alto);
}

/** Ancho en píxeles que ocupa la imagen dentro del tile (sirve para dimensionar la luz de cada ojo). */
export function calcularAnchoDeLaImagenEnElTile({ imagen, tile }) {
  return imagen.ancho * calcularEscalaCover({ imagen, tile });
}

/**
 * Dónde cae un punto de la imagen (en % de la imagen) dentro del tile (en % del tile),
 * considerando object-fit: cover y object-position (`encuadre`). Puede dar fuera de 0..100 si el recorte lo deja afuera.
 */
export function calcularPosicionEnElTile({ imagen, tile, encuadre, punto }) {
  const escala = calcularEscalaCover({ imagen, tile });
  const anchoEscalado = imagen.ancho * escala;
  const altoEscalado = imagen.alto * escala;
  const { horizontal, vertical } = leerEncuadre(encuadre);
  // object-position reparte el sobrante (lo que se recorta) según el encuadre: 0% = no se recorta a la izquierda/arriba.
  const recorteIzquierdo = (anchoEscalado - tile.ancho) * horizontal;
  const recorteSuperior = (altoEscalado - tile.alto) * vertical;
  return {
    x: ((punto.x / 100 * anchoEscalado - recorteIzquierdo) / tile.ancho) * 100,
    y: ((punto.y / 100 * altoEscalado - recorteSuperior) / tile.alto) * 100,
  };
}

/** Observador de tamaño activo de cada tile: al cambiar de fondo hay que apagar el anterior. */
const observadorDelTile = new WeakMap();

/**
 * Elige el fondo de la próxima llamada (se puede llamar varias veces), lo pone en el tile de Gaucho (imagen, texto alternativo y --encuadre-del-fondo)
 * y mantiene las luces de los ojos sobre los ojos de la foto aunque cambie el tamaño del tile.
 * Devuelve el fondo elegido.
 */
export function montarFondoDeLaSala({ documento = document, almacenamiento, azar = Math.random, fondos = fondosDeGaucho } = {}) {
  const tile = documento.querySelector('.tile-gaucho');
  const imagen = tile?.querySelector('img');
  if (!tile || !imagen) return null;
  let almacenamientoLocal = almacenamiento;
  try { almacenamientoLocal ??= documento.defaultView?.localStorage; } catch { almacenamientoLocal = undefined; }

  const fondo = elegirFondo({ fondos, idAnterior: leerIdDelFondoAnterior(almacenamientoLocal), azar });
  guardarIdDelFondo(fondo.id, almacenamientoLocal);
  imagen.src = fondo.src;
  imagen.alt = fondo.alt;
  tile.dataset.fondo = fondo.id;
  tile.style.setProperty('--encuadre-del-fondo', fondo.encuadre);

  const capaDeOjos = tile.querySelector('.ojos-de-gaucho');
  const luzIzquierda = capaDeOjos?.querySelector('[data-ojo="izquierdo"]');
  const luzDerecha = capaDeOjos?.querySelector('[data-ojo="derecho"]');

  /** Mueve cada luz a su ojo y la dimensiona según cuánto se ve la imagen en el tile ahora. */
  function ubicarLasLuces() {
    const tamanoDelTile = { ancho: tile.clientWidth, alto: tile.clientHeight };
    if (!luzIzquierda || !luzDerecha || !tamanoDelTile.ancho || !tamanoDelTile.alto) return; // tile oculto: se recalcula al mostrarse
    const anchoDeLaImagen = calcularAnchoDeLaImagenEnElTile({ imagen: fondo.tamanoDeLaImagen, tile: tamanoDelTile });
    const diametroDeLaLuz = (fondo.radioDeLaLuz * 2 / 100) * anchoDeLaImagen;
    for (const [luz, ojo] of [[luzIzquierda, fondo.ojos.izquierdo], [luzDerecha, fondo.ojos.derecho]]) {
      const posicion = calcularPosicionEnElTile({ imagen: fondo.tamanoDeLaImagen, tile: tamanoDelTile, encuadre: fondo.encuadre, punto: ojo });
      luz.style.left = `${posicion.x}%`;
      luz.style.top = `${posicion.y}%`;
      luz.style.width = `${diametroDeLaLuz}px`;
    }
  }

  const ventana = documento.defaultView;
  observadorDelTile.get(tile)?.disconnect(); // si no, el del fondo anterior seguiría moviendo los ojos
  if (ventana?.ResizeObserver) {
    const observador = new ventana.ResizeObserver(ubicarLasLuces);
    observador.observe(tile);
    observadorDelTile.set(tile, observador);
  }
  ubicarLasLuces();
  return fondo;
}
