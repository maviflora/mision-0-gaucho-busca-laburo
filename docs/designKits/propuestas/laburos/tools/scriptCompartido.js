// JS del navegador compartido por las 6 propuestas de "Mis laburos" (spec: specs/laburosPropuestas.md).
// El generador lo pega adentro de cada .html. Es vanilla: sin librerías.
'use strict';

const CLAVE_DE_CONTRATACION = 'gaucho-contratacion';
const respetaMovimientoReducido = matchMedia('(prefers-reduced-motion: reduce)');

// ---- Selectores: botones [data-opcion] que muestran el panel [data-destino] con el mismo valor ----

/** Devuelve los elementos con ese atributo que pertenecen a ESTE selector y no a uno anidado. */
function elementosDelSelector(raiz, atributo) {
  return [...raiz.querySelectorAll(`[${atributo}]`)].filter(
    (elemento) => elemento.closest('[data-selector]') === raiz,
  );
}

/** Deja activa una sola opción por selector y muestra solo su panel. */
function activarSelectores() {
  document.querySelectorAll('[data-selector]').forEach((raiz) => {
    const opciones = elementosDelSelector(raiz, 'data-opcion');
    const paneles = elementosDelSelector(raiz, 'data-destino');

    function elegir(identificador) {
      opciones.forEach((opcion) => {
        opcion.setAttribute('aria-pressed', String(opcion.dataset.opcion === identificador));
      });
      paneles.forEach((panel) => {
        panel.hidden = panel.dataset.destino !== identificador;
      });
    }

    opciones.forEach((opcion) => opcion.addEventListener('click', () => elegir(opcion.dataset.opcion)));
    elegir((opciones.find((opcion) => opcion.hasAttribute('data-inicial')) ?? opciones[0]).dataset.opcion);
  });
}

// ---- Preguntas trampa y repreguntas ----

/** Abre o cierra la respuesta que viene justo después del botón. */
function alternarRespuesta(boton) {
  const respuesta = boton.nextElementSibling;
  const abrir = respuesta.hidden;
  respuesta.hidden = !abrir;
  boton.setAttribute('aria-expanded', String(abrir));
}

document.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-pregunta], [data-repregunta]');
  if (boton) alternarRespuesta(boton);
});

// ---- Carrusel lateral (propuestas 1 y 6): flechas y contador ----

function activarCarrusel() {
  const carrusel = document.querySelector('#carrusel');
  if (!carrusel) return;
  const contador = document.querySelector('#contador');
  const tarjetas = [...carrusel.children];

  /** Ancho que hay que desplazar para pasar a la tarjeta de al lado (incluye la separación). */
  const anchoDeUnPaso = () => tarjetas[0].getBoundingClientRect().width + parseFloat(getComputedStyle(carrusel).columnGap || 12);

  document.querySelectorAll('[data-carrusel-paso]').forEach((flecha) => {
    flecha.addEventListener('click', () => {
      carrusel.scrollBy({
        left: Number(flecha.dataset.carruselPaso) * anchoDeUnPaso(),
        behavior: respetaMovimientoReducido.matches ? 'auto' : 'smooth',
      });
    });
  });

  carrusel.addEventListener('scroll', () => {
    const posicion = Math.round(carrusel.scrollLeft / anchoDeUnPaso()) + 1;
    contador.textContent = `${Math.min(posicion, tarjetas.length)} / ${tarjetas.length}`;
  }, { passive: true });
}

// ---- Contratación: se guarda en el navegador (demo; el guardado real va con Neon) ----

let contratacionEnMemoria = null; // por si el navegador no deja usar localStorage

function leerContratacion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_DE_CONTRATACION)) ?? contratacionEnMemoria;
  } catch {
    return contratacionEnMemoria;
  }
}

function guardarContratacion(contratacion) {
  contratacionEnMemoria = contratacion;
  try {
    if (contratacion) localStorage.setItem(CLAVE_DE_CONTRATACION, JSON.stringify(contratacion));
    else localStorage.removeItem(CLAVE_DE_CONTRATACION);
  } catch {
    // Sin localStorage la demo igual funciona mientras la pestaña siga abierta.
  }
}

function activarContratacion() {
  const formulario = document.querySelector('#formulario-contratacion');
  const estado = document.querySelector('#estado-contratacion');
  const botonDeshacer = document.querySelector('#deshacer-contratacion');

  /** Muestra para qué empresa y en qué rol arranca Gaucho (o que sigue buscando). */
  function mostrarEstado() {
    const contratacion = leerContratacion();
    estado.textContent = contratacion
      ? `Arranco en ${contratacion.empresa} como ${contratacion.rol}. Negocio cerrado.`
      : 'Todavía no me contrató nadie. Tengo la agenda libre y las ruedas aceitadas.';
    formulario.hidden = Boolean(contratacion);
    botonDeshacer.hidden = !contratacion;
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const datos = new FormData(formulario);
    guardarContratacion({ empresa: String(datos.get('empresa')).trim(), rol: String(datos.get('rol')).trim() });
    mostrarEstado();
  });
  botonDeshacer.addEventListener('click', () => {
    guardarContratacion(null);
    mostrarEstado();
  });

  // "Contratame para esto" deja escrito el rol del laburo que se estaba mirando.
  document.querySelectorAll('[data-contratar-rol]').forEach((enlace) => {
    enlace.addEventListener('click', () => {
      formulario.elements.rol.value = enlace.dataset.contratarRol;
    });
  });

  mostrarEstado();
}

activarSelectores();
activarCarrusel();
activarContratacion();
