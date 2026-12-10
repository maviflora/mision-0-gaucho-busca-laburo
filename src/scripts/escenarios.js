// Escenarios que se expanden: el hero y la sección oscura de la comunidad.
// Es la lógica del hero y de la sección "Technology" del template de EVASION, con las mismas fórmulas:
//  - el escenario es sticky y tiene 200 % de alto de recorrido: progreso = scrolleado / (2 pantallas)
//  - el texto se va primero (progreso de 0 a 0.2) y la foto se transforma después (de 0.2 a 1)
//  - foto central: de 100 a 42 % de ancho; en el hero también de 100 a 70 % de alto
//  - columnas de 2 fotos: de 0 a 22 % de ancho, entran desde los costados y (en el hero) suben 15 %
//  - esquinas de 0 a 24 px, separación y relleno de 0 a 16 px (en el hero, 60 a 100 px abajo)
//  - margen superior del hero (propio, no es de EVASION): de 0 a 96 px, para que el collage no quede cortado ni bajo la nav
import { limitar, alScrollear, pidioMovimientoReducido } from './utilidades.js';

// Nav flotante (16 px de separación + 60 px de alto) más 20 px de aire.
const MARGEN_SUPERIOR_DEL_HERO = 96;

if (!pidioMovimientoReducido()) {
  const escenarios = [...document.querySelectorAll('.expande')];

  const actualizarEscenario = (escenario) => {
    const esElHero = escenario.dataset.escenario === 'hero';
    const progreso = limitar(-escenario.getBoundingClientRect().top / (innerHeight * 2));
    const opacidadDelTexto = Math.max(0, 1 - progreso / 0.2); // el texto se desvanece primero
    const progresoDeLaImagen = limitar((progreso - 0.2) / 0.8); // la imagen se transforma después

    const anchoDelCentro = 100 - progresoDeLaImagen * 58; // 100 % a 42 %
    const altoDelCentro = esElHero ? 100 - progresoDeLaImagen * 30 : 100; // 100 % a 70 % (solo el hero)
    const anchoDelLado = progresoDeLaImagen * 22; // 0 % a 22 %
    const traslacionDelLadoIzquierdo = -100 + progresoDeLaImagen * 100; // -100 % a 0 %
    const traslacionDelLadoDerecho = 100 - progresoDeLaImagen * 100; // 100 % a 0 %
    const subidaDeLosLados = esElHero ? -(progresoDeLaImagen * 15) : 0; // el hero sube las columnas 15 %
    const radio = progresoDeLaImagen * 24; // 0 a 24 px
    const separacion = progresoDeLaImagen * 16; // 0 a 16 px

    const fila = escenario.querySelector('.expande-fila');
    fila.style.gap = `${separacion}px`;
    fila.style.padding = `${progresoDeLaImagen * 16}px`;
    if (esElHero) {
      fila.style.paddingTop = `${progresoDeLaImagen * MARGEN_SUPERIOR_DEL_HERO}px`;
      fila.style.paddingBottom = `${60 + progresoDeLaImagen * 40}px`;
    }

    const centro = escenario.querySelector('.expande-centro');
    centro.style.width = `${anchoDelCentro}%`;
    centro.style.height = `${altoDelCentro}%`;
    centro.style.borderRadius = `${radio}px`;

    escenario.querySelectorAll('.expande-lado').forEach((lado, indice) => {
      const traslacion = indice === 0 ? traslacionDelLadoIzquierdo : traslacionDelLadoDerecho;
      lado.style.width = `${anchoDelLado}%`;
      lado.style.gap = `${separacion}px`;
      lado.style.opacity = progresoDeLaImagen;
      lado.style.transform = `translateX(${traslacion}%) translateY(${subidaDeLosLados}%)`;
      if (esElHero) {
        // La subida se mide sobre el alto de la propia columna y la sacaría por arriba: la columna se apoya abajo
        // y se acorta justo lo que sube, así su borde superior queda alineado con el de la foto central.
        lado.style.alignSelf = 'flex-end';
        lado.style.height = `${100 / (1 - subidaDeLosLados / 100)}%`;
      }
      lado.querySelectorAll('figure').forEach((foto) => { foto.style.borderRadius = `${radio}px`; });
    });

    // Hero: toda la palabra se desvanece junta. Sección oscura: las palabras del título se van de a una, con desenfoque.
    const texto = escenario.querySelector('.expande-texto');
    if (texto) texto.style.opacity = opacidadDelTexto;
    escenario.querySelectorAll('.palabra-titulo').forEach((palabra, indice) => {
      const inicio = indice * 0.07;
      const progresoDeLaPalabra = limitar((progreso - inicio) / 0.07);
      palabra.style.opacity = 1 - progresoDeLaPalabra;
      palabra.style.filter = `blur(${progresoDeLaPalabra * 10}px)`;
    });
  };

  alScrollear(() => escenarios.forEach(actualizarEscenario));
}
