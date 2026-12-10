# Portada en video de Hackware

La portada de Hackware (tarjeta lateral y tarjeta de la grilla) es un video en vez del afiche.

## Comportamiento
- Sin sonido: el archivo no tiene pista de audio.
- En loop. Arranca cuando la tarjeta entra en pantalla y se pausa cuando sale.
- Con `prefers-reduced-motion` no arranca: queda la imagen de portada (primer cuadro).

## Datos y archivos
- En `src/data/laburos.js`, un laburo puede traer `video: { src, portada, textoAlternativo }`. `foto` se mantiene.
- Web: `assets/Gaucho/videosDeLaWeb/hackware_portada.mp4` (960×720, menos de 3 MB) y `hackware_portada.jpg`.
- Lógica: `src/scripts/portadasEnVideo.js`.

## Origen
Video de SLA TV (@slatv_): https://x.com/slatv_/status/2096231275954647113

Tests: `tests/portadaEnVideoHackware.test.mjs`.

## LABITCONF: portada en video con sonido
- Mismo comportamiento (arranca mudo, en loop, se pausa al salir) más un botón de parlante.
- Al activar el sonido el video vuelve al principio y suena. Al salir de pantalla se pausa y vuelve a mudo.
- Con movimiento reducido no arranca solo: el botón lo hace sonar igual, porque es un pedido de la persona. Al silenciarlo se pausa.
- Suena un solo video a la vez: cuando una portada empieza a sonar, se pausa el video del CV y enmudece la otra. Las portadas mudas en loop no cuentan como sonando.
- En los datos: `video.conSonido: true`.
- Web: `assets/Gaucho/videosDeLaWeb/labitconf_portada.mp4` (960×720) y `labitconf_portada.jpg`.
- Origen: segundos 57 a 62 de https://youtu.be/bW-1DTKMr20 ("EL ROBOT GAUCHO Y SU VISIÓN DEL FUTURO", canal LABITCONF). Original recortado: `assets/Gaucho/videitos/gaucho_youtube_bW-1DTKMr20_57a62.mp4`.

## Wallbit: portada en video con sonido
- Mismo comportamiento que LABITCONF (`video.conSonido: true`).
- Web: `assets/Gaucho/videosDeLaWeb/wallbit_portada.mp4` (960×720, menos de 3 MB) y `wallbit_portada.jpg` (cuadro del segundo 22).
- El video original es vertical: va entero y centrado a lo alto, sin recortar, con el mismo video agrandado y desenfocado a los costados.
- Audio a 48 kHz y -14 LUFS (pico máximo -1,5 dB). Los picos del original son altos, por eso se limitan antes de `loudnorm`.
- Origen: segundos 0 a 27 de https://x.com/gauchopaisano/status/2123932261762392088. Original: `assets/Gaucho/videitos/gaucho_wallbit_tarjeta_de_metal_x.mp4`.
