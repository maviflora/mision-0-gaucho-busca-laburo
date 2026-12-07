# Spec: videollamada con Gaucho

Fecha: 01/12/2026. Requisitos generales y backend: `specs/entrevistaVideollamada.md` y `specs/entrevistaBackend.md`. Este spec cubre la interfaz. Tests: `tests/entrevistaVideollamada.test.mjs`. Se resume en `specs/webGaucho.md` (sección "Videollamada con Gaucho").

## Objetivo

Reemplazar la llamada simulada de `#entrevista` por una experiencia de videollamada: el visitante deja sus datos, "entra" a una sala donde Gaucho ocupa todo el tile, y charla con él por voz o por texto durante hasta 5 minutos. La inspiración es una sala de videollamada genérica (fondo oscuro, tile centrado, barra inferior, panel lateral de mensajes); no se usan logos, nombres ni íconos de ninguna marca de terceros.

## Decisión: dentro de la sección, no ruta aparte (REEMPLAZADA el 06/12/2026)

> Actualización: la sala se mudó a la ruta `/videollamada/` en pantalla completa; `#entrevista` quedó como invitación. Ver `specs/videollamadaPantallaCompleta.md`. Lo que sigue es el texto original.

Vive en `#entrevista` (misma página). Motivos: el orden de secciones y los ids están fijados por los tests de `webGaucho.test.mjs`; no agrega una ruta ni toca `astro.config`/`package.json` (otro agente los está cambiando); y el botón "Llamame" del encabezado simplemente lleva al lobby. Si más adelante se quiere pantalla completa real, el componente se puede mover a `/entrevista` sin cambiar la lógica (todo está en `src/scripts/`).

## Máquina de estados (`src/scripts/estadoLlamada.js`, pura, sin DOM)

Fases: `lobby` -> `conectando` -> `enLlamada` <-> `modoRespaldo` -> `terminada` -> (`volverAlLobby`) `lobby`.
Subestados dentro de la llamada: `escuchando`, `pensando`, `hablando`.

| Evento | Efecto |
|---|---|
| `unirse` | lobby -> conectando |
| `conectado` | conectando -> enLlamada (escuchando) |
| `falloConexion` | conectando -> lobby con `error` |
| `escuchando` / `pensando` / `hablando` | cambia el subestado (solo con llamada activa) |
| `modoRespaldo` | enLlamada -> modoRespaldo (conserva el subestado) |
| `tick` | +1 s; aviso a los 30 s restantes; a los 300 s pasa a `terminada` con motivo `tiempo` |
| `colgar` | termina con motivo `colgo` |
| `volverAlLobby` | terminada -> estado inicial |
| `alternarMicrofono`, `alternarSubtitulos`, `mensaje` | mic, CC y transcripción |

Los eventos que no corresponden a la fase se ignoran. Constantes: `DURACION_MAXIMA_EN_SEGUNDOS = 300`, `SEGUNDOS_RESTANTES_PARA_AVISAR = 30`.

## Formulario del lobby

Nombre, email (formato válido), empresa, puesto y consentimiento (checkbox obligatorio). El consentimiento avisa que se guarda la transcripción y los datos, y que la voz la reconoce el navegador. `validarFormularioDelLobby` devuelve `{ valido, errores }`.

## Integración con el backend (`src/scripts/gauchoBrain.js`)

`crearGauchoBrain({ fetchImpl })` expone `iniciar(datos)`, `enviarMensaje(texto) -> { respuesta, modoRespaldo }`, `enviarTurnoDeVoz(audio)` (stream de eventos), `obtenerVozDeOracion(texto)` y `finalizar()`, contra `POST /api/entrevista/iniciar | mensaje | turno | voz | finalizar` (cuerpos en el comentario del archivo). Si la red o el servidor fallan tira un `ErrorDelBrain` con mensaje amable. Si el backend no responde, el lobby muestra ese error y la página no se rompe.

## Voz (`src/scripts/voz.js`)

`crearVoz({ ventana })`: `SpeechRecognition` en `es-AR` para escuchar y `speechSynthesis` para hablar. Es el **respaldo**: Gaucho habla con su voz real de la API (grabador de turnos + reproductor de oraciones) y este módulo se usa cuando esa API no está disponible. Si falta alguna de las dos funciones, `puedeEscuchar`/`puedeHablar` son `false`, la UI muestra un aviso en el chat y sigue por texto (simulando el tiempo de habla para el anillo).

## UI

- Tile: foto de la campera de cuero (`fotoDeLaVideollamada` en `src/data/fotosDelEscenario.js`, ya sincronizada por `sincronizarAssets.mjs`) a pantalla completa, nombre abajo a la izquierda, anillo que pulsa al hablar, subtítulos opcionales y aviso de tiempo.
- Barra inferior: reloj | sala `omnibot-5402`; centro: micrófono, cámara (deshabilitada, Gaucho no necesita verte), subtítulos CC, "Ver mi CV" (comparte el CV falso) y "Cortar"; derecha: info, personas (2) y chat.
- Panel "Mensajes en la llamada": aviso, lista (`aria-live`) que funciona como transcripción en vivo (voz y texto), campo "Enviar un mensaje" y botón de enviar. En celu es una hoja que cubre la sala; desde 760 px es un panel lateral.
- Estilos en `src/styles/videollamada.css` (mobile first, solo tokens de la paleta, `prefers-reduced-motion`). El fondo oscuro es `--gaucho-taller`.
- Accesibilidad: todo botón con `aria-label`, `aria-pressed`/`aria-expanded`, `role="status"` y `aria-live`, foco movido al cambiar de fase, Escape cierra el chat, targets de 44 px.

## Cambios sobre tests existentes

> 06/12/2026: con la mudanza a `/videollamada/` se adaptaron `webGaucho.test.mjs`, `entrevistaVideollamada.test.mjs` y `entrevistaCableadoApiGaucho.test.mjs` (detalle en `specs/videollamadaPantallaCompleta.md`). Lo que sigue es el texto original.

Ninguno: `webGaucho.test.mjs` sigue pidiendo "Llamame", "Ver mi CV", "Cortar", un `<form>` y el CV falso, y todos siguen en la sección. Cambió texto de pantalla: la etiqueta "Demo local, de acá no sale nada" pasó a "Videollamada de 5 minutos" porque ya no era cierta (ahora se guarda la transcripción).

## Pendiente

- Backend `/api/entrevista/*` (otro agente).
- Probar a mano en navegador real (Chrome para reconocimiento de voz) y celu.
- ~~Voz de Gaucho más allá de `speechSynthesis`~~: hecha, la voz real viene de la API de Gaucho (Sofi).


Actualización del 06/12/2026: Gaucho habla con la voz real de su API (grabador de turnos + reproductor de oraciones) y `speechSynthesis` queda como respaldo. Ver [`specs/entrevistaApiGaucho.md`](entrevistaApiGaucho.md).
