# Contexto de la llamada, fondos de videollamada y ojos que titilan (06/12/2026)

Pedido de Mavi (puntos 1, 4, 5 y 6 de su mensaje del 06/12/2026). El punto 2 (agendar una llamada en Google Calendar) va en un spec aparte, porque es independiente. El punto 3 (Gaucho atiende una sola llamada a la vez) ya quedó anotado en `docs/notasDeMavi.md`, tabla "PENDIENTE DEL BRIEF".

**Estado: IMPLEMENTADO PARCIALMENTE (06/12/2026).** Hecho: catálogo de 4 fondos, elección al azar sin repetir (F1, F3 y la parte de navegador de F2) y capa de ojos que titilan (O1, O2). **Backend hecho (06/12/2026): C1, C2, C3, T2 y la parte servidor de F2 (validación del `fondoId`, migración 004).** T1 y T3 (chat de texto por la API de Gaucho) hechos el 08/12/2026, ver "Chat escrito por la API de Gaucho". Falta: que el front mande el `fondoId`, el saludo propio de cada fondo (U1) y verificar a mano los resplandores en el navegador.

### Lo implementado

- **Catálogo** (`src/data/fondosDeGaucho.js`): `uruguay`, `oficina`, `sierras` y `campera`. Cambios de pedido sobre el borrador: se sumó `campera` (la foto real con campera de cuero y lentes oscuros, lugar "en un sótano, con campera de cuero") y `oficina` usa la foto real `gaucho_robot_cartel_neon_paisanos_bandera.png` (7424x6552, ~62 MB, upscale intencional) en vez de `gaucho_fondo_oficina.png`, que queda en `assets/Gaucho/fondosVideollamada/` sin usar. Cada fondo trae `encuadre` (object-position), `tamanoDeLaImagen`, `ojos` (% de la imagen) y `radioDeLaLuz` (% del ancho; en la campera es más chico porque los ojos están detrás de los lentes).
- **Elegir y montar** (`src/scripts/fondoDeLaSala.js`): `elegirFondo({fondos, idAnterior, azar})` (pura), la visita anterior en `localStorage` (`gaucho:fondoDeLaVisitaAnterior`, con try/catch), `calcularPosicionEnElTile` y `calcularAnchoDeLaImagenEnElTile` (puras, consideran `object-fit: cover` y el encuadre) y `montarFondoDeLaSala` (pone `src`, `alt` y `--encuadre-del-fondo` y reubica las luces con `ResizeObserver`). Se llama desde `videollamadaPagina.js`.
- **Ojos** (`SalaDeVideollamada.astro`, `videollamada.css`): capa `.ojos-de-gaucho` con dos `.luz-del-ojo`, cada una con `::before` (halo rojo fijo, `--gaucho-rojo-ojos`) y `::after` (disco oscuro `--gaucho-taller`, opacidad 0 por defecto). Solo `pensando` titila (`titilar-pensando`, 1.2 s): el disco aparece (0.9) y desaparece. **Por qué un disco oscuro y no un resplandor:** parpadear es apagar el LED un instante, y un resplandor (`mix-blend-mode: screen`) solo suma luz: no puede apagar el LED de la foto, que ya está al máximo (la primera versión corría pero era invisible). Escuchando y hablando quedan prendidos y fijos; `prefers-reduced-motion` deja el disco en 0; fuera de llamada la capa no se ve. Verificado en el navegador (sierras, campera, vista angosta): con el disco el ojo se ve apagado, sin disco encendido.
- **Assets**: `scripts/sincronizarAssets.mjs` publica `Gaucho/fondosVideollamada` sin `referencias/`.
- **Tests**: `tests/fondosDeGaucho.test.mjs`. `fotoDeLaVideollamada` se eliminó de `fotosDelEscenario.js` (nadie más la usaba) y se adaptaron dos asserts en `entrevistaVideollamada.test.mjs` y `videollamadaPantallaCompleta.test.mjs`, que pedían esa constante.

### Pendiente de lo implementado

- (Actualizado) El `fondoId` ya sale del navegador en `POST /api/entrevista/iniciar`; ver "Estado lado navegador" más abajo.
- HECHO: el fondo `oficina` sirve `assets/Gaucho/fondosVideollamada/gaucho_fondo_oficina_web.jpg` (1600x1412, JPEG calidad 85, ~208 KB; el original de ~62 MB queda intacto). Se genera con `python scripts/generarCopiasLivianas.py` (Pillow). Misma proporción que el original, así que `ojos` y `radioDeLaLuz` no cambian; `tamanoDeLaImagen` es el de la copia. Test: `tests/imagenesLivianasParaLaWeb.test.mjs`.
- HECHO: el original de 62 MB queda solo en el repo (no se copia a `public/assets/`, ver `scripts/sincronizarAssets.mjs`); la web sirve copias livianas.
- Mirar a mano en navegador, en desktop y celu, cómo se ven los resplandores sobre los ojos en los 4 fondos (en la campera, que no desborden los lentes) y ajustar `radioDeLaLuz` y `ojos` si hace falta.
- `gaucho_fondo_oficina.png` (generado por Codex) quedó sin usar; se publica igual con la carpeta.

### Backend implementado (06/12/2026)

- **F2:** `validarFondoId` (`src/api/validaciones.js`) normaliza el `fondoId` de `POST /api/entrevista/iniciar` contra `TEXTOS_DE_LOS_FONDOS`; ausente o desconocido cae a `ID_DEL_FONDO_POR_DEFECTO` (`oficina`), nunca es error. Se guarda en `entrevistas.fondo_id` (migración `db/migraciones/004_fondo_de_la_entrevista.sql`, `DEFAULT 'oficina'`; se aplica con `node --env-file=.env scripts/migrar.mjs` ANTES de desplegar, porque el alta ya escribe esa columna).
- **C1:** `construirContextoDeLlamada({nombre, empresa, puesto, contextoDelFondo})` (`src/api/contextoDeLlamada.js`), pura. Una sola línea, sin email, nombre/empresa/puesto limpiados de símbolos y recortados a 80 caracteres (freno contra inyección de instrucciones).
- **T2:** `convertirWavAMono16k` (`src/api/audioWav.js`): PCM de 8 o 16 bits, cualquier cantidad de canales (se promedian) y de frecuencia (interpolación lineal a 16 kHz); acepta bloques extra (LIST); formatos no soportados o bytes inválidos lanzan `ErrorDeAudioWav`.
- **C2:** `enviarContextoInvisibleAGaucho` en `servicioDeEntrevista.js` (llamada desde `iniciar`, después de crear la entrevista y si no arrancó sin saldo). Toma el candado de "un turno a la vez", tiene tope de 15 s (`MILISEGUNDOS_MAXIMOS_DEL_TURNO_DE_CONTEXTO`, que aborta el pedido a Sofi), descarta el stream y nunca rompe `iniciar` (cualquier falla va al log solo con paso y motivo). **Cuesta 1 turno de voz** (tope diario, tope por llamada y saldo real de Sofi); se cuenta recién cuando se manda a `/converse` (si falla `/tts` o la conversión no se gasta nada). Se apaga con `GAUCHO_ENVIAR_CONTEXTO=false` (por defecto encendido). Consecuencia: `iniciar` tarda lo que tarde ese turno (tts + converse), hasta 15 s.
- **C3:** `enviarMensaje` arma `instruccionDeSistema` como el prompt de Gaucho + el contexto de C1 (con el fondo guardado en la entrevista).
- **Tests:** `tests/contextoDeLlamada.test.mjs`, `tests/audioWav.test.mjs`, y las secciones nuevas de `tests/entrevistaApiGaucho.test.mjs` y `tests/baseDeDatosAtomica.test.mjs`. Todo con fakes: **no se probó con la API real de Sofi** (formato real del WAV de `/tts`, latencia del turno, si `/converse` acepta ese audio, el descuento real de saldo).

## Problema

1. Hoy el saludo con el nombre y la empresa lo arma el navegador con un texto fijo (`src/scripts/entrevista.js:467`). Ni la API de voz de Sofi ni Gemini reciben nombre, empresa, puesto ni dónde está Gaucho: después del saludo, Gaucho no sabe con quién habla.
2. El tile de la videollamada es una sola foto fija (`fotoDeLaVideollamada` en `src/data/fotosDelEscenario.js:39`).
3. El chat de texto responde solo con Gemini; la API de Gaucho (el cerebro real) solo se usa para voz.

## Requisitos

| Id | Requisito | Dónde |
|---|---|---|
| F1 | **Catálogo de 3 fondos.** Cada uno tiene: `id`, `lugar` (frase que entiende Gaucho, por ejemplo "en la playa de Uruguay"), imagen, texto alternativo, posición de los ojos y saludo propio | `src/data/fondosDeGaucho.js` (nuevo) |
| F2 | **Elegir fondo** al azar al abrir la llamada, sin repetir el de la visita anterior si se puede. El `fondoId` viaja en `POST /api/entrevista/iniciar`, se valida contra el catálogo (un id desconocido cae al fondo por defecto) y se guarda en la entrevista | `elegirFondo` (función pura), `validaciones.js`, migración 004 |
| F3 | **El tile muestra el fondo elegido** en lugar de la foto fija, y el texto alternativo cambia con él | `Entrevista.astro`, `entrevista.js` |
| O1 | **Ojos que titilan** en todos los fondos: capa separada sobre la imagen, ubicada por porcentajes según el fondo. **solo `pensando` titila** (lo único que se sabe del Gaucho real, dato de Mavi 06/12/2026); el resto del tiempo quedan prendidos y brillando fijos. Antes este borrador proponía también titilar al hablar: era una invención y se sacó | `videollamada.css`, capa `.ojos-de-gaucho` |
| O2 | Con `prefers-reduced-motion: reduce` los ojos no titilan (quedan encendidos y fijos) | `videollamada.css` |
| U1 | **Fondo de Uruguay:** Gaucho en bikini con una caipiriña en la mano. Al conectar pide perdón y explica que lo agarraste tomando una caipiriña (texto en "Saludos", más abajo) | `fondosDeGaucho.js`, imagen generada por Codex |
| C1 | **`construirContextoDeLlamada({nombre, empresa, puesto, lugar})`**: función pura que arma el texto de contexto. Es la única fuente: la usan Gemini (C3), el turno de contexto (C2) y el saludo | `src/api/contextoDeLlamada.js` (nuevo) |
| C2 | **Turno de contexto invisible a la API de Gaucho.** Al iniciar, se pasa el texto de C1 por `/tts` y el WAV resultante a `/audio/converse`; la respuesta se **descarta** (no se muestra ni se guarda). Si falla, la llamada sigue igual sin contexto (nunca bloquea). Cuenta como un turno de voz en los topes diario y por llamada | `servicioDeEntrevista.js` (`iniciar`) |
| C3 | **Gemini también recibe el contexto:** el prompt de sistema se arma con el bloque de C1 al final | `servicioDeEntrevista.js` (`enviarMensaje`) |
| T1 | **Chat de texto con la API de Gaucho primero.** Cadena: (1) texto → `/tts` → WAV mono 16 kHz → `/audio/converse`; (2) si falla, no hay saldo o Gaucho está ocupado, Gemini; (3) si Gemini falla, la excusa del personaje. Los eventos `sentence` se juntan en una sola respuesta de texto | `servicioDeEntrevista.js` (`enviarMensaje`) |
| T2 | **Convertir el WAV de `/tts` a mono 16 kHz** si viene en otro formato (`/converse` lo exige) | `src/api/audioWav.js` (nuevo, función pura `convertirWavAMono16k`) |
| T3 | El texto escrito pasa por el mismo candado de "una sola llamada a la vez" y descuenta turnos de los mismos topes que la voz | `servicioDeEntrevista.js` |

## Decisiones

- **Una sola fuente de contexto (C1).** Gemini, el turno invisible y el saludo leen el mismo texto, así no se desincronizan.
- **El turno de contexto nunca bloquea la llamada.** Si `/tts` o `/converse` fallan, se sigue sin contexto y se anota en el log sin datos personales.
- **Los ojos son una capa CSS, no parte de la foto.** Así titilan igual en los 3 fondos. Cada fondo trae las coordenadas de sus ojos en porcentajes (`x`, `y`, `ancho`). La forma exacta de la luz (LED, brillo, párpado) se define mirando la imagen final. Si no queda bien, el plan B es pedirle a Codex una variante "ojos cerrados" de cada fondo y hacer un fundido entre las dos.
- **Las imágenes las genera Codex** desde su terminal de Orca, con los prompts y el contexto que le mande este chat (regla del CLAUDE.md). El HTML y el CSS los hace Claude.
- **Ortografía:** el texto del personaje usa "caipiriña" (como se escribe en español); Mavi escribió "caiprinha" en su pedido.

## Contexto distinto por fondo en el primer post a la API (pedido de Mavi, 06/12/2026)

Cada fondo le pasa a Gaucho un contexto propio en el **primer post** que se hace a la API al iniciar la llamada (el turno de contexto C2 y el bloque de contexto que lee Gemini, C3), para que sepa dónde está y se comporte acorde a ese lugar.

- El catálogo (`src/data/fondosDeGaucho.js`) trae por fondo el `id` y el `lugar`, y se suma un campo con el contexto propio de ese fondo (qué está pasando en la escena, el clima y cómo se comporta Gaucho ahí). `construirContextoDeLlamada` (C1) lo incluye junto con nombre, empresa y puesto.
- Fondos: `uruguay` (en la playa tomando una caipiriña), `oficina` (en la oficina de Paisanos, con el cartel de neón), `sierras` (en la Cascada del Indio, Sierras de Córdoba) y `campera` (con su campera de cuero y lentes oscuros).
- El `fondoId` viaja en `POST /api/entrevista/iniciar` (F2), se valida contra el catálogo y un id desconocido cae al fondo por defecto.
- **Estado lado navegador (F2 y saludos): IMPLEMENTADO (06/12/2026).** `entrevista.js` lee el fondo de `tile.dataset.fondo` (lo deja `montarFondoDeLaSala`; un id ausente o desconocido cae a `ID_DEL_FONDO_POR_DEFECTO`), dice el saludo del fondo (`armarSaludoParaElFondo` en `src/scripts/saludoDelFondo.js`, reemplaza `{nombre}` y `{empresa}`; sin empresa saca esa oración, sin nombre saca el nombre y su coma) y `gauchoBrain.iniciar` manda `fondoId` en el body de `POST /api/entrevista/iniciar`. Solo viaja el id: el texto del contexto lo arma el servidor desde `src/compartido/textosDeLosFondos.js` (fuente única; `src/data/fondosDeGaucho.js` la re-exporta y sus `lugar` son coherentes con esos textos). Tests: `tests/saludoPorFondo.test.mjs`. Falta el lado servidor (validar `fondoId`, guardarlo, armar el contexto).

## Textos aprobados de cada fondo (Mavi, 06/12/2026, tal cual los escribió)

Fuente única en código: `src/compartido/textosDeLosFondos.js` (saludo y contexto por fondo). Ahí solo se corrigieron tildes y la ñ; acá quedan los originales.

- **Uruguay.** Saludo: "Hola, (nombre)! Disculpame, justo me agarraste tomando una caipirinha aca en la playa aca en punta Tech, Uruguay. Contame sobre (empresa)". Contexto: "esta en la casa de punta tech de paisanos, que es un evaento de tecnologia en uruguay, esta tomando una caipi en la playa y tiene puesto un bikini de uruguay".
- **Oficina.** Saludo: "Hola, soy Gaucho! Te hablo desde la ofi de Paisanos". Contexto: "esta en la ofi de paisanos".
- **Sierras.** Saludo: "Hola boludo! Ando de vacaciones por las sierras de Cordoba, estoy aca por la cascada del Indio, deci que justo me agarraste con senial!". Contexto: "literalmente lo que dice el mensaje".
- **Campera de cuero.** "Lo dejamos ser" (el saludo de siempre, sin cambios); solo se aclara en el contexto que "tiene puesta la campera de cuero, unos lentes, y esta en la ofi de paisanos".

Pendiente de confirmar con Mavi: que la ortografía corregida (tildes, ñ, "evento") le sirva tal como quedó en el código.

## Saludos (borrador, para que Mavi los apruebe o los cambie)

> **Obsoleto (06/12/2026):** estos borradores los reemplazan los textos que escribió Mavi, en la sección "Textos aprobados de cada fondo" (más arriba). Se dejan como historial.

- Oficina: "Buenas, {nombre}. Soy Gaucho, el Omnibot 5402. Contame qué laburo tenés en {empresa}."
- Uruguay: "¡Uy, perdón, {nombre}! Me agarraste en plena caipiriña en Uruguay, justo en bikini… Dame un segundo que me compongo. Soy Gaucho, el Omnibot 5402. ¿Qué laburo tenés en {empresa}?"
- El saludo del tercer fondo sale de su `lugar` y se define cuando se confirme cuál es.

## Preguntas abiertas

| Id | Pregunta | Quién la responde |
|---|---|---|
| P1 | ¿Cuáles son los otros dos fondos? Propuesta: oficina y taller (con fierros y una Raspberry). Uruguay queda fijo | Mavi |
| P2 | ¿La API de Sofi tiene un endpoint de texto o un campo de contexto por llamada? Si lo tiene, reemplaza C2 y T1 y es más simple | Mavi (preguntarle a Sofi) |
| P3 | ¿Qué formato tiene el WAV que devuelve `/tts` (canales y frecuencia)? Define cuánto trabajo es T2 | se mide con una llamada real |
| P4 | ¿Cómo son los ojos de Gaucho en la foto (LED, pantalla)? Define cómo titilan | se ve con las imágenes de Codex |

## Orden de trabajo (cuando Mavi apruebe)

1. **Tests primero** (TDD), uno por pieza: `elegirFondo`, validación de `fondoId`, `construirContextoDeLlamada`, `convertirWavAMono16k`, la cadena de respaldo de texto (Gaucho → Gemini → excusa) y que el turno de contexto fallado no bloquee `iniciar`.
2. **Codex** genera las 3 imágenes (en paralelo con los tests): prompts con la paleta y la guía de Gaucho (`docs/`).
3. **Backend** (un subagente): `contextoDeLlamada.js`, `audioWav.js`, cambios en `servicioDeEntrevista.js`, `validaciones.js`, `baseDeDatos.js` y la migración 004.
4. **Front** (otro subagente, archivos distintos): `fondosDeGaucho.js`, `Entrevista.astro`, `entrevista.js`, `videollamada.css` (ojos).
5. El chat principal integra, corre la suite completa una vez y actualiza `README.md` y este spec con el estado.

## Archivos que se van a tocar

Nuevos: `src/data/fondosDeGaucho.js`, `src/api/contextoDeLlamada.js`, `src/api/audioWav.js`, `db/migraciones/004_fondo_de_la_entrevista.sql`, `tests/contextoYFondos.test.mjs`, tres imágenes de fondo en `public/assets/Gaucho/`.
Modificados: `src/api/servicioDeEntrevista.js`, `src/api/validaciones.js`, `src/api/baseDeDatos.js`, `src/components/Entrevista.astro`, `src/scripts/entrevista.js`, `src/styles/videollamada.css`, `README.md`.

## Estado

Backend de C1, C2, C3, T2 y F2 implementado con tests (06/12/2026). T1 y T3 implementados con tests (08/12/2026).

## Chat escrito por la API de Gaucho (T1 y T3, 08/12/2026)

- **Cadena** (`enviarMensaje` y `pedirRespuestaEscritaAGaucho` en `src/api/servicioDeEntrevista.js`): texto -> `/tts` -> mono 16 kHz -> `/audio/converse`; los eventos `sentence` y `sing` se juntan en una respuesta. Si no, Gemini; si Gemini falla, la excusa (único caso con `modoRespaldo: true`, que hace cortar a Gaucho).
- **Cae a Gemini** (sin error ni corte): sin cliente configurado, otro turno en curso, saldo bajo o 402, tope diario o por llamada agotado, ritmo superado, falla de `/tts`, conversión o `/converse`, evento `error`, stream sin `done`, respuesta vacía o más de 20 s. Una llamada ya en respaldo no vuelve a probar.
- **Costo:** cada mensaje escrito que va a `/converse` gasta 1 turno del saldo real de Sofi (aunque termine contestando Gemini). Comparte los topes diario y por llamada con la voz y el turno de contexto: escribir deja menos turnos para hablar.
- **Ritmo:** el límite general de mensajes sigue en 20 por minuto por IP; hacia Gaucho van como máximo 6 por minuto (mismo valor que la voz, contado aparte) y el resto lo contesta Gemini.
- **Candado:** mientras Gaucho contesta un texto, un turno de voz o una llamada nueva reciben 423.
- **Base:** se guarda lo que escribió la persona (no la transcripción del audio sintetizado) y una sola respuesta de Gaucho.
- **Sin verificar con la API real:** latencia (tts + converse, y después la UI pide `/voz` para decir la respuesta), si 20 s alcanzan (sobre todo cuando Gaucho busca algo), si `/tts` acepta mensajes largos y si `/converse` entiende bien su propia voz sintetizada. El peor caso antes de ver respuesta ronda los 35 s (20 de Gaucho + 15 de Gemini).
- Gaucho no recibe en su memoria lo que haya contestado Gemini.

## Volver a llamar cambia de lugar (08/12/2026)

El fondo se elegía solo al cargar la página, así que "Volver a llamar" repetía el lugar. Ahora `alVolverALaPrevia` (`src/scripts/videollamadaPagina.js`) vuelve a llamar a `montarFondoDeLaSala`, que además desconecta el `ResizeObserver` del fondo anterior para que los ojos no se corran. Tests en `tests/fondosDeGaucho.test.mjs`.
