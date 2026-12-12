# Gaucho busca laburo

La web de Gaucho, un Omnibot 5402 de 1984 que hoy hace DevRel en Paisanos y busca laburo con fierros de verdad. Es su portfolio: se puede recorrer, llamarlo por videollamada, agendar una reunión o contratarlo.

Hecha con [Astro](https://astro.build), pensada primero para celular y desplegada en Vercel. La página es estática; la entrevista y la agenda corren en funciones del servidor con una base Postgres (Neon).

## Cómo levantarla

Hace falta [Node](https://nodejs.org) (probado con la versión 24).

```
npm install      # solo la primera vez
npm run dev      # http://localhost:4321, con recarga en vivo
```

| Comando | Qué hace |
|---|---|
| `npm run build` | Genera la web en `dist/` |
| `npm run preview` | Sirve `dist/` para ver cómo queda publicada |
| `npm test` | Construye la web y corre los tests de JavaScript |

La página se ve sin configurar nada. Para que funcionen la llamada y la agenda hacen falta las [variables de entorno](#variables-de-entorno).

## Qué tiene la web

| Sección | Qué muestra |
|---|---|
| Inicio (`#inicio`) | Foto del cartel de neón con GAUCHO gigante |
| Chusmeate quién soy (`#chusmeate`) | Carrusel con su historia en fotos y videos |
| Quién soy (`#perfil`) | Presentación |
| Mis laburos (`#cinta`) | Video del CV y cuatro laburos (Hackware, React BA, LABITCONF y Wallbit), con zoom a cada uno al scrollear |
| Comunidad (`#comunidad`) | Historia, arte de la comunidad, pelis y juegos |
| Mi taller (`#taller`) | Dónde le gustaría laburar |
| Entrevista (`#entrevista`) | Llamar ahora, programar una reunión o contratarlo |
| Contacto (`#contacto`) | Cómo escribirle |

Además tiene animaciones al scrollear, easter eggs (probá escribir "gaucho" o tocar tres veces el logo) y Gaucho paseando a upa de la chinita en el pie. Las animaciones se apagan con `prefers-reduced-motion`.

## La videollamada (`/videollamada/`)

Una llamada de hasta 5 minutos en la que Gaucho contesta como candidato.

- Antes de entrar se eligen cámara y micrófono. La cámara solo se muestra en pantalla, no se envía a ningún servidor.
- Se puede hablar o escribir. Gaucho responde con su voz, a través de la API que armó Sofi; si no está disponible, la llamada sigue por texto con Gemini.
- Aparece en uno de cuatro fondos al azar y sus ojos cambian según escuche, piense o hable.
- Al terminar ofrece el formulario "Contratame para esto". Si le dijiste que lo contratabas, la portada festeja.

Su personalidad vive en `src/data/personaGaucho.js`.

## La agenda

"Programar reunión" reserva un turno libre y "Contratar" reserva un día. La confirmación se muestra en pantalla: no se mandan mails ni invitaciones, y no se contemplan feriados. Mientras Gaucho está en una llamada o tiene algo agendado, "Llamar ahora" se deshabilita. Las reservas se ven y se borran desde la consola de Neon.

## Variables de entorno

Copiá `.env.example` a `.env` y completalo. `.env` no se sube a git; en Vercel las mismas variables van en *Project Settings > Environment Variables*.

| Variable | Para qué | ¿Obligatoria? |
|---|---|---|
| `DATABASE_URL` | Base Postgres de Neon (cadena *Pooled connection*) | Sí |
| `GEMINI_API_KEY` | Chat por texto de respaldo y lectura de ofertas ([AI Studio](https://aistudio.google.com/apikey)) | Sí |
| `GAUCHO_API_URL`, `GAUCHO_API_KEY` | Voz de Gaucho (las pasa Sofi) | Para la voz |
| `GEMINI_MODEL` | Modelo (por defecto `gemini-3.1-flash-lite`) | No |
| `GEMINI_DAILY_LIMIT` | Pedidos a Gemini por día (150) | No |
| `GAUCHO_MAX_TURNOS_POR_LLAMADA` | Turnos de voz por llamada (20) | No |
| `GAUCHO_LIMITE_DIARIO_DE_TURNOS` | Turnos de voz por día (100) | No |
| `GAUCHO_SALDO_MINIMO` | Saldo por debajo del cual no se usa la voz (10) | No |
| `GAUCHO_ENVIAR_CONTEXTO` | `false` evita contarle a Gaucho con quién habla y ahorra un turno por llamada | No |
| `GAUCHO_LIMITAR_LLAMADAS_POR_PERSONA` | `false` apaga el límite de llamadas por persona (para probar) | No |

Cada turno de voz gasta saldo de la API. Los demás límites están en `src/api/configuracion.js`.

Después de cargar `DATABASE_URL`, creá las tablas (se puede repetir sin problema, y hay que correrlo antes de desplegar si hay migraciones nuevas):

```
node --env-file=.env scripts/migrar.mjs
```

## Cómo está armado

```
src/
  pages/          index.astro, videollamada/ y las rutas api/ (entrevista y agenda)
  layouts/        <head>, favicon y tipografías
  components/     un componente por sección
  data/           los textos y datos de las tarjetas
  scripts/        JavaScript del navegador
  compartido/     código que usan el navegador y el servidor
  api/            lógica del servidor
  styles/         global.css (la página) y videollamada.css
db/migraciones/   tablas de Postgres
scripts/          copiar fotos, generar copias livianas y migrar
assets/           fotos, videos y piezas originales
tools/            generadores en Python (favicon, fotos, 3D, revista, fuente)
docs/ specs/      investigación, guías y especificaciones
tests/
```

Para cambiar un texto de una tarjeta, editá `src/data/`; para el aspecto, `src/styles/global.css`; para agregar o reordenar secciones, `src/pages/index.astro`.

## Fotos y videos

Los originales viven en `assets/Gaucho/`. Antes de `dev` y `build`, `scripts/sincronizarAssets.mjs` copia a `public/assets/` solo lo que usa la web, así que `public/assets/` no se edita a mano. Los originales pesados quedan en el repo y la web sirve copias livianas.

## Despliegue

Vercel detecta Astro: framework **Astro**, build `npm run build`, salida `dist`, directorio raíz el del repo. Cada push a `main` redespliega.

- `.vercelignore` deja afuera lo que la web no necesita.
- Vercel corre en Linux y distingue mayúsculas de minúsculas en los nombres de archivo.

## Tests

```
npm test                                  # construye y corre los de JavaScript
node --test tests/agendaDeGaucho.test.mjs # un archivo solo
python -m unittest tests.test_encastre_rustico   # uno de Python
```

Los de JavaScript van de a un archivo (`--test-concurrency=1`) porque varios comparten `public/assets/`. Usan bases y APIs falsas, así que no gastan saldo. Varios leen la web construida: si corrés uno suelto, hacé antes `npm run build`.

## Fuera de la web

### Mamushkas 3D

Muñecas del Omnibot que se abren y se guardan una dentro de otra; la más chica aloja un pendrive. Los STL para imprimir están en `assets/Gaucho/mamushkas/` ([cuál usar](assets/Gaucho/mamushkas/LEEME.md), [spec](specs/matrioshkaOmnibot.md)). Las muñecas 2, 3 y 4 tienen encastre rústico, todavía en prueba de impresión.

```
python tools/generarMunecaDosRustica.py
python tools/generarMunecaTresRustica.py
python tools/generarMunecaChicaRustica.py
```

Necesitan `trimesh`, `manifold3d`, `numpy`, `scipy`, `scikit-image`, `shapely`, `mapbox-earcut` y `Pillow`.

### Revista "Gaucho busca laburo!"

PDF editable para Canva ([spec](specs/revistaPdfEditable.md), [guía de estilo](docs/revista/base/guiaDeEstilo.md)). Usa su propio entorno:

```
python -m venv .venv-revista
.venv-revista\Scripts\python -m pip install reportlab pymupdf pillow
.venv-revista\Scripts\python -m unittest discover -s tests -p "test_revista*.py"
```

### Fuente con la letra de Mavi

`docs/fuente/LetraDeMavi.ttf`, armada a partir de una plantilla escrita a mano ([spec](specs/fuenteDeLetraPropia.md)).

### Favicon

Se regenera con `python tools/generarFaviconGaucho.py` ([spec](specs/logoGaucho16bits.md)).

## Specs

| Tema | Specs en `specs/` |
|---|---|
| Web y despliegue | `webGaucho`, `migracionAstro`, `despliegueVercel` |
| Laburos | `cuatroLaburosDeGaucho`, `zoomDeLaburos`, `videoDelCv`, `portadaEnVideoHackware` |
| Historia y animaciones | `chusmeaQuienSoy`, `animacionesYEasterEggs`, `felicidadDeContratacion` |
| Videollamada | `videollamadaPantallaCompleta`, `videollamadaGaucho`, `entrevistaVideollamada`, `entrevistaBackend`, `entrevistaApiGaucho`, `contextoYFondosDeGaucho`, `cierreYLimitesDeLlamada` |
| Agenda | `agendaDeGaucho` |
| Piezas | `matrioshkaOmnibot`, `omnibot5402Stl`, `revistaPdfEditable`, `fuenteDeLetraPropia`, `logoGaucho16bits`, `mousepadGaucho`, `figuritasLimitadas`, `cvGaucho`, `recortesDeAssets` |

Las figuritas de la comunidad dentro de la web están pausadas; el código quedó guardado para retomarlas ([spec](specs/figuritasComunidad.md)).
