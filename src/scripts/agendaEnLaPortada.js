// Los tres botones de #entrevista: disponibilidad de "Llamar ahora" y los diálogos para programar y contratar.
import { aplicarDisponibilidad, crearClienteDeAgenda, textoDeContratacionGuardada } from './clienteDeAgenda.js';
import { leerContratacion, recordarContratacion } from './contratacionGuardada.js';
import { conectarFormularioDeAgenda } from './formularioDeAgenda.js';

const CADA_CUANTO_SE_REVISA_LA_DISPONIBILIDAD_EN_MS = 60 * 1000;

const cliente = crearClienteDeAgenda();
const elementosDeLaLlamada = {
  botonLlamar: document.querySelector('#boton-llamar'),
  estado: document.querySelector('#estado-llamada'),
  enlaceConTurno: document.querySelector('#enlace-con-turno'),
  pantallaAtajo: document.querySelector('#pantalla-llamar'),
  indicador: document.querySelector('#indicador-de-gaucho'),
};

async function revisarDisponibilidad() {
  aplicarDisponibilidad(elementosDeLaLlamada, await cliente.consultarEstado());
}

function mostrarContratacionGuardada() {
  const aviso = document.querySelector('#contratacion-guardada');
  const texto = textoDeContratacionGuardada(leerContratacion(), Date.now());
  aviso.textContent = texto ?? '';
  aviso.hidden = !texto;
}

/** Cada botón [data-abre] abre su <dialog> y recién entonces pide los turnos libres. */
function conectarDialogo(boton) {
  const dialogo = document.querySelector(`#${boton.dataset.abre}`);
  const tipo = dialogo.dataset.tipo;
  const { cargarTurnos } = conectarFormularioDeAgenda(dialogo.querySelector('form[data-agenda]'), {
    tipo,
    cliente,
    alReservar: (reserva) => {
      if (tipo === 'contratacion') {
        recordarContratacion(reserva);
        mostrarContratacionGuardada();
      } else {
        dialogo.querySelector('[data-entrar]').hidden = false;
      }
      revisarDisponibilidad();
    },
  });
  boton.addEventListener('click', () => {
    dialogo.querySelector('[data-estado]').textContent = '';
    dialogo.showModal();
    cargarTurnos();
  });
  dialogo.querySelector('[data-cierra]').addEventListener('click', () => dialogo.close());
}

document.querySelectorAll('[data-abre]').forEach(conectarDialogo);
mostrarContratacionGuardada();
revisarDisponibilidad();
setInterval(revisarDisponibilidad, CADA_CUANTO_SE_REVISA_LA_DISPONIBILIDAD_EN_MS);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) revisarDisponibilidad();
});
