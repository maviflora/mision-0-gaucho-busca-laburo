# Video del CV en "Mis laburos"

## Qué se ve
Dentro de `#cinta`, inmediatamente arriba de "Cuatro laburos, cuatro historias." y la grilla:

1. La frase, textual: "Antes de que me preguntes por mi CV mira este video:"
2. El video de Gaucho, con controles. No arranca solo (tiene audio).

## Comportamiento
- Zoom in leve atado al scroll: el video crece de 90 % a 100 % mientras entra en pantalla.
- Es CSS puro (`animation-timeline: view()`). Si el navegador no lo soporta, el video se ve quieto a tamaño completo.
- Con `prefers-reduced-motion` no hay zoom.
- Se pausa al salir de pantalla. Al volver queda en pausa.
- Suena un solo video a la vez: al empezar a sonar enmudece las portadas, y se pausa cuando suena una portada. Las portadas mudas en loop no lo cortan.
- En pantallas bajas (celu apaisado) mide como mucho `80svh` de alto y se angosta con su proporción, sin deformarse ni dejar bandas.
- La lógica de sonido y pausa está en `src/scripts/portadasEnVideo.js`.

## Archivos
- Web: `assets/Gaucho/videosDeLaWeb/gaucho_cv_web.mp4` (1148×874, sin el marco negro del original; menos de 4 MB) y `gaucho_cv_portada.jpg` (primer cuadro).
- `scripts/sincronizarAssets.mjs` copia esa carpeta a `public/`. `assets/Gaucho/videitos` sigue sin publicarse.
- Original: `assets/Gaucho/videitos/gaucho_cv_original.mp4`.

Tests: `tests/videoDelCv.test.mjs`.
