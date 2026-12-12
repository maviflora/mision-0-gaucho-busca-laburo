# Spec: videollamada en pantalla completa (ruta `/videollamada/`)

Fecha: 06/12/2026. Reemplaza la decisión "dentro de la sección, no ruta aparte" de `specs/videollamadaGaucho.md`. La lógica de la llamada (estados, brain, voz, grabador, reproductor) no cambia: está en ese spec y en `specs/entrevistaApiGaucho.md`. Tests: `tests/videollamadaPantallaCompleta.test.mjs`.

## Objetivo

1. Gaucho **nunca** se queda sin batería (easter egg de los 20 s sin actividad) mientras la persona está en la pantalla previa, conectando o en la llamada.
2. La sala **no aparece** en la página principal hasta que la persona entra de verdad: `#entrevista` en `/` queda como invitación (título, texto, botón "Llamar ahora" que es un link a `/videollamada/`; desde el 10/12/2026 además "Programar reunión" y "Contratar", ver [`agendaDeGaucho.md`](agendaDeGaucho.md)). El formulario "Contratame para esto" no está en `/`: aparece en la sala al terminar la llamada (ver punto de abajo, 10/12/2026).
3. Ruta nueva `src/pages/videollamada/index.astro`: pantalla completa (100svh / 100dvw), fondo `--gaucho-taller`, sin barra de navegación, con el estilo de una sala de videollamada genérica (reloj arriba a la izquierda, tile grande con bordes redondeados, barra inferior redondeada y centrada). Sin logos, nombres ni íconos de terceros; íconos SVG propios; colores solo de los tokens de `global.css`.

## Flujo

| Paso | Qué se ve | Fase (`estadoLlamada.js`) |
|---|---|---|
| Pantalla previa (pre-join) | Vista previa de la cámara, selectores de cámara y micrófono, botones de mic y cámara, nivel del micrófono, formulario (nombre, email, empresa, puesto, consentimiento), botón "Unirse". En celu el formulario va ARRIBA de la cámara y el micrófono; desde 760 px vuelve a dos columnas (cámara a la izquierda, formulario a la derecha) | `lobby` |
| Unirse | Pasa a pantalla completa (Fullscreen API con fallback a CSS). La persona está sola en la sala | `conectando` |
| 2 s después | Gaucho "se une": aparece su tile | `enLlamada` |
| En llamada | Tile grande de Gaucho (foto, anillo de voz, subtítulos, aviso de tiempo, "buscando…"); tile de la persona chico abajo a la derecha (video espejado o avatar con inicial); barra con mic (+ flecha de dispositivo), cámara (+ flecha), subtítulos, Ver mi CV, Cortar; reloj arriba a la izquierda; contador de personas (2) arriba a la derecha; chat | `enLlamada` / `modoRespaldo` |
| Colgar o 5 min | Sale de pantalla completa, se apagan cámara y micrófono (`track.stop()`), tarjeta final con "Volver a llamar" (vuelve a la previa) y link "Volver a la página principal" (`/`) | `terminada` |

**Reserva de la barra en celu (< 760 px):** la barra mide 180 px (`--alto-barra`: cápsula de controles en 2 filas 112 + separación 8 + cápsula de info y chat 60), a `--borde-barra` = 12 px + zona segura del borde. El escenario reserva `--reserva-barra` = 180 + borde + 12 px de aire (204 px + zona segura); el panel de chat y los detalles de la llamada usan la misma reserva. Tile del usuario, subtítulos, "buscando…" y aviso de tiempo van dentro del escenario, no contra la ventana. En escritorio la reserva es fija de 96 px.

## Decisiones

- **Constante `MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE = 2000`** (`src/scripts/salaDeVideollamada.js`). El reloj de 2 s arranca al unirse y corre en paralelo al `brain.iniciar`: Gaucho entra cuando pasaron los dos (nunca antes de los 2 s). Se prueba con timers falsos.
- **La cámara nunca se envía a ningún servidor.** Solo se muestra en la página (`<video>` local). Al unirse se suelta el micrófono de la vista previa; el grabador de turnos abre el suyo, con el dispositivo elegido (`obtenerIdDelMicrofono` en `grabadorDeTurnos.js`). Se agrega una línea al texto del consentimiento que lo aclara (el texto ya escrito no se toca).
- **Sin permisos o sin dispositivos** no bloquea: mensaje amable y se puede unir igual sin cámara (avatar con inicial) y/o sin micrófono (modo texto).
- **Fullscreen**: `requestFullscreen` sobre `#pagina-videollamada`, dentro del gesto del submit. Si no existe o falla, la sala igual ocupa toda la ventana por CSS (la sala es siempre `position: fixed; inset: 0`).
- **Sin batería**: la ruta `/videollamada/` no carga `easterEggs.js` ni el contenedor `#pantalla-sin-bateria`. Además `logicaDeEasterEggs.js` exporta `gauchoPuedeDormirse(fase)`: con cualquier fase de sala (`lobby`, `conectando`, `enLlamada`, `modoRespaldo`) devuelve `false`; así, aunque algún día se cargue el easter egg junto a una sala, no se duerme. `terminada` y "sin sala" (la página principal) sí pueden dormirlo.
- **Reparto de código**: `Entrevista.astro` queda con la invitación; la contratación está en `FormularioDeContratacion.astro`, que la sala muestra en la fase `terminada` (segunda tarjeta debajo de la despedida; la capa scrollea) (10/12/2026); la sala vive en `SalaDeVideollamada.astro`; `entrevista.js` sigue orquestando la llamada pero ya no se monta solo: lo monta `videollamadaPagina.js`, que también maneja cámara, selectores y pantalla completa y se engancha con el contrato de abajo.

## Contrato

- `dispositivosDeMedios.js` (sin DOM): `agruparDispositivos`, `elegirDispositivo`, `armarRestriccionesDeMedios`, `describirProblemaDeMedios`, `obtenerInicial`, `calcularNivelDeMicrofono`, `crearGestorDeMedios({ navegador })` (abre, cambia, apaga y suelta las pistas).
- `salaDeVideollamada.js` (sin DOM): `MILISEGUNDOS_HASTA_QUE_GAUCHO_SE_UNE`, `programarEntradaDeGaucho(alEntrar, { programar, cancelar })` (devuelve cómo cancelarla), `entrarEnPantallaCompleta(elemento)` / `salirDePantallaCompleta(documento)` (devuelven `true` o `false`, nunca tiran).
- `montarVideollamada({ ..., integracion })` en `entrevista.js`. `integracion` (todo opcional):
  - `alUnirse(datos)`: síncrono, dentro del gesto del submit (pantalla completa, soltar mic de la vista previa).
  - `microfonoInicialActivo()`: si es `false` la llamada arranca con el mic silenciado.
  - `obtenerIdDelMicrofono()`: dispositivo que abre el grabador.
  - `alVolverALaPrevia()`: tras colgar y tocar "Volver a llamar", o si falló la conexión (sale de pantalla completa y reabre la vista previa).
  - `alTerminarLaLlamada()`: apaga cámara y micrófono y sale de pantalla completa.
  - Devuelve `{ reabrirMicrofono }`, para cuando se cambia el micrófono en plena llamada.
- IDs que conserva `entrevista.js`: `#sala-videollamada` (con `data-fase`), `#formulario-lobby` (ahora vive en la pantalla previa), `#boton-microfono`, `#boton-colgar`, `#boton-volver`, `#panel-chat`, etc. Nuevos: `#pagina-videollamada`, `#video-previa`, `#video-del-usuario`, `#selector-camara`, `#selector-microfono`, `#boton-microfono-previa`, `#boton-camara-previa`, `#boton-camara`, `#boton-elegir-camara`, `#boton-elegir-microfono`.

## Accesibilidad

`aria-label` en cada botón; foco a lo primero de cada fase (previa: campo nombre; conectando: mensaje; en llamada: botón del micrófono; terminada: título); `Escape` cierra el chat; targets de 44 px; `prefers-reduced-motion`; mobile first.

## Pendiente

- Probar a mano en navegador con cámara y micrófono reales (permisos, cambio de dispositivo, pantalla completa en iOS Safari, que no la soporta en elementos que no son `<video>`: ahí queda el fallback por CSS).
- Probar a mano en un celular real que la pantalla no se apaga durante la llamada (ver "Pantalla prendida").
- El nivel del micrófono usa `AnalyserNode`; si el navegador no lo soporta, simplemente no se muestra.

## Pantalla prendida (Screen Wake Lock)

- Módulo `src/scripts/pantallaPrendida.js` (`crearPantallaPrendida({ navegador, documento })` y `faseNecesitaPantallaPrendida(fase)`), con tests en `tests/pantallaPrendida.test.mjs`.
- Cableado en `videollamadaPagina.js`: un `MutationObserver` sobre `data-fase` de `#sala-videollamada` (lo más simple: no hay que tocar `entrevista.js`). En `conectando`, `enLlamada` y `modoRespaldo` se llama a `mantener()`; en `lobby` y `terminada` (y al colgar, `alTerminarLaLlamada`, y en `pagehide`) a `soltar()`.
- El navegador libera el lock solo cuando la pestaña pasa a segundo plano; por eso `mantener()` escucha `visibilitychange` y lo vuelve a pedir al volver a ser visible (no se duplican pedidos). `soltar()` quita ese listener.
- Limitaciones: solo funciona en HTTPS o `localhost`; iOS Safari lo soporta desde 16.4. Si el navegador no lo soporta o el pedido falla (permiso, batería baja, pestaña oculta) no pasa nada: `mantener()` devuelve `false` y la llamada sigue normal.

## Fondos de Gaucho y ojos que titilan

El tile de Gaucho ya no usa una foto fija: `montarFondoDeLaSala` (`src/scripts/fondoDeLaSala.js`) elige al azar uno de 4 fondos (`src/data/fondosDeGaucho.js`), sin repetir el de la visita anterior, y sobre la imagen hay una capa `.ojos-de-gaucho` con dos luces rojas que solo titilan cuando Gaucho está pensando (`data-subestado="pensando"`; el parpadeo es un disco oscuro que tapa el LED, porque un resplandor no puede apagarlo) y el resto del tiempo quedan prendidas y brillando. Detalle y pendientes: [`specs/contextoYFondosDeGaucho.md`](contextoYFondosDeGaucho.md). Encuadres: apaisado recorta arriba/abajo (la cara queda dentro con `center 15%` a `center 35%` según el fondo), vertical recorta solo los costados (Gaucho está centrado).

Cada fondo tiene además su saludo propio: `entrevista.js` lo arma con `src/scripts/saludoDelFondo.js` y manda el `fondoId` en `POST /api/entrevista/iniciar` (textos en `src/compartido/textosDeLosFondos.js`; tests en `tests/saludoPorFondo.test.mjs`).

## Cambios sobre tests existentes

- `tests/fondosDeGaucho.test.mjs`: los `lugar` de uruguay ("Punta Tech ... caipirinha") y campera ("en la oficina de Paisanos, con campera de cuero y lentes") se alinearon con los textos aprobados; el assert "entrevista.js no menciona fondoId" pasó a "no importa el catálogo visual" porque ahora entrevista.js manda el id al backend.

- `tests/entrevistaVideollamada.test.mjs` y `tests/videollamadaPantallaCompleta.test.mjs`: el assert de `fotoDeLaVideollamada` pasó a `fondosDeGaucho` (la foto fija se reemplazó por el catálogo; lo prueba `tests/fondosDeGaucho.test.mjs`).

- `tests/webGaucho.test.mjs`: el test de la entrevista ahora pide que "Llamame" sea un `<a href="/videollamada/">` y que la página principal NO traiga "Ver mi CV", "Cortar" ni la sala (desde el 10/12/2026 el `<form>` de contratación se busca en `dist/videollamada/index.html`; el guardado en `localStorage` no cambió). El `cvFalso` salió del test "incluye el contenido real de Gaucho" y pasó a un test propio que lo busca en `dist/videollamada/index.html` (el CV falso ahora vive en la sala).
- `tests/entrevistaVideollamada.test.mjs`: los tests de markup leen `SalaDeVideollamada.astro` en vez de `Entrevista.astro` (la sala se mudó); "Llamame" se verifica en `Entrevista.astro`; el test de accesibilidad revisa todos los botones de la sala y no solo la franja entre "Llamame" y el cierre. Misma intención: sala completa, controles, formulario con consentimiento, chat, sin marcas, `aria-label` en todo botón, mobile first, paleta.
- `tests/entrevistaCableadoApiGaucho.test.mjs`: los tests del aviso del consentimiento y del indicador "buscando" leen `SalaDeVideollamada.astro`.
- `tests/animacionesYEasterEggs.test.mjs`, `entrevistaTurnosDeVoz.test.mjs` y `migracionAstro.test.mjs` no se tocaron y siguen pasando.

## Fixes de la sala (bugs vistos en llamada)

- Foto de Gaucho cortada: el `<img>` del tile usa `object-fit: cover` con `object-position: var(--encuadre-del-fondo)` (por defecto `center 25%`, definido en `.tile-gaucho`). Los ojos están a ~20-30% desde arriba: con cover un tile apaisado recorta de abajo y los ojos quedan dentro (16:9 muestra ~56% de la altura desde ~11%; 21:9 ~43% desde ~14%; en vertical solo se recortan los costados). Se eligió esto antes que `contain` + fondo desenfocado por ser más simple; cada fondo nuevo puede sobreescribir `--encuadre-del-fondo`.
- Miniatura fantasma al arrastrar: `draggable="false"` en las `<img>` de la sala, `-webkit-user-drag: none; user-select: none; pointer-events: none` en `.sala img` y `dragstart` con `preventDefault` en la sala.
- Menús de micrófono/cámara que no se cerraban: `decidirMenusACerrar(elementoClickeado, menus)` (pura, en `dispositivosDeMedios.js`) + listener `pointerdown` en `document`; no cierra si el clic cae dentro del menú o en su flechita (la flechita alterna sola); Escape cierra y devuelve el foco a la flechita; abrir uno cierra el otro (`alternarMenu`).
- Ícono de personas y reloj recortados: `top`/`right`/`left` con `max(margen, env(safe-area-inset-*) + 12px)` y contador del badge dentro del botón (`top: 4px; right: 4px`).
