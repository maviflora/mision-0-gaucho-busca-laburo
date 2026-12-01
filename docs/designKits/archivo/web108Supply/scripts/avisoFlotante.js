// Aviso flotante "Busco laburo": el botón × lo oculta.
const avisoFlotante = document.querySelector('#aviso');
const botonCerrarAviso = document.querySelector('#cerrar-aviso');

botonCerrarAviso.addEventListener('click', () => {
  avisoFlotante.hidden = true;
});
