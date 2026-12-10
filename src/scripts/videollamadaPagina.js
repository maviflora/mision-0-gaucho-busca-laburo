// Página /videollamada/: maneja lo que rodea a la llamada y que sí necesita el navegador:
//  - la vista previa de la cámara, los selectores de cámara y micrófono y el nivel del micrófono (pantalla previa),
//  - el tile de la persona en la sala (video espejado o avatar con su inicial),
//  - la pantalla completa, y apagar cámara y micrófono al terminar.
// La llamada en sí (estados, Gaucho, voz, chat) la maneja entrevista.js; esta página lo monta y se engancha con `integracion`.
// La cámara nunca se envía a ningún servidor: solo se muestra en esta página.
// Las decisiones (dispositivos, 2 s de Gaucho, pantalla completa) son puras y están en dispositivosDeMedios.js y salaDeVideollamada.js.
// Spec: specs/videollamadaPantallaCompleta.md
import { montarVideollamada } from './entrevista.js';
import { crearGestorDeMedios, elegirDispositivo, calcularNivelDeMicrofono, obtenerInicial, decidirMenusACerrar } from './dispositivosDeMedios.js';
import { montarFondoDeLaSala } from './fondoDeLaSala.js';
import { entrarEnPantallaCompleta, salirDePantallaCompleta } from './salaDeVideollamada.js';
import { crearPantallaPrendida, faseNecesitaPantallaPrendida } from './pantallaPrendida.js';

const MENSAJE_PREVIA_LISTA = 'Así te ve tu pantalla: la cámara no se envía a ningún lado.';
const MENSAJE_PREVIA_SIN_MEDIOS = 'Podés unirte igual: charlamos por texto.';
const NOMBRE_POR_DEFECTO_DEL_USUARIO = 'Vos';

const pagina = document.querySelector('#pagina-videollamada');
const sala = document.querySelector('#sala-videollamada');

if (pagina && sala) iniciarPagina();

function iniciarPagina() {
  const buscar = (selector) => document.querySelector(selector);
  const elementos = {
    videoPrevia: buscar('#video-previa'),
    videoDelUsuario: buscar('#video-del-usuario'),
    inicialPrevia: buscar('#inicial-previa'),
    inicialDelUsuario: buscar('#inicial-del-usuario'),
    nombreDelUsuario: buscar('#nombre-del-usuario'),
    selectorCamara: buscar('#selector-camara'),
    selectorMicrofono: buscar('#selector-microfono'),
    selectorCamaraLlamada: buscar('#selector-camara-llamada'),
    selectorMicrofonoLlamada: buscar('#selector-microfono-llamada'),
    botonMicrofonoPrevia: buscar('#boton-microfono-previa'),
    botonCamaraPrevia: buscar('#boton-camara-previa'),
    botonCamara: buscar('#boton-camara'),
    botonElegirCamara: buscar('#boton-elegir-camara'),
    botonElegirMicrofono: buscar('#boton-elegir-microfono'),
    menuCamara: buscar('#menu-camara'),
    menuMicrofono: buscar('#menu-microfono'),
    barraDeNivel: buscar('#nivel-del-microfono'),
    avisoDeMedios: buscar('#aviso-de-medios'),
    campoNombre: buscar('#formulario-lobby [name="nombre"]'),
    tituloPrevia: buscar('#titulo-previa'),
  };

  const gestor = crearGestorDeMedios();
  let camaraElegidaId = null;
  let microfonoElegidoId = null;
  let microfonoPrevioActivo = true;
  let dispositivos = { camaras: [], microfonos: [] };
  let medidorDeNivel = null;
  let numeroDePrevia = 0; // sube con cada apertura de la previa: una apertura vieja que termina tarde no pisa a la nueva

  // ---------- Pintar ----------

  const nombreEscrito = () => elementos.campoNombre.value.trim();

  /** Muestra video o avatar según la cámara, y deja los botones con el estado correcto. */
  function pintarMedios() {
    const camaraEncendida = Boolean(gestor.pistaDeCamara);
    sala.dataset.camara = camaraEncendida ? 'encendida' : 'apagada';
    for (const video of [elementos.videoPrevia, elementos.videoDelUsuario]) {
      video.srcObject = camaraEncendida ? new MediaStream([gestor.pistaDeCamara]) : null;
    }
    for (const boton of [elementos.botonCamaraPrevia, elementos.botonCamara]) {
      boton.setAttribute('aria-pressed', String(!camaraEncendida));
      boton.setAttribute('aria-label', camaraEncendida ? 'Apagar mi cámara' : 'Prender mi cámara');
    }
    elementos.botonMicrofonoPrevia.setAttribute('aria-pressed', String(!microfonoPrevioActivo));
    elementos.botonMicrofonoPrevia.setAttribute('aria-label', microfonoPrevioActivo ? 'Silenciar mi micrófono' : 'Activar mi micrófono');
  }

  /** Nombre e inicial de la persona, en la previa y en su tile de la sala. */
  function pintarNombre() {
    const nombre = nombreEscrito();
    elementos.inicialPrevia.textContent = obtenerInicial(nombre);
    elementos.inicialDelUsuario.textContent = obtenerInicial(nombre);
    elementos.nombreDelUsuario.textContent = nombre || NOMBRE_POR_DEFECTO_DEL_USUARIO;
  }

  /** Llena un <select> con las opciones y deja marcada la elegida. Sin opciones queda deshabilitado. */
  function llenarSelector(selector, opciones, idElegido, textoSinOpciones) {
    selector.replaceChildren();
    for (const opcion of opciones.length ? opciones : [{ id: '', nombre: textoSinOpciones }]) {
      const elemento = document.createElement('option');
      elemento.value = opcion.id;
      elemento.textContent = opcion.nombre;
      selector.append(elemento);
    }
    selector.disabled = opciones.length === 0;
    if (idElegido) selector.value = idElegido;
  }

  function pintarSelectores() {
    llenarSelector(elementos.selectorCamara, dispositivos.camaras, camaraElegidaId, 'Sin cámara');
    llenarSelector(elementos.selectorMicrofono, dispositivos.microfonos, microfonoElegidoId, 'Sin micrófono');
    llenarSelector(elementos.selectorCamaraLlamada, dispositivos.camaras, camaraElegidaId, 'Sin cámara');
    llenarSelector(elementos.selectorMicrofonoLlamada, dispositivos.microfonos, microfonoElegidoId, 'Sin micrófono');
  }

  // ---------- Nivel del micrófono (opcional: si el navegador no tiene AnalyserNode, simplemente no se muestra) ----------

  function detenerMedidorDeNivel() {
    medidorDeNivel?.detener();
    medidorDeNivel = null;
    elementos.barraDeNivel.style.setProperty('--nivel', '0');
  }

  function empezarMedidorDeNivel(pistaDeMicrofono) {
    detenerMedidorDeNivel();
    const ContextoDeAudio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!pistaDeMicrofono || !ContextoDeAudio) return;
    try {
      const contexto = new ContextoDeAudio();
      const analizador = contexto.createAnalyser();
      analizador.fftSize = 256;
      contexto.createMediaStreamSource(new MediaStream([pistaDeMicrofono])).connect(analizador);
      const muestras = new Uint8Array(analizador.fftSize);
      let cuadro = 0;
      const medir = () => {
        analizador.getByteTimeDomainData(muestras);
        elementos.barraDeNivel.style.setProperty('--nivel', String(calcularNivelDeMicrofono(muestras)));
        cuadro = requestAnimationFrame(medir);
      };
      medir();
      medidorDeNivel = { detener: () => { cancelAnimationFrame(cuadro); contexto.close().catch(() => {}); } };
    } catch {
      medidorDeNivel = null; // sin medidor: la previa funciona igual
    }
  }

  // ---------- Pantalla previa ----------

  /** Abre cámara y micrófono para la vista previa (al cargar la página y cada vez que se vuelve a la previa). */
  async function abrirLaPrevia() {
    numeroDePrevia += 1;
    const miPrevia = numeroDePrevia;
    elementos.avisoDeMedios.textContent = 'Prendiendo tu cámara y tu micrófono…';
    const resultado = await gestor.abrir({ camaraId: camaraElegidaId, microfonoId: microfonoElegidoId });
    if (miPrevia !== numeroDePrevia) { gestor.detenerTodo(); return; } // mientras tanto se unieron o volvieron a abrir
    // Con el permiso dado, el navegador recién muestra los nombres de los dispositivos.
    dispositivos = await gestor.listarDispositivos();
    camaraElegidaId = elegirDispositivo(dispositivos.camaras, gestor.idDeCamara() ?? camaraElegidaId);
    microfonoElegidoId = elegirDispositivo(dispositivos.microfonos, gestor.idDeMicrofono() ?? microfonoElegidoId);
    if (gestor.pistaDeMicrofono) gestor.pistaDeMicrofono.enabled = microfonoPrevioActivo;
    pintarSelectores();
    pintarMedios();
    empezarMedidorDeNivel(gestor.pistaDeMicrofono);
    const avisos = [resultado.avisos.camara, resultado.avisos.microfono].filter(Boolean);
    if (avisos.length === 0) elementos.avisoDeMedios.textContent = MENSAJE_PREVIA_LISTA;
    else elementos.avisoDeMedios.textContent = [...new Set(avisos)].join(' ') + (avisos.length === 2 ? ` ${MENSAJE_PREVIA_SIN_MEDIOS}` : '');
  }

  /** Cambia la cámara o el micrófono elegidos en la previa (reabre el stream con el dispositivo nuevo). */
  async function elegirCamara(id) {
    camaraElegidaId = id;
    const resultado = await gestor.cambiarCamara(id);
    if (!resultado.ok) elementos.avisoDeMedios.textContent = resultado.aviso;
    pintarSelectores();
    pintarMedios();
  }
  async function elegirMicrofonoEnLaPrevia(id) {
    microfonoElegidoId = id;
    const resultado = await gestor.cambiarMicrofono(id);
    if (!resultado.ok) elementos.avisoDeMedios.textContent = resultado.aviso;
    else if (gestor.pistaDeMicrofono) gestor.pistaDeMicrofono.enabled = microfonoPrevioActivo;
    pintarSelectores();
    empezarMedidorDeNivel(gestor.pistaDeMicrofono);
  }

  /** Prende o apaga la cámara (el botón de la previa y el de la barra hacen lo mismo). */
  async function alternarCamara() {
    if (gestor.pistaDeCamara) gestor.apagarCamara();
    else {
      const resultado = await gestor.encenderCamara(camaraElegidaId);
      if (!resultado.ok) elementos.avisoDeMedios.textContent = resultado.aviso;
    }
    pintarMedios();
  }

  // ---------- Integración con la llamada ----------

  let controlDeLaLlamada = {};

  const integracion = {
    /** Dentro del gesto del submit: pantalla completa y soltar el micrófono de la previa (el grabador abre el suyo). */
    alUnirse() {
      numeroDePrevia += 1; // cualquier apertura de la previa que siga en pie ya no vale
      entrarEnPantallaCompleta(pagina); // si no se puede, la sala igual ocupa toda la ventana por CSS
      detenerMedidorDeNivel();
      gestor.soltarMicrofono();
      pintarNombre();
      pintarMedios();
    },
    microfonoInicialActivo: () => microfonoPrevioActivo,
    obtenerIdDelMicrofono: () => microfonoElegidoId,
    /** Colgaron o se acabó el tiempo: cámara y micrófono apagados (track.stop) y fuera de pantalla completa. */
    alTerminarLaLlamada() {
      numeroDePrevia += 1;
      detenerMedidorDeNivel();
      gestor.detenerTodo();
      pintarMedios();
      cerrarMenus();
      salirDePantallaCompleta(document);
      pantallaPrendida.soltar(); // por las dudas: la fase "terminada" también la suelta
    },
    /** "Volver a llamar" o falló la conexión: de nuevo la previa, con la cámara prendida. */
    alVolverALaPrevia() {
      salirDePantallaCompleta(document);
      cerrarMenus();
      montarFondoDeLaSala(); // la próxima llamada encuentra a Gaucho en otro lugar
      abrirLaPrevia();
    },
  };

  // ---------- Menús de dispositivos de la barra ----------

  function cerrarMenus() {
    for (const [menu, boton] of [[elementos.menuCamara, elementos.botonElegirCamara], [elementos.menuMicrofono, elementos.botonElegirMicrofono]]) {
      menu.hidden = true;
      boton.setAttribute('aria-expanded', 'false');
    }
  }
  function alternarMenu(menu, boton, selector) {
    const abrir = menu.hidden;
    cerrarMenus();
    menu.hidden = !abrir;
    boton.setAttribute('aria-expanded', String(abrir));
    if (abrir) selector.focus();
    else boton.focus();
  }

  // ---------- Eventos ----------

  elementos.campoNombre.addEventListener('input', pintarNombre);
  elementos.selectorCamara.addEventListener('change', () => elegirCamara(elementos.selectorCamara.value));
  elementos.selectorMicrofono.addEventListener('change', () => elegirMicrofonoEnLaPrevia(elementos.selectorMicrofono.value));
  elementos.selectorCamaraLlamada.addEventListener('change', () => elegirCamara(elementos.selectorCamaraLlamada.value));
  elementos.selectorMicrofonoLlamada.addEventListener('change', async () => {
    microfonoElegidoId = elementos.selectorMicrofonoLlamada.value;
    pintarSelectores();
    await controlDeLaLlamada.reabrirMicrofono?.(); // el grabador de turnos abre el micrófono nuevo
  });
  elementos.botonMicrofonoPrevia.addEventListener('click', () => {
    microfonoPrevioActivo = !microfonoPrevioActivo;
    if (gestor.pistaDeMicrofono) gestor.pistaDeMicrofono.enabled = microfonoPrevioActivo;
    pintarMedios();
  });
  elementos.botonCamaraPrevia.addEventListener('click', alternarCamara);
  elementos.botonCamara.addEventListener('click', alternarCamara);
  elementos.botonElegirCamara.addEventListener('click', () => alternarMenu(elementos.menuCamara, elementos.botonElegirCamara, elementos.selectorCamaraLlamada));
  elementos.botonElegirMicrofono.addEventListener('click', () => alternarMenu(elementos.menuMicrofono, elementos.botonElegirMicrofono, elementos.selectorMicrofonoLlamada));
  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return; // Escape también cierra el chat (lo hace entrevista.js)
    const hayMenuAbierto = !elementos.menuCamara.hidden || !elementos.menuMicrofono.hidden;
    const botonDelMenuAbierto = !elementos.menuCamara.hidden ? elementos.botonElegirCamara : elementos.botonElegirMicrofono;
    cerrarMenus();
    if (hayMenuAbierto) botonDelMenuAbierto.focus(); // el foco vuelve a la flechita que abrió el menú
  });
  // Clic o toque afuera de un menú abierto lo cierra (la propia flechita sigue alternando por su cuenta).
  document.addEventListener('pointerdown', (evento) => {
    const menusACerrar = decidirMenusACerrar(evento.target, [
      { id: 'camara', menu: elementos.menuCamara, boton: elementos.botonElegirCamara },
      { id: 'microfono', menu: elementos.menuMicrofono, boton: elementos.botonElegirMicrofono },
    ]);
    if (menusACerrar.includes('camara') || menusACerrar.includes('microfono')) cerrarMenus();
  });
  // Drag nativo de imágenes (miniatura fantasma): se cancela por las dudas además del CSS.
  sala.addEventListener('dragstart', (evento) => evento.preventDefault());
  // Al salir de la página no puede quedar la cámara prendida.
  addEventListener('pagehide', () => { gestor.detenerTodo(); pantallaPrendida.soltar(); });

  // ---------- Pantalla prendida durante la llamada ----------
  // entrevista.js refleja la fase en `data-fase` de la sala; lo más simple es observar ese atributo
  // (así no hay que tocar entrevista.js ni sumar otro callback a `integracion`).
  const pantallaPrendida = crearPantallaPrendida();
  function ajustarPantallaPrendidaSegunLaFase() {
    if (faseNecesitaPantallaPrendida(sala.dataset.fase)) pantallaPrendida.mantener(); // llamada en curso
    else pantallaPrendida.soltar(); // lobby o terminada
  }
  new MutationObserver(ajustarPantallaPrendidaSegunLaFase).observe(sala, { attributes: true, attributeFilter: ['data-fase'] });

  // ---------- Arranque ----------

  montarFondoDeLaSala(); // elige el fondo de Gaucho de esta visita (deja el id en tile.dataset.fondo; entrevista.js lo lee para el saludo y para mandar fondoId)
  controlDeLaLlamada = montarVideollamada({ integracion }) ?? {};
  pintarNombre();
  pintarMedios();
  elementos.tituloPrevia.focus({ preventScroll: true });
  abrirLaPrevia();
}
