# Spec: cierre de la llamada, contexto de entrevista y límite por persona (08/12/2026)

Pedido de Mavi.

## Cierre
- **Contratame para esto** (10/12/2026, pedido de Mavi): la pantalla de fin de llamada muestra el formulario (`src/components/FormularioDeContratacion.astro`), que salió de la página principal. Aparece con **todos** los motivos de cierre (cortó la persona, se acabó el tiempo, cortó Gaucho o hubo modo excusa). Reemplaza al botón "¿Laburamos juntos?" (`/#formulario-contratacion`) y a su regla `debeOfrecerContratar`, que se borraron. Desde la agenda ([`agendaDeGaucho.md`](agendaDeGaucho.md)) ese formulario reserva un día real; además, durante un turno reservado solo puede llamar quien lo reservó.
- **Gaucho corta** al terminar de hablar su turno cuando la persona le pide cortar ("cortá", "cortar", "colgá"...) o cuando ese turno entra en modo excusa. Para evitar falsos positivos, el pedido solo vale en frases de hasta 6 palabras.
- Lógica pura en `src/scripts/cierreDeLlamada.js`; estados en `estadoLlamada.js`.

## Contexto de entrevista
`construirContextoDeLlamada` le pide a Gaucho venderse como candidato y, como sugerencia y sin cuestionario, enterarse de cómo sería el laburo y la modalidad. Lo reciben el turno invisible (voz) y Gemini (texto).

## Límite por persona (antes en `docs/roadmap.md`)
- Otra llamada dentro de los 5 minutos del fin de la anterior: "recien tuvimos una llamada, che! llamame en 5!"
- Hasta 3 llamadas por día (hora argentina); la cuarta: "hablamos mañana, boludo, ya te vi mucho hoy".
- La persona se reconoce por el email. Responde 429.
- `GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA=false` lo apaga (para probar en local).
- Se suma al freno por IP (5 llamadas por hora). La misma variable en `false` apaga los dos.

## Tests
`tests/cierreYLimitesDeLlamada.test.mjs`
