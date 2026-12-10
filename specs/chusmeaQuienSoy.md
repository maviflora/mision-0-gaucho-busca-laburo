# Carrusel "Chusmeate quién soy" (10/12/2026, pedido de Mavi)

Pedido: inmediatamente después del hero, un carrusel parecido a "Lo que me dibujaron, renderizaron y estamparon", con videitos que se puedan reproducir y fotos de la historia de Gaucho.

## Contrato entre las partes

### Datos: `src/data/historiaDeGaucho.js`
`export const historiaDeGaucho = [...]`, en orden cronológico. Cada elemento:

| Campo | Obligatorio | Qué es |
|---|---|---|
| `tipo` | sí | `'foto'` o `'video'` |
| `src` | sí | ruta pública (`/assets/Gaucho/...`) |
| `poster` | solo video | imagen que se ve antes de reproducir |
| `textoAlternativo` | sí | describe lo que se ve y nombra a Gaucho |
| `pie` | sí | frase corta en la voz de Gaucho (primera persona, voseo), sin datos inventados |
| `fecha` | sí | texto visible, `DD/MM/AAAA` |
| `url` | no | publicación original |
| `encuadre` | no | `object-position` |
| `entera` | no | `true`: se muestra completa, sin recorte (videos verticales y fotos que no toleran recorte) |

### Momentos (6, con 2 videos)
Restauración (jul-ago) · SLA Live (12/08) · precuela de "El Origen" (video, 30 s) · "Gaucho: El Origen" (video, 4:40) · meetup de opencode · el documental "El robot de los 80s que cobró vida" como foto con `url` a YouTube (14 min, 65 MB: no se sirve desde la web).

Los laburos (Hackware, React BA, LABITCONF, Wallbit) no van acá: viven más abajo, en "Mis laburos" (pedido de Mavi, 10/12/2026).

### Medios
- Originales: `assets/Gaucho/videitos/` y `assets/Gaucho/archivoDeEventos/` (no se modifican).
- Copias: videos en `assets/Gaucho/videosDeLaWeb/historia_*.mp4` (H.264, `+faststart`) con su póster `.jpg`; fotos en `assets/Gaucho/fotitos/historia/*.webp`.
- Peso: foto < 350 KB; video < 3 MB, salvo "El Origen" < 15 MB.
- Se generan con `scripts/generarMediosDeLaHistoria.py` (Pillow + ffmpeg), que se puede volver a correr.

### Componente: `src/components/ChusmeaQuienSoy.astro`
- `<section class="galeria" id="chusmeate" data-galeria-horizontal>`, en `index.astro` entre `<Hero />` y `<Perfil />`.
- Título `<h2 class="galeria-titulo">Chusmeate quién soy.</h2>`.
- Reutiliza las clases de la galería. Cada elemento es un `figure.galeria-item` con `.pildora-foto` (pie, fecha y link).
- Videos: `preload="none"`, `playsinline`, sin autoplay. Botón propio de reproducir (accesible, con `aria-label`); al tocarlo suena y aparecen los controles nativos. Se pausa al salir de la vista. Suena un solo video a la vez en toda la página (portadas y video del CV incluidos).
- `galeriaHorizontal.js` pasa a manejar **todas** las `.galeria`. El header se esconde si **alguna** está en pantalla completa (que una no pise a la otra).
- En celu se mueve igual que la galería actual (zoom al bajar); con movimiento reducido queda una fila con scroll horizontal.

## Tests
`tests/historiaDeGaucho.test.mjs` (datos y medios) y `tests/chusmeaQuienSoy.test.mjs` (componente y scripts).
