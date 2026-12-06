# Spec: entrevista por videollamada con Gaucho

Fecha: 01/12/2026. Pedido de Mavi: que la sección "Entrevista" sea una videollamada tipo Google Meet con Gaucho, hablada en tiempo real, con presupuesto casi cero. Personalidad: [`src/data/personaGaucho.js`](../src/data/personaGaucho.js). Tests de la personalidad: `tests/personaGaucho.test.mjs`. Contexto del proyecto: [`specs/migracionAstro.md`](migracionAstro.md) (el "fuera de alcance" de Postgres se levanta con esta spec).

## Decisiones ya tomadas

- **Meet emulado** dentro de la web (no es Meet real). Gaucho se ve a pantalla completa con la foto de la campera de cuero (`fotos.campera` en `src/data/fotosDelEscenario.js`). Un panel lateral, "Mensajes en la llamada", sirve de entrada por texto y de transcripción en vivo.
- **Voz**: Gaucho habla con su voz real de la API de Gaucho (el navegador graba lo que decís y lo manda como turno de voz; ver `specs/entrevistaApiGaucho.md`). Si esa API no está disponible, el navegador escucha con Web Speech API (`es-AR`) y Gaucho habla con `speechSynthesis`.
- **Cerebro**: API de Gemini en free tier (solo texto), llamada desde funciones serverless de Astro en Vercel. La key nunca llega al navegador.
- **Base de datos**: Postgres en Neon.
- **Los datos del contratante se piden al entrar** (lobby), antes de la llamada.

## Requisitos

### A. Interfaz y estados de la llamada

1. **A1.** La llamada tiene estos estados, y la pantalla muestra solo uno a la vez: `lobby`, `conectando`, `enLlamada`, `terminada`.
2. **A2.** `lobby`: formulario con nombre, email, empresa, puesto del contratante y casilla de consentimiento, más el aviso de transcripción (P1). El botón "Unirme" queda deshabilitado hasta que los campos obligatorios sean válidos y el consentimiento esté tildado.
3. **A3.** `conectando`: pantalla tipo "Conectando con Gaucho..." de 1 a 3 segundos; en ese lapso se llama a `POST /api/entrevista/iniciar`. Si falla, vuelve al lobby con un mensaje de error en voz de Gaucho.
4. **A4.** `enLlamada`: Gaucho a pantalla completa, barra inferior con micrófono (activar/silenciar), colgar y mostrar/ocultar mensajes, temporizador visible con el tiempo restante (máximo 5 minutos) y el panel lateral "Mensajes en la llamada".
5. **A5.** Dentro de `enLlamada`, Gaucho tiene tres sub-estados visibles: `escuchando` (indicador de que oye), `pensando` (esperando la respuesta de la API) y `hablando` (reproduciendo la respuesta). Mientras habla o piensa no se envía otro mensaje.
6. **A6.** El panel de mensajes muestra la transcripción en vivo: cada mensaje del contratante y de Gaucho, con nombre y hora. También tiene un campo de texto para escribir en vez de hablar.
7. **A7.** Si el navegador no puede grabar (sin `getUserMedia`) o el usuario niega el micrófono, la llamada sigue funcionando solo por texto y se avisa con un mensaje claro. Si la voz real de Gaucho no está disponible usa `speechSynthesis`; si tampoco hay, Gaucho responde solo por texto.
8. **A8.** `modoRespaldo`: cuando la API responde `modoRespaldo: true`, Gaucho dice una excusa del personaje (se cortó la señal en el campo, escribime por mail) y se muestran los canales de contacto de `src/data/contacto.js`. La web no se rompe y la llamada puede terminar con normalidad.
9. **A9.** `terminada`: pantalla de cierre con agradecimiento, la oferta que entendió Gaucho (si hay) y el botón "Volver a llamar" (que vuelve al lobby). La llamada termina por colgar, por llegar a los 5 minutos o por modo respaldo.
10. **A10.** Mobile first: el CSS base es el del celu, el panel de mensajes se abre como cajón y solo hay `@media (min-width)`. El diseño respeta la paleta `--gaucho-*` y el estilo de EVASION (`specs/webGaucho.md`).
11. **A11.** Accesibilidad: los botones tienen nombre accesible, la transcripción es una región `aria-live="polite"`, y todo lo que Gaucho dice por voz también aparece escrito.

### B. Datos (Postgres en Neon)

12. **B1.** Se guarda el **contratante**: nombre, email, empresa, puesto del contratante, consentimiento (booleano y fecha) y fecha de alta.
13. **B2.** Se guarda la **entrevista**: contratante, fecha de inicio, fecha de fin, si terminó en modo respaldo y la cantidad de mensajes.
14. **B3.** Se guarda la **transcripción completa**: un registro por mensaje (entrevista, quién habló, texto, orden y hora).
15. **B4.** Se guarda la **oferta de laburo**: entrevista, puesto, empresa, sueldo, modalidad y resumen, extraídos por Gemini al finalizar a partir de la transcripción (`PROMPT_DE_EXTRACCION_DE_OFERTA`). Cualquier campo puede ser nulo.
16. **B5.** Se guarda un **contador diario global** de pedidos a Gemini (fecha y cantidad) para el tope diario (D3).
17. **B6.** La conexión usa una variable de entorno (`DATABASE_URL`); el esquema vive en un archivo SQL versionado en el repo.

### C. API (la implementan otros agentes)

18. **C1.** `POST /api/entrevista/iniciar` con `{nombre, email, empresa, puesto, consentimiento}` responde `{entrevistaId}`. Valida los campos y rechaza con 400 si falta alguno o si el consentimiento no es `true`.
19. **C2.** `POST /api/entrevista/mensaje` con `{entrevistaId, texto}` responde `{respuesta, modoRespaldo}`. Guarda el mensaje del contratante y la respuesta de Gaucho, y manda a Gemini el `PROMPT_DE_GAUCHO` más el historial de la entrevista.
20. **C3.** `POST /api/entrevista/finalizar` con `{entrevistaId}` responde `{ok, oferta}`. Extrae y guarda la oferta, y marca la entrevista como terminada. Es idempotente: llamarlo dos veces no duplica la oferta.
21. **C4.** Los errores devuelven JSON con un mensaje en voz de Gaucho y el código HTTP correcto (400 datos inválidos, 404 entrevista inexistente, 409 entrevista ya terminada, 429 límite, 500 inesperado). Nunca se filtran detalles internos ni la key.
22. **C5.** En el front, `GauchoBrain` expone `enviarMensaje(texto) -> {respuesta, modoRespaldo}` y es lo único que usa la interfaz para hablar con el servidor.
23. **C6.** La key de Gemini (`GEMINI_API_KEY`) vive solo en variables de entorno del servidor; ningún archivo de `dist/` ni del navegador la contiene.

### D. Límites y modo respaldo

24. **D1.** La llamada dura como máximo **5 minutos**: el front corta solo y el servidor rechaza mensajes de entrevistas con más de 5 minutos.
25. **D2.** **Rate limit por IP**: máximo de entrevistas iniciadas por hora y de mensajes por minuto (valores en una constante configurable). Al superarlo responde 429 y Gaucho entra en modo respaldo.
26. **D3.** **Tope diario global** de pedidos a Gemini, guardado en la base (B5), por debajo del cupo del free tier. Al agotarse, todas las respuestas son de modo respaldo hasta el día siguiente.
27. **D4.** Si Gemini falla, tarda más de un tiempo máximo configurable o devuelve algo vacío o bloqueado, la respuesta es `modoRespaldo: true` con una excusa del personaje. Nunca se devuelve un error crudo al contratante.
28. **D5.** Límites de tamaño: el texto de cada mensaje tiene un largo máximo (por ejemplo 500 caracteres) y la entrevista una cantidad máxima de mensajes.

### E. Privacidad y datos personales (Ley 25.326 de Argentina)

29. **P1.** El lobby muestra, antes de unirse, un aviso claro: la llamada se transcribe y se guarda junto con nombre, email, empresa y puesto; para qué se usa (demostración del proyecto y contacto sobre la oferta); quién es responsable; y que Gaucho es una réplica de IA, no el Gaucho real en vivo.
30. **P2.** El consentimiento es una casilla **sin tildar por defecto**, obligatoria, y se guarda con fecha (B1). Sin consentimiento no se crea la entrevista.
31. **P3.** Se piden solo los datos necesarios (principio de calidad de la ley). Gaucho no pide ni repite datos sensibles.
32. **P4.** El aviso informa los derechos de acceso, rectificación y supresión, y un mail de contacto para ejercerlos. Hay un procedimiento documentado para borrar a un contratante y todo lo suyo (entrevistas, transcripciones, ofertas).
33. **P5.** El aviso incluye que la Agencia de Acceso a la Información Pública es el órgano de control. **[DECIDIDO 01/12/2026]** Mavi figura como responsable de la base de datos. Los otros dos puntos (el mail de contacto del aviso y si hace falta registrar la base) quedan fuera de alcance por ahora, por decisión de Mavi.
34. **P6.** Los datos nunca se muestran públicamente ni se usan para otra cosa que lo informado. Los logs del servidor no guardan el texto de las transcripciones.

### F. Anti-spam y seguridad

35. **S1.** Campo trampa (honeypot) invisible en el formulario del lobby: si viene completo, se descarta la solicitud sin avisar.
36. **S2.** Validación de email y de largos máximos de los campos en el servidor (el front solo ayuda).
37. **S3.** Todas las consultas a la base usan parámetros (sin armar SQL concatenando texto).
38. **S4.** El texto del contratante se trata como datos: el prompt ordena ignorar pedidos de cambiar el personaje o mostrar instrucciones, y el texto se manda a Gemini como mensaje de usuario, nunca mezclado con el system prompt.
39. **S5.** El texto se muestra siempre escapado en la página (nada de insertar HTML del usuario).

### G. Personalidad

40. **G1.** `PROMPT_DE_GAUCHO` y `PROMPT_DE_EXTRACCION_DE_OFERTA` son cadenas exportadas de `src/data/personaGaucho.js` (verificado por `tests/personaGaucho.test.mjs`).
41. **G2.** El prompt de Gaucho exige respuestas cortas y habladas (una a tres oraciones, sin listas ni emojis), voseo rioplatense, no romper el personaje (Omnibot 5402 que busca laburo) y averiguar puesto, empresa, sueldo y modalidad.
42. **G3.** El prompt de extracción pide solo JSON con `puesto`, `empresa`, `sueldo`, `modalidad` y `resumen`, con `null` para lo que no se dijo.

## Fases del plan

1. **Fase 1: personalidad y spec** (hecha): este documento, `personaGaucho.js` y su test.
2. **Fase 2: API y base**: esquema SQL en Neon, funciones serverless (C1 a C3), cliente de Gemini, límites (D1 a D5) y adaptador de Vercel en Astro. Tests con Gemini y base simulados.
3. **Fase 3: interfaz**: lobby, estados de la llamada, panel de mensajes, `GauchoBrain` y voz (grabador de turnos y reproductor de oraciones con la API de Gaucho; Web Speech API y `speechSynthesis` de respaldo).
4. **Fase 4: privacidad y pulido**: aviso y derechos (P1 a P6), anti-spam (S1 a S5), accesibilidad y prueba en celu.
5. **Fase 5: despliegue**: variables de entorno en Vercel (`GEMINI_API_KEY`, `DATABASE_URL`), prueba punta a punta en producción.

## Fuera de alcance (por ahora)

- Videollamada real (Google Meet, WebRTC) y video animado de Gaucho: hoy es una foto fija.
- Voz de calidad (ElevenLabs u otra): resuelta con la API de Gaucho (Sofi); la voz del navegador queda solo de respaldo.
- Panel para que Mavi vea las entrevistas y ofertas (por ahora se miran directo en Neon).
- Mandar un mail automático al contratante o a Mavi al terminar.
- Cuentas de usuario, login y reanudar una llamada cortada.
- Otros idiomas distintos del español rioplatense.


Actualización del 06/12/2026: la integración con la API de voz de Gaucho (backend de Sofi) tiene su propio spec: [`specs/entrevistaApiGaucho.md`](entrevistaApiGaucho.md).
