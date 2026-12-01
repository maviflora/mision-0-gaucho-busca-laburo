// Galería que avanza hacia el costado mientras se baja (la "GallerySection" de EVASION).
// La sección mide: una pantalla + lo que sobra de ancho de la fila. El escenario es sticky y la fila se
// traslada 1 píxel por cada píxel de scroll, hasta mostrar la última imagen.
import { alScrollear, pidioMovimientoReducido } from './utilidades.js';

const seccion = document.querySelector('.galeria');

if (seccion && !pidioMovimientoReducido()) {
  const fila = seccion.querySelector('.galeria-fila');

  /** Alto de la sección: una pantalla más el recorrido horizontal que hay que scrollear. */
  const medirSeccion = () => {
    seccion.style.height = `${innerHeight + (fila.scrollWidth - innerWidth)}px`;
  };

  const mover = () => {
    const recorridoTotal = fila.scrollWidth - innerWidth;
    const scrolleado = Math.max(0, -seccion.getBoundingClientRect().top);
    const progreso = Math.min(1, scrolleado / recorridoTotal);
    fila.style.transform = `translate3d(${progreso * -recorridoTotal}px, 0, 0)`;
  };

  medirSeccion();
  addEventListener('resize', medirSeccion);
  addEventListener('load', () => { medirSeccion(); mover(); }); // con las fotos cargadas el ancho ya es el real
  alScrollear(mover);
}
