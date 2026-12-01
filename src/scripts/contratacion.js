// "Contratame para esto": guarda empresa y rol en este navegador (localStorage) y, al volver, los recuerda.
// Es una demo: el guardado real va con PostgreSQL en Neon (todavía no se implementa, ver docs/notasDeMavi.md).
const CLAVE_DE_LA_CONTRATACION = 'gaucho-contratacion';

const formulario = document.querySelector('#formulario-contratacion');
const textoDeEstado = document.querySelector('#estado-contratacion');

/** Dice en pantalla para qué empresa y en qué rol arranca Gaucho. */
function mostrarContratacion({ empresa, rol }) {
  textoDeEstado.textContent = `Arranco en ${empresa} como ${rol}. Ya me estoy engrasando.`;
}

try {
  const guardada = JSON.parse(localStorage.getItem(CLAVE_DE_LA_CONTRATACION) ?? 'null');
  if (guardada) mostrarContratacion(guardada);
} catch {
  // Sin almacenamiento (ventana privada o bloqueado): la demo funciona igual, solo que no se acuerda.
}

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const contratacion = { empresa: formulario.empresa.value.trim(), rol: formulario.rol.value };
  try {
    localStorage.setItem(CLAVE_DE_LA_CONTRATACION, JSON.stringify(contratacion));
  } catch {
    // Idem: si no se puede guardar, igual se muestra.
  }
  mostrarContratacion(contratacion);
});
