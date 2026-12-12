// Entrevista simulada: llamar, compartir pantalla (aparece el CV falso) y colgar.
// Es una maqueta local: no se manda nada a ningún lado.
const botonLlamar = document.querySelector('#boton-llamar');
const botonCompartir = document.querySelector('#boton-compartir');
const botonColgar = document.querySelector('#boton-colgar');
const pantallaCompartida = document.querySelector('#pantalla-compartida');
const textoEstadoConexion = document.querySelector('#estado-conexion');
const textoEstadoLlamada = document.querySelector('#estado-llamada');

/** Cambia los botones y los textos según la llamada esté activa o no. */
function mostrarEstadoDeLlamada(llamadaActiva, mensaje) {
  botonLlamar.disabled = llamadaActiva;
  botonCompartir.disabled = !llamadaActiva;
  botonColgar.disabled = !llamadaActiva;
  textoEstadoConexion.textContent = llamadaActiva ? 'Al toque' : 'Esperando';
  textoEstadoLlamada.textContent = mensaje;
  if (!llamadaActiva) pantallaCompartida.hidden = true;
}

botonLlamar.addEventListener('click', () => {
  mostrarEstadoDeLlamada(true, 'En llamada. Traé el proyecto y yo llevo las ruedas.');
});
botonCompartir.addEventListener('click', () => {
  pantallaCompartida.hidden = false;
  textoEstadoLlamada.textContent = 'Te compartí pantalla. Este sería mi CV si fuera un tipo sin gracia.';
});
botonColgar.addEventListener('click', () => {
  mostrarEstadoDeLlamada(false, 'Colgué. Maqueta local, no se mandó nada.');
});
