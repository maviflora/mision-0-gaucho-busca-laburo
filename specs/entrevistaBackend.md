# Spec: backend de la entrevista

## Objetivo
Soportar la videollamada hablada con Gaucho: guardar quién entrevista, la conversación y la oferta resultante, usando Gemini (free tier) como cerebro, con presupuesto casi cero.

## Contrato de API (JSON)
- `POST /api/entrevista/iniciar` `{nombre, email, empresa, puesto, consentimiento: true}` -> `{entrevistaId}`
- `POST /api/entrevista/mensaje` `{entrevistaId, texto}` -> `{respuesta, modoRespaldo}`
- `POST /api/entrevista/finalizar` `{entrevistaId}` -> `{ok, oferta}`
- Errores: `{error}` con 400 (input inválido), 404 (entrevista inexistente), 409 (ya finalizada), 410 (pasaron los 5 minutos), 429 (rate limit), 503 (falta configuración).
- Campo trampa anti-spam opcional: `sitioWeb` (si viene lleno se responde bien pero no se guarda nada).

## Reglas
- Consentimiento obligatorio; email válido; largos máximos (nombre 80, empresa/puesto 120, mensaje 1000).
- Llamada de 5 minutos máximo; rate limit por IP (en memoria, mejor esfuerzo); tope diario de pedidos a Gemini guardado en `uso_diario`.
- Cupo agotado o Gemini caído: `modoRespaldo: true` con la excusa del personaje (se cortó la señal, escribime por mail); no se vuelve a llamar a Gemini en esa entrevista.
- Cada mensaje (persona y Gaucho) se guarda. Al finalizar se extrae la oferta con `PROMPT_DE_EXTRACCION_DE_OFERTA`; si falla se guarda la del formulario (`estado = del_formulario`).
- La clave de Gemini solo existe en el servidor y nunca sale en una respuesta.

## Piezas
`src/api/` (lógica pura inyectable), `src/pages/api/entrevista/*.js` (rutas, `prerender = false`), `db/migraciones/001_entrevista.sql`, `scripts/migrar.mjs`, prompts en `src/data/personaGaucho.js`.

## Tests
`node --test tests/entrevistaApi.test.mjs` (dobles de base y Gemini).


Actualización del 06/12/2026: la voz y la transcripción de los turnos pasan a la API de Gaucho. Ver [`specs/entrevistaApiGaucho.md`](entrevistaApiGaucho.md) (rutas nuevas `turno` y `voz`, migración 002 y variables `GAUCHO_*`).
