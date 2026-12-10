// "Contratame para esto" (fin de la llamada): reserva el día en la agenda de Gaucho (specs/agendaDeGaucho.md).
import { crearClienteDeAgenda, textoDeContratacionGuardada } from './clienteDeAgenda.js';
import { leerContratacion, recordarContratacion } from './contratacionGuardada.js';
import { conectarFormularioDeAgenda } from './formularioDeAgenda.js';

const formulario = document.querySelector('#formulario-contratacion');

const { cargarTurnos } = conectarFormularioDeAgenda(formulario, {
  tipo: 'contratacion',
  cliente: crearClienteDeAgenda(),
  alReservar: recordarContratacion,
});

const recordatorio = textoDeContratacionGuardada(leerContratacion(), Date.now());
if (recordatorio) formulario.querySelector('[data-estado]').textContent = recordatorio;

/** Copia lo que la persona ya escribió antes de entrar a la llamada, para no pedírselo dos veces. */
function completarConLosDatosDeLaLlamada() {
  for (const nombre of ['nombre', 'email', 'empresa']) {
    const campo = formulario.querySelector(`[name="${nombre}"]`);
    const campoDeLaPrevia = document.querySelector(`#formulario-lobby [name="${nombre}"]`);
    if (!campo.value && campoDeLaPrevia) campo.value = campoDeLaPrevia.value;
  }
}

// El formulario está oculto hasta que termina la llamada: recién ahí se piden los días libres.
new IntersectionObserver((entradas) => {
  if (!entradas.some((entrada) => entrada.isIntersecting)) return;
  completarConLosDatosDeLaLlamada();
  cargarTurnos();
}).observe(formulario);
