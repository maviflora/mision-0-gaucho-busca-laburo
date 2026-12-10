# Roadmap

Cosas para más adelante.

## Límite de llamadas a Gaucho (anotado e implementado el 08/12/2026)

Hecho: ver `specs/cierreYLimitesDeLlamada.md`.

| Caso | Qué ve el usuario |
|---|---|
| Quiere llamar a Gaucho otra vez dentro de los 5 minutos | Notificación: "recien tuvimos una llamada, che! llamame en 5!" |
| Llama a Gaucho más de 3 veces | Cartel: "hablamos mañana, boludo, ya te vi mucho hoy" |

Decidido al implementarlo: los 5 minutos corren desde que terminó la llamada, son 3 por día y la persona se reconoce por el email.
