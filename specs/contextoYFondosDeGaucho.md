# Contexto de la llamada, fondos de videollamada y ojos que titilan (06/12/2026)

Pedido de Mavi (puntos 1, 4, 5 y 6 de su mensaje del 06/12/2026). El punto 2 (agendar una llamada en Google Calendar) va en un spec aparte, porque es independiente. El punto 3 (Gaucho atiende una sola llamada a la vez) ya quedó anotado en `docs/notasDeMavi.md`, tabla "PENDIENTE DEL BRIEF".

**Estado: BORRADOR, esperando que Mavi lo apruebe antes de tocar código.**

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
| O1 | **Ojos que titilan** en todos los fondos: capa separada sobre la imagen, ubicada por porcentajes según el fondo. `pensando` titila lento; `hablando` titila al ritmo de la voz; `escuchando` queda fijo | `videollamada.css`, capa `.ojos-de-gaucho` |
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

## Saludos (borrador, para que Mavi los apruebe o los cambie)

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

Solo el spec. Sin código ni tests todavía.
