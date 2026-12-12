# Entrevista y agenda de Gaucho (10/12/2026)

Pedido de Mavi: a Gaucho **lo entrevistan** (no entrevista él). Reemplaza la idea de "Gaucho te entrevista a vos".

## Texto de `#entrevista`
- Título: "Entrevistame, nomás." / "Preguntá sin vueltas."
- Bajada: "Arrimá una silla y largá las preguntas, paisano. Yo contesto la posta, aunque se me caliente la Raspberry."
- Revisar el resto de la web y el prompt: nada puede decir que Gaucho entrevista a la persona (reportar lo que haya en textos de la videollamada antes de reescribir su lógica).

## Tres botones
1. **Llamar ahora**: link a `/videollamada/`. Depende de la disponibilidad: si Gaucho está en otra llamada o tiene algo agendado en este momento, se ve deshabilitado, lo dice ("Estoy en una reunión") y ofrece programar.
2. **Programar reunión**: elige un turno libre del calendario.
3. **Contratar**: elige un día libre del calendario de Gaucho, empresa y rol.

## Tarjeta de videollamada en `#entrevista`
Que se entienda de un vistazo (celu primero) que ahí se hace una videollamada con Gaucho. Debajo del título y la bajada va una tarjeta oscura con pinta de llamada entrante:
- Pantalla: la foto `fotoDeLaLlamada` (`src/data/fotosDelEscenario.js`), con "Videollamada · 5 min", el indicador y el nombre "Gaucho". Tocarla lleva a la sala si está disponible; es un atajo para el dedo (fuera del teclado y del lector de pantalla).
- Indicador: punto que late con "En línea" o "En reunión" según `/api/agenda/estado`. Mientras no hay respuesta (o falla) no se muestra: nunca se afirma "En línea" sin saberlo.
- "Llamar ahora": botón grande rojo con ícono de cámara (SVG como máscara CSS). Debajo, "Programar reunión" y "Contratar".
- Con movimiento reducido el punto no late. Zonas de toque de 44 px o más.

## Elegir el turno (diálogos y fin de la llamada)
- Fila de días libres con scroll horizontal ("Jue 10 dic"). En una reunión, después aparece la grilla de horarios del día ("10:00"). En contratar se elige solo el día.
- Radios nativos estilados, zonas de 44 px, nada preseleccionado, y un resumen visible "Elegiste: ...".
- El botón de reservar solo se habilita con un turno elegido. Después de reservar hay que elegir otro.
- Al recargar la lista se conserva la elección si sigue libre (también tras un 409, que suelta la que ya ganaron).
- Código: `src/scripts/turnosPorDia.js` (agrupar por día, puro) y `selectorDeTurnos.js`.

## Reglas de la revisión
- Campo trampa lleno: 400 con mensaje genérico, nunca un "Listo" falso.
- "¿Tenés turno ahora?" solo aparece si el motivo es `reunion` (no durante otra llamada).
- El tope y la traba por email no distinguen mayúsculas.

## Calendario (base Postgres/Neon, es la única fuente)
- Hora de Argentina. Días hábiles (lunes a viernes). Se ofrecen los próximos 30 días, sin pasado.
- Reunión: turnos de 15 minutos entre las 10:00 y las 18:00.
- Contratación: ocupa la jornada entera (10:00 a 18:00).
- Nada se superpone: lo garantiza la base (restricción de exclusión), no solo el código. Un día contratado no tiene turnos y un día con reuniones no se puede contratar.
- Tope: 2 reservas futuras por email.
- Datos: tipo, inicio, fin, nombre, email, empresa, rol (solo contratación), consentimiento.

## API
- `GET /api/agenda/estado` → `{ disponibleAhora, motivo }`
- `GET /api/agenda/libres?tipo=reunion|contratacion` → `{ libres: [{ inicio, fin }] }`
- `POST /api/agenda/reservas` → 201 con la reserva; 400 datos inválidos; 409 horario tomado; 429 tope.
- Validaciones y límite de ritmo como en `/api/entrevista/*`.

## Contratar
- El formulario del final de la llamada usa la misma agenda (deja de ser solo `localStorage`).
- Al volver a abrir la web se ve para qué empresa, en qué rol y qué día arranca Gaucho.

## La reunión es una videollamada (agregado de Mavi, 10/12/2026)
- El botón sigue diciendo "Programar reunión"; el diálogo aclara que es una videollamada con Gaucho. El turno es de 15 minutos y cada llamada sigue durando hasta 5.
- Durante un turno solo puede **iniciar** una llamada quien lo reservó (mismo email, sin importar mayúsculas). Lo valida el servidor en `POST /api/entrevista/iniciar` (423 "Estoy en una reunión..."). Vale igual para el día contratado.
- Como el botón de la portada no sabe quién sos, cuando está deshabilitado por una reunión agendada aparece el link "¿Tenés turno ahora? Entrá a la sala"; el email se comprueba al entrar.
- El límite de llamadas por persona sigue valiendo para quien reservó. Una llamada ajena que empezó antes del turno (máximo 5 minutos) no se corta.
- La confirmación en pantalla dice día, hora (Argentina) y cómo entrar. No se mandan mails ni invitaciones.
- Si no se puede consultar la agenda al iniciar, la llamada sigue y se anota un aviso sin datos personales.

## Implementación
- Calendario puro y compartido: `src/compartido/calendarioDeGaucho.js` (Argentina = UTC-3 fijo; sin feriados; "30 días" cuenta hoy).
- Tabla `reservas`: `db/migraciones/005_agenda.sql`. El tope por email usa una traba (`pg_advisory_xact_lock`) en la misma transacción del alta.
- Servidor: `src/api/servicioDeAgenda.js`, `baseDeAgenda.js`, `dependenciasDeAgenda.js` y `src/pages/api/agenda/`. Límite por IP: 60 consultas por minuto y 10 intentos de reserva por hora.
- Navegador: `src/scripts/clienteDeAgenda.js`, `formularioDeAgenda.js`, `agendaEnLaPortada.js`, `contratacion.js` y `contratacionGuardada.js` (recordatorio en `localStorage` de lo ya confirmado por la base).
- Tests: `tests/agendaDeGaucho.test.mjs`.

## Si falla la base
"Llamar ahora" sigue habilitado (la sala ya valida). Programar y Contratar avisan con un mensaje amable en la voz de Gaucho; nunca simulan que se guardó.

## Cambios (Mavi, 10/12/2026)
- Contratar: la fecha (día, mes y año) se escribe a mano, hasta un año para adelante. Las reuniones siguen igual (30 días).
- Contratar: además de los roles de la lista se puede escribir otro ("Otro rol…").
