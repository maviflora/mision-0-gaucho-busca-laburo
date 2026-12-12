# Spec: la entrevista habla con la API de Gaucho (backend de Sofi)

Fecha: 06/12/2026. Pedido de Mavi: Sofi armó el backend real de Gaucho (transcripción, cerebro, memoria y la voz del robot). La videollamada pasa a usarlo en lugar de Gemini + el micrófono del navegador + `speechSynthesis`.

Documento de origen: [`docs/challenge-api.md`](../docs/challenge-api.md) (lo pasó Sofi; solo trae el marcador `<API_KEY>`, nunca la clave real). Este spec resume el contrato que necesitamos y decide cómo lo integramos.

## Por qué

- **La voz es la real.** La API devuelve la voz de Gaucho (espeak, la del robot) desde `/tts`. Ya no hace falta clonar ni diseñar una voz (ElevenLabs, Piper y los efectos quedan descartados).
- **La transcripción pasa al servidor.** Ya no dependemos de Web Speech API: la entrevista anda en cualquier navegador que pueda grabar audio.
- **Gaucho tiene cerebro propio.** Persona, memoria de la charla y búsquedas viven del lado de Sofi.

## Contrato de la API de Sofi (resumen)

Todas las llamadas llevan el header `X-Api-Key` (excepto `GET /`, health check). El valor de la clave **nunca** se escribe en el repo ni en los docs: vive en `GAUCHO_API_KEY`.

| Endpoint | Qué hace |
|---|---|
| `POST /audio/converse` | Multipart: `file` (WAV mono 16 kHz) e `idioma` (`es`). Responde un stream SSE con los eventos `transcript`, `sentence`, `sing`, `tool_start`, `error` y `done`. Descuenta **1 turno** del saldo, se entienda o no el audio. Manda `: ping` mientras procesa (se ignoran). |
| `POST /audio/process` | Lo mismo sin stream: `{transcription, response}`. No lo usamos. |
| `POST /tts` | `{text, speed?, pitch?}` (máx. 5000 caracteres) -> WAV. No descuenta turnos. |
| `POST /conversacion/reset` | Cierra la charla para que la próxima arranque de cero. |
| `GET /creditos` | `{activo, saldo, usados}`. Sin saldo, los turnos devuelven `402 {"error": "sin créditos"}`. |

## Supuestos (a confirmar con Sofi)

Estos puntos **dependen de respuestas de Sofi que Mavi todavía no tiene**. El spec arranca con el supuesto más conservador; si la respuesta es otra, se simplifica.

| # | Pregunta para Sofi | Supuesto de este spec |
|---|---|---|
| S1 | ¿Hay un id de sesión o una conversación por usuario, o la memoria es una sola global? | **Global.** Hay que dejar pasar una sola llamada por vez (ver requisito C1). |
| S2 | ¿Acepta audio en otro formato (webm/opus del navegador) o solo WAV mono 16 kHz? | **Solo WAV mono 16 kHz.** El navegador lo convierte (requisito B3). |
| S3 | ¿Se le puede pasar contexto (nombre y empresa de quien entrevista)? | **No.** Gaucho no sabe quién lo entrevista. |
| S4 | ¿Cuántos turnos pueden recargar y cuánto tarda en responder? | Saldo finito (287 al armar este spec). Tope de turnos propio (requisito D). |
| S5 | ¿`sing` trae solo la letra o también audio? | **Solo la letra:** se muestra en el chat y se dice con `/tts`. |
| S6 | ¿Hay límite de pedidos por minuto o de tamaño de audio? | Sin límite conocido: usamos los nuestros. |

## Decisiones de diseño

1. **Nuestras funciones hacen de intermediarias.** El navegador nunca habla con la API de Sofi ni ve la clave: llama a `/api/entrevista/turno` y `/api/entrevista/voz`, que agregan `X-Api-Key` en el servidor.
2. **Gemini no desaparece.** Se queda para dos cosas: el chat por **texto escrito** (la API de Sofi solo recibe audio) y la **extracción de la oferta** al finalizar. La API de Sofi se usa solo para los turnos de voz.
   - **Cambio del 08/12/2026:** el chat escrito también lo contesta la API de Sofi y Gemini queda de respaldo (ver T1 y T3 en `specs/contextoYFondosDeGaucho.md`).
3. **Plan B en dos escalones.** Si la API de Sofi no responde o no hay saldo, Gaucho pasa a modo respaldo (la excusa del personaje). La excusa se dice con `/tts` si se puede, y si no, con `speechSynthesis` del navegador (que queda como último recurso).
4. **Turno por turno, sin interrumpir.** La API no es streaming continuo. El micrófono se apaga mientras Gaucho habla, así no se escucha a sí mismo.
5. **Transcripciones en Neon.** Mientras reenviamos el stream, guardamos lo que dijo la persona (`transcript`) y lo que respondió Gaucho (`sentence`), igual que hoy. **El audio no se guarda**: se reenvía y se descarta.

## Flujo de un turno de voz

```
Navegador                         /api/entrevista/turno                  API de Sofi
 detecta que dejaste de hablar
 arma el WAV (mono, 16 kHz) ───►  valida entrevista, tope y cupo ───►   POST /audio/converse
                                  guarda 'transcript'              ◄─── SSE
 muestra tu frase en el chat ◄──  reenvía los eventos
 pide la voz de cada oración ───► /api/entrevista/voz  ─────────────►   POST /tts
 la reproduce en orden        ◄── WAV                              ◄─── WAV
 vuelve a escuchar
```

## Requisitos (verificables)

### A. Servidor: cliente de la API de Sofi
1. **A1.** Existe un cliente (`src/api/clienteGauchoApi.js`) con `converse`, `tts`, `reset` y `creditos`. Recibe `fetch`, la URL base y la clave **inyectados**, para testear con un servidor falso.
2. **A2.** Cada pedido lleva `X-Api-Key`. La clave jamás aparece en una respuesta, en un mensaje de error ni en un log.
3. **A3.** Existe un lector de SSE **compartido por el servidor y el navegador** (`src/compartido/eventosSse.js`) que parte el stream en eventos `{evento, datos}`, ignora los comentarios `: ping`, tolera cortes de chunk en mitad de una línea y descarta eventos con JSON roto sin tirar abajo el turno.
4. **A4.** Un `402` de la API se traduce a "sin créditos" (no a un error genérico) y activa el modo respaldo.
5. **A5.** Un timeout o un corte de la API activa el modo respaldo en vez de dejar la llamada colgada.

### B. Servidor: rutas y servicio
6. **B1.** `POST /api/entrevista/turno` (multipart: `entrevistaId` y `file`) valida la entrevista (existe, no terminó, dentro de los 5 minutos), el tamaño del audio y el tope de turnos, y reenvía el stream de eventos al navegador.
7. **B2.** `POST /api/entrevista/voz` (`{entrevistaId, texto}`) valida la entrevista, limita el texto (500 caracteres por oración) y devuelve el WAV de `/tts`.
8. **B3.** El audio recibido se valida como WAV mono de 16 kHz (cabecera) y se rechaza con 400 si no lo es, **antes** de gastar un turno.
9. **B4.** Cada `transcript` se guarda como mensaje del contratante y cada `sentence` como mensaje de Gaucho (una fila por oración), en orden. Un `error` de la API no guarda nada de Gaucho.
10. **B5.** `finalizar` llama a `/conversacion/reset` (si falla, la entrevista igual se cierra) y sigue extrayendo la oferta con Gemini.
11. **B6.** Las rutas son `prerender = false`; la lógica pura vive en `src/api/` y se testea sin Astro (igual que hoy).
12. **B7.** Los errores usan los mismos códigos de `specs/entrevistaBackend.md` (400, 404, 409, 410, 429, 503), más **423** si Gaucho está en otra llamada y **402** si no hay saldo.

### C. Una llamada a la vez (supuesto S1)
13. **C1.** Si hay otra entrevista sin terminar iniciada hace menos de 5 minutos, `iniciar` responde 423 con un mensaje amable ("Gaucho está en otra llamada, probá en unos minutos") y la UI lo muestra en el lobby.
14. **C2.** Antes de arrancar una llamada nueva, si la entrevista anterior venció sin cerrarse, se la cierra y se llama a `/conversacion/reset`, para que Gaucho no arrastre la charla.
15. **C3.** Si Sofi confirma que hay sesión por usuario, se saca este bloque y queda anotado acá.

### D. Turnos y cupo
16. **D1.** Tope de turnos de voz por llamada (`GAUCHO_MAX_TURNOS_POR_LLAMADA`, por defecto **20** desde el 08/12/2026). Al pasarlo, Gaucho se despide y la llamada cierra.
17. **D2.** Tope diario de turnos de voz (`GAUCHO_LIMITE_DIARIO_DE_TURNOS`, por defecto **100** desde el 08/12/2026), guardado en Neon (columna nueva en `uso_diario`).
18. **D3.** Antes de iniciar, se consulta `GET /creditos` (con caché corto). Si el saldo es menor a un mínimo, se avisa en el lobby y la llamada arranca en modo respaldo.
19. **D4.** El rate limit por IP existente se aplica también a `turno` y `voz`.
20. **D5.** El campo trampa anti-spam del lobby sigue funcionando.

### E. Navegador: grabar y reproducir
21. **E1.** Un grabador (`src/scripts/grabadorDeTurnos.js`) pide el micrófono, detecta cuándo empezó y terminó de hablar la persona (detector de silencio por energía) y entrega un WAV mono 16 kHz. Las partes puras (detección de silencio y codificación a WAV) se testean sin navegador.
22. **E2.** Un turno dura como máximo 15 segundos. Si no se detecta voz, no se manda nada (no se gasta turno).
23. **E3.** El micrófono se apaga mientras Gaucho habla y se vuelve a prender al terminar la última oración.
24. **E4.** Un reproductor (`src/scripts/reproductorDeOraciones.js`) mantiene una cola: pide el WAV de cada `sentence` apenas llega y los reproduce **en orden**, sin cortes entre una y otra.
25. **E5.** `tool_start` muestra "Gaucho está buscando algo…" mientras piensa. `sing` muestra la letra en el chat y la dice con `/tts`.
26. **E6.** El estado de la llamada pasa por `pensando` (hasta el primer audio), `hablando` (mientras suena) y `escuchando` (cola vacía y `done` recibido), como hoy.
27. **E7.** El chat por texto sigue andando (va a Gemini por `/api/entrevista/mensaje`) y la transcripción en vivo muestra también lo que se habló.
28. **E8.** Si el navegador no puede grabar (sin `getUserMedia` o sin permiso), se avisa y se sigue por texto.

### F. Privacidad
29. **F1.** El aviso del lobby aclara que **la voz se transcribe en un servidor externo** (el de Gaucho) y que de la charla se guarda **solo el texto**, no el audio.
30. **F2.** El audio no se guarda en Neon, ni en disco, ni en logs.

### G. Configuración y seguridad
31. **G1.** Variables nuevas: `GAUCHO_API_URL`, `GAUCHO_API_KEY`, `GAUCHO_MAX_TURNOS_POR_LLAMADA`, `GAUCHO_LIMITE_DIARIO_DE_TURNOS`. En `.env.example` van **solo los nombres**, sin valores. Mavi carga los valores en `.env` y en Vercel.
32. **G2.** Si falta `GAUCHO_API_URL` o `GAUCHO_API_KEY`, las rutas de voz responden 503 con un mensaje que nombra qué falta (nunca el valor) y la UI cae al modo respaldo.
33. **G3.** Los tests usan una clave falsa obvia (`clave-falsa-de-prueba`). Hay un test que recorre las respuestas y verifica que la clave no aparece.

## Archivos y dónde se modifica

Líneas de referencia tomadas del código al 06/12/2026 (pueden correrse mientras se implementa; cada cambio se va a marcar con su `archivo:línea` al hacerlo).

| Archivo | Cambio | Dónde |
|---|---|---|
| `src/api/clienteGauchoApi.js` | **Nuevo.** Cliente de la API de Sofi (A1, A2, A4, A5) | Archivo entero. Se modela igual que `src/api/clienteGemini.js:12` |
| `src/compartido/eventosSse.js` | **Nuevo.** Parser de SSE compartido (A3): lo usan el servidor (`src/api/clienteGauchoApi.js`, `src/api/respuestasHttp.js`) y el navegador (`src/scripts/gauchoBrain.js`). Reemplaza a los dos lectores que había (`lectorSse.js` y `lectorDeEventosSse.js`, ya borrados) | Archivo entero |
| `src/api/configuracion.js` | Variables nuevas y valores por defecto (G1, D1, D2) | Constantes junto a `:13-16` y lectura en `leerConfiguracion` (`:30`) |
| `src/api/dependenciasReales.js` | Conectar el cliente nuevo al servicio | `obtenerServicioDeEntrevista` (`:15`) |
| `src/api/servicioDeEntrevista.js` | Métodos `turnoDeVoz` y `voz`; chequeo de llamada ocupada en `iniciar`; `reset` en `finalizar` (B1-B5, C1, C2, D1-D3) | `iniciar` (`:120`), nuevos métodos junto a `enviarMensaje` (`:134-162`), `finalizar` (`:165-188`) |
| `src/api/baseDeDatos.js` | Consultas nuevas: entrevista activa, contador de turnos, turnos del día (C1, D1, D2) | Interfaz de la base (`:1-100`) |
| `src/api/respuestasHttp.js` | Ayudantes para responder stream y binario (hoy solo JSON) | `:1-40` |
| `db/migraciones/002_api_gaucho.sql` | **Nuevo.** Columna de turnos en `entrevistas` y de turnos de Gaucho en `uso_diario` | Archivo entero |
| `src/pages/api/entrevista/turno.js` | **Nuevo.** Ruta del turno de voz (B1) | Mismo molde que `mensaje.js:1-9` |
| `src/pages/api/entrevista/voz.js` | **Nuevo.** Ruta de la voz (B2) | Mismo molde que `mensaje.js:1-9` |
| `src/scripts/gauchoBrain.js` | Métodos `enviarTurnoDeVoz` y `obtenerVozDeOracion`; actualizar el comentario del contrato | Cabecera (`:1-5`) y objeto devuelto (`:39-61`) |
| `src/scripts/grabadorDeTurnos.js` | **Nuevo.** Micrófono, detector de silencio y codificador WAV (E1, E2, E8) | Archivo entero |
| `src/scripts/reproductorDeOraciones.js` | **Nuevo.** Cola de reproducción en orden (E4) | Archivo entero |
| `src/scripts/entrevista.js` | Usar grabador y reproductor en lugar de `voz.escuchar` y `voz.hablar` cuando hay API; dejar `voz` como último respaldo (E3, E5-E8) | Armado (`:26`), escuchar (`:163-169`), hablar (`:182-183`), responder (`:189-195`), cierre (`:222-223`), inicio (`:258-262`) |
| `src/scripts/voz.js` | Sin cambios de lógica: queda como respaldo | `:9` |
| `src/scripts/estadoLlamada.js` | Evento nuevo para "buscando" y mensaje de "Gaucho ocupado" | Reductor (`:62`) |
| `src/components/Entrevista.astro` | Aviso de privacidad del lobby (F1) e indicador de "buscando" | Texto del lobby y la zona de estado |
| `.env.example` | Nombres de las variables nuevas, sin valores (G1) | Final del archivo |
| `README.md` y `specs/entrevistaBackend.md`, `specs/entrevistaVideollamada.md`, `specs/videollamadaGaucho.md` | Referencia a este spec y a las variables nuevas | Secciones de la entrevista |
| `tests/helpers/servidorGauchoFalso.mjs` | **Nuevo.** Servidor HTTP falso que imita `/audio/converse` (SSE), `/tts`, `/conversacion/reset` y `/creditos` | Archivo entero |
| `tests/entrevistaApiGaucho.test.mjs` | **Nuevo.** Cliente, lector de SSE, servicio, rutas, tope, cupo, ocupado, clave que no se filtra (A, B, C, D, G) | Archivo entero |
| `tests/entrevistaTurnosDeVoz.test.mjs` | **Nuevo.** Silencio, WAV, cola de reproducción, estados y cableado de la UI (E, F) | Archivo entero |

## Tests (TDD)

Se escribe primero cada test y se lo ve fallar. Nada llama a la API real: se usa el servidor falso de `tests/helpers/servidorGauchoFalso.mjs` y dobles de prueba para el micrófono y el audio.

- `node --test tests/entrevistaApiGaucho.test.mjs`
- `node --test tests/entrevistaTurnosDeVoz.test.mjs`
- Al final, `npm test` completo (corre el build y toda la suite).

## Fases

1. **Servidor sin red real:** cliente, lector de SSE, servicio, rutas y migración, contra el servidor falso.
2. **Navegador sin audio real:** detector de silencio, codificador WAV, cola de reproducción y estados, con dobles de prueba.
3. **Cableado de la UI** y aviso de privacidad.
4. **Prueba real con la clave** (la carga Mavi en `.env`): un turno de punta a punta, controlando el saldo con `GET /creditos`. Esta fase gasta turnos reales.
5. **Ajustes** según lo que conteste Sofi (supuestos S1 a S6) y según cómo se sienta la latencia.

## Fuera de alcance

- Interrumpir a Gaucho mientras habla (la API es por turnos).
- Voz clonada o diseñada (ElevenLabs, Piper): ya no hace falta, la voz es la del robot.
- Pasarle a Gaucho el nombre y la empresa de quien lo entrevista (supuesto S3).
- Guardar el audio de las llamadas.
- Cobrar o limitar por usuario: solo los topes globales y por IP.

## Estado de la implementación (06/12/2026)

| Fase | Estado |
|---|---|
| 1. Servidor sin red real | **Hecha.** `tests/entrevistaApiGaucho.test.mjs` (53 tests al 06/12/2026, servidor falso). |
| 2. Navegador sin audio real | **Hecha.** `tests/entrevistaTurnosDeVoz.test.mjs` (44 tests al 06/12/2026, dobles de micrófono, audio y fetch). |
| 3. Cableado de la UI y aviso de privacidad | **Hecha.** `tests/entrevistaCableadoApiGaucho.test.mjs` (12 tests: despachador de eventos y textos). El cableado de `src/scripts/entrevista.js` **no tiene tests automáticos** (toca el DOM y el micrófono): se verifica a mano en el navegador. |
| 4. Prueba real con la clave | **Pendiente.** Hace falta que Mavi aplique la migración 002 y cargue `GAUCHO_API_URL` y `GAUCHO_API_KEY`. Gasta turnos reales. |
| 5. Ajustes según Sofi (S1 a S6) | **Pendiente.** Mavi le pregunta a Sofi más adelante. |

`npm test` completo al cerrar la fase 3: 301 tests ok, 0 fallas, 9 salteados (figuritas pausadas).

### Diferencias respecto de lo escrito arriba

- **Variable extra `GAUCHO_SALDO_MINIMO`** (por defecto 10): el saldo mínimo de D3 no tenía nombre en el spec.
- **`/api/entrevista/voz` responde 502** si `/tts` falla (no estaba en B7). La UI avisa una sola vez y la oración queda escrita en el chat.
- **Los topes (D1 y D2) salen como evento `respaldo`** dentro del stream, con motivos `tope_de_turnos` y `tope_diario`, y no gastan turno.
- **El 423 de "Gaucho ocupado"** es de mejor esfuerzo en Vercel con varias instancias; el control firme es la tabla `entrevistas`.
- **El grabador usa `ScriptProcessor`** (no `AudioWorklet`) para poder testearlo en Node. Valores iniciales del detector: umbral de energía 0,02, mínimo de voz 0,3 s y silencio final de 1,2 s; se ajustan con la prueba real (fase 4).
- **Hablar y escuchar son independientes** (`vozPorApi` y `grabadorActivo` en `entrevista.js`): si el visitante no da permiso del micrófono, Gaucho igual habla con su voz real y la charla sigue por texto.
- **Sin API de voz (503)**, la UI cae a la voz y al reconocimiento del navegador, como antes.
- **Sin créditos (402) llega como evento `respaldo`** (motivo `sin_creditos`) dentro del stream, no como HTTP 402: el servidor ya había abierto el stream cuando Sofi contestó.
- **El aviso de saldo bajo no se muestra en el lobby**: si el saldo está por debajo del mínimo, `iniciar` devuelve `modoRespaldo: true` y la llamada arranca directamente en respaldo (Gaucho entra con la excusa).
- **El 423 de `iniciar` (C1) solo corre si la otra llamada usó la voz** (`turnosDeVoz > 0`) y no está en modo respaldo; una llamada que va solo por texto no ocupa a Gaucho. Lo fino ("usó la voz hace poco") necesita una columna con la fecha del último turno: queda para cuando se aplique SQL.
- **El mensaje de "ocupado" lleva punto final** y, junto con los 5 minutos, vive en `src/compartido/constantesDeLlamada.js` (antes cada lado tenía su copia).

### Unificación del lector de SSE (06/12/2026)

Había dos lectores casi iguales (`src/api/lectorSse.js` en el servidor y `src/scripts/lectorDeEventosSse.js` en el navegador). Se reemplazaron por `src/compartido/eventosSse.js`, con sus propios tests en `tests/eventosSse.test.mjs` (13 tests; se movieron ahí los que estaban repartidos en `tests/entrevistaApiGaucho.test.mjs` y `tests/entrevistaTurnosDeVoz.test.mjs`). Mejora de paso: el lector del navegador perdía el último evento si el stream se cortaba sin la línea en blanco final; el unificado lo entrega (`parser.terminar()`).

## Plan de correcciones tras la revisión (06/12/2026)

Tres revisiones de solo lectura (servidor, navegador, docs) dieron la lista de abajo. Nada de esto está arreglado todavía. Se trabaja con TDD: primero el test que falla, después el arreglo. `src/scripts/entrevista.js` NO se parte; la lógica nueva va en funciones puras dentro de `estadoLlamada.js` y `despachadorDeTurno.js`, que sí se testean.

### Fase A. Navegador, bugs críticos (hacer primero)

**Hecha (06/12/2026).** A1: `procesarEventosDelTurno` devuelve `huboAudioParaDecir` (cuenta `sing`). A2: `decidirSiHayQueEscuchar` en `estadoLlamada.js`; la voz de la llamada se decide antes de `conectado` y se limpia al terminar. A3/A4: `decidirCierreDelTurno` en `despachadorDeTurno.js`; todo turno cierra con `marcarFin()`. A5: contador `numeroDeLlamada` en `entrevista.js` y `numeroDeIntentoDeInicio` en el grabador. Tests nuevos: 22 (suite: 328, 319 pasan, 0 fallan, 9 salteados).
| Id | Problema | Dónde | Arreglo |
|---|---|---|---|
| A1 | Un turno con `sing` y sin `sentence` abre el micrófono con la canción sonando y deja el estado trabado en "hablando" | `despachadorDeTurno.js:79-83`, `entrevista.js:315` | `sing` también cuenta como audio para decir (renombrar `huboOraciones`); test en el despachador |
| A2 | En la primera llamada (Chrome) corren a la vez SpeechRecognition y el grabador; `vozPorApi`/`grabadorActivo` sobreviven entre llamadas | `entrevista.js:102`, `219-231`, `380-381`, `409-412` | fijar `vozPorApi`/`grabadorActivo` antes de `conectado` y al volver al lobby; `voz.dejarDeEscuchar()` al activar el grabador; extraer `decidirSiHayQueEscuchar(...)` a `estadoLlamada.js` |
| A3 | Un corte o error de red a mitad del turno vuelve a "escuchando" con audio sonando y luego queda trabado | `entrevista.js:317-330` | en el catch, si hay cola: `reproductor.marcarFin()`; extraer `decidirCierreDelTurno(...)` |
| A4 | `respaldo` sin `excusa` deja "pensando" para siempre | `entrevista.js:302-312` | cerrar siempre con `marcarFin()` tras procesar los eventos |
| A5 | Cortar mientras sale el permiso del micrófono deja el micrófono abierto | `entrevista.js:351`, `412`, `grabadorDeTurnos.js:212-229` | contador de llamada tras cada `await`; flag `detenido` en `iniciar()` |

### Fase B. Navegador, importantes baratos

**Hecha (06/12/2026), salvo lo anotado.** Scroll solo con mensajes nuevos; respaldo con `speechSynthesis` ante 502/503 de `/voz` (`conRespaldoDeVozDelNavegador`); oraciones partidas con `ponerEnLaColaDeVoz`; "Volver a llamar" espera `finalizacionPendiente`; permiso de micrófono reevaluado en cada `iniciar` (cambio: `disponible` ya no pasa a false por un permiso negado) y distinguido por `error.name`; `AudioContext` se reanuda si está suspendido y hay un único `<audio>` desbloqueado en el submit; micrófono liberado si falla el contexto de audio; región `role="status"` (`#anuncio-de-llamada`). Sin probar en un navegador real: el desbloqueo de audio en Safari/iOS y el `resume()` solo tienen tests con dobles. Suite: 342 tests, 333 pasan, 0 fallan, 9 salteados.
- Scroll del chat vuelve al fondo en cada tick: `entrevista.js:141`, `173`. Mover solo si hubo mensajes nuevos.
- Si `/voz` da 503 o 502 no cae a `speechSynthesis`: `entrevista.js:112-116`, `330`. Decir el texto con `voz.hablar`.
- Oraciones `sentence` de más de 500 caracteres dan 400 en `/voz`: `entrevista.js:293-296`. Pasarlas por `partirLetraEnOraciones`.
- "Volver a llamar" enseguida da 423 contra uno mismo: `entrevista.js:352`, `442-448`. Esperar la promesa de `finalizar`.
- Permiso de micrófono denegado queda permanente: `grabadorDeTurnos.js:217-219`. Reevaluar en cada `iniciar` y distinguir `error.name`.
- AudioContext suspendido y autoplay en Safari/iOS: `grabadorDeTurnos.js:221`, `entrevista.js:28-37`. `resume()` y un único `<audio>` desbloqueado en el submit.
- Fuga del micrófono si falla `crearContextoDeAudio`: `grabadorDeTurnos.js:221-228`.
- Accesibilidad: región `role="status"` que anuncie el estado y la última frase de Gaucho (`Entrevista.astro:61-62,107,113`).

### Fase C. Servidor

**Hecha (06/12/2026), salvo lo anotado.** C1 WAV de 16 bits con bloque `data` y al menos 0,3 s (`validaciones.js`); C2 lista blanca de eventos y campos, y `error` genérico (`depurarEventoDeLaApi`); C3 `guardarMensaje` que falla no corta el turno y el `respaldo` sale igual aunque falle la base; C4 `AbortController` por turno (`converse({ señal })`, `eventos.cancelar()`, `cancel()` del lector SSE y de la respuesta HTTP); C5 candado con vencimiento de 90 s, que se toma antes de devolver el iterable; C6 el 423 solo si la otra llamada usó voz y no está en respaldo (un turno de una llamada en respaldo ni espera ni ocupa el candado); C7 `iniciar` da 423 con un turno en curso y `finalizar` deja el reset pendiente (`reseteoPendiente`); C8 tras un 402 el caché de créditos queda en 0. **Queda pendiente**, porque pide SQL: contadores atómicos y "una llamada a la vez" firme.
- WAV: exigir 16 bits, bloque `data` y duración mínima (~0,3 s): `validaciones.js:80-95`.
- Listas blancas de eventos de Sofi y `error` genérico hacia el navegador: `servicioDeEntrevista.js:251-260`.
- Falla de `guardarMensaje` a mitad del stream: `servicioDeEntrevista.js:254-267` (atrapar y seguir; emitir `respaldo` si corresponde).
- Abortar el pedido a Sofi cuando el cliente corta, con `AbortController`: `respuestasHttp.js:58`, `clienteGauchoApi.js:28,56-62`, `eventosSse.js` (hacer `cancel()` del lector).
- Candado de turno con vencimiento (~90 s): `servicioDeEntrevista.js:117,227,274`.
- El 423 solo si la otra entrevista usó voz hace poco, y nunca en modo respaldo: `servicioDeEntrevista.js:186-197,280-302`.
- `iniciar` y `finalizar` no deben actuar sobre un turno en curso: `servicioDeEntrevista.js:195-196,372`.
- Después de un 402, dejar el caché de créditos en 0: `servicioDeEntrevista.js:201-206`.
- Más tarde (piden SQL, junto con la migración): contadores atómicos y "una llamada a la vez" firme (`UPDATE ... WHERE turnos_de_voz < tope`, `INSERT ... WHERE NOT EXISTS`). **Hecho en la migración 003 (ver abajo).**

### Migración 003: turnos atómicos y una llamada a la vez firme (06/12/2026)

Archivo: `db/migraciones/003_turnos_atomicos.sql` (idempotente). **Escrita, testeada con dobles y ya aplicada a Neon** (con `node --env-file=.env scripts/migrar.mjs`). Tests: `tests/baseDeDatosAtomica.test.mjs` (SQL con un `sql` inyectado) y los de "003" en `tests/entrevistaApiGaucho.test.mjs`.

1. **Fecha del último turno de voz.** Columna `entrevistas.ultimo_turno_de_voz_en`. El 423 de `iniciar` (C1/C6) pasa de "usó la voz alguna vez" a "usó la voz hace menos de 2 minutos" (`MILISEGUNDOS_DE_VOZ_RECIENTE` en `servicioDeEntrevista.js`). Una llamada abierta pero callada hace más de 2 minutos ya no ocupa a Gaucho. El test C1 se ajustó a esa regla (de 4 minutos a 90 segundos).
2. **Contadores atómicos.** `sumarTurnoDeVozDeEntrevista(id, maximo, instante)` y `sumarTurnoDeGauchoDelDia(fecha, maximo)` devuelven `true`/`false`: un solo `UPDATE ... WHERE contador < tope RETURNING` (el diario es un upsert con `WHERE` en el `DO UPDATE`). Si el tope se agotó entre la lectura y la cuenta, el turno sale como `respaldo` (`tope_diario` o `tope_de_turnos`) sin llamar a la API. Se cuenta primero el diario; en una carrera muy rara se puede gastar un turno diario de más si falla el de la llamada.
3. **Una llamada a la vez firme.** `crearEntrevista({ ..., exigirGauchoLibreDesde })` inserta contratante y entrevista en UNA sentencia con `NOT EXISTS` (ninguna llamada abierta, fuera de respaldo, con voz desde esa fecha); si Gaucho está ocupado no inserta y `iniciar` da 423. Se eligió `NOT EXISTS` y no un índice único parcial porque "ocupado" depende del reloj y un índice no puede usar `now()`. Límite conocido: en `READ COMMITTED` dos altas exactamente simultáneas todavía podrían pasar las dos; el candado del turno (90 s) sigue en memoria de cada instancia.

### Fase D. Docs y repo

**Hecha (06/12/2026), salvo lo anotado.** `exports/` en `.gitignore`; conteos de tests corregidos; "Diferencias" ampliado; comandos de los tests nuevos en el README; comentarios de `GAUCHO_API_URL` y `GAUCHO_API_KEY` en `.env.example` (sin valores); constantes compartidas en `src/compartido/constantesDeLlamada.js`. **Pendiente de tu OK**: los textos desactualizados de Mavi (lista abajo), que no se tocaron.
- Agregar `exports/` a `.gitignore` (75 MB, no subir). No usar `git add -A`.
- Corregir en este spec los números de tests (dice 43/42; el conteo da 39/38) verificando con la suite.
- Documentar en "Diferencias": 402 llega como evento `respaldo` (no como HTTP 402) y el aviso de saldo bajo no se muestra en el lobby, la llamada arranca en respaldo.
- Textos de Mavi desactualizados, preguntar antes de editar: `README.md:63,119`, `specs/videollamadaGaucho.md:38,42,60`, `specs/entrevistaVideollamada.md:8,23,82,89`.
- Sumar al README los comandos `node --test` de los 4 archivos de tests nuevos.
- Menores: unificar `MENSAJE_DE_GAUCHO_OCUPADO` y los 5 minutos en `src/compartido/`; comentar `GAUCHO_API_URL`/`GAUCHO_API_KEY` en `.env.example`.
- NO borrar `figuritas.js` ni `vistoEn.js` (los exigen tests).

### Pendientes que no son código
Aplicar la migración 002 a Neon (`node --env-file=.env scripts/migrar.mjs`) con el OK de Mavi, commitear sin `exports/`, cargar `GAUCHO_API_URL` y `GAUCHO_API_KEY` cuando Sofi las pase, prueba real de la fase 4, y las preguntas S1 a S6 a Sofi.

## Contexto de la llamada y fondo (06/12/2026)

Implementado (detalle en `specs/contextoYFondosDeGaucho.md`, C1 a C3, T2 y F2). Como la API de Sofi no acepta contexto, `iniciar` hace un **turno de contexto invisible**: texto de `construirContextoDeLlamada` -> `/tts` -> `convertirWavAMono16k` -> `/audio/converse`, con la respuesta descartada. **Cuesta 1 turno de voz** (suma al tope diario y al de la llamada y Sofi lo descuenta del saldo real). Se apaga con la variable de entorno `GAUCHO_ENVIAR_CONTEXTO=false`. Nunca bloquea `iniciar`: si algo falla (incluido el 402) se anota en el log sin datos personales y la llamada sigue sin contexto. Migración 004: `entrevistas.fondo_id`.

### Audio en iOS (12/12/2026)

La voz de Gaucho no sonaba en iPhone. El desbloqueo existía pero era frágil (silencio de 10 ms) y un `play()` bloqueado se perdía en silencio. Ahora vive en `src/scripts/audioDeLaLlamada.js` (tests: `tests/audioDeLaLlamada.test.mjs`): silencio de 100 ms más `AudioContext.resume()` dentro del submit de "Unirse", un único `<audio>` con `playsinline`, y si `play()` da `NotAllowedError` se abre el chat con un botón "Activar sonido" que reintenta la oración dentro de ese toque. Sin probar en un iPhone real.

#### Audio en iOS, segunda vuelta (12/12/2026)

El primer arreglo no alcanzó (no se vio ni el aviso). Se atacan las causas probables restantes:

1. **Formato del WAV.** `/tts` puede devolver WAV float de 32 bits o con el largo de datos en 0 / 0xFFFFFFFF (stream), que Safari/iOS no reproduce. `servicio.voz` pasa el audio por `normalizarWavParaNavegador` (`src/api/audioWav.js`): lo deja PCM de 16 bits con cabecera coherente (mismos canales y frecuencia); si ya está bien o no se puede interpretar, devuelve los mismos bytes. Tests: `tests/audioWav.test.mjs`.
2. **Ruteo con el micrófono abierto.** Con `getUserMedia` activo iOS usa `play-and-record` y la voz sale baja por el auricular. Mientras suena Gaucho se pone `navigator.audioSession.type = 'playback'` (si existe) y al terminar se restaura. El micrófono ya se ignora mientras Gaucho habla (`grabador.pausar`).
3. **`<audio>`.** Reutilizado, colgado (oculto) del body, `playsInline`, `preload='auto'`, `volume=1`, `muted=false`. El desbloqueo corre en el submit antes de cualquier `await` (`entrevista.js`, handler de `submit`).
4. **Diagnóstico visible.** Todo intento de sonar informa `{etapa, resultado, nombre, mensaje, codigoDeError, bytes, tipo, duracion, sesion}` (`alDiagnosticar`). Los fallos se muestran en el chat como mensaje de sistema (máx. 3 por llamada); con `/videollamada/?debug=1` se muestran todos, también los que andan bien.

## Diagnóstico del modo respaldo en producción

- `ErrorDeGauchoApi.estadoHttp` guarda el status HTTP numérico de Sofi (null si no hubo respuesta: red, timeout o corte). Nunca cuerpo, URL ni clave.
- `cerrarEnModoRespaldo` (servicioDeEntrevista.js) registra con `registrarAviso` una línea `[entrevista] Turno de voz en modo respaldo (motivo: X, status N)`; se ve en los logs de Vercel.
- El grabador (grabadorDeTurnos.js) no entrega turnos de menos de 0,3 s de audio (el servidor los rechaza con 400).
- Sofi responde 200 con un evento `error` (no un HTTP de falla) ante silencio puro o audio mal rotulado, y eso NO dispara el respaldo: el respaldo en producción viene de HTTP no 2xx, timeout o stream cortado sin `done`.
