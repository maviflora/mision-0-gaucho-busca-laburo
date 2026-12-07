# Brief: logo de la chinita (para Codex)

Hacer el logo de **la chinita**, el segundo personaje de la web, igual que el de Gaucho: pixel art 16 bits, mismas reglas y misma paleta, para que los dos queden como pareja ("Gaucho y la chinita"). Se usa en el easter egg donde la chinita y Gaucho caminan por la pantalla (reemplaza al dibujo provisorio `PIXEL_ART_DE_OMNIBOT` de `src/scripts/logicaDeEasterEggs.js`).

## Quién es la chinita
Es un robot **Omnibot 2000** (el hermano mayor de Gaucho, que es un Omnibot 5402). Nunca se llama "Mavi y la chinita": el par es "Gaucho y la chinita". No inventar texto: lo único que se lee en la foto de referencia es "Omnibot 2000" en la base (en rojo y azul) y "TOMY" en el cuerpo. En el logo no va ningún texto.

## Referencias (leerlas todas antes de dibujar)
- Foto real de la chinita (el robot grande, a la derecha): `assets/Gaucho/fotitos/fotos/gaucho_y_la_chinita_omnibot_2000.png`
- Logo de Gaucho ya elegido, para copiar el estilo, el encuadre y el grosor de contorno: `docs/logo/opcion1_frente_512.png` (maestro 32 x 32: `docs/logo/opcion1_frente_32.png`)
- Guía del logo de Gaucho: `docs/logo/guiaDelLogo.md`
- Cómo se generó el de Gaucho: `tools/generarLogoGaucho.py` (grilla dibujada a mano en un script con Pillow)
- Paleta oficial: `docs/designKits/paletas.md`

## Rasgos que la distinguen de Gaucho (lo importante)
- Cabeza tipo visor ancho y redondeado, con **dos ojos redondos grandes color ámbar/naranja** (no rojos como Gaucho), sin cables ni cámara.
- **Cuello acanalado** (líneas horizontales) entre la cabeza y el torso.
- Hombros en cúpula, brazos largos y rectos; una pinza gris abierta a un lado.
- Torso con la casetera (pantallita, botones y teclas de casetera), y una base ancha tipo cuña, mucho más grande que la de Gaucho.
- Cuerpo crema TOMY de plástico viejo, con la franja azul oscuro en la base.
- Tiene que verse más **grande, alta y fuerte** que Gaucho; Gaucho es la versión chica.

## Opciones pedidas (3, como se hizo con Gaucho)
1. **Frente**: erguida, de frente, simétrica. Es la más importante.
2. **Saludo**: levanta una pinza abierta, el cuerpo corrido a un lado para dejar lugar al gesto.
3. **Caminando**: de frente con un pie/rueda adelante y los brazos en movimiento, pensada para el easter egg.

## Reglas técnicas (las mismas que Gaucho)
- Grilla maestra de **32 x 32** píxeles dibujada a mano, sin suavizado. Fondo transparente.
- Salidas por opción: `_16.png` (reducción pensada a mano, no automática), `_32.png` (maestro) y `_512.png` (ampliación exacta por vecino más cercano).
- Contorno negro taller como en Gaucho. Solo colores de la paleta (`#0B0F14`, `#0A2B46`, `#133A51`, `#F4E2C4`, `#E8C69D`, `#F3462E`, `#FF6A55`, `#EAA540`, más los grises y el marrón que ya usa el logo de Gaucho). Para los ojos ámbar usar `#EAA540` y `#F28409`.
- Probar que se lee bien a 16 x 16 (favicon) y sobre crema TOMY y sobre negro taller.
- Armar una hoja con las 3 opciones lado a lado (como `docs/logo/hojaDeOpciones.png`), arriba sobre crema TOMY y abajo sobre negro taller.

## Dónde dejar los archivos
Todo en `docs/logo/chinita/`:
- `opcion1_frente_{16,32,512}.png`, `opcion2_saludo_{16,32,512}.png`, `opcion3_caminando_{16,32,512}.png`
- `hojaDeOpciones.png`
- `tools/generarLogoChinita.py` (en la carpeta `tools/` del proyecto) para regenerar todo con `python tools/generarLogoChinita.py`, igual que el de Gaucho.

## Lo que NO hay que hacer
- No tocar ningún archivo fuera de `docs/logo/chinita/` y `tools/generarLogoChinita.py`.
- No modificar el logo de Gaucho ni ningún texto existente.
- No escribir claves ni leer archivos `.env`.
- No hacer commit.

## Entrega (formato corto)
Al terminar, imprimir la lista de archivos creados (ruta) y una línea por opción diciendo cómo se ve a 16 x 16.
