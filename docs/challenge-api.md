# Gaucho: API para el challenge

Base URL: `https://gaucho-challenge-production.up.railway.app`
Todas las requests llevan el header `X-Api-Key: <API_KEY>` (menos `GET /`, que es el health check).

Gaucho funciona por turnos, no en streaming de audio continuo. Tu cliente detecta cuándo la persona terminó de hablar, manda ese audio y recibe la respuesta oración por oración. La voz es la de Gaucho (espeak), generada en el server.

## 1. Un turno de voz: `POST /audio/converse`

Multipart con el audio de lo que dijo la persona:

- `file`: el audio. WAV mono 16 kHz es lo que usa el robot y lo que está probado.
- `idioma`: `es` (default) o `en`.

```bash
curl -N -X POST https://gaucho-challenge-production.up.railway.app/audio/converse \
  -H "X-Api-Key: <API_KEY>" \
  -F "file=@turno.wav;type=audio/wav" \
  -F "idioma=es"
```

La respuesta es un stream SSE (`text/event-stream`). Los eventos, en orden:

| Evento | Data | Qué hacer |
|--------|------|-----------|
| `transcript` | `{"text": "..."}` | Lo que entendió de la persona |
| `sentence` | `{"text": "...", "index": n}` | Una oración de la respuesta, apenas está lista. Pasala a `/tts` y reproducila en orden |
| `sing` | `{"lyrics": "..."}` | Cuando le piden que cante: la letra entera |
| `tool_start` | `{...}` | Está buscando algo (por ejemplo en la web). Podés mostrar que está pensando |
| `error` | `{"message": "..."}` | No se pudo transcribir u otro error. El turno termina sin respuesta |
| `done` | `{"full": "...", ...}` | Fin del turno, con la respuesta completa en `full` |

Mientras procesa manda comentarios `: ping` para mantener viva la conexión; ignoralos.

Si preferís todo junto y sin stream, `POST /audio/process` recibe lo mismo y devuelve `{"transcription": "...", "response": "..."}`. Tarda más en empezar a hablar.

## 2. La voz: `POST /tts`

```bash
curl -X POST https://gaucho-challenge-production.up.railway.app/tts \
  -H "X-Api-Key: <API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"text": "Hola, soy Gaucho"}' \
  --output respuesta.wav
```

Devuelve un WAV. Opcionales: `speed` (palabras por minuto, default 170) y `pitch` (0-99, default 50). Máximo 5000 caracteres. No descuenta turnos.

## 3. Cerrar la charla: `POST /conversacion/reset`

Llamalo cuando termina la videollamada. Gaucho se acuerda de la charla mientras dura; esto la cierra para que la próxima arranque de cero.

## Turnos

Tenés un saldo de turnos de voz: cada llamada a `/audio/converse` o `/audio/process` descuenta uno, se entienda o no el audio. `GET /creditos` te dice cuántos quedan:

```json
{"activo": true, "saldo": 287, "usados": 13}
```

Si se agotan, los turnos devuelven `402` con `{"error": "sin créditos"}`. Avisame y los recargo.
