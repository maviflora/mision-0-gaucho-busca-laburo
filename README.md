# mision-0-gaucho-busca-laburo

Web de Gaucho: página única, mobile first, hecha con [Astro](https://astro.build). Nació como réplica del estilo de 108 Supply (26/11/2026), desde el 28/11/2026 está en Astro y vive en la raíz del repo (antes estaba en la carpeta `webGaucho/`) y desde el 01/12/2026 tiene el estilo de EVASION. Se despliega en Vercel.

## Cómo verla

Hace falta [Node](https://nodejs.org) (probado con la versión 24).

```
npm install        # solo la primera vez
npm run dev        # http://localhost:4321, con recarga en vivo
```

Otros comandos:

```
npm run build      # genera la web lista para publicar en dist/
npm run preview    # sirve dist/ para ver cómo queda publicada
npm test           # construye la web y corre todos los tests (de a un archivo por vez: --test-concurrency=1)
```

Antes de `dev` y de `build` se corre solo `scripts/sincronizarAssets.mjs`, que copia a `public/assets/` las fotos que usa la web (ver "Fotos" más abajo).

## Qué hay en el repo

```
src/
  pages/index.astro       arma la página con un componente por sección
  pages/videollamada/     la sala de videollamada con Gaucho a pantalla completa (ruta /videollamada/)
  layouts/Layout.astro    <html>, <head> (título, favicon, tipografías) y <body>
  components/             BarraDeNavegacion, Hero, Perfil, MisLaburos, Comunidad, Taller,
                          Entrevista (la invitación a llamar), SalaDeVideollamada, Contacto, Pie y EnlaceExterno
  data/                   los datos de las tarjetas: laburos (con su relato), línea de tiempo, pelis y
                          juegos, arte de fans, taller, links del pie, contacto y fotos de los escenarios
  scripts/                JS del navegador: mecánicas de scroll (escenarios, tarjetas laterales, texto que
                          se prende, galería, nav), videollamada con Gaucho (estadoLlamada, gauchoBrain, voz, entrevista, videollamadaPagina,
                          dispositivosDeMedios, salaDeVideollamada) y contratación
  styles/                global.css (la página) y videollamada.css (la sala de la videollamada)
public/                   favicon-16.png, favicon-32.png, favicon.ico, apple-touch-icon.png
scripts/                  sincronizarAssets.mjs
assets/                   fotos y videos originales (no se mueven: los usan docs y tools)
docs/ specs/ tests/ tools/   documentación, specs, tests y herramientas del proyecto
```

Para cambiar un texto de una tarjeta se edita el archivo de `src/data/`; para cambiar cómo se ve, `src/styles/global.css`; para agregar o reordenar secciones, `src/pages/index.astro`; la lógica de scroll está en `src/scripts/`.

## Secciones de la página

Desde el 01/12/2026 la web copia el template de **EVASION** (estructura y mecánicas de scroll) con la paleta, los textos y las fotos de Gaucho (propuesta "Evasión crema"). Es el portfolio laboral de Gaucho, en este orden:

- **Hero** (`#inicio`): foto del cartel de neón con GAUCHO gigante que, al scrollear, se achica y deja entrar 2 columnas de fotos por lado.
- **Quién soy** (`#perfil`): presentación.
- **Mis laburos** (`#cinta`): dos tarjetas (Hackware y LABITCONF) que entran desde los costados sobre la palabra gigante y una grilla con los 4 laburos (Hackware, LABITCONF, Wallbit, La Ofi), cada uno con su relato desplegable: problema, qué hice y cómo terminó.
- **Mi gente** (`#comunidad`): sección oscura que se expande, texto que se prende palabra por palabra, historia, pelis y juegos, y una galería horizontal con el arte de fans y Gaucho y la chinita, en imágenes.
- **Mi taller** (`#taller`): tres empresas candidatas (Toyota Argentina, Bosch Professional, Arbit Ingeniería).
- **Charlemos** (`#entrevista`): datos de Gaucho, llamada simulada (Llamame, Ver mi CV, Cortar) y "Contratame para esto", que se guarda en el navegador (demo; el guardado real irá con PostgreSQL en Neon).
- **Contactame** (`#contacto`) y **footer** de 4 columnas.

**Las figuritas de la comunidad están pausadas** desde el 01/12/2026: siguen guardadas (`src/data/figuritas.js`, `src/scripts/figuritas.js`, `public/figuritas/`, `tools/optimizarFiguritas.py`) para usarlas después. El diseño anterior (108 Supply: componentes, scripts, CSS) quedó archivado en `docs/designKits/archivo/web108Supply/`.

La página es clara (colores del CV real y de `docs/designKits/paletas.md`), usa Inter y todo el texto está en la voz de Gaucho. Las reglas completas y verificables, con las fórmulas de scroll, están en la spec.

## Entrevista por videollamada

La sección "Entrevista" se está convirtiendo en una videollamada tipo Google Meet **emulada** con Gaucho: el contratante deja sus datos en un lobby, habla (o escribe) y Gaucho responde con voz. Gaucho habla con su voz real: el navegador graba lo que decís y lo manda como turno de voz a la API de Gaucho (el backend de Sofi, que transcribe, piensa y genera la voz); si esa API no está disponible, cae a la voz del navegador (`speechSynthesis` y Web Speech API) o a texto. El chat por texto usa Gemini (free tier). Todo se llama desde funciones serverless de Vercel y los datos se guardan en Postgres (Neon). Tiene tope de 5 minutos, límite por IP, tope diario y un modo respaldo con excusa del personaje. La personalidad de Gaucho vive en `src/data/personaGaucho.js` (test: `tests/personaGaucho.test.mjs`). Requisitos, API y plan: [`specs/entrevistaVideollamada.md`](specs/entrevistaVideollamada.md); la voz con la API de Gaucho: [`specs/entrevistaApiGaucho.md`](specs/entrevistaApiGaucho.md).

**Actualización del 06/12/2026:** la voz pasa a la API de Gaucho que armó Sofi (transcripción, cerebro, memoria y la voz real del robot). El navegador graba cada turno, nuestras rutas lo reenvían con la clave en el servidor y las oraciones de la respuesta se reproducen en orden. Gemini queda para el chat por texto y para extraer la oferta; `speechSynthesis` queda como último respaldo. Spec: [`specs/entrevistaApiGaucho.md`](specs/entrevistaApiGaucho.md).

## Fotos

Los originales viven en `assets/Gaucho/` (los docs, las specs y `tools/*.py` los referencian ahí). Astro sirve lo que está en `public/`, así que `scripts/sincronizarAssets.mjs` copia a `public/assets/` **solo** `assets/Gaucho/fotitos/` y el CV falso (`assets/Gaucho/cvFalso/gaucho_bikini_cv_falso.png`). El master de la oficina (PNG de ~62 MB) no se sirve en el hero ni en el fondo de la videollamada: el hero usa su WebP (`tools/optimizarFotoDelHero.py`) y el fondo `oficina` una copia JPEG de 1600 px (`python scripts/generarCopiasLivianas.py`, necesita Pillow; test: `tests/imagenesLivianasParaLaWeb.test.mjs`). El original (PNG de 62 MB) y `_upscale/` quedan solo en el repo: `sincronizarAssets.mjs` no los copia a `public/assets/` (la web y el despliegue sirven solo las copias livianas, también la tarjeta "La Ofi"; `public/assets` + `dist` pasaron de ~101 MB a ~25 MB). Los videos (97 MB) están en el repo pero no se sirven en la web: no se copian al build y `npm run dev` los bloquea (403). `public/assets/` está en `.gitignore`: es un derivado, no se edita a mano.

En la página las fotos se piden como `/assets/Gaucho/...`.

Las fotos de `assets/Gaucho/fotitos/` ya están recortadas (sin barras de captura de celular) y dos tienen upscale x2. Se regeneran con `tools/recortarAssets.py` (las cajas de recorte se ubican con `tools/ubicarRecortes.py`). Pasos, medidas y requisitos en [`specs/recortesDeAssets.md`](specs/recortesDeAssets.md).

## Favicon

Logo de Gaucho (opción 1 "Frente"), declarado en `src/layouts/Layout.astro`. Para regenerarlo desde `docs/logo/` (deja los archivos en `public/`):

```
python tools/generarFaviconGaucho.py
```

(El apple-touch-icon necesita Pillow.)

## Despliegue en Vercel

Vercel detecta Astro solo: corre `npm run build` y publica `dist/`. La página sale en `/` (ya no hace falta la redirección a `/webGaucho/` ni `vercel.json`).

**Configuración recomendada en Vercel:** Framework preset: **Astro**. Build command: `npm run build`. Output directory: `dist`. Root Directory: la raíz del repo.

**Cosas a tener en cuenta:**

- `.vercelignore` deja afuera lo que la web no necesita (`docs/`, `specs/`, `tests/`, `tools/`, los videos de 97 MB, capturas sueltas y los `.md` de instrucciones) para que el despliegue sea chico y rápido. Todo lo que el build necesita (`src/`, `public/`, `scripts/`, `package.json`, `astro.config.mjs`, `assets/Gaucho/fotitos` y el CV falso) **no** puede quedar listado ahí; el test lo verifica.
- Vercel corre en Linux y distingue mayúsculas y minúsculas: `Gaucho.png` y `gaucho.png` son archivos distintos. El test también lo verifica.
- Cada push a `main` redespliega solo.

## Tests

```
npm test                                    # construye y corre todo
node --test tests/migracionAstro.test.mjs   # estructura del proyecto Astro y fotos
node --test tests/webGaucho.test.mjs        # contenido, voz, paleta y estilos (necesita npm run build antes)
node --test tests/despliegueVercel.test.mjs # rutas, mayúsculas y .vercelignore
node --test tests/entrevistaApiGaucho.test.mjs        # servidor: cliente de la API de Sofi, turnos de voz, topes y respaldo
node --test tests/entrevistaCableadoApiGaucho.test.mjs # navegador: despachador de eventos del turno y cierre del turno
node --test tests/entrevistaTurnosDeVoz.test.mjs      # navegador: grabador, reproductor de oraciones y brain
node --test tests/eventosSse.test.mjs                 # lector de eventos SSE compartido
node --test tests/fondosDeGaucho.test.mjs # fondos al azar de la videollamada y ojos que titilan
node --test tests/saludoPorFondo.test.mjs # saludo propio de cada fondo y fondoId en POST /api/entrevista/iniciar
node --test tests/videollamadaPantallaCompleta.test.mjs # ruta /videollamada/: cámara y micrófono, 2 s de Gaucho, pantalla completa, sin batería
```

`npm test` corre con `--test-concurrency=1` porque varios tests sincronizan o borran `public/assets/`; en paralelo se pisaban y `tests/migracionAstro.test.mjs` fallaba a veces con ENOTEMPTY. Es la opción más simple y robusta (la suite tarda unos segundos más). Si corrés `node --test` a mano con muchos archivos, agregá ese flag.

Los tests de la web leen la página ya construida (`dist/index.html`), el CSS desde `src/styles/global.css` y la lógica de scroll desde `src/scripts/`.

## Pendientes

- **Gaucho y la chinita**: la foto real (el Omnibot 2000 al lado de Gaucho) está en `assets/Gaucho/fotitos/fotos/gaucho_y_la_chinita_omnibot_2000.png` y va en la galería y en la sección oscura de `#comunidad`. También es la figurita 10, hoy pausada (ver `specs/figuritasComunidad.md`).
- **Peso de las fotos**: las originales suman unos 17 MB; conviene optimizarlas a WebP (como las figuritas) y verificar la página publicada en Vercel.
- **Links directos** para SLA Live, Gaucho Adventures y Misión Despertar: hoy enlazan a búsquedas en X porque no hay link directo (están en `src/data/lineaDeTiempo.js` y `src/data/pelisYJuegos.js`).
- **CV falso**: ya es una foto (Gaucho en bikini, `assets/Gaucho/cvFalso/gaucho_bikini_cv_falso.png`). Lo que Mavi pidió para la secuencia completa (el archivo en el escritorio, los 5 segundos, la disculpa y el corte) está en `docs/notasDeMavi.md`; hoy la página solo muestra la foto al compartir pantalla.
- **Empresas de "Mi taller"**: contactos y logos sin confirmar (la página lo avisa).
- **Base de datos relacional (Postgres)**: próxima etapa, con su propia spec. Astro deja la puerta abierta con rutas de API y el adaptador de Vercel.

## Videollamada en pantalla completa (`/videollamada/`)

El botón "Llamame" de `#entrevista` es un link a la ruta `/videollamada/`; la sala ya no aparece en la página principal. La ruta tiene una pantalla previa (vista previa de la cámara, selectores de cámara y micrófono, nivel del micrófono y los datos de siempre), pasa a pantalla completa al tocar "Unirse", y a los 2 segundos Gaucho "se une". La cámara solo se muestra en la página: no se envía a ningún servidor. La ruta no carga los easter eggs, y además Gaucho no se duerme con ninguna fase de sala abierta. Spec: [`specs/videollamadaPantallaCompleta.md`](specs/videollamadaPantallaCompleta.md). Código: `src/pages/videollamada/index.astro`, `src/components/SalaDeVideollamada.astro`, `src/scripts/videollamadaPagina.js` (DOM), `dispositivosDeMedios.js` y `salaDeVideollamada.js` (puros, con tests). Gaucho aparece en uno de 4 fondos elegido al azar (`src/data/fondosDeGaucho.js`, `src/scripts/fondoDeLaSala.js`) y sus ojos titilan según escuche, piense o hable (capa `.ojos-de-gaucho`). Estado y pendientes: [`specs/contextoYFondosDeGaucho.md`](specs/contextoYFondosDeGaucho.md).

La pantalla del celular no se apaga durante la llamada (Screen Wake Lock, `src/scripts/pantallaPrendida.js`, test en `tests/pantallaPrendida.test.mjs`): solo HTTPS o localhost; si el navegador no lo soporta, no pasa nada.

## Backend de la entrevista

La entrevista es una videollamada hablada con Gaucho. El servidor (rutas `POST /api/entrevista/iniciar`, `/mensaje`, `/turno`, `/voz` y `/finalizar`, en `src/pages/api/entrevista/`) guarda todo en Postgres (Neon), usa la API de Gemini (free tier, solo texto) para el chat por texto y la API de Gaucho (Sofi) para la voz. La web sigue siendo estática: solo esas cinco rutas corren en el servidor (adaptador `@astrojs/vercel`). La lógica vive en `src/api/` y está cubierta por `tests/entrevistaApi.test.mjs` (con base y Gemini falsos) y `tests/entrevistaApiGaucho.test.mjs` (con un servidor de Sofi falso). Specs: [`specs/entrevistaBackend.md`](specs/entrevistaBackend.md) y [`specs/entrevistaApiGaucho.md`](specs/entrevistaApiGaucho.md).

**Pasos manuales (hay que hacerlos una sola vez):**

1. **Crear la base en Neon**: entrar a <https://neon.tech>, crear un proyecto gratis, y copiar la cadena de conexión (botón *Connect*, opción *Pooled connection*). Es la `DATABASE_URL`.
2. **Sacar la clave de Gemini**: en <https://aistudio.google.com/apikey> crear una API key. Es la `GEMINI_API_KEY`.
3. **Local**: copiar `.env.example` a `.env` y pegar los dos valores (`.env` está en `.gitignore`, nunca se sube).
4. **Crear las tablas**: `node --env-file=.env scripts/migrar.mjs` (se puede repetir sin problema).
5. **Vercel**: en *Project Settings > Environment Variables* cargar `DATABASE_URL` y `GEMINI_API_KEY` (Production y Preview) y redesplegar. Opcionales: `GEMINI_MODEL` (por defecto `gemini-3.1-flash-lite`) y `GEMINI_DAILY_LIMIT` (tope diario de pedidos a Gemini, por defecto 150; ajustarlo al cupo real que muestre AI Studio).

Sin esas variables las rutas responden 503 con un mensaje que nombra cuáles faltan. Si se agota el cupo diario o Gemini falla, Gaucho "pierde señal" (`modoRespaldo: true`) y pide que le escriban por mail. Los límites (5 minutos de llamada, rate limit por IP, largos máximos) están en `src/api/configuracion.js`.

### Voz real de Gaucho (API de Sofi)

Rutas nuevas: `POST /api/entrevista/turno` (recibe el audio del turno y reenvía el stream de eventos) y `POST /api/entrevista/voz` (devuelve el WAV de una oración). Código: cliente en `src/api/clienteGauchoApi.js`, parser de SSE compartido (servidor y navegador) en `src/compartido/eventosSse.js`, lógica en `src/api/servicioDeEntrevista.js`; en el navegador, `src/scripts/grabadorDeTurnos.js`, `reproductorDeOraciones.js`, `despachadorDeTurno.js` y el cableado en `src/scripts/entrevista.js`. Tests: `tests/entrevistaApiGaucho.test.mjs`, `tests/entrevistaTurnosDeVoz.test.mjs` y `tests/entrevistaCableadoApiGaucho.test.mjs` (con un servidor falso de la API, sin gastar turnos).

**Pasos manuales:**

1. **Aplicar la migración 002** (agrega columnas de turnos): `node --env-file=.env scripts/migrar.mjs`. Sin ella, las rutas de la entrevista fallan en Neon porque ahora piden esas columnas. El mismo comando aplica también la **migración 003** (`ultimo_turno_de_voz_en`): sin ella fallan los turnos de voz y el inicio de llamada con la API de Gaucho.
2. **Cargar las variables** en `.env` y en Vercel (Production y Preview): `GAUCHO_API_URL` y `GAUCHO_API_KEY` (la clave te la pasa Sofi; **nunca** se escribe en el repo ni en el chat). Opcionales: `GAUCHO_MAX_TURNOS_POR_LLAMADA` (por defecto 8), `GAUCHO_LIMITE_DIARIO_DE_TURNOS` (por defecto 40) y `GAUCHO_SALDO_MINIMO` (por defecto 10).
3. **Contexto de la llamada** (migración 004, columna `fondo_id`): al iniciar, el servidor le "dice" a Gaucho con quién habla y en qué fondo está (turno de contexto invisible: `src/api/contextoDeLlamada.js` -> `/tts` -> `src/api/audioWav.js` -> `/audio/converse`, respuesta descartada) y Gemini recibe el mismo texto en su prompt. **Cuesta 1 turno de saldo de Sofi por llamada** (cuenta en los topes diario y por llamada). Se apaga con la variable `GAUCHO_ENVIAR_CONTEXTO=false`; si falla, la llamada sigue sin contexto. Tests: `tests/contextoDeLlamada.test.mjs`, `tests/audioWav.test.mjs`.
4. Cada turno de voz descuenta un turno del saldo de la API (`GET /creditos` dice cuántos quedan). Sin saldo, o si la API se cae, Gaucho entra en modo respaldo con la excusa del personaje.

## Specs

- Migración a Astro: [`specs/migracionAstro.md`](specs/migracionAstro.md)
- Web: [`specs/webGaucho.md`](specs/webGaucho.md)
- Despliegue: [`specs/despliegueVercel.md`](specs/despliegueVercel.md)
- Recortes de fotos: [`specs/recortesDeAssets.md`](specs/recortesDeAssets.md)
- Logo y favicon: [`specs/logoGaucho16bits.md`](specs/logoGaucho16bits.md)
- Omnibot 5402 en STL (paso 1 de la matrioshka de Gaucho): [`specs/omnibot5402Stl.md`](specs/omnibot5402Stl.md). Se regenera con `python tools/generarOmnibot5402.py` (necesita `trimesh`, `manifold3d`) y deja los STL en `exports/omnibot5402/`. Fotos de referencia en `docs/referencias3d/omnibot5402/`.- Propuestas de "Mis laburos": [`specs/laburosPropuestas.md`](specs/laburosPropuestas.md) (guía: [`docs/designKits/propuestas/laburos/guiaDeLaburos.md`](docs/designKits/propuestas/laburos/guiaDeLaburos.md))
- Propuestas con el estilo de EVASION (3, sin figuritas; Mavi eligió la 1, "Evasión crema", y está implementada): [`specs/estiloEvasionPropuestas.md`](specs/estiloEvasionPropuestas.md) (guía: [`docs/designKits/propuestas/estiloEvasion/guiaDeEstiloEvasion.md`](docs/designKits/propuestas/estiloEvasion/guiaDeEstiloEvasion.md))
- Figuritas de la comunidad (pausadas desde el 01/12/2026): [`specs/figuritasComunidad.md`](specs/figuritasComunidad.md)
- Diseño 108 Supply archivado: [`docs/designKits/archivo/web108Supply/README.md`](docs/designKits/archivo/web108Supply/README.md)

Guía de la propuesta original: [`docs/designKits/propuestas/paginaGaucho/guiaDePaginaGaucho.md`](docs/designKits/propuestas/paginaGaucho/guiaDePaginaGaucho.md).
- Backend de la entrevista: [`specs/entrevistaBackend.md`](specs/entrevistaBackend.md)
- Interfaz de la videollamada con Gaucho: [`specs/videollamadaGaucho.md`](specs/videollamadaGaucho.md)
- La entrevista con la API de Gaucho (voz real del robot): [`specs/entrevistaApiGaucho.md`](specs/entrevistaApiGaucho.md)

## Animaciones y easter eggs

La nav y el Hero reaccionan al scroll y al mouse, y la web esconde 5 easter eggs: triple clic en el logo (check "no soy un robot"), 20 s sin tocar nada (Gaucho sin batería), llegar a "Mi historia, versión corta" (la chinita y Gaucho se encuentran y se saludan), la cafetera del pie y el código secreto del modo Omnibot (↑↑↓↓ o escribir "gaucho"; en celular, 5 toques a la foto de Gaucho). Detalle en `specs/animacionesYEasterEggs.md`. Todo se apaga con `prefers-reduced-motion`.
